# 此程 Tripscape · 跨平台 Electron 桌面端（Windows + Linux）

使用同一套 Electron 代码构建 **Windows 64 位便携版（`.zip`）** 与 **Linux 安装包（`.deb`）**，统一加载 [https://www.tripscape.site/](https://www.tripscape.site/)，完整支持站内账号注册登录、云端收藏同步、88 秒宣传片全屏播放与外链系统浏览器打开。

## 桌面特性

- **暖纸极简顶栏**：后退（`Alt + ←`）、前进（`Alt + →`）、刷新（`F5` / `Ctrl + R`）、回到首页（`Alt + Home`）、浏览器打开当前页，并在 HTML5 视频全屏时自动隐藏顶栏。
- **独立持久化会话**：通过隔离的 `persist:tripscape-online` 分区保存登录态与本机偏好，不与系统浏览器冲突。
- **断网重试提示**：网络断开时保留最后访问页面并提供「重新连接」按钮。
- **自定义入口**：支持通过 `--url=https://...` 或环境变量 `TRIPSCAPE_URL` 指定启动地址。

## 本地开发与打包

```bash
cd desktop/electron
npm install

# 本地运行预览
npm start

# 打包 Linux .deb（x64）
npm run build:linux

# 打包 Windows 便携版 .zip（x64）
npm run build:win

# 一次性同时打包 Linux .deb 与 Windows .zip
npm run build:all
```

打包产物位于 `desktop/electron/dist/`：
- `Tripscape-Windows-x64.zip`（Windows 10 / 11 x64，解压运行 `Tripscape.exe`）
- `Tripscape-Linux-amd64.deb`（Ubuntu / Debian x64，`sudo apt install ./Tripscape-Linux-amd64.deb`）
