# 此程 Tripscape · Windows 在线版

在 Windows 10 或 11 的 x64 电脑上完整解压 Tripscape-Windows-x64.zip 后，双击 Tripscape.exe。请保留同一目录中的 Tripscape.exe.config 和 WebView2 文件夹。程序使用 .NET Framework 4.8 及 Microsoft Edge WebView2 Evergreen Runtime，需联网。更换电脑只需将原压缩包重新解压，无需管理员权限。

此程的网页、站内登录和旅行助手由 https://tripscape.pages.dev/ 提供。这个独立窗口直接加载官网，网页与资料随网站更新。程序未进行发行者代码签名。若系统限制运行，建议直接浏览官网。电脑缺少运行时可在微软官网查看安装选项。

- WebView2 官网 https://developer.microsoft.com/microsoft-edge/webview2/
- 官方 SDK https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.4370.26
- [下载 Windows 便携版](../../public/downloads/Tripscape-Windows-x64.zip) · SHA-256 `8ca7abae751b6fa2ed1f364683ac69d3aab00531c004235fef74efd043ab3a57`

## 浏览

按 Alt + ← 后退，Alt + → 前进，F5 刷新。窗口顶部也有导航、刷新和回到首页的按钮。右侧按钮在默认浏览器中打开当前页面。访问外部链接或在新窗口查看资料时也会使用默认浏览器。若连接中断，请在网络恢复后选择“重新连接”。

桌面应用使用独立的 WebView2 资料目录。未登录时，收藏及偏好保存在当前 Windows 账户的 %LOCALAPPDATA%\Tripscape\Desktop\Online 内，和普通浏览器分开。更新桌面版时请保留这个目录。关闭所有此程窗口后删除解压出的程序文件即可移除应用。只有确定不再需要本机记录时，再移除上述 Online 资料目录。

## 从源码构建

Windows x64 及 .NET Framework 4.8 环境下，在本目录打开 PowerShell。使用以下命令生成 release 文件夹，保持目录结构启动 Tripscape.exe。

    .\Build.ps1

脚本使用系统 csc.exe，首次运行会从 NuGet 官方服务器下载固定版本的 Microsoft.Web.WebView2 开发包，检查 SHA-256 后提取 Core、WinForms、WebView2Loader 及微软提供的声明。也可用 -Package 参数指定本地 Microsoft.Web.WebView2 1.0.4370.26 的 .nupkg 路径。应用不打包浏览器本体，不启动本地服务器。

## 署名

此程 Tripscape · 信息架构设计与实践第五小组。图标沿用此程网站标志。WebView2 组件版权归微软及各自权利人所有，完整许可及声明随包保存在 WebView2\LICENSE.txt、WebView2\NOTICE.txt。站内图文与视频的来源见网站“关于此程”。
