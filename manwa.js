/** @type {import('./_venera_.js')} */
class Manwa extends ComicSource {
  name = "漫蛙";
  key = "manwa";
  version = "2.0.5";
  minAppVersion = "1.5.0";

  url =
    "https://gh-proxy.com/https://raw.githubusercontent.com/Y-Ymeow/venera-configs/main/manwa.js";

  static ua =
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";

  // 可用线路（来自上游 PR #358）。manwaue.cc 已失效，不再使用
  static LINES = [
    "manwaub.cc",
    "manwaua.cc",
    "manwauf.cc",
    "manwaud.cc",
    "manwaug.cc",
    "manwa.me",
  ];

  #domain_key = "manwa_domain";

  // fetchHtml 自动切换线路成功后记住可用域名，后续请求复用
  _base = null;

  // 必须是实例字段，不能写成 `get settings()`：
  // web-system-rust 的运行时基类会先把 settings 初始化为「已保存的设置值」，
  // 原型上的 getter 会被这个自有字段遮住，设置面板就会把键值对象的每个 key
  // 当成设置项渲染（只剩 imageSource / cache 之类的输入框）。
  // 用字段初始化器仍然可以在加载时读取已保存域名，动态生成选项。
  settings = (() => {
    let lineOpts = Manwa.LINES.map((host, i) => ({
      value: host,
      text: `线路${i + 1} ${host}${i === Manwa.LINES.length - 1 ? "（非大陆）" : ""}`,
    }));
    // 保留用户自定义域名和「刷新域名列表」保存的域名
    for (let host of this.savedDomains()) {
      if (!lineOpts.some((o) => o.value === host)) {
        lineOpts.push({ value: host, text: host });
      }
    }
    try {
      let cur = this.loadSetting("line");
      if (cur && !lineOpts.some((o) => o.value === cur)) {
        lineOpts.unshift({ value: cur, text: String(cur) });
      }
    } catch (e) {}

    let imgOpts = [];
    const savedImgs = this._savedImageHosts();
    // 站点下发的列表优先；只有还没抓到过才用内置域名兜底
    const sourceImgs = savedImgs.length
      ? savedImgs
      : ["newmwtuyuan27.cc", "mwfimsvfast40.cc", "newmwtuyuan26.cc", "mwappimgs.cc"];
    for (let host of sourceImgs) {
      if (!imgOpts.some((o) => o.value === host)) {
        imgOpts.push({ value: host, text: "图源 " + host });
      }
    }
    try {
      let cur = this.loadSetting("imageHost");
      if (cur && !imgOpts.some((o) => o.value === cur)) {
        imgOpts.unshift({ value: cur, text: String(cur) });
      }
    } catch (e) {}

    return {
      autoConfig: {
        title: "一键测速线路与图源",
        type: "callback",
        buttonText: "自动测速设置",
        callback: async () => {
          try {
            let msg = await this.autoConfig();
            try { UI.showMessage("漫蛙一键设置完成：" + msg); } catch (e) {}
          } catch (e) {
            try { UI.showMessage("漫蛙一键设置失败：" + e); } catch (x) {}
          }
        },
      },
      line: {
        title: "线路",
        type: "select",
        options: lineOpts,
        default: Manwa.LINES[0],
      },
      customLine: {
        title: "自定义线路域名（优先级最高，留空则用上面选的线路）",
        type: "input",
        default: "",
      },
      imageHost: {
        title: "章节图源",
        type: "select",
        options: imgOpts,
        default: sourceImgs[0],
      },
      customImageHost: {
        title: "自定义图源域名（优先级最高，留空则用上面选的图源）",
        type: "input",
        default: "",
      },
      refreshImageHosts: {
        title: "刷新图源列表",
        type: "callback",
        buttonText: "刷新",
        callback: () => this.refreshImageHostsCallback(),
      },
      imageSource: {
        title: "图片版本参数",
        type: "select",
        options: [
          { value: "", text: "默认" },
          { value: "?v=20220724", text: "图源1（旧参数）" },
          { value: "?v=20220725", text: "图源2（旧参数）" },
          { value: "?v=20220726", text: "图源3（旧参数）" },
        ],
        default: "",
      },
      refreshDomains: {
        title: "刷新域名列表",
        type: "callback",
        buttonText: "刷新",
        callback: () => this.refreshDomainCallback(),
      },
      welfareAuto: {
        title: "打开发现页自动领福利",
        type: "switch",
        default: true,
      },
      welfareNow: {
        title: "手动领福利",
        type: "callback",
        buttonText: "立即领取",
        callback: async () => {
          try { await this.autoWelfare(true); } catch (e) {
            try { UI.showMessage("漫蛙福利领取失败：" + e); } catch (x) {}
          }
        },
      },
      welfareAdLink: {
        title: "福利广告链接（失效时可手动更新）",
        type: "input",
        default: "https://s.zlinkc.com/d.php?z=4833772",
      },
      favoriteSort: {
        title: "收藏排序",
        type: "select",
        options: [
          { value: "0-0", text: "收藏时间（最新在前）" },
          { value: "0-1", text: "收藏时间（最早在前）" },
          { value: "1-0", text: "更新时间（最新在前）" },
          { value: "1-1", text: "更新时间（最早在前）" },
        ],
        default: "1-0",
      },
      ua: {
        type: "input",
        title: "User-Agent",
        default: Manwa.ua,
      },
      enableCache: {
        title: "启用缓存",
        type: "switch",
        default: true,
      },
      cacheDuration: {
        title: "缓存时间 (小时)",
        type: "input",
        default: "1",
      },
      clearCache: {
        title: "清除缓存",
        type: "callback",
        buttonText: "清除",
        callback: () => {
          this.deleteData("cache_timestamps");
          this.deleteData("cache_data");
          this.deleteData("cache_keys");
          UI.showMessage("已清除缓存");
        },
      },
    };
  })()

