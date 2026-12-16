# 简句 · 字幕文案工作台

**[免费在线使用](https://jianju.yhouyang.me/)**　·　[下载离线版](https://github.com/yhouyang02/jianju-subtitle-studio/raw/refs/heads/main/jianju.html)　·　[版本发布](https://github.com/yhouyang02/jianju-subtitle-studio/releases)　·　[反馈问题](https://github.com/yhouyang02/jianju-subtitle-studio/issues)

简句可以把带有角色名、场景说明和动作提示的剧本，整理成方便粘贴到剪辑软件里的分行文案。所有操作都在浏览器本地完成，无需登录，文案不会上传。

**[v3.0.1](docs/releases/v3.0.1.md)** 修复了部分桌面浏览器中标题栏与操作提示重叠的问题。工作台支持随系统切换明暗外观，滚动右侧操作栏时，左侧文案停在原来的位置。[从 v2.1.0 升级](docs/releases/v3.0.0.md) · [贡献指南与版本约定](CONTRIBUTING.md)

## 从剧本到字幕

把文字粘贴到编辑框，在右侧选择一项操作并点击「执行」。结果直接写回原处，可以先检查、手动改几处，再执行下一项。完成后点「复制全文」。

例如，把下面这段对白整理成两行字幕：

```text
场景：傍晚，车站
小林：【看了一眼手表】末班车还没走，我们赶得上。
```

依次手动移除以 `场景：` 开头的行、将 `小林：` 替换为空、移除 `【` 和 `】` 之间的片段。最后用 `，。` 切句，最少字数设为 **5**，取消勾选「保留句末标点」。

```text
末班车还没走
我们赶得上
```

## 六项操作

每次只执行所选的一项，顺序由你决定。手动编辑、执行操作和清空都可以撤销或重做。

| 操作 | 用法 |
| --- | --- |
| 移除空行 | 删除空行，以及只含空格或制表符的行。 |
| 移除指定开头的行 | 每次输入一个前缀，例如 `旁白：`，可忽略行首空格。 |
| 替换文本 | 替换全部匹配的普通文本。替换内容留空即删除，区分大小写。 |
| 移除指定片段 | 删除首尾标记及中间内容，可跨行。按最近的结束标记配对，未闭合的片段保留，不支持嵌套。 |
| 按标点切分短句 | 自定义切句标点和最少字数，可选择是否保留句末标点。 |
| 去除句末标点 | 仅移除行尾指定标点，也能识别右引号前的标点，保留句中标点。 |

**最少字数是切句门槛。** 字数不计空白和标点。达到门槛后，遇到指定标点才换行；末段太短会并回前句。原有换行保留，没有指定标点时不会强行截断。

- **撤销 / 重做**：macOS 使用 `⌘Z` / `⌘⇧Z`，Windows 使用 `Ctrl+Z` / `Ctrl+Shift+Z`。
- **离线使用**：用浏览器打开下载的 `jianju.html` 即可。若浏览器限制自动复制，按 `⌘C` 或 `Ctrl+C` 手动复制。
- **保存文案**：文本和撤销记录只保留在当前页面，刷新或关闭前请复制全文。工具只整理纯文本，不生成 SRT 时间轴。

## 语言支持与贡献

目前仅针对**简体中文**进行了系统测试。繁体中文、英文及其他语言的标点、字数统计和断句规则尚未充分验证。

欢迎通过 [Issue](https://github.com/yhouyang02/jianju-subtitle-studio/issues/new) 提供脱敏样例，也欢迎提交 Pull Request 补充测试或改进处理逻辑。提交步骤、检查项和版本命名见[贡献指南](CONTRIBUTING.md)。

## 本地开发

项目使用原生 HTML、CSS 和 JavaScript，无第三方运行时依赖。开发和测试需要 Node.js 20 或更高版本，无需运行 `npm install`。

```bash
git clone --recurse-submodules https://github.com/yhouyang02/jianju-subtitle-studio.git
cd jianju-subtitle-studio
npm start
```

参与界面设计前，请先阅读 [AGENTS.md](AGENTS.md)。已有工作副本可运行 `git submodule update --init --recursive` 获取设计指南。子模块只供设计审查使用，运行、打包和部署时都不需要加载它。

打开 [本地工作台](http://127.0.0.1:4173)。修改 `web/` 中的源码后刷新页面即可预览。提交前运行：

```bash
npm test
npm run build
```

| 路径 | 用途 |
| --- | --- |
| [web/](web/) | 网页源码和静态部署目录。文本处理在 `engine.js`，撤销与重做在 `history.js`，界面交互在 `app.js`。 |
| [tests/](tests/) | 文本处理、编辑历史及交互测试。 |
| [build-standalone.cjs](build-standalone.cjs) | 生成离线版 `jianju.html`。请随源码一起提交生成结果，不要直接修改生成文件。 |
| [launch-jianju.command](launch-jianju.command) | 可选的 macOS 启动器，与 `jianju.html` 放在同一目录。 |

## 手动部署

[线上工作台](https://jianju.yhouyang.me/) 由维护者手动更新。提交到 `main` 或发布 GitHub Release 都不会自动更新线上网站。

如需自行部署，将 [web/](web/) **目录内的文件**上传至静态站点根目录，以 `index.html` 为首页，并启用 HTTPS。无需启动 Node.js 服务或配置数据库。详细步骤见[部署与验收指南](docs/deployment.md)。

## 许可证

[MIT](LICENSE) © Yuheng Ouyang
