# venera-configs

Configuration file repository for venera

## 此为此仓库新增
自己看列表

## BUG问题

此源都为AI编写，我只是修bug还有优化一些AI写的代码以及调试，基本能用我就没多管，所以有的问题我也不知道怎么解决。

## 通过 JSON 自动添加漫画源

可通过 `index2.json` 파일自动添加漫画源，无需手动配置。直接使用以下原始链接导入：

```
https://gh-proxy.org/raw.githubusercontent.com/Y-Ymeow/venera-configs/main/merge.json
```

**注意事项：**

> 部分漫画源添加了缓存功能以提高加载速度，如果您不需要此功能，可以在应用设置中关闭。请注意，缓存数据不会自动清理，如需清理请手动操作。

- 仓库每天自动同步源仓库，确保源列表保持最新
- 如访问速度较慢，可使用 [gh-proxy](https://ghproxy.com/) 加速：
  ```
  https://gh-proxy.com/https://raw.githubusercontent.com/Y-Ymeow/venera-configs/refs/heads/main/merge.json
  ```

## 同步上游与本地修改保护

仓库每天凌晨 3 点从 `venera-app/venera-configs` 同步 `.js` 源文件和 `index.json`，但**不会直接覆盖本仓库的修改**：

- `upstream-base/` 保存每个上游文件的原始基线（请勿手动编辑）
- 本地文件与基线一致 → 直接用上游新版覆盖
- 本地文件与基线不同 → 说明有本地改动，会把本地改动三方合并到上游新版上
- 合并冲突 → 保留本地文件不动，在 Action 的 summary 里报警并上传冲突文件 artifact

修改上游已有的源时：

1. 直接编辑对应的 `.js` 文件（本地文件无需特殊标记，改动会被自动识别并保护）
2. 在 `index2.json` 中给同名 `key` 添加/更新条目来提升版本号；合并 `merge.json` 时 `index2.json` 的字段优先于 `index.json`
3. 提交后同步任务会保留你的修改，并在上游更新时尝试自动合并

如果想放弃某个文件的本地修改、完全回到上游版本，删除该本地文件即可（下次同步会自动重新下载并更新基线）。

## 创建新配置

1. 下载 `_template_.js` 和 `_venera_.js` 文件，放入同一目录
2. 将 `_template_.js` 重命名为 `your_config_name.js`
3. 根据需求编辑 `your_config_name.js` 文件
   - `_template_.js` 文件中包含详细注释以帮助配置
   - `_venera_.js` 用于 IDE 中的代码补全

## 添加新漫画源
1. 在项目中新建漫画源配置文件（如 `new_source.js`）
2. 按照现有源文件的格式编写配置
3. 提交 PR 到本仓库以共享给其他用户
