import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Copy, Download, Monitor, Smartphone } from 'lucide-react'
import { install, useInstallation } from '../lib/installation'
import { useDocumentTitle } from '../lib/nav'
import './Install.css'

const link = 'https://tripscape.pages.dev/install'
const devices = {
  apple: {
    label: 'iPhone / iPad',
    instructions: '在 Safari 打开本页，点“分享”，选“添加到主屏幕”。如果看到“作为网页 App 打开”，保持开启，再点“添加”。',
  },
  android: {
    label: '安卓手机',
    instructions: '在 Chrome 打开本页，点右上角的菜单，选择“安装应用”或“添加到主屏幕”，再按提示确认。',
  },
  desktop: {
    label: '电脑',
    instructions: '用 Chrome 或 Edge 打开本页。若地址栏右侧有安装图标，点击后选择“安装”。也可以在浏览器菜单里找到“安装此程”。',
  },
}

function detectDevice() {
  if (/iPhone|iPod|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'apple'
  return /Android/i.test(navigator.userAgent) ? 'android' : 'desktop'
}

export default function Install() {
  useDocumentTitle('下载与安装此程')
  const current = detectDevice()
  const [device, setDevice] = useState<keyof typeof devices>(current)
  const [copy, setCopy] = useState('')
  const [message, setMessage] = useState('')
  const state = useInstallation()
  const wechat = /MicroMessenger/i.test(navigator.userAgent)
  const available = state === 'available' && device === current && !wechat
  async function requestInstall() {
    try {
      const result = await install()
      setMessage(result === 'accepted' ? '已提交安装请求，请等待系统完成安装。' : '可以稍后再安装，也可以直接浏览。')
    } catch {
      setMessage('未能唤起安装窗口，请按照下方说明在浏览器里添加。')
    }
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link)
      setCopy('链接已复制')
    } catch {
      setCopy('请手动复制下方网址')
    }
  }

  return (
    <section className="get-app container-page" aria-labelledby="install-heading">
      <div className="get-panel">
        <div className="get-content">
          <div className="get-identity">
            <img src="/app/icon-192.png" width="58" height="58" alt="" />
            <span>此程 <em lang="en">Tripscape</em></span>
          </div>
          <h1 id="install-heading">把此程带在身边</h1>
          <p>把此程放到主屏幕或电脑桌面，下次想去哪儿，点开就能查。浏览旅行资料需要联网。</p>
          <div className="get-actions">
            {available && (
              <button type="button" className="get-button" onClick={requestInstall}>
                <Download size={18} aria-hidden="true" />安装此程
              </button>
            )}
            <Link className={available ? 'text-action' : 'get-button'} to="/">
              {state === 'installed' ? '回到首页' : '直接浏览此程'} <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
          <div role="status" className="get-note">
            {state === 'installed' ? '此程已安装。' : message}
          </div>
          {wechat && (
            <p className="get-wechat">
              微信里可以直接浏览。想安装时，点右上角“···”，选择在浏览器中打开，或复制下方链接到浏览器。
            </p>
          )}
          <h2>如何安装</h2>
          <div className="get-select" role="group" aria-label="查看不同设备的安装方式">
            {(['apple', 'android', 'desktop'] as const).map((key) => (
              <button key={key} type="button" aria-pressed={device === key} onClick={() => setDevice(key)}>
                {devices[key].label}
              </button>
            ))}
          </div>
          <p aria-live="polite" className="get-steps">{devices[device].instructions}</p>
          {device === 'desktop' && (
            <div className="get-windows">
              <div className="get-desktop-links">
                <a href="/downloads/Tripscape-Windows-x64.zip" download>
                  <Monitor size={18} aria-hidden="true" />下载 Windows 64 位版 (.zip)
                  <Download size={17} aria-hidden="true" />
                </a>
                <a href="/downloads/Tripscape-Linux-amd64.deb" download>
                  <Monitor size={18} aria-hidden="true" />下载 Linux 安装包 (.deb)
                  <Download size={17} aria-hidden="true" />
                </a>
              </div>
              <p>
                双端统一基于 Electron 打包，内置运行环境，无需额外安装 WebView2 或 .NET。Windows 解压后运行
                Tripscape.exe；Ubuntu / Debian 可执行 sudo apt install ./Tripscape-Linux-amd64.deb 安装。程序未签名，如受系统限制，可直接浏览网页版。
              </p>
            </div>
          )}
        </div>
        <aside className="get-share" aria-label="扫码或复制链接">
          <div className="get-ticket">
            <img src="/app/install-qr.png" alt="扫描二维码打开此程安装页" width="170" height="170" />
            <div>
              <h2><Smartphone size={20} aria-hidden="true" />扫码访问此程</h2>
              <p>用手机扫一扫，直接浏览或添加到主屏幕。</p>
              <button type="button" onClick={copyLink}>
                {copy === '链接已复制' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                <span aria-live="polite">{copy || '复制链接'}</span>
              </button>
            </div>
            <a href={link}>{link}</a>
          </div>
          <small>圣托里尼意象 · AI 创作</small>
        </aside>
      </div>
    </section>
  )
}
