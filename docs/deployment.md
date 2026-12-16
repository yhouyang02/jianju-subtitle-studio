# 简句部署与验收指南

[返回项目首页](../README.md)

## 使用已有服务器或 Nginx

适合已有国内云服务器或现成网站空间的情况。无需为这个工具单独买数据库或 Node 服务器。

1. 准备域名、服务器及 HTTPS 证书；域名解析到中国内地服务器时，按服务商要求完成 ICP 备案。
2. 将 **`web/` 里面的 6 个文件** 上传到网站根目录，例如 `/var/www/jianju/`。上传后的根目录直接包含 `index.html`、`jianju.svg`、`styles.css`、`engine.js`、`history.js`、`app.js`，不是再嵌套一层 `web/`。不要公开整个源码压缩包或个人剧本。
3. 使用仓库中的 [nginx.conf.example](../nginx.conf.example)，替换域名与根路径。把 server 配置放进已有 Nginx 的 http 配置包含目录，勿覆盖整份主配置。确保 Nginx 主配置加载标准 `mime.types`，JS 类型应为 JavaScript，CSS 为 text/css。
4. 若使用宝塔等面板：创建纯静态网站 → 绑定域名 → 将 web/ 内文件上传到面板显示的网站根目录 → 配置证书并开启 HTTPS。无需配置反向代理或伪静态。
5. 终端管理 Nginx 时先检查，再重载：

```bash
sudo nginx -t
sudo nginx -s reload
```

示例配置只监听 HTTP 80；生产站点请使用服务商或面板配置 HTTPS 443、证书，并将 HTTP 重定向到 HTTPS。服务器安全组和防火墙需允许 80/443。不要把本地预览端口 4173 暴露到公网，它仅供本机开发。

## 使用阿里云 OSS 静态网站托管

没有现成服务器时，可用国内对象存储静态托管。需自有域名；阿里云官方文档说明，直接访问 OSS 默认域名下的 HTML 可能触发下载，正常网页访问应绑定自定义域名。

1. 创建专用于公开网站资源的 OSS Bucket，按访问用户选择中国内地地域。
2. 上传 `web/` 内的 6 个文件到 Bucket 根目录。
3. 开启静态网站托管，默认首页填写 `index.html`。本项目无前端路由，无须设置 SPA 回退。
4. 按官方托管指南配置公开读取，保持写权限私有。仅上传公开网页代码，**不要上传剧本**。
5. 为 Bucket 绑定自定义域名，按控制台指示配置 DNS；中国内地 Bucket 绑定的域名需要完成 ICP 备案，具体资格及接入要求以服务商审核为准。
6. 通过 OSS 支持的自定义域名 HTTPS 接入，或服务商的 CDN/边缘 HTTPS 产品配置证书。CDN 并非工具运行所必需；若启用，更新网页文件后记得刷新缓存。
7. 用正式 HTTPS 域名访问并执行下节验收。

存储和流量按服务商计费，费用取决于访问量和选用的 HTTPS/CDN 方案；文本处理不产生后端计算或数据库请求。

腾讯云 COS 也可采用类似静态托管流程，但访问域名、证书和权限以其当前官方文档为准。本项目运行时不请求任何境外服务，大陆可访问性主要取决于你选择的托管地域、域名、DNS 和网络线路。

## 上线验收与常见问题

- 打开正式首页，确认左侧只有一个可编辑文本框，右侧有六个独立「执行」按钮。
- 粘贴 `旁白：说明`、空行和 `老板：你好。世界。` 三行文本。先在第 02 项填写 `旁白：` 并执行：只删除对应行，空行和老板前缀都应保留。
- 手动将「你好」改为「您好」，再单独执行第 03 项，把 `老板：` 替换为空；确认手动修改保留。单独执行第 01 项才删除空行。
- 对文本再做切句，分别撤销、重做，确认每个规则操作和手动修改都可恢复。清空后也应能撤销。
- 填入错误参数，确认提示错误且文本不变；未填写的其他参数不应阻止当前操作。
- 「复制全文」始终复制当前编辑内容，包括刚手动改动的文本。
- 浏览器 Network 中应只有站点文件请求，没有文案上传；可在载入后断网验证。
- 页面无样式或按钮无反应：检查是否漏传文件、大小写错误、MIME 类型错误或 JS 被服务器拦截。升级旧部署时务必加入 `history.js`，并替换全部 web/ 文件。
- 双击 HTML 打开为代码：使用右键 → 打开方式 → 浏览器。
- 复制失败：优先用 HTTPS 或 localhost；也可全选文本后手动复制。Clipboard API 要求安全上下文，浏览器权限也可能影响自动复制。
- 切句比预期长：n 是最少字数，不是最大字数；达标后遇到标点才切，没有标点不会强制截断。
- 页面刷新会丢失文本和撤销历史，请先复制重要内容。

## 官方参考（核对日期：2026-10-17）

- [阿里云 OSS 静态网站托管](https://www.alibabacloud.com/help/zh/oss/user-guide/hosting-static-websites)
- [阿里云 OSS 绑定域名与 ICP 备案要求](https://www.alibabacloud.com/help/zh/icp-filing/basic-icp-service/product-overview/use-oss)
- [腾讯云 COS 托管静态网站](https://cloud.tencent.com/document/api/436/9512)
- [NGINX 静态文件服务](https://docs.nginx.com/nginx/admin-guide/web-server/serving-static-content/)
- [MDN Clipboard.writeText](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText)
- [MDN 安全上下文](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Secure_Contexts)
