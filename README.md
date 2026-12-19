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

- 本仓库为独立维护，不再跟随上游 `venera-app/venera-configs` 自动同步
- 如访问速度较慢，可使用 [gh-proxy](https://ghproxy.com/) 加速：
  ```
  https://gh-proxy.com/https://raw.githubusercontent.com/Y-Ymeow/venera-configs/refs/heads/main/merge.json
  ```

## 索引与 merge.json

本仓库独立维护所有源文件，不再跟随上游自动同步。

- `index.json`：基础索引
- `index2.json`：本仓库的覆盖/新增条目，同名 `key` 的字段优先于 `index.json`
- `merge.json`：由前两者合并生成，供 Venera 直接导入

修改源文件时：

1. 编辑对应的 `.js` 文件
2. 在 `index.json` 或 `index2.json` 中更新该源条目的 `version`
3. 推送到 `main` 后，GitHub Action 会自动重建 `merge.json`；本地可用以下命令手动重建：
   ```bash
   jq -s 'add | group_by(.key) | map(reduce .[] as $e ({}; . + $e))' index.json index2.json > merge.json
   ```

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
