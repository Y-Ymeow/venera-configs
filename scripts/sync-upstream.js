#!/usr/bin/env node

/**
 * Sync sources from upstream, without losing local modifications.
 *
 * A pristine copy of every upstream file is kept in `upstream-base/`.
 * For each upstream file:
 *
 *   local == base        -> no local changes, replace with the new upstream file
 *   local != base        -> local changes exist, re-apply them on top of the new
 *                           upstream file with a 3-way merge
 *   no base              -> keep the local file, remember upstream as the new base
 *   upstream == base     -> upstream did not change, leave the local file alone
 *
 * Conflicts are never overwritten: the local file is kept as-is, the conflicted
 * merge is saved under CONFLICTS_DIR and reported in the job summary.
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync, spawnSync } = require("child_process");

const repoRoot = path.resolve(__dirname, "..");
const baseDir = path.join(repoRoot, process.env.BASE_DIR || "upstream-base");
const upstreamRef = process.env.UPSTREAM_REF || "upstream/main";
const conflictsDir =
  process.env.CONFLICTS_DIR || path.join(os.tmpdir(), "venera-sync-conflicts");
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "venera-sync-"));

const results = {
  added: [],
  updated: [],
  merged: [],
  unchanged: [],
  kept: [],
  conflicts: [],
  errors: [],
};

const upstreamFiles = listUpstreamFiles();
if (upstreamFiles === null) {
  reportAndExit(1);
}

for (const file of upstreamFiles) {
  syncFile(file);
}

reportRemovedUpstreamFiles(upstreamFiles);
// Conflicts are reported through GITHUB_OUTPUT, not the exit code: clean
// updates must still be committed by the workflow. The workflow fails the job
// afterwards if any conflict was detected.
reportAndExit(0);

function listUpstreamFiles() {
  try {
    const tree = git(["ls-tree", "-r", "--name-only", upstreamRef]);
    return tree
      .split("\n")
      .map((line) => line.trim())
      .filter((file) => file.endsWith(".js") || file === "index.json")
      .sort();
  } catch (error) {
    results.errors.push(`无法列出 ${upstreamRef} 的文件: ${error.message.trim()}`);
    return null;
  }
}

function syncFile(file) {
  const localPath = path.join(repoRoot, file);
  const basePath = path.join(baseDir, file);

  let upstream;
  try {
    upstream = git(["show", `${upstreamRef}:${file}`]);
  } catch (error) {
    results.errors.push(`无法读取上游文件 ${file}: ${error.message.trim()}`);
    return;
  }

  const localExists = fs.existsSync(localPath);
  const baseExists = fs.existsSync(basePath);
  const local = localExists ? readFile(localPath) : null;
  const base = baseExists ? readFile(basePath) : null;

  if (!localExists) {
    writeFile(localPath, upstream);
    writeFile(basePath, upstream);
    results.added.push(file);
    return;
  }

  if (!baseExists) {
    // The file existed before baseline tracking started. Never overwrite it;
    // start tracking from the current upstream version instead.
    writeFile(basePath, upstream);
    if (local === upstream) {
      results.kept.push(file);
    } else {
      results.conflicts.push({
        file,
        reason: "本地文件没有基线，无法判断本地改动，已保留本地版本",
      });
    }
    return;
  }

  if (upstream === base) {
    // Upstream has not changed: leave local modifications (if any) untouched.
    results.unchanged.push(file);
    return;
  }

  if (local === base) {
    writeFile(localPath, upstream);
    writeFile(basePath, upstream);
    results.updated.push(file);
    return;
  }

  // Both sides changed: three-way merge, local changes on top of upstream.
  const ours = path.join(tmpDir, "ours");
  const ancestor = path.join(tmpDir, "base");
  const theirs = path.join(tmpDir, "theirs");
  writeFile(ours, local);
  writeFile(ancestor, base);
  writeFile(theirs, upstream);

  const merge = spawnSync(
    "git",
    ["merge-file", "-p", "-L", "local", "-L", "base", "-L", "upstream", ours, ancestor, theirs],
    { cwd: repoRoot, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 }
  );
  const merged = merge.stdout ?? "";

  if (merge.status === 0 && isValid(merged, file)) {
    writeFile(localPath, merged);
    writeFile(basePath, upstream);
    results.merged.push(file);
    return;
  }

  const reason =
    merge.status === 0
      ? "合并结果不是合法的 JS/JSON，已保留本地版本"
      : "三方合并冲突，已保留本地版本";
  const suffix = file.replace(/[\\/]/g, "__") + (merge.status === 0 ? ".invalid" : ".conflict");
  const artifact = path.join(conflictsDir, suffix);
  fs.mkdirSync(conflictsDir, { recursive: true });
  writeFile(artifact, merged);
  results.conflicts.push({ file, reason, artifact });
}

function isValid(content, file) {
  if (!file.endsWith(".js")) {
    try {
      JSON.parse(content);
      return true;
    } catch {
      return false;
    }
  }
  const checkFile = path.join(tmpDir, "check.js");
  writeFile(checkFile, content);
  return spawnSync(process.execPath, ["--check", checkFile], {
    cwd: repoRoot,
    encoding: "utf8",
  }).status === 0;
}

function reportRemovedUpstreamFiles(upstreamFiles) {
  const upstreamSet = new Set(upstreamFiles);
  const stale = listFiles(baseDir).filter((file) => !upstreamSet.has(file));
  for (const file of stale) {
    results.kept.push(`${file}（上游已移除，本地文件保留）`);
  }
}

function listFiles(dir, root = dir) {
  if (!fs.existsSync(dir)) return [];
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listFiles(full, root));
    } else {
      files.push(path.relative(root, full).split(path.sep).join("/"));
    }
  }
  return files;
}

function readFile(filePath) {
  return fs.readFileSync(filePath, "utf8");
}

function writeFile(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
}

function git(args) {
  return execFileSync("git", args, {
    cwd: repoRoot,
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function reportAndExit(code) {
  const lines = [];
  lines.push("## 上游同步结果");
  lines.push("");
  lines.push(`- 新增: ${results.added.length}`);
  lines.push(`- 更新: ${results.updated.length}`);
  lines.push(`- 已合并本地改动: ${results.merged.length}`);
  lines.push(`- 上游无变化: ${results.unchanged.length}`);
  lines.push(`- 保留本地文件: ${results.kept.length}`);
  lines.push(`- 冲突: ${results.conflicts.length}`);
  lines.push(`- 错误: ${results.errors.length}`);
  for (const key of ["added", "updated", "merged", "kept"]) {
    if (results[key].length) {
      lines.push("");
      lines.push(`### ${label(key)}`);
      for (const file of results[key]) lines.push(`- ${file}`);
    }
  }
  if (results.conflicts.length) {
    lines.push("");
    lines.push("### 冲突（本地版本未被覆盖）");
    for (const item of results.conflicts) {
      lines.push(`- \`${item.file}\`: ${item.reason}${item.artifact ? ` — 合并结果见 artifact` : ""}`);
      console.log(`::warning file=${item.file}::${item.reason}`);
    }
  }
  if (results.errors.length) {
    lines.push("");
    lines.push("### 错误");
    for (const error of results.errors) lines.push(`- ${error}`);
  }

  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n") + "\n", "utf8");
  }
  console.log(lines.join("\n"));

  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(
      process.env.GITHUB_OUTPUT,
      `conflicts=${results.conflicts.length}\nerrors=${results.errors.length}\n`,
      "utf8"
    );
  }
  process.exit(code);
}

function label(key) {
  return {
    added: "新增",
    updated: "更新",
    merged: "已合并本地改动",
    kept: "保留本地文件",
  }[key];
}
