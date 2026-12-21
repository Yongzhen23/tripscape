'use strict'

const path = require('node:path')
const { app, BrowserWindow, WebContentsView, Menu, ipcMain, shell } = require('electron')

const DEFAULT_ENTRY = 'https://www.tripscape.site/'
const TOOLBAR_HEIGHT = 44
const USER_AGENT_SUFFIX = 'TripscapeDesktop/1.0'

function resolveEntryUrl() {
  const arg = process.argv.find((a) => a.startsWith('--url='))
  const raw = (arg ? arg.slice(6) : process.env.TRIPSCAPE_URL || DEFAULT_ENTRY).trim()
  try {
    const u = new URL(raw)
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString()
  } catch {
    /* ignore */
  }
  return DEFAULT_ENTRY
}

const ENTRY_URL = resolveEntryUrl()
const SMOKE_TEST = process.argv.includes('--smoke-test')
const ENTRY_HOST = new URL(ENTRY_URL).hostname.toLowerCase()
const ALLOWED_HOSTS = new Set(
  ENTRY_HOST === 'www.tripscape.site' || ENTRY_HOST === 'tripscape.site'
    ? ['www.tripscape.site', 'tripscape.site']
    : [ENTRY_HOST],
)

// 国内主站直连更快，也避免部分本机系统代理节点重置 TLS 握手；若用户显式设置了 TRIPSCAPE_USE_PROXY=1 则保留系统代理
if (process.env.TRIPSCAPE_USE_PROXY !== '1' && ALLOWED_HOSTS.size > 0) {
  app.commandLine.appendSwitch('proxy-bypass-list', Array.from(ALLOWED_HOSTS).join(';'))
}

function isLocalUrl(raw) {
  try {
    const u = new URL(raw)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false
    if (u.username || u.password) return false
    return ALLOWED_HOSTS.has(u.hostname.toLowerCase())
  } catch {
    return false
  }
}

function openExternalSafe(raw) {
  try {
    const u = new URL(raw)
    if ((u.protocol === 'https:' || u.protocol === 'http:') && u.hostname && !u.username && !u.password) {
      void shell.openExternal(u.toString())
    }
  } catch {
    /* ignore */
  }
}

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
}

let mainWindow = null
let contentView = null
let lastUrl = ENTRY_URL
let failed = false
let loading = true
let htmlFullscreen = false
let directFallbackUsed = false

const PROXY_FALLBACK_ERRORS = new Set([-100, -101, -102, -105, -107, -111, -118, -130, -336])

function pushChromeState(errorText = '') {
  if (!mainWindow || mainWindow.isDestroyed()) return
  const wc = contentView?.webContents
  const nav = wc?.navigationHistory
  const canGoBack = nav ? nav.canGoBack() : Boolean(wc?.canGoBack?.())
  const canGoForward = nav ? nav.canGoForward() : Boolean(wc?.canGoForward?.())
  const title = (wc && !wc.isDestroyed() ? wc.getTitle() : '') || '此程 Tripscape'
  mainWindow.webContents.send('nav:state', {
    canGoBack,
    canGoForward,
    title,
    host: ENTRY_HOST,
    loading,
    failed,
    errorText,
  })
}

function layoutView() {
  if (!mainWindow || mainWindow.isDestroyed() || !contentView) return
  if (failed) {
    contentView.setBounds({ x: 0, y: TOOLBAR_HEIGHT, width: 0, height: 0 })
    return
  }
  const [w, h] = mainWindow.getContentSize()
  const top = htmlFullscreen ? 0 : TOOLBAR_HEIGHT
  contentView.setBounds({ x: 0, y: top, width: Math.max(0, w), height: Math.max(0, h - top) })
}