  // 已保存的域名列表：web-system-rust 会把 JSON 解好返回，Venera 返回字符串，两者都兼容
  savedDomains() {
    let saved = null;
    try { saved = this.loadData("domains"); } catch (e) {}
    if (typeof saved === "string") {
      try { saved = JSON.parse(saved); } catch (e) { saved = null; }
    }
    if (!Array.isArray(saved)) return [];
    return saved
      .map((d) => String(d).replace(/^https?:\/\//i, "").replace(/\/+$/, ""))
      .filter(Boolean);
  }

  // 已保存的图源列表：由「一键测速」/「刷新图源列表」从站点章节页写入
  _savedImageHosts() {
    let saved = null;
    try { saved = this.loadData("img_hosts"); } catch (e) {}
    if (typeof saved === "string") {
      try { saved = JSON.parse(saved); } catch (e) { saved = null; }
    }
    if (!Array.isArray(saved)) return [];
    return saved
      .map((h) => String(h).replace(/^https?:\/\//i, "").replace(/\/+$/, ""))
      .filter(Boolean);
  }

  // 线路以自定义域名 > line 选择 > 旧版 manwa_domain 为准
  get line() {
    let line = "";
    try { line = this.loadSetting("customLine") || ""; } catch (e) {}
    if (!line) {
      try { line = this.loadSetting("line") || ""; } catch (e) {}
    }
    if (!line) {
      try { line = this.loadData(this.#domain_key) || ""; } catch (e) {}
    }
    line = String(line || "").replace(/^https?:\/\//i, "").replace(/\/+$/, "");
    if (line && line !== "manwaue.cc" && /^[\w.-]+$/.test(line)) return line;
    return Manwa.LINES[0];
  }

  // 图片域名：自定义图源 > 图源选择 > 默认
  get imageHostName() {
    let host = "";
    try { host = this.loadSetting("customImageHost") || ""; } catch (e) {}
    if (!host) {
      try { host = this.loadSetting("imageHost") || ""; } catch (e) {}
    }
    host = String(host || "").replace(/^https?:\/\//i, "").replace(/\/+$/, "");
    return host || "newmwtuyuan27.cc";
  }

  get domain() {
    const selected = this.line;
    if (this._lineSettingSnapshot === null) {
      this._lineSettingSnapshot = selected;
    } else if (this._lineSettingSnapshot !== selected) {
      this._lineSettingSnapshot = selected;
      this._base = null;
    }
    return this._base || "https://" + selected;
  }

  _lineSettingSnapshot = null;

  // 供移植过来的 B 版辅助函数使用
  get baseUrl() {
    return this.domain;
  }

  // 登录/收藏请求固定走设置里的线路，避免自动切换线路后丢失登录态
  get _favBase() {
    return "https://" + this.line;
  }

  get ua() {
    try { return this.loadSetting("ua") || Manwa.ua; } catch (e) { return Manwa.ua; }
  }

  buildUrl(path) {
    const p = String(path);
    return this.domain + (p.startsWith("/") ? p : "/" + p);
  }

  get webHeaders() {
    return {
      "User-Agent": this.ua,
      "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
      "Sec-Fetch-Dest": "document",
      "Sec-Fetch-Mode": "navigate",
      "Sec-Fetch-Site": "none",
      "Upgrade-Insecure-Requests": "1",
    };
  }

  ajaxHeaders(referer) {
    return {
      "User-Agent": this.ua,
      "Accept": "application/json, text/javascript, */*; q=0.01",
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
      "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
      "X-Requested-With": "XMLHttpRequest",
      "Origin": this._favBase,
      "Referer": referer || this._favBase + "/",
      "cache-time": "no",
    };
  }

  // --- 缓存（保留原有实现） ---
  async _withCache(key, fetcher) {
    const enableCache = this.loadSetting("enableCache");
    if (!enableCache) {
      return await fetcher();
    }

    const durationHours = parseFloat(this.loadSetting("cacheDuration") || "1");
    const CACHE_DURATION = durationHours * 60 * 60 * 1000;

    const get = (obj, p) =>
      p.split(".").reduce((acc, part) => acc && acc[part], obj);

    const timestamps = this.loadData("cache_timestamps") || {};
    const cachedTimestamp = get(timestamps, key);
    const data = this.loadData("cache_data") || {};
    const cachedData = get(data, key);

    if (cachedTimestamp && cachedData) {
      const isExpired = Date.now() - cachedTimestamp > CACHE_DURATION;
      if (!isExpired) {
        return cachedData;
      }
    }

    try {
      const newData = await fetcher();
      const set = (obj, p, val) => {
        const parts = p.split(".");
        const last = parts.pop();
        let current = obj;
        for (const part of parts) {
          if (!current[part]) current[part] = {};
          current = current[part];
        }
        current[last] = val;
        return obj;
      };

      let allTimestamps = this.loadData("cache_timestamps") || {};
      let allData = this.loadData("cache_data") || {};
      set(allTimestamps, key, Date.now());
      set(allData, key, newData);
      this.saveData("cache_timestamps", allTimestamps);
      this.saveData("cache_data", allData);
      return newData;
    } catch (e) {
      if (cachedData) return cachedData; // 网络失败时回退旧数据
      throw e;
    }
  }

  // --- 网络层：当前线路优先，失败自动切换其它线路 ---
  async fetchHtml(path) {
    const p = String(path).startsWith("/") ? path : "/" + path;
    const order = [this.domain];
    for (const host of Manwa.LINES) {
      const base = "https://" + host;
      if (!order.includes(base)) order.push(base);
    }
    let lastErr = "";
    for (const base of order) {
      try {
        const headers = Object.assign({}, this.webHeaders, {
          Referer: base + "/",
          "cache-time": "no",
        });
        const res = await Network.get(base + p, headers);
        if (!res || res.status !== 200) {
          lastErr = "HTTP " + (res ? res.status : "无响应");
          continue;
        }
        const body = res.body || "";
        if (body.length < 300) {
          lastErr = "空页面";
          continue;
        }
        this._base = base;
        return { base, body };
      } catch (e) {
        lastErr = String(e && e.message ? e.message : e);
      }
    }
    throw new Error("所有线路均无法访问：" + lastErr);
  }

  // JSON 接口也做线路 failover
  async fetchJson(path) {
    const p = String(path).startsWith("/") ? path : "/" + path;
    const order = [this.domain];
    for (const host of Manwa.LINES) {
      const base = "https://" + host;
      if (!order.includes(base)) order.push(base);
    }
    let lastErr = "";
    for (const base of order) {
      try {
        const res = await Network.get(base + p, this.ajaxHeaders(base + "/"));
        if (!res || res.status !== 200) {
          lastErr = "HTTP " + (res ? res.status : "无响应");
          continue;
        }
        const json = JSON.parse(res.body);
        this._base = base;
        return json;
      } catch (e) {
        lastErr = String(e && e.message ? e.message : e);
      }
    }
    throw new Error("所有线路均无法访问：" + lastErr);
  }

  async fetchHtmlOne(path) {
    const base = this._favBase;
    const headers = Object.assign({}, this.webHeaders, {
      Referer: base + "/",
      "cache-time": "no",
    });
    const ck = this.authCookie();
    if (ck) headers["Cookie"] = ck;
    const res = await Network.get(base + path, headers);
    if (!res || res.status !== 200) throw new Error("HTTP " + (res ? res.status : "无响应"));
    return { base, body: res.body || "" };
  }

  async _postFetch(url, headers, body) {
    const fres = await fetch(url, { method: "POST", headers: headers, body: body });
    return { status: fres.status, headers: fres.headers || {}, body: await fres.text() };
  }

  async postForm(path, obj) {
    const base = this._favBase;
    const body = Object.keys(obj || {})
      .map((k) => encodeURIComponent(k) + "=" + encodeURIComponent(obj[k]))
      .join("&");
    const headers = this.ajaxHeaders(base + "/");
    const ck = this.authCookie();
    if (ck) headers["Cookie"] = ck;
    const res = await this._postFetch(base + path, headers, body);
    if (!res) throw new Error("请求无响应");
    try {
      return JSON.parse(res.body);
    } catch (e) {
      throw new Error("响应无法解析: HTTP " + res.status);
    }
  }

  async getJson(path, params) {
    const base = this._favBase;
    const qs = Object.keys(params || {})
      .map((k) => encodeURIComponent(k) + "=" + encodeURIComponent(params[k]))
      .join("&");
    const url = base + path + (qs ? "?" + qs : "");
    const headers = this.ajaxHeaders(base + "/bookshelf");
    const ck = this.authCookie();
    if (ck) headers["Cookie"] = ck;
    const res = await Network.get(url, headers);
    if (!res || res.status !== 200) return null;
    try {
      return JSON.parse(res.body);
    } catch (e) {
      return null;
    }
  }

  extractCookie(headers, name) {
    if (!headers) return "";
    let sc = headers["set-cookie"] || headers["Set-Cookie"] || "";
    if (Array.isArray(sc)) sc = sc.join("; ");
    const m = sc.match(new RegExp(name + "=([^;,\\s]+)", "i"));
    return m ? m[1] : "";
  }

  // 设置存在 data.settings 下（兼容 Venera）
  _saveSetting(key, value) {
    try {
      const st = this.loadData("settings") || {};
      st[key] = value;
      this.saveData("settings", st);
    } catch (e) {}
  }

  // 写设置：web-system-rust 有 saveSetting，必须走它；
  // Venera 没有这个 API，退回写 data.settings。
  async _setSetting(key, value) {
    try {
      if (typeof this.saveSetting === "function") {
        await this.saveSetting(key, value);
        return;
      }
    } catch (e) {}
    this._saveSetting(key, value);
  }

  // 把登录线的 cookie 同步到所有线路
  _syncCookies() {
    let src = "";
    try { src = this.loadData("loginBase") || ""; } catch (e) {}
    if (!src) src = this._favBase;
    let cks = null;
    try { cks = Network.getCookies(src); } catch (e) {}
    if (!cks || !cks.length) return;
    const arr = cks
      .filter((c) => c && c.name && c.value)
      .map((c) => ({ name: c.name, value: c.value }));
    if (!arr.length) return;
    for (const host of Manwa.LINES) {
      try { Network.setCookies("https://" + host, arr); } catch (e) {}
    }
  }

  authCookie() {
    try { this._syncCookies(); } catch (e) {}
    const seen = {};
    const parts = [];
    const domains = [this._favBase, this.domain];
    for (const host of Manwa.LINES) domains.push("https://" + host);
    for (const d of domains) {
      try {
        const cookies = Network.getCookies(d);
        if (cookies && cookies.length) {
          for (const c of cookies) {
            if (c && c.name && c.value && !seen[c.name]) {
              seen[c.name] = 1;
              parts.push(c.name + "=" + c.value);
            }
          }
        }
      } catch (e) {}
    }
    if (parts.length) return parts.join("; ");
    try {
      const s = this.loadData("phpsessid");
      return s ? "PHPSESSID=" + s : "";
    } catch (e) {
      return "";
    }
  }

  // 探测任意 URL。小占位图只能反映连接延迟，必须测真实页面/图片才能代表体验
  _probeUrl(url) {
    const t0 = Date.now();
    return Network.fetchBytes("GET", url, this.webHeaders)
      .then((res) => {
        const ms = Date.now() - t0;
        const raw = res && res.body ? res.body : null;
        const nb = raw
          ? raw.byteLength !== undefined ? raw.byteLength : raw.length || 0
          : 0;
        return res && res.status === 200 && nb > 0
          ? { ok: 1, ms, bytes: nb }
          : { ok: 0, ms, bytes: nb };
      })
      .catch(() => ({ ok: 0, ms: Date.now() - t0, bytes: 0 }));
  }

  _probePath(host, path) {
    const p = String(path).startsWith("/") ? String(path) : "/" + String(path);
    const sep = p.indexOf("?") >= 0 ? "&" : "?";
    return this._probeUrl("https://" + host + p + sep + "t=" + Date.now());
  }

  _probeHost(host) {
    return this._probePath(host, "/static/upload2/11.png");
  }

  // 多张真实图片并发取样，按 100KB 归一化成等效耗时。
  // 单张抽样波动极大（同一图源几分钟内可从 1.8s 变到 12s），不能代表阅读体验。
  async _probeImages(host, paths) {
    if (!paths || !paths.length) return this._probeHost(host);
    const t0 = Date.now();
    const rs = await Promise.all(
      paths.slice(0, 4).map((p) => this._probePath(host, p))
    );
    const ok = rs.filter((x) => x && x.ok && x.bytes > 0);
    const ms = Date.now() - t0;
    if (!ok.length) return { ok: 0, ms, bytes: 0 };
    const bytes = ok.reduce((s, x) => s + x.bytes, 0);
    return { ok: 1, bytes, ms: Math.round((100000 * ms) / Math.max(bytes, 1)) };
  }

  // 章节图片原始 URL -> 各图源共用的相对路径
  _imagePathOf(url) {
    let s = String(url);
    if (s.startsWith("//")) s = "https:" + s;
    s = s.replace(/^https?:\/\/[^\/]+/i, "");
    return s.startsWith("/") ? s : "/" + s;
  }

  // 站点域名列表：三个入口轮流试，避免单点失效后只能退回写死的线路
  async _fetchDomainList() {
    for (const url of [
      "https://fuww.cc/mw666",
      "https://fuwt.cc/mw666",
      "https://fuwbp.cc/mw666",
    ]) {
      try {
        const r = await Network.get(url, this.webHeaders);
        if (!r || r.status !== 200 || !r.body) continue;
        const m = r.body.match(/atob\('([^']+)'\)/);
        if (!m) continue;
        const arr = JSON.parse(Convert.decodeUtf8(Convert.decodeBase64(m[1])));
        if (!Array.isArray(arr) || !arr.length) continue;
        return arr
          .map((u) => String(u).replace(/^https?:\/\//i, "").replace(/\/.*$/, ""))
          .filter(Boolean);
      } catch (e) {}
    }
    return [];
  }

  // 从一条可用线路的真实章节页拿到图源列表和图片样本路径
  async _fetchHostsFromChapter(base) {
    const out = { chapterPath: "", imagePaths: [], imgHosts: [] };
    const h1 = await Network.get(base + "/", this.webHeaders);
    const bid = h1 && h1.body ? (h1.body.match(/\/book\/(\d+)/) || [])[1] : null;
    if (!bid) return out;
    const h2 = await Network.get(base + "/book/" + bid, this.webHeaders);
    const cid = h2 && h2.body ? (h2.body.match(/\/chapter\/(\d+)/) || [])[1] : null;
    if (!cid) return out;
    out.chapterPath = "/chapter/" + cid;
    const h3 = await Network.get(base + out.chapterPath, this.webHeaders);
    const mm = h3 && h3.body ? h3.body.match(/data-img-hosts="([^"]+)"/) : null;
    if (mm) {
      const s = Convert.decodeUtf8(Convert.decodeBase64(mm[1]));
      out.imgHosts = s.split(",").map((x) => x.trim()).filter(Boolean);
    }
    const ims = h3 && h3.body
      ? [...h3.body.matchAll(/data-r-src="([^"]+)"/g)].map((m) => m[1]).slice(0, 4)
      : [];
    out.imagePaths = ims.map((u) => this._imagePathOf(u));
    return out;
  }

  // 一键：抓线路/图源列表并测速，把最快可用的写进设置
  async autoConfig() {
    let lines = await this._fetchDomainList();
    for (const h of this.savedDomains()) lines.push(h);
    lines = lines.concat(Manwa.LINES.slice());
    lines = lines.filter((h, i, a) => a.indexOf(h) === i);

    // 先用小图快速筛出可用线路，借它拿到真实章节页和真实图片路径
    const quick = await Promise.all(
      lines.map(async (h) => ({ host: h, ...(await this._probeHost(h)) }))
    );
    const quickOk = quick.filter((x) => x.ok).sort((a, b) => a.ms - b.ms);
    if (!quickOk.length) throw new Error("所有线路均无法连接");
    const seed = quickOk[0];

    let found = { chapterPath: "", imagePaths: [], imgHosts: [] };
    try {
      found = await this._fetchHostsFromChapter("https://" + seed.host);
    } catch (e) {}
    const { chapterPath } = found;
    let imgHosts = found.imgHosts.slice();
    imgHosts = imgHosts.concat([
      "newmwtuyuan27.cc", "mwfimsvfast40.cc", "newmwtuyuan26.cc", "mwappimgs.cc",
    ]);
    imgHosts = imgHosts.filter((h, i, a) => a.indexOf(h) === i);

    // 线路用真实章节页重测；小图结果只用于筛可用性
    const lineRes = chapterPath
      ? await Promise.all(
          lines.map(async (h) => ({ host: h, ...(await this._probePath(h, chapterPath)) }))
        )
      : quick;
    const okLines = lineRes.filter((x) => x.ok).sort((a, b) => a.ms - b.ms);
    if (!okLines.length) throw new Error("所有线路均无法连接");
    const bestLine = okLines[0];

    // 图源用多张真实图片并发取样，避免单张/占位图误判
    const imgRes = await Promise.all(
      imgHosts.map(async (h) => ({
        host: h,
        ...(found.imagePaths.length
          ? await this._probeImages(h, found.imagePaths)
          : await this._probeHost(h)),
      }))
    );
    const okImgs = imgRes.filter((x) => x.ok).sort((a, b) => a.ms - b.ms);
    const bestImg = okImgs.length ? okImgs[0] : { host: imgHosts[0], ms: 0 };
    // 把站点下发的图源列表存下来，「章节图源」下拉下次就会用这份动态列表
    if (found.imgHosts.length) {
      this.saveData("img_hosts", JSON.stringify(found.imgHosts));
    }

    await this._setSetting("line", bestLine.host);
    await this._setSetting("customLine", "");
    await this._setSetting("imageHost", bestImg.host);
    await this._setSetting("customImageHost", "");
    this.saveData(this.#domain_key, "https://" + bestLine.host);
    this._base = null;

    const extra = okLines.slice(1, 3).map((x) => x.host + "(" + x.ms + "ms)").join("、");
    return (
      "线路 " + bestLine.host + "(" + bestLine.ms + "ms)" +
      (extra ? "，备选 " + extra : "") +
      "；图源 " + bestImg.host + "(" + bestImg.ms + "ms)"
    );
  }

  _imageSourceParam() {
    return String(this.loadSetting("imageSource") || "").replace(/^[?&]/, "");
  }

  applyImageSource(url) {
    const raw = this._imageSourceParam();
    const hashIdx = String(url).indexOf("#");
    const hash = hashIdx >= 0 ? String(url).slice(hashIdx) : "";
    let main = hashIdx >= 0 ? String(url).slice(0, hashIdx) : String(url);
    const qIdx = main.indexOf("?");
    let path = qIdx >= 0 ? main.slice(0, qIdx) : main;
    let query = qIdx >= 0 ? main.slice(qIdx + 1) : "";
    const pairs = query
      .split("&")
      .map((x) => x.trim())
      .filter(Boolean)
      .filter((x) => x.split("=")[0] !== "v");
    if (raw) pairs.push(raw);
    return path + (pairs.length ? "?" + pairs.join("&") : "") + hash;
  }

  // /static/upload/ 与 /static/upload2/ 的图片都换到可用图床域名
  fixImageUrl(url) {
    if (!url) return url;
    let s = String(url);
    if (s.startsWith("//")) s = "https:" + s;
    const host = this.imageHostName;
    if (s.startsWith("/")) return "https://" + host + s;
    if (/\/static\/upload\d*\//i.test(s)) {
      return s.replace(/^https?:\/\/[^\/]+/i, "https://" + host);
    }
    return s;
  }

  // 相对路径封面补全：优先当前图源，其次当前线路
  resolveCover(url) {
    if (!url) return "";
    const s = String(url);
    if (/^https?:\/\//i.test(s) || s.startsWith("//")) return this.fixImageUrl(s);
    return "https://" + this.imageHostName + (s.startsWith("/") ? s : "/" + s);
  }

  // 章节图 AES-128-CBC，key=iv。
  // 注意：web-system-rust 的 Convert.decryptAesCbc 是异步的（返回 Promise），
  // 旧版按同步写会把 Promise 当成字节数组，导致所有加密图解密失败。
  async decryptImage(bytes) {
    try {
      const raw = new Uint8Array(bytes);
      if (!raw.length || raw.length % 16 !== 0) return bytes; // 密文必是 16 的倍数
      const keyBytes = Convert.encodeUtf8("my2ecret782ecret");
      const dec = await Convert.decryptAesCbc(bytes, keyBytes, keyBytes);
      const plain = new Uint8Array(dec);
      const isImg = (b) =>
        (b[0] === 0xff && b[1] === 0xd8) ||
        (b[0] === 0x89 && b[1] === 0x50) ||
        (b[0] === 0x52 && b[1] === 0x49) ||
        (b[0] === 0x47 && b[1] === 0x49) ||
        (b[0] === 0x42 && b[1] === 0x4d);
      if (isImg(plain)) return dec;
      // 部分服务端带 PKCS#7 padding，去掉后再试
      if (plain.length >= 1 && plain.length % 16 === 0) {
        const pad = plain[plain.length - 1];
        if (pad >= 1 && pad <= 16 && pad <= plain.length) {
          let valid = true;
          for (let i = plain.length - pad; i < plain.length; i++) {
            if (plain[i] !== pad) { valid = false; break; }
          }
          if (valid) {
            const trimmed = plain.slice(0, plain.length - pad);
            if (isImg(trimmed)) return trimmed.buffer;
          }
        }
      }
      return bytes; // 明文图或未加密，原样返回
    } catch (e) {
      return bytes;
    }
  }

  // 福利中心：签到 + 广告任务 + 领奖，完成后回读页面核对
  async autoWelfare(showStatus) {
    const ck = this.authCookie();
    if (!ck) {
      if (showStatus) { try { UI.showMessage("漫蛙福利：请先登录账号"); } catch (e) {} }
      return "未登录";
    }
    const base = this.baseUrl;
    const h = {
      "User-Agent": this.ua,
      "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
      "Cookie": ck,
      "Referer": base + "/users/welfare",
      "X-Requested-With": "XMLHttpRequest",
      "cache-time": "no",
    };
    const readState = (body) => {
      const m = body.match(/ad-item-content-item-number[^>]*>\s*(\d+)\s*\/\s*5/);
      return {
        adCount: m ? parseInt(m[1], 10) : 0,
        claimed: /ad-bonus[^>]*value="已领取"/.test(body),
        signed: /已签到/.test(body),
      };
    };

    let res1;
    try {
      res1 = await Network.get(base + "/users/welfare", h);
    } catch (e) {}
    if (!res1 || res1.status !== 200) {
      const msg = "签到失败，广告奖励领取失败（打开福利页失败）";
      if (showStatus) { try { UI.showMessage("漫蛙福利：" + msg); } catch (e) {} }
      return msg;
    }
    const body1 = res1.body || "";
    const r1 = readState(body1);

    // 广告链接优先从福利页读取，读不到再用设置里的值（旧链接失效时可手动改）
    let adLink = "";
    try {
      const m =
        body1.match(/ad-item[\s\S]{0,800}?href="(https?:\/\/[^"]+)"/) ||
        body1.match(/href="(https?:\/\/[^"]+)"[^>]*class="[^"]*ad/i);
      if (m) adLink = m[1];
    } catch (e) {}
    if (!adLink) {
      try { adLink = this.loadSetting("welfareAdLink") || ""; } catch (e) {}
    }
    if (!adLink) adLink = "https://s.zlinkc.com/d.php?z=4833772";

    if (r1.adCount < 5) {
      const link = encodeURIComponent(adLink);
      for (let i = r1.adCount; i < 5; i++) {
        try {
          await Network.get(
            base + "/ad_click?task=1&group=ad_wawaweise&link=" + link,
            h
          );
        } catch (e) {}
      }
    }
    if (!r1.claimed) {
      try {
        const h2 = Object.assign({}, h, {
          "Content-Type": "application/x-www-form-urlencoded",
        });
        await this._postFetch(base + "/users/welfare", h2, "action=ad_bonus");
      } catch (e) {}
    }

    let res2;
    try { res2 = await Network.get(base + "/users/welfare", h); } catch (e) {}
    const r2 = res2 && res2.status === 200 ? readState(res2.body || "") : r1;
    const msg =
      (r2.signed ? "已签到" : "签到失败") + "，" +
      (r2.adCount >= 5 && r2.claimed
        ? "广告奖励已领取(" + r2.adCount + "/5)"
        : "广告奖励领取失败");
    if (showStatus) { try { UI.showMessage("漫蛙福利：" + msg); } catch (e) {} }
    return msg;
  }

  async refreshDomainCallback() {
    const domains = await this._fetchDomainList();
    if (!domains.length) throw new Error("未找到可用域名，请手动填写自定义线路域名");
    this.saveData("domains", JSON.stringify(domains));

    // 刷新后立刻让用户挑一个，避免「刷新了但设置里没变化」
    let idx = domains.indexOf(this.line);
    if (idx < 0) idx = 0;
    const picked = await UI.showSelectDialog("选择一个可用域名", domains, idx);
    if (picked == null) return "域名列表已刷新（未切换）";
    const host = String(domains[picked]).replace(/^https?:\/\//i, "").replace(/\/+$/, "");
    await this._setSetting("line", host);
    await this._setSetting("customLine", "");
    this.saveData(this.#domain_key, "https://" + host);
    this._base = null;
    return "已切换线路至 " + host;
  }

  // 从站点章节页抓取当前图源列表；保存后「章节图源」下拉改用这份动态列表
  async refreshImageHostsCallback() {
    let lines = await this._fetchDomainList();
    for (const h of this.savedDomains()) lines.push(h);
    lines = lines.concat(Manwa.LINES.slice());
    lines = lines.filter((h, i, a) => a.indexOf(h) === i);
    const quick = await Promise.all(
      lines.map(async (h) => ({ host: h, ...(await this._probeHost(h)) }))
    );
    const ok = quick.filter((x) => x.ok).sort((a, b) => a.ms - b.ms);
    if (!ok.length) throw new Error("所有线路均无法连接");
    const found = await this._fetchHostsFromChapter("https://" + ok[0].host);
    if (!found.imgHosts.length) throw new Error("未能从站点获取图源列表");
    this.saveData("img_hosts", JSON.stringify(found.imgHosts));
    return "图源列表已刷新：" + found.imgHosts.join("、") + "（重新进入设置可见）";
  }

  async init() {
    // WebView 登录页跟随当前线路
    try {
      if (this.account && this.account.loginWithWebview) {
        this.account.loginWithWebview.url = "https://" + this.line + "/login.html";
      }
    } catch (e) {}
  }

  parseComic(element) {
    if (!element || !element.attributes) return null;
    const img = element.querySelector("img");
    const title =
      element.attributes["title"] ||
      (img && img.attributes ? img.attributes["alt"] : "") ||
      "";
    const url = element.attributes["href"] || "";
    const id = url.split("/").pop() || "";
    const cover = this.resolveCover(
      (img && img.attributes
        ? img.attributes["data-original"] || img.attributes["src"]
        : "") || ""
    );
    const subTitle =
      element.querySelector("p.manga-list-2-title")?.text ||
      element.querySelector("p.book-list-info-title")?.text ||
      "";
    return { id, title, cover, subTitle };
  }

  parseCover(e) {
    const a = e.querySelector("a");
    const img = e.querySelector("img");
    if (!a || !a.attributes) return null;
    const href = a.attributes["href"] || "";
    const id = href ? href.split("/").pop() : "";
    if (!id) return null;
    let title = a.attributes["title"] || "";
    if (!title) {
      try { title = (a.text || "").trim(); } catch (err) {}
    }
    let cover = "";
    if (img && img.attributes) {
      // 首页封面懒加载：真实地址在 data-home-src，src 是占位图
      cover = img.attributes["data-home-src"] || "";
      if (!cover) {
        const s = img.attributes["src"] || "";
        if (s && s.indexOf("imagecover") < 0) cover = s;
      }
      if (!cover) cover = img.attributes["data-src"] || img.attributes["data-original"] || "";
      if (cover && cover.indexOf("imagecover") >= 0) cover = "";
    }
    return { id, title, cover: this.resolveCover(cover) };
  }

  parseList(body) {
    const doc = new HtmlDocument(body);
    const comics = [];
    const seen = {};
    for (const e of doc.querySelectorAll(".manga-list-2-cover")) {
      const c = this.parseCover(e);
      if (c && !seen[c.id]) {
        seen[c.id] = 1;
        comics.push(new Comic({ id: c.id, title: c.title, cover: c.cover }));
      }
    }
    doc.dispose();
    return comics;
  }

  parseSearchList(body) {
    const doc = new HtmlDocument(body);
    const comics = [];
    const seen = {};
    for (const e of doc.querySelectorAll(".book-list-cover")) {
      const a = e.querySelector("a");
      const img = e.querySelector("img");
      if (!a || !a.attributes) continue;
      const href = a.attributes["href"] || "";
      const id = href ? href.split("/").pop() : "";
      if (!id) continue;
      let title = a.attributes["title"] || "";
      if (!title) {
        try { title = (a.text || "").trim(); } catch (err) {}
      }
      let cover = "";
      if (img && img.attributes) {
        cover = img.attributes["data-original"] || img.attributes["src"] || "";
      }
      if (title && !seen[id]) {
        seen[id] = 1;
        comics.push(new Comic({ id, title, cover: this.resolveCover(cover) }));
      }
    }
    doc.dispose();
    return comics;
  }

  search = {
    load: async (keyword, options, page) => {
      const p = page && page > 0 ? page : 1;
      const sort = String((options && options[0]) || "0").split("-")[0] || "0";
      // 原实现读了排序选项却没拼进 URL；非默认排序才附加参数
      const sortQuery = sort && sort !== "0" ? "&sort=" + encodeURIComponent(sort) : "";
      const r = await this.fetchHtml(
        `/search?keyword=${encodeURIComponent(keyword)}&page=${p}${sortQuery}`
      );
      const comics = this.parseSearchList(r.body);
      const hasNext =
        comics.length > 0 &&
        (r.body.indexOf("下一页") >= 0 || r.body.indexOf("pagination2") >= 0);
      return { comics, maxPage: hasNext ? p + 1 : p };
    },
    optionList: [
      {
        type: "select",
        options: ["0-time", "1-popular"],
        label: "sort",
        default: null,
      },
    ],
    enableTagsSuggestions: false,
  };

  explore = [
    {
      title: "漫蛙",
      type: "multiPartPage",
      load: async () => {
        const parts = [];
        // 打开发现页时自动领福利（可在设置里关闭）
        // 不 await：领福利最多要 7 次串行请求，别让它堵住发现页加载
        try {
          if (this.loadSetting("welfareAuto")) {
            const p = this.autoWelfare(false);
            if (p && typeof p.catch === "function") p.catch((e) => {});
          }
        } catch (e) {}

        // 推荐位（沿用原源的排行榜推荐）
        try {
          const r = await this.fetchHtml("/rank");
          const doc = new HtmlDocument(r.body);
          const comics = (doc.querySelectorAll("#rankList_2 > a") || [])
            .map((e) => this.parseComic(e))
            .filter(Boolean);
          if (comics.length) parts.push({ title: "推荐", comics });
          doc.dispose();
        } catch (e) {}

        // 首页分区（来自 PR358）
        try {
          const r = await this.fetchHtml("/");
          const body = r.body || "";
          const sections = body.split(/<ul class="manga-list-2[^"]*"/);
          for (let i = 1; i < sections.length; i++) {
            const before = sections[i - 1];
            const tm = [...before.matchAll(/<div class="manga-list-title[^"]*">\s*([^<]+?)\s*<a/g)];
            const title = tm.length ? tm[tm.length - 1][1].trim() : "分区" + i;
            if (parts.some((p) => p.title === title)) continue;
            const ulHtml = '<ul class="manga-list-2"' + sections[i].split("</ul>")[0] + "</ul>";
            const doc = new HtmlDocument(ulHtml);
            const comics = [];
            for (const card of doc.querySelectorAll(".manga-list-2-cover")) {
              const c = this.parseCover(card);
              if (c) comics.push(new Comic({ id: c.id, title: c.title, cover: c.cover }));
            }
            doc.dispose();
            if (comics.length) parts.push({ title, comics });
          }
        } catch (e) {}

        if (!parts.length) throw new Error("无法加载推荐内容");
        return parts;
      },
    },
  ];

  comic = {
    loadInfo: async (id) => {
      const cacheKey = `comic.${id}.info.${this.imageHostName}`;
      return this._withCache(cacheKey, async () => {
        const r = await this.fetchHtml(`/book/${id}`);
        const doc = new HtmlDocument(r.body);
        const txt = (el) => (el && el.text ? String(el.text).trim() : "");

        const title = txt(doc.querySelector(".detail-main-info-title"));
        const cimg = doc.querySelector("div.detail-main-cover > img");
        const cover = this.resolveCover(
          cimg && cimg.attributes
            ? cimg.attributes["data-original"] || cimg.attributes["src"] || ""
            : ""
        );

        const vals =
          doc.querySelectorAll("p.detail-main-info-author > span.detail-main-info-value") || [];
        const valText = (i) => (vals[i] ? txt(vals[i]) : "");
        let authorTexts = vals[1]
          ? (vals[1].querySelectorAll("a") || []).map(txt).filter(Boolean)
          : [];
        if (!authorTexts.length && valText(1)) {
          authorTexts = [valText(1).replace(/^作者[：:]\s*/, "")];
        }
        let statusText = valText(2) || "未知";
        const subtitle = valText(3);
        // 兼容新版详情页结构
        if (!authorTexts.length || statusText === "未知") {
          for (const e of doc.querySelectorAll(".detail-main-info-author")) {
            const t = txt(e);
            if (!authorTexts.length && t.indexOf("作者") >= 0) {
              authorTexts = [
                t.replace(/^作者[：:]\s*/, "").replace(/\s+/g, " ").trim(),
              ];
            }
            if (statusText === "未知" && t.indexOf("更新状态") >= 0) {
              statusText = t.replace(/^更新状态[：:]\s*/, "").trim();
            }
          }
        }

        const tags = (doc.querySelectorAll("div.detail-main-info-class > a.info-tag") || [])
          .map(txt)
          .filter(Boolean);
        const description =
          txt(doc.querySelector("#detail > p.detail-desc")) ||
          txt(doc.querySelector(".detail-desc"));

        let updateTime = txt(doc.querySelector(".detail-list-title-3"))
          .replace("更新", "")
          .trim();
        if (!updateTime) {
          for (const ue of doc.querySelectorAll(".buy-manga-author")) {
            const m = txt(ue).match(/\d{4}-\d{1,2}-\d{1,2}/);
            if (m && m[0] > updateTime) updateTime = m[0];
          }
        }

        const chapters = new Map();
        for (const a of doc.querySelectorAll("ul#detail-list-select > li > a") || []) {
          const href = a.attributes ? a.attributes["href"] || "" : "";
          const name = txt(a);
          const epId = href.split("/").pop();
          if (epId && name) chapters.set(epId, name);
        }
        if (!chapters.size) {
          for (const a of doc.querySelectorAll("a")) {
            const href = a.attributes ? a.attributes["href"] || "" : "";
            if (href.indexOf("/chapter/") < 0) continue;
            const epId = href.split("/").pop();
            const name = txt(a);
            if (epId && name) chapters.set(epId, name);
          }
        }

        const cd = new ComicDetails({
          title,
          cover,
          subtitle: subtitle ? `最新章节: ${subtitle}` : "",
          description,
          tags: { 作者: authorTexts, 状态: [statusText], 标签: tags },
          chapters,
          updateTime: updateTime || undefined,
        });
        doc.dispose();
        return cd;
      });
    },

    loadThumbnails: async () => ({ thumbnails: [], next: null }),

    // 长章节按每页 100 张拆分，取完所有页；图片列表复用缓存开关
    loadEp: async (comicId, epId) => {
      if (!epId) throw new Error("章节 id 无效");
      const cacheKey = `comic.${comicId}.ep.${epId}.images.${this.line}.${this.imageHostName}.${this._imageSourceParam()}`;
      return this._withCache(cacheKey, async () => {
        const imageSourceParam = this.loadSetting("imageSource") || "";
        const fetchPage = async (page) => {
          const query = [];
          if (page > 1) query.push(`page=${page}`);
          const extra = String(imageSourceParam).replace(/^[?&]/, "");
          if (extra) query.push(extra);
          const path = `/chapter/${epId}${query.length ? "?" + query.join("&") : ""}`;
          const r = await this.fetchHtml(path);
          const doc = new HtmlDocument(r.body);
          let images = (doc.querySelectorAll("#cp_img > div.img-content > img[data-r-src]") || [])
            .map((e) => (e.attributes ? e.attributes["data-r-src"] : ""))
            .filter(Boolean);
          if (!images.length) {
            images = (doc.querySelectorAll("img.content-img") || [])
              .map((e) =>
                e.attributes
                  ? e.attributes["data-r-src"] || e.attributes["data-original"] || ""
                  : ""
              )
              .filter(Boolean);
          }
          images = images
            .filter((s) => s.indexOf("imagecover") < 0)
            .map((s) => this.fixImageUrl(s));
          const pageInfo = doc.querySelector(".chapter-page-nav .page-info");
          const totalMatch = (pageInfo?.text || "").match(/\d+\s*\/\s*(\d+)/);
          doc.dispose();
          return {
            images,
            totalPages: totalMatch ? parseInt(totalMatch[1], 10) : 1,
          };
        };

        const first = await fetchPage(1);
        if (first.totalPages <= 1) return { images: first.images };
        // 剩余页并行拉取：串行时 N 页会叠加 N 次线路往返
        const rest = await Promise.all(
          Array.from({ length: first.totalPages - 1 }, (_, i) => fetchPage(i + 2))
        );
        const images = [...first.images];
        for (const p of rest) images.push(...p.images);
        return { images };
      });
    },

    onImageLoad: (url, comicId, epId) => ({
      url: this.applyImageSource(this.fixImageUrl(url)),
      headers: {
        Referer: this.domain + "/",
        "User-Agent": this.ua,
        "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
        // 章节图片内容固定，交给运行时缓存，重读不再反复下载
      },
      // 解密失败或图片本身未加密时原样返回，兼容所有图源
      onResponse: (bytes) => this.decryptImage(bytes),
    }),

    onThumbnailLoad: (url) => ({
      headers: {
        Referer: this.domain + "/",
        "User-Agent": this.ua,
        "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
        // 章节图片内容固定，交给运行时缓存，重读不再反复下载
      },
    }),

    onClickTag: (namespace, tag) => ({ action: "search", keyword: tag }),

    enableTagsTranslate: false,
  };

  category = {
    title: "漫蛙分类",
    parts: [
      {
        name: "更新表",
        type: "fixed",
        categories: ["周一", "周二", "周三", "周四", "周五", "周六", "周日"],
        categoryParams: ["w:1", "w:2", "w:3", "w:4", "w:5", "w:6", "w:7"],
        itemType: "category",
      },
      {
        name: "向",
        type: "fixed",
        categories: ["全部", "一般向", "BL向", "禁漫", "TL向", "GL向"],
        categoryParams: ["g:-1", "g:2", "g:0", "g:1", "g:3", "g:4"],
        itemType: "category",
      },
      {
        name: "地区",
        type: "fixed",
        categories: ["全部", "韩国", "日漫", "国漫", "台漫", "其他", "未分类"],
        categoryParams: ["a:", "a:2", "a:3", "a:4", "a:5", "a:6", "a:1"],
        itemType: "category",
      },
      {
        name: "状态",
        type: "fixed",
        categories: ["全部", "连载中", "完结"],
        categoryParams: ["e:", "e:2", "e:1"],
        itemType: "category",
      },
      {
        name: "版本",
        type: "fixed",
        categories: ["全部", "高清清水版", "未删减完整版"],
        categoryParams: ["f:", "f:1", "f:2"],
        itemType: "category",
      },
      {
        name: "排序",
        type: "fixed",
        categories: ["最新", "最旧", "收藏", "新漫"],
        categoryParams: ["s:-1", "s:0", "s:1", "s:2"],
        itemType: "category",
      },
      {
        name: "标签",
        type: "fixed",
        categories: [
          "中文",
          "巨乳",
          "中出",
          "口交",
          "19R",
          "透视",
          "全彩",
          "日漫",
          "群交",
          "校服",
          "日文",
          "女性向",
          "乳交",
          "韩漫",
          "肛交",
          "熟女",
          "马尾",
          "强暴",
          "3D",
          "调教",
          "C100",
          "泳装",
          "校园",
          "萝莉",
          "乱伦",
          "C101",
          "完整版",
          "黑肉",
          "纯爱",
          "人妻",
          "束缚",
          "项圈",
          "NTR",
          "眼镜",
          "出轨",
          "职场",
          "催眠",
          "露出",
          "手套",
          "年下",
          "怀孕",
          "处女",
          "乳汁",
          "扶他",
          "恋爱",
          "内衣",
          "手淫",
          "百合",
          "巨尻",
          "多毛",
          "会员专区",
          "年龄差",
          "野炮",
          "都市",
          "触手",
          "女仆",
          "遮眼",
          "腹黑攻",
          "后宫",
          "青梅竹马",
          "魔法/奇幻",
          "贫乳",
          "穿刺",
          "辣妹",
          "滑稽搞笑",
          "三角关系",
          "拍摄",
          "傲娇受",
          "出汗",
          "高颜值",
          "超乳",
          "足交",
          "妖精",
          "执著攻",
          "热血",
          "办公室恋情",
          "CG",
          "非H",
          "同居",
          "自慰",
          "OL",
          "穿越",
          "兽耳",
          "忠犬攻",
          "原神",
          "援交",
          "甜文",
          "剧情",
          "ABO",
          "15R",
          "抖S",
          "古风",
          "重逢",
          "搞笑",
          "和服",
          "师生",
          "少女",
          "性感",
          "放尿",
          "教师",
          "药物",
          "丰满",
          "猎奇",
          "玄幻",
          "剧情向",
          "无码",
          "3P/多P",
          "偶像",
          "日常",
          "女装",
          "猫女",
          "短裤",
          "单恋",
          "黑道",
          "本子",
          "旧情复燃",
          "堕落",
          "诱受‧袭受",
          "溺爱",
          "奇幻",
          "睡奸",
          "美人受",
          "人外",
          "色气受",
          "冒险",
          "同人",
          "童贞",
          "反差",
          "掰弯",
          "颜射",
          "潮吹",
          "体型差",
          "手交",
          "C99",
          "过膝袜",
          "虐心",
          "兽人",
          "乳贴",
          "出产",
          "虐杀",
          "拘束",
          "玩具",
          "上司·部下",
          "勾引",
          "小说改编",
          "制服",
          "修女",
          "SM/BDSM",
          "国漫",
          "狐娘",
          "吸奶",
          "重生",
          "一见钟情",
          "完结",
          "宅系",
          "爱情",
          "治愈",
          "台版",
          "兽娘",
          "幻想",
          "美人攻",
          "巨屌",
          "强攻",
          "壮受",
          "奴隶",
          "可爱受",
          "大女主",
          "大叔",
          "凌辱",
          "其他",
          "转化",
          "诱受·袭受",
          "魔幻",
          "兽交",
          "排泄",
          "重口",
          "巨根",
          "虐待",
          "非现代",
          "母子",
          "大尺度",
          "豪门",
          "连载中",
          "戏剧",
          "巫女",
          "黑皮",
          "前辈·后辈",
          "醉酒",
          "初体验",
          "性转",
          "禁断·背德",
          "筋肉",
          "短篇合集",
          "动作",
          "护士",
          "生活",
          "主仆关系",
          "初恋",
          "画册",
          "惊悚/悬疑",
          "一夜情",
          "眼罩",
          "肌肉",
          "围裙",
          "娱乐圈",
          "无口",
          "抹油",
          "年下男子",
          "伪娘",
          "同级生",
          "温柔攻",
          "花嫁",
          "附身",
          "固执受",
          "强受",
          "母亲",
          "复仇",
          "皮物",
          "魅魔",
          "旗袍",
          "夹腿",
          "鬼族",
          "男公关",
          "窒息",
          "邻居",
          "逆袭",
          "总裁",
          "痴汉",
          "悬疑",
          "异世界",
          "淫纹",
          "硬派攻",
          "肉食系",
          "监禁",
          "正妹",
          "轻熟女",
          "科幻",
          "酷刑",
          "变态",
          "双马尾",
          "连载",
          "傲娇",
          "人妖",
          "深情攻",
          "阿黑颜",
          "职业女性",
          "病娇",
          "医生",
          "忠犬受",
          "吸血鬼",
          "男孕",
          "无修正",
          "张口",
          "少男",
          "浪漫",
          "C97",
          "上班族",
          "灌肠",
          "多CP",
          "动图",
          "宫廷",
          "COSPLAY",
          "青春",
          "放屁",
          "正太",
          "女王受",
          "契约关系",
          "内射",
          "排尿",
          "饮精",
          "警察",
          "美漫",
          "寡妇",
          "唯美",
          "短篇集",
          "台漫",
          "战斗",
          "王族·贵族",
          "伦理",
          "疯批攻",
          "股交",
          "王子",
          "青年漫",
          "傲娇攻",
          "出版",
          "灵异",
          "抖M",
          "恶魔",
          "暴力",
          "傲慢攻",
          "壁尻",
          "单行本",
          "女警",
          "双向暗恋",
          "病娇攻",
          "丸吞",
          "恐怖",
          "系统",
          "女巫",
          "犬娘",
          "新娘",
          "幽灵",
          "强奸",
          "女性支配",
          "骨科/伪骨科",
          "肉欲",
          "武侠",
          "重口味",
          "淫荡",
          "异种族",
          "产卵",
          "见本",
          "妈妈",
          "天然受",
          "雀斑",
          "淫乱",
          "腹黑",
          "连裤袜",
          "换身",
          "浴衣",
          "相亲·联谊",
          "寄生",
          "改编",
          "C96",
          "少年",
          "爆笑",
          "拳交",
          "欲望",
          "侄女",
          "强制",
          "御姐",
          "天然系",
          "忠犬",
          "失忆",
          "痴女",
          "异能",
          "健气受",
          "淫荡受",
          "FF39",
          "NP",
          "惊悚",
          "天使",
          "办公室",
          "微码",
          "C95",
          "寡默攻",
          "野外",
          "瘙痒",
          "YAOI",
          "纯情少女",
          "恋爱生活",
          "条漫",
          "和风",
          "霸总",
          "格斗",
          "耽美",
          "喝尿",
          "双子",
          "修真",
          "架空",
          "后悔攻",
          "年上男子",
          "性玩具",
          "C94",
          "鼻钩",
          "生子",
          "呆萌受",
          "怪物女孩",
          "微虐",
          "菁英",
          "萌系",
          "轮奸",
          "育儿",
          "长条",
          "心机攻",
          "女学生",
          "大小姐",
          "执事",
          "黑白",
          "火影",
          "恋尸",
          "绿帽",
          "富二代",
          "热血机战",
          "魔法奇幻",
          "美食",
          "直男受",
          "逆后宫",
          "丝袜",
          "霸道攻",
          "有夫之妇",
          "真人",
          "偷情",
          "推理",
          "纯情受",
          "电击",
          "扶她",
          "科幻未来",
          "女大学生",
          "舔阴",
          "追妻火葬场",
          "知音漫客",
          "昆虫",
          "冰释前嫌",
          "漫画家·作家",
          "C92",
          "哭包攻",
          "推理悬疑",
          "小说",
          "禁漫汉化组",
          "诱惑",
          "召唤",
          "励志",
          "架空历史",
          "纯情攻",
          "超能力",
          "连续高潮",
          "财阀",
          "兄妹",
          "异国之恋",
          "橘味",
          "跟踪狂",
          "不伦",
          "长篇",
          "丧尸",
          "SM",
          "多攻",
          "体育竞技",
          "情趣用品",
          "军服",
          "舔足",
          "纯真受",
          "天然攻",
          "互攻",
          "兔女郎",
          "王公贵族",
          "创伤受",
          "家教",
          "毛绒绒",
          "鬼怪",
          "接吻",
          "性爱",
          "恐怖惊悚",
          "假期性爱系列",
          "暗恋",
          "怯懦攻",
          "PIXIV",
          "脑洞",
          "JK",
          "绝伦攻",
          "办公女郎",
          "古装",
          "粪便",
          "媚药",
          "狼女",
          "洗脑",
          "FOCUS",
          "血腥",
          "枷刑",
          "契约",
          "新作",
          "执着攻",
          "捆绑",
          "石化",
          "大乳晕",
          "马娘",
          "C93",
          "偏执攻",
          "虐文",
          "动画化",
          "C86",
          "耽美人生",
          "鞭打",
          "黑人",
          "魔法",
          "高甜",
          "强迫",
          "C90",
          "装逼",
          "渣攻",
          "C91",
          "敌对关系",
          "转生",
          "春药",
          "吊带袜",
          "伤疤",
          "鬼畜",
          "不良",
          "平凡受",
          "不良少年",
          "女高中生",
          "踩踏",
          "轻浮受",
          "浪漫爱情",
          "C88",
          "游戏",
          "战争",
          "炮友",
          "婊子受",
          "妄想系",
          "性勒索",
          "道具",
          "淫乱受",
          "扩张",
          "可爱攻",
          "不伦/劈腿",
          "女扮男装",
          "3P",
          "特殊职业",
          "精灵",
          "运动",
          "彩虹",
          "好友",
          "日生佑稀",
          "高潮",
          "女大生",
          "长腿",
          "姐妹",
          "模特儿",
          "狂攻系列",
          "恶役千金",
          "成人",
          "直男攻",
          "禁断",
          "AV男优",
          "修仙",
          "S",
          "软萌受",
          "占有欲",
          "女神",
          "本崎月子",
          "极力推荐",
          "风俗",
          "神鬼",
          "上司",
          "兄弟情",
          "虫洞",
          "强制爱",
          "老师",
          "假小子",
          "按摩",
          "姐弟",
          "面瘫攻",
          "FF40",
          "妹妹",
          "外国人",
          "连体衣",
          "宫斗",
          "自卑受",
          "硬派受",
          "惊奇",
          "淫魔",
          "竞技",
          "C89",
          "腹黑受",
          "黑丝",
          "源一実",
          "近亲",
          "异种奸",
          "蛇女",
          "漫客栈",
          "女恶魔",
          "兄弟丼",
          "背叛",
          "上流社会",
          "非人",
          "鬼畜攻",
          "C87",
          "母狗",
          "性欲",
          "紧缚",
          "教授",
          "兄弟",
          "双胞胎",
          "英文",
          "养成",
          "年上",
          "木马",
          "秘书",
          "淫魔·魅魔",
          "绷带",
          "姫屋",
          "RYONA",
          "历史",
          "通奸",
          "发交",
          "漫画",
          "婊子",
          "帅气女",
          "魔法少女",
          "哭包受",
          "团藤さや",
          "堕胎",
          "疗愈",
          "律师",
          "姐姐",
          "单纯受",
          "鲨鱼",
          "性奴",
          "年下攻",
          "山本ともみつ",
          "口交脸",
          "圈养",
          "格差",
          "下克上",
          "山口ねね",
          "C78",
          "报仇",
          "父女",
          "CG杂图",
          "连裤丝袜",
          "AI作画",
          "深喉",
          "短篇",
          "生肉",
          "伪娘哲学",
          "情趣内衣",
          "肛内中出",
          "19r",
          "偶像梦幻祭",
          "妹妹系",
          "无H内容",
          "短发",
          "萌",
          "女高中生(JK)",
          "运动服",
          "学校泳装 / 死库水",
          "晒黑/日烧",
          "百合花园",
          "禁书目录",
          "C108",
          "扶他乐园",
          "project sekai",
          "汗水",
          "东方",
          "C104",
          "东方: 妖梦",
          "湿身",
          "蔚蓝档案",
          "骑乘",
          "无职转生",
          "阿嘿颜",
          "非人类",
          "女王",
          "乳头刺激",
          "横切面",
          "蹦坏脸",
          "幼驯染",
          "野外 / 露出",
          "阿姨",
          "姐姐系",
          "15r",
          "小说漫改",
          "异世界穿越",
          "社畜",
          "BL",
          "TL",
          "男不洁",
          "三角恋情",
          "友情",
          "罗曼史",
          "喜剧",
          "幽默搞笑",
          "直播",
          "奇幻冒险",
          "已婚",
          "大乳头",
          "AI绘图",
          "乳牛装",
          "机翻",
          "学生",
          "口爆",
          "浴室",
        ],
        categoryParams: [
          "t:中文",
          "t:巨乳",
          "t:中出",
          "t:口交",
          "t:19R",
          "t:透视",
          "t:全彩",
          "t:日漫",
          "t:群交",
          "t:校服",
          "t:日文",
          "t:女性向",
          "t:乳交",
          "t:韩漫",
          "t:肛交",
          "t:熟女",
          "t:马尾",
          "t:强暴",
          "t:3D",
          "t:调教",
          "t:C100",
          "t:泳装",
          "t:校园",
          "t:萝莉",
          "t:乱伦",
          "t:C101",
          "t:完整版",
          "t:黑肉",
          "t:纯爱",
          "t:人妻",
          "t:束缚",
          "t:项圈",
          "t:NTR",
          "t:眼镜",
          "t:出轨",
          "t:职场",
          "t:催眠",
          "t:露出",
          "t:手套",
          "t:年下",
          "t:怀孕",
          "t:处女",
          "t:乳汁",
          "t:扶他",
          "t:恋爱",
          "t:内衣",
          "t:手淫",
          "t:百合",
          "t:巨尻",
          "t:多毛",
          "t:会员专区",
          "t:年龄差",
          "t:野炮",
          "t:都市",
          "t:触手",
          "t:女仆",
          "t:遮眼",
          "t:腹黑攻",
          "t:后宫",
          "t:青梅竹马",
          "t:魔法/奇幻",
          "t:贫乳",
          "t:穿刺",
          "t:辣妹",
          "t:滑稽搞笑",
          "t:三角关系",
          "t:拍摄",
          "t:傲娇受",
          "t:出汗",
          "t:高颜值",
          "t:超乳",
          "t:足交",
          "t:妖精",
          "t:执著攻",
          "t:热血",
          "t:办公室恋情",
          "t:CG",
          "t:非H",
          "t:同居",
          "t:自慰",
          "t:OL",
          "t:穿越",
          "t:兽耳",
          "t:忠犬攻",
          "t:原神",
          "t:援交",
          "t:甜文",
          "t:剧情",
          "t:ABO",
          "t:15R",
          "t:抖S",
          "t:古风",
          "t:重逢",
          "t:搞笑",
          "t:和服",
          "t:师生",
          "t:少女",
          "t:性感",
          "t:放尿",
          "t:教师",
          "t:药物",
          "t:丰满",
          "t:猎奇",
          "t:玄幻",
          "t:剧情向",
          "t:无码",
          "t:3P/多P",
          "t:偶像",
          "t:日常",
          "t:女装",
          "t:猫女",
          "t:短裤",
          "t:单恋",
          "t:黑道",
          "t:本子",
          "t:旧情复燃",
          "t:堕落",
          "t:诱受‧袭受",
          "t:溺爱",
          "t:奇幻",
          "t:睡奸",
          "t:美人受",
          "t:人外",
          "t:色气受",
          "t:冒险",
          "t:同人",
          "t:童贞",
          "t:反差",
          "t:掰弯",
          "t:颜射",
          "t:潮吹",
          "t:体型差",
          "t:手交",
          "t:C99",
          "t:过膝袜",
          "t:虐心",
          "t:兽人",
          "t:乳贴",
          "t:出产",
          "t:虐杀",
          "t:拘束",
          "t:玩具",
          "t:上司·部下",
          "t:勾引",
          "t:小说改编",
          "t:制服",
          "t:修女",
          "t:SM/BDSM",
          "t:国漫",
          "t:狐娘",
          "t:吸奶",
          "t:重生",
          "t:一见钟情",
          "t:完结",
          "t:宅系",
          "t:爱情",
          "t:治愈",
          "t:台版",
          "t:兽娘",
          "t:幻想",
          "t:美人攻",
          "t:巨屌",
          "t:强攻",
          "t:壮受",
          "t:奴隶",
          "t:可爱受",
          "t:大女主",
          "t:大叔",
          "t:凌辱",
          "t:其他",
          "t:转化",
          "t:诱受·袭受",
          "t:魔幻",
          "t:兽交",
          "t:排泄",
          "t:重口",
          "t:巨根",
          "t:虐待",
          "t:非现代",
          "t:母子",
          "t:大尺度",
          "t:豪门",
          "t:连载中",
          "t:戏剧",
          "t:巫女",
          "t:黑皮",
          "t:前辈·后辈",
          "t:醉酒",
          "t:初体验",
          "t:性转",
          "t:禁断·背德",
          "t:筋肉",
          "t:短篇合集",
          "t:动作",
          "t:护士",
          "t:生活",
          "t:主仆关系",
          "t:初恋",
          "t:画册",
          "t:惊悚/悬疑",
          "t:一夜情",
          "t:眼罩",
          "t:肌肉",
          "t:围裙",
          "t:娱乐圈",
          "t:无口",
          "t:抹油",
          "t:年下男子",
          "t:伪娘",
          "t:同级生",
          "t:温柔攻",
          "t:花嫁",
          "t:附身",
          "t:固执受",
          "t:强受",
          "t:母亲",
          "t:复仇",
          "t:皮物",
          "t:魅魔",
          "t:旗袍",
          "t:夹腿",
          "t:鬼族",
          "t:男公关",
          "t:窒息",
          "t:邻居",
          "t:逆袭",
          "t:总裁",
          "t:痴汉",
          "t:悬疑",
          "t:异世界",
          "t:淫纹",
          "t:硬派攻",
          "t:肉食系",
          "t:监禁",
          "t:正妹",
          "t:轻熟女",
          "t:科幻",
          "t:酷刑",
          "t:变态",
          "t:双马尾",
          "t:连载",
          "t:傲娇",
          "t:人妖",
          "t:深情攻",
          "t:阿黑颜",
          "t:职业女性",
          "t:病娇",
          "t:医生",
          "t:忠犬受",
          "t:吸血鬼",
          "t:男孕",
          "t:无修正",
          "t:张口",
          "t:少男",
          "t:浪漫",
          "t:C97",
          "t:上班族",
          "t:灌肠",
          "t:多CP",
          "t:动图",
          "t:宫廷",
          "t:COSPLAY",
          "t:青春",
          "t:放屁",
          "t:正太",
          "t:女王受",
          "t:契约关系",
          "t:内射",
          "t:排尿",
          "t:饮精",
          "t:警察",
          "t:美漫",
          "t:寡妇",
          "t:唯美",
          "t:短篇集",
          "t:台漫",
          "t:战斗",
          "t:王族·贵族",
          "t:伦理",
          "t:疯批攻",
          "t:股交",
          "t:王子",
          "t:青年漫",
          "t:傲娇攻",
          "t:出版",
          "t:灵异",
          "t:抖M",
          "t:恶魔",
          "t:暴力",
          "t:傲慢攻",
          "t:壁尻",
          "t:单行本",
          "t:女警",
          "t:双向暗恋",
          "t:病娇攻",
          "t:丸吞",
          "t:恐怖",
          "t:系统",
          "t:女巫",
          "t:犬娘",
          "t:新娘",
          "t:幽灵",
          "t:强奸",
          "t:女性支配",
          "t:骨科/伪骨科",
          "t:肉欲",
          "t:武侠",
          "t:重口味",
          "t:淫荡",
          "t:异种族",
          "t:产卵",
          "t:见本",
          "t:妈妈",
          "t:天然受",
          "t:雀斑",
          "t:淫乱",
          "t:腹黑",
          "t:连裤袜",
          "t:换身",
          "t:浴衣",
          "t:相亲·联谊",
          "t:寄生",
          "t:改编",
          "t:C96",
          "t:少年",
          "t:爆笑",
          "t:拳交",
          "t:欲望",
          "t:侄女",
          "t:强制",
          "t:御姐",
          "t:天然系",
          "t:忠犬",
          "t:失忆",
          "t:痴女",
          "t:异能",
          "t:健气受",
          "t:淫荡受",
          "t:FF39",
          "t:NP",
          "t:惊悚",
          "t:天使",
          "t:办公室",
          "t:微码",
          "t:C95",
          "t:寡默攻",
          "t:野外",
          "t:瘙痒",
          "t:YAOI",
          "t:纯情少女",
          "t:恋爱生活",
          "t:条漫",
          "t:和风",
          "t:霸总",
          "t:格斗",
          "t:耽美",
          "t:喝尿",
          "t:双子",
          "t:修真",
          "t:架空",
          "t:后悔攻",
          "t:年上男子",
          "t:性玩具",
          "t:C94",
          "t:鼻钩",
          "t:生子",
          "t:呆萌受",
          "t:怪物女孩",
          "t:微虐",
          "t:菁英",
          "t:萌系",
          "t:轮奸",
          "t:育儿",
          "t:长条",
          "t:心机攻",
          "t:女学生",
          "t:大小姐",
          "t:执事",
          "t:黑白",
          "t:火影",
          "t:恋尸",
          "t:绿帽",
          "t:富二代",
          "t:热血机战",
          "t:魔法奇幻",
          "t:美食",
          "t:直男受",
          "t:逆后宫",
          "t:丝袜",
          "t:霸道攻",
          "t:有夫之妇",
          "t:真人",
          "t:偷情",
          "t:推理",
          "t:纯情受",
          "t:电击",
          "t:扶她",
          "t:科幻未来",
          "t:女大学生",
          "t:舔阴",
          "t:追妻火葬场",
          "t:知音漫客",
          "t:昆虫",
          "t:冰释前嫌",
          "t:漫画家·作家",
          "t:C92",
          "t:哭包攻",
          "t:推理悬疑",
          "t:小说",
          "t:禁漫汉化组",
          "t:诱惑",
          "t:召唤",
          "t:励志",
          "t:架空历史",
          "t:纯情攻",
          "t:超能力",
          "t:连续高潮",
          "t:财阀",
          "t:兄妹",
          "t:异国之恋",
          "t:橘味",
          "t:跟踪狂",
          "t:不伦",
          "t:长篇",
          "t:丧尸",
          "t:SM",
          "t:多攻",
          "t:体育竞技",
          "t:情趣用品",
          "t:军服",
          "t:舔足",
          "t:纯真受",
          "t:天然攻",
          "t:互攻",
          "t:兔女郎",
          "t:王公贵族",
          "t:创伤受",
          "t:家教",
          "t:毛绒绒",
          "t:鬼怪",
          "t:接吻",
          "t:性爱",
          "t:恐怖惊悚",
          "t:假期性爱系列",
          "t:暗恋",
          "t:怯懦攻",
          "t:PIXIV",
          "t:脑洞",
          "t:JK",
          "t:绝伦攻",
          "t:办公女郎",
          "t:古装",
          "t:粪便",
          "t:媚药",
          "t:狼女",
          "t:洗脑",
          "t:FOCUS",
          "t:血腥",
          "t:枷刑",
          "t:契约",
          "t:新作",
          "t:执着攻",
          "t:捆绑",
          "t:石化",
          "t:大乳晕",
          "t:马娘",
          "t:C93",
          "t:偏执攻",
          "t:虐文",
          "t:动画化",
          "t:C86",
          "t:耽美人生",
          "t:鞭打",
          "t:黑人",
          "t:魔法",
          "t:高甜",
          "t:强迫",
          "t:C90",
          "t:装逼",
          "t:渣攻",
          "t:C91",
          "t:敌对关系",
          "t:转生",
          "t:春药",
          "t:吊带袜",
          "t:伤疤",
          "t:鬼畜",
          "t:不良",
          "t:平凡受",
          "t:不良少年",
          "t:女高中生",
          "t:踩踏",
          "t:轻浮受",
          "t:浪漫爱情",
          "t:C88",
          "t:游戏",
          "t:战争",
          "t:炮友",
          "t:婊子受",
          "t:妄想系",
          "t:性勒索",
          "t:道具",
          "t:淫乱受",
          "t:扩张",
          "t:可爱攻",
          "t:不伦/劈腿",
          "t:女扮男装",
          "t:3P",
          "t:特殊职业",
          "t:精灵",
          "t:运动",
          "t:彩虹",
          "t:好友",
          "t:日生佑稀",
          "t:高潮",
          "t:女大生",
          "t:长腿",
          "t:姐妹",
          "t:模特儿",
          "t:狂攻系列",
          "t:恶役千金",
          "t:成人",
          "t:直男攻",
          "t:禁断",
          "t:AV男优",
          "t:修仙",
          "t:S",
          "t:软萌受",
          "t:占有欲",
          "t:女神",
          "t:本崎月子",
          "t:极力推荐",
          "t:风俗",
          "t:神鬼",
          "t:上司",
          "t:兄弟情",
          "t:虫洞",
          "t:强制爱",
          "t:老师",
          "t:假小子",
          "t:按摩",
          "t:姐弟",
          "t:面瘫攻",
          "t:FF40",
          "t:妹妹",
          "t:外国人",
          "t:连体衣",
          "t:宫斗",
          "t:自卑受",
          "t:硬派受",
          "t:惊奇",
          "t:淫魔",
          "t:竞技",
          "t:C89",
          "t:腹黑受",
          "t:黑丝",
          "t:源一実",
          "t:近亲",
          "t:异种奸",
          "t:蛇女",
          "t:漫客栈",
          "t:女恶魔",
          "t:兄弟丼",
          "t:背叛",
          "t:上流社会",
          "t:非人",
          "t:鬼畜攻",
          "t:C87",
          "t:母狗",
          "t:性欲",
          "t:紧缚",
          "t:教授",
          "t:兄弟",
          "t:双胞胎",
          "t:英文",
          "t:养成",
          "t:年上",
          "t:木马",
          "t:秘书",
          "t:淫魔·魅魔",
          "t:绷带",
          "t:姫屋",
          "t:RYONA",
          "t:历史",
          "t:通奸",
          "t:发交",
          "t:漫画",
          "t:婊子",
          "t:帅气女",
          "t:魔法少女",
          "t:哭包受",
          "t:团藤さや",
          "t:堕胎",
          "t:疗愈",
          "t:律师",
          "t:姐姐",
          "t:单纯受",
          "t:鲨鱼",
          "t:性奴",
          "t:年下攻",
          "t:山本ともみつ",
          "t:口交脸",
          "t:圈养",
          "t:格差",
          "t:下克上",
          "t:山口ねね",
          "t:C78",
          "t:报仇",
          "t:父女",
          "t:CG杂图",
          "t:连裤丝袜",
          "t:AI作画",
          "t:深喉",
          "t:短篇",
          "t:生肉",
          "t:伪娘哲学",
          "t:情趣内衣",
          "t:肛内中出",
          "t:19r",
          "t:偶像梦幻祭",
          "t:妹妹系",
          "t:无H内容",
          "t:短发",
          "t:萌",
          "t:女高中生(JK)",
          "t:运动服",
          "t:学校泳装 / 死库水",
          "t:晒黑/日烧",
          "t:百合花园",
          "t:禁书目录",
          "t:C108",
          "t:扶他乐园",
          "t:project sekai",
          "t:汗水",
          "t:东方",
          "t:C104",
          "t:东方: 妖梦",
          "t:湿身",
          "t:蔚蓝档案",
          "t:骑乘",
          "t:无职转生",
          "t:阿嘿颜",
          "t:非人类",
          "t:女王",
          "t:乳头刺激",
          "t:横切面",
          "t:蹦坏脸",
          "t:幼驯染",
          "t:野外 / 露出",
          "t:阿姨",
          "t:姐姐系",
          "t:15r",
          "t:小说漫改",
          "t:异世界穿越",
          "t:社畜",
          "t:BL",
          "t:TL",
          "t:男不洁",
          "t:三角恋情",
          "t:友情",
          "t:罗曼史",
          "t:喜剧",
          "t:幽默搞笑",
          "t:直播",
          "t:奇幻冒险",
          "t:已婚",
          "t:大乳头",
          "t:AI绘图",
          "t:乳牛装",
          "t:机翻",
          "t:学生",
          "t:口爆",
          "t:浴室",
        ],
        itemType: "category",
      },
    ],
    enableRankingPage: true,
  };

  _weekDate(dayN) {
    const now = new Date();
    const cur = now.getDay() || 7;
    const d = new Date(now.getTime() + (dayN - cur) * 86400000);
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + mm + "-" + dd;
  }

  categoryComics = {
    load: async (category, param, options, page) => {
      const p = page && page > 0 ? page : 1;
      const raw = param === null || param === undefined ? "" : String(param);
      const ci = raw.indexOf(":");
      const kind = ci >= 0 ? raw.slice(0, ci) : "";
      const val = ci >= 0 ? raw.slice(ci + 1) : raw;

      // 更新表走 JSON 接口
      if (kind === "w") {
        const dayN = parseInt(val, 10) || 1;
        const date = this._weekDate(dayN);
        let json = null;
        try {
          json = await this.fetchJson(
            "/getUpdate?page=" + (p - 1) + "&date=" + date
          );
        } catch (e) {}
        const comics = [];
        let maxPage = null;
        if (json && json.books) {
          for (const b of json.books) {
            comics.push(
              new Comic({
                id: String(b.param || b.id),
                title: b.book_name || "",
                cover: this.resolveCover(b.cover_url || ""),
              })
            );
          }
          const total = json.total || 0;
          if (total > (p - 1) * (json.books.length || 20) + comics.length) {
            maxPage = p + 1;
          }
        }
        return { comics, maxPage };
      }

      let q = "gender=-1";
      if (kind === "g") q = "gender=" + encodeURIComponent(val);
      else if (kind === "a") q = val ? "gender=-1&area=" + encodeURIComponent(val) : "gender=-1";
      else if (kind === "e") q = val ? "gender=-1&end=" + encodeURIComponent(val) : "gender=-1";
      else if (kind === "f") q = val ? "gender=-1&has_full=" + encodeURIComponent(val) : "gender=-1";
      else if (kind === "s") q = "gender=-1&sort=" + encodeURIComponent(val);
      else if (kind === "t") q = val ? "gender=-1&tag=" + encodeURIComponent(val) : "gender=-1";

      const r = await this.fetchHtml(`/booklist?page=${p}&${q}`);
      const comics = this.parseList(r.body);
      const hasNext = comics.length > 0 && r.body.indexOf("下一页") >= 0;
      return { comics, maxPage: hasNext ? p + 1 : p };
    },
    optionList: [],
    ranking: {
      options: ["day-日榜", "week-周榜", "month-月榜"],
      load: async (option, page) => {
        const p = page && page > 0 ? page : 1;
        // 原实现忽略了 option；站点按 t 参数切换日/周/月榜
        const t = String(option || "day").split("-")[0];
        const r = await this.fetchHtml(`/rank?t=${encodeURIComponent(t)}&page=${p}`);
        const doc = new HtmlDocument(r.body);
        const comics = (doc.querySelectorAll("#rankList_2 > a") || [])
          .map((e) => this.parseComic(e))
          .filter(Boolean);
        doc.dispose();
        return { comics, maxPage: comics.length ? p : p };
      },
    },
  };

  // 登录：站点有图片验证码，优先弹窗输入；也可 WebView 手动登录
  account = {
    login: async (account, pwd) => {
      const base = this._favBase;
      let cap;
      try {
        cap = await Network.fetchBytes(
          "GET",
          base + "/captcha?rnd=" + randomInt(0, 999999),
          this.webHeaders
        );
      } catch (e) {
        throw new Error("获取验证码失败：" + e);
      }
      if (!cap || cap.status !== 200 || !cap.body) throw new Error("获取验证码失败");
      const sessid = this.extractCookie(cap.headers, "PHPSESSID");
      const code = await UI.showInputDialog("请输入验证码", null, cap.body);
      if (code === null || code === undefined || String(code).length === 0) {
        throw new Error("已取消登录");
      }
      const headers = this.ajaxHeaders(base + "/login.html");
      if (sessid) headers["Cookie"] = "PHPSESSID=" + sessid;
      const body =
        "username=" + encodeURIComponent(account) +
        "&password=" + encodeURIComponent(pwd) +
        "&captcha=" + encodeURIComponent(code);
      const res = await this._postFetch(base + "/login", headers, body);
      let json;
      try { json = JSON.parse(res.body); } catch (e) {
        throw new Error("登录响应异常: HTTP " + res.status);
      }
      if (json.err !== 0) throw new Error(json.msg || "登录失败");
      const newSess = this.extractCookie(res.headers, "PHPSESSID");
      this.saveData("phpsessid", newSess || sessid);
      this.saveData("loginBase", base);
      this._syncCookies();
      return "ok";
    },
    loginWithWebview: {
      url: "https://manwaub.cc/login.html",
      checkStatus: (url) => (url || "").indexOf("/ucenter") >= 0,
      onLoginSuccess: async () => {
        try {
          this.saveData("loginBase", this._favBase);
          this._syncCookies();
        } catch (e) {}
      },
    },
    logout: () => {
      try { this.deleteData("phpsessid"); } catch (e) {}
      try { this.deleteData("loginBase"); } catch (e) {}
      try { Network.deleteCookies(this._favBase); } catch (e) {}
      // 清理所有线路域上的 cookie（不再只清已失效的 manwaue.cc）
      for (const host of Manwa.LINES) {
        try { Network.deleteCookies("https://" + host); } catch (e) {}
      }
    },
    registerWebsite: null,
  };

  // 收藏：POST /addfavor，val=0 收藏、1 取消
  favorites = {
    multiFolder: true,
    singleFolderForSingleComic: false,
    addOrDelFavorite: async (comicId, folderId, isAdding) => {
      const val = isAdding ? 0 : 1;
      let fid = "0";
      if (
        folderId !== null && folderId !== undefined &&
        /^\d+$/.test(String(folderId)) && String(folderId) !== "0"
      ) {
        fid = String(folderId);
      }
      const json = await this.postForm("/addfavor", {
        book_id: comicId,
        val,
        folder_id: fid,
      });
      if (json && json.err == 1) {
        const msg = json.msg || "";
        // 只有真正"未登录"才触发重新登录；其它是普通业务错误
        if (msg.indexOf("未登录") >= 0) throw "Login expired";
        throw new Error(msg || "收藏操作失败");
      }
      return "ok";
    },
    loadFolders: async (comicId) => {
      const folders = { "0": "全部收藏", "-3": "未分类" };
      try {
        const r = await this.fetchHtmlOne("/bookshelf");
        const m = r.body.match(/folder_list:\s*JSON\.parse\('([^']+)'\)/);
        if (m) {
          const arr = JSON.parse(m[1]);
          for (const f of arr) {
            if (f && f.id !== undefined && f.id !== null) {
              folders[String(f.id)] = f.title || "收藏夹" + f.id;
            }
          }
        }
      } catch (e) {}
      const favorited = [];
      if (comicId) {
        try {
          const rd = await this.fetchHtmlOne("/book/" + comicId);
          const el = (rd.body || "").match(/<a[^>]*id="addfavor"[^>]*>/i);
          const dv = el ? (el[0].match(/data-val="(-?\d+)"/) || [])[1] : null;
          if (dv === "1") favorited.push("0");
        } catch (e) {}
      }
      return { folders, favorited };
    },
    loadComics: async (page, folder) => {
      const p = page && page > 0 ? page : 1;
      // /getfavors 的 page 参数是起始偏移（每页 15 本），需从页码换算
      const offset = (p - 1) * 15 + 1;
      const fid =
        folder === null || folder === undefined || String(folder) === ""
          ? "0"
          : String(folder);
      let sortVal = "1-0";
      try { sortVal = this.loadSetting("favoriteSort") || "1-0"; } catch (e) {}
      const sortParts = String(sortVal).split("-");
      const orderField = parseInt(sortParts[0], 10) || 0;
      const orderDir = sortParts.length > 1 ? parseInt(sortParts[1], 10) || 0 : 0;
      const json = await this.getJson("/getfavors", {
        page: offset,
        showOnlyUpdated: -1,
        isEnd: -1,
        isFullVersion: -1,
        order: orderField,
        order_type: orderDir,
        folder_id: fid,
      });
      if (!json || json.err !== 0) return { comics: [], maxPage: null };
      const books = json.books || [];
      const comics = books.map((b) => ({
        id: String(b.param || b.id),
        title: b.book_name || "",
        cover: this.resolveCover(b.cover_url || ""),
        subTitle: b.author || "",
      }));
      return { comics, maxPage: books.length >= 15 ? p + 1 : null };
    },
  };
}
