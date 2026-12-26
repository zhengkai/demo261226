# 星喵漫游记

在三颗小星球上陪星喵、绯樱和小葵收集星星。角色来自 [原画](./raw)，头像和背景的生成记录见 [ART.md](./ART.md)。游戏使用 Vue、原生 JavaScript 和 Three.js，需要浏览器支持 WebGL 2。

![星喵站在樱花星球的花径上](./docs/game.webp)

## 玩法

- 电脑用 WASD 或方向键移动，空格跳跃，Q 切换角色。手机用左侧摇杆移动，右侧按钮跳跃。
- 切到其他标签页会自动暂停，切回来自动继续。用 Esc 或右上角按钮手动暂停后，再按一次即可继续。
- 点击左上角头像可以选择角色或重新开始本关。
- 收集每关的 10 颗星星，跳过紫色刺球。黄色箭头指向最近的星星。

## 本地运行

使用 Node.js 22.12 或更新版本。在项目目录执行 `npm ci` 安装依赖。

- `npm run dev` 启动开发服务器。
- `npm test` 运行球面移动、跳跃、受伤和三关通关测试。
- `npm run build` 输出网页到 `dist/`。其中 `starpaw.html` 可以单独复制到电脑上，双击后离线游玩。

## 发布到 pages 分支

推送到 `master` 后，[发布工作流](.github/workflows/pages.yml) 会运行测试和构建，再将 `dist/` 的内容同步到独立的 `pages` 分支根目录。也可以在 Actions 中选择 `master` 手动运行。首次发布会创建分支，以后会清理旧资源，产物相同时跳过提交。

工作流使用仓库内置的 `GITHUB_TOKEN` 更新分支。此类推送[不会自动触发 GitHub Pages 站点构建](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。