function buildMenu() {
  const template = [
    {
      label: '导航',
      submenu: [
        {
          label: '后退',
          accelerator: 'Alt+Left',
          click: () => contentView?.webContents.navigationHistory?.goBack(),
        },
        {
          label: '前进',
          accelerator: 'Alt+Right',
          click: () => contentView?.webContents.navigationHistory?.goForward(),
        },
        {
          label: '刷新',
          accelerator: 'F5',
          click: () => reloadCurrent(),
        },
        {
          label: '刷新（快捷键）',
          accelerator: 'CmdOrCtrl+R',
          visible: false,
          click: () => reloadCurrent(),
        },
        {
          label: '此程首页',
          accelerator: 'Alt+Home',
          click: () => loadPage(ENTRY_URL),
        },
        { type: 'separator' },
        {
          label: '在浏览器中打开当前页面',
          click: () => {
            const cur = contentView?.webContents.getURL() || ENTRY_URL
            openExternalSafe(isLocalUrl(cur) ? cur : ENTRY_URL)
          },
        },
        { type: 'separator' },
        {
          label: '切换全屏',
          accelerator: 'F11',
          click: () => {
            if (!mainWindow) return
            mainWindow.setFullScreen(!mainWindow.isFullScreen())
          },
        },
        { role: 'quit', label: '退出此程', accelerator: 'CmdOrCtrl+Q' },
      ],
    },
    {
      label: '编辑',
      submenu: [
        { role: 'undo', label: '撤销' },
        { role: 'redo', label: '重做' },
        { type: 'separator' },
        { role: 'cut', label: '剪切' },
        { role: 'copy', label: '复制' },
        { role: 'paste', label: '粘贴' },
        { role: 'selectAll', label: '全选' },
      ],
    },
  ]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

function loadPage(url) {
  if (!contentView) return
  failed = false
  loading = true
  lastUrl = url
  layoutView()
  pushChromeState()
  contentView.webContents.loadURL(url).catch(() => {})
}

function reloadCurrent() {
  if (!contentView) return
  if (failed) {
    loadPage(lastUrl)
  } else {
    loading = true
    pushChromeState()
    contentView.webContents.reload()
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1380,
    height: 880,
    minWidth: 480,
    minHeight: 420,
    title: '此程 Tripscape',
    icon: path.join(__dirname, 'build', 'icon.png'),
    backgroundColor: '#fbfaf4',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  mainWindow.setMenuBarVisibility(false)

  contentView = new WebContentsView({
    webPreferences: {
      partition: 'persist:tripscape-online',
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  })

  const wc = contentView.webContents
  const baseUa = wc.getUserAgent()
  if (!baseUa.includes(USER_AGENT_SUFFIX)) {
    wc.setUserAgent(`${baseUa} ${USER_AGENT_SUFFIX}`)
  }

  wc.session.setPermissionRequestHandler((_wc, _permission, callback) => callback(false))

  wc.setWindowOpenHandler(({ url }) => {
    openExternalSafe(url)
    return { action: 'deny' }
  })

  wc.on('will-navigate', (event, url) => {
    if (isLocalUrl(url)) {
      lastUrl = url
      return
    }
    event.preventDefault()
    openExternalSafe(url)
  })

  wc.on('did-start-loading', () => {
    loading = true
    pushChromeState()
  })

  let smokeDone = false
  wc.on('did-stop-loading', () => {
    loading = false
    pushChromeState()
    if (SMOKE_TEST && !failed && !smokeDone) {
      const currentUrl = wc.getURL()
      const currentTitle = wc.getTitle()
      if (isLocalUrl(currentUrl)) {
        smokeDone = true
        process.stdout.write(JSON.stringify({ ok: true, url: currentUrl, title: currentTitle }) + '\n')
        setTimeout(() => app.exit(0), 50)
      }
    }
  })

  wc.on('did-navigate', (_event, url) => {
    if (isLocalUrl(url)) lastUrl = url
    failed = false
    layoutView()
    pushChromeState()
  })

  wc.on('did-navigate-in-page', (_event, url) => {
    if (isLocalUrl(url)) lastUrl = url
    pushChromeState()
  })

  wc.on('page-title-updated', (_event, title) => {
    if (title && mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setTitle(title)
    }
    pushChromeState()
  })

  wc.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame || errorCode === -3) return
    if (validatedURL && isLocalUrl(validatedURL)) lastUrl = validatedURL
    if (!directFallbackUsed && PROXY_FALLBACK_ERRORS.has(errorCode)) {
      directFallbackUsed = true
      wc.session
        .setProxy({ mode: 'direct' })
        .then(() => wc.session.closeAllConnections())
        .then(() => {
          if (contentView && !wc.isDestroyed()) {
            wc.loadURL(lastUrl).catch(() => {})
          }
        })
        .catch(() => {})
      return
    }
    failed = true
    loading = false
    layoutView()
    pushChromeState(`${errorDescription} (${errorCode})`)
    if (SMOKE_TEST) {
      process.stderr.write(`SMOKE_FAIL: ${errorDescription} (${errorCode})\n`)
      app.exit(1)
    }
  })

  wc.on('enter-html-full-screen', () => {
    htmlFullscreen = true
    layoutView()
  })

  wc.on('leave-html-full-screen', () => {
    htmlFullscreen = false
    layoutView()
  })

  mainWindow.contentView.addChildView(contentView)
  mainWindow.on('resize', layoutView)
  mainWindow.on('maximize', layoutView)
  mainWindow.on('unmaximize', layoutView)
  mainWindow.on('enter-full-screen', layoutView)
  mainWindow.on('leave-full-screen', layoutView)

  mainWindow.once('ready-to-show', () => {
    layoutView()
    if (!SMOKE_TEST) mainWindow.show()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
    contentView = null
  })

  mainWindow.webContents.once('did-finish-load', () => {
    layoutView()
    pushChromeState()
    loadPage(ENTRY_URL)
  })

  void mainWindow.loadFile(path.join(__dirname, 'toolbar.html'))
}

ipcMain.on('nav:back', () => contentView?.webContents.navigationHistory?.goBack())
ipcMain.on('nav:forward', () => contentView?.webContents.navigationHistory?.goForward())
ipcMain.on('nav:reload', () => reloadCurrent())
ipcMain.on('nav:retry', () => loadPage(lastUrl))
ipcMain.on('nav:home', () => loadPage(ENTRY_URL))
ipcMain.on('nav:open-external', () => {
  const cur = contentView?.webContents.getURL() || ENTRY_URL
  openExternalSafe(isLocalUrl(cur) ? cur : ENTRY_URL)
})

app.on('second-instance', () => {
  if (!mainWindow) return
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.focus()
})

app.whenReady().then(() => {
  buildMenu()
  createWindow()
})

app.on('window-all-closed', () => {
  app.quit()
})
