/* eslint-env node */
const { app, BrowserWindow, ipcMain, dialog } = require('electron')
const path = require('path')
const fs = require('fs')
const { autoUpdater } = require('electron-updater')
const log = require('electron-log')

// Cấu hình log cho auto-updater
log.transports.file.level = 'info'
autoUpdater.logger = log

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    title: 'PPTist AI Desktop',
    icon: path.join(__dirname, '../public/logo.png'),
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  })

  if (app.isPackaged) {
    win.loadFile(path.join(__dirname, '../dist/index.html'))
  }
  else {
    win.loadURL('http://localhost:5173')
  }

  // Kiểm tra cập nhật khi app sẵn sàng
  win.once('ready-to-show', () => {
    autoUpdater.checkForUpdatesAndNotify()
  })
}

// IPC Handlers cho việc lưu/mở file cục bộ
ipcMain.handle('save-to-local', async (event, content) => {
  const { filePath } = await dialog.showSaveDialog({
    title: 'Lưu bài trình chiếu',
    defaultPath: 'presentation.pptist',
    filters: [{ name: 'PPTist Files', extensions: ['pptist'] }]
  })

  if (filePath) {
    fs.writeFileSync(filePath, content)
    return { success: true, path: filePath }
  }
  return { success: false }
})

ipcMain.handle('open-local', async () => {
  const { filePaths } = await dialog.showOpenDialog({
    title: 'Mở bài trình chiếu',
    filters: [{ name: 'PPTist Files', extensions: ['pptist'] }],
    properties: ['openFile']
  })

  if (filePaths && filePaths.length > 0) {
    const content = fs.readFileSync(filePaths[0], 'utf-8')
    return { success: true, content, path: filePaths[0] }
  }
  return { success: false }
})

ipcMain.handle('google-search', async (event, query, options = {}) => {
  const { orientation = 'all', page = 1, quality = 'large' } = options
  
  const searchWin = new BrowserWindow({
    show: false,
    width: 1280,
    height: 800,
    webPreferences: {
      offscreen: false
    }
  })
  
  searchWin.setPosition(-2000, -2000)

  try {
    let tbs = quality === 'large' ? 'isz:l' : '' 
    if (orientation === 'landscape') tbs += (tbs ? ',' : '') + 'iar:l'
    else if (orientation === 'portrait') tbs += (tbs ? ',' : '') + 'iar:p'
    else if (orientation === 'square') tbs += (tbs ? ',' : '') + 'iar:s'

    const url = `https://www.google.com/search?q=${encodeURIComponent(query)}&tbm=isch${tbs ? '&tbs=' + encodeURIComponent(tbs) : ''}`
    
    const loadPromise = new Promise((resolve) => {
      const timeout = setTimeout(() => resolve(), 15000)
      searchWin.webContents.once('did-finish-load', () => {
        clearTimeout(timeout)
        resolve()
      })
      searchWin.loadURL(url, {
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
      }).catch(() => {})
    })

    await loadPromise
    await new Promise(r => setTimeout(r, 1500))
    
    // Cuộn xuống nhiều lần và nhấn nút "Xem thêm" nếu có
    const scrollCount = 2 + (page * 2) 
    for (let i = 0; i < scrollCount; i++) {
      await searchWin.webContents.executeJavaScript(`
         (async () => {
           window.scrollTo(0, document.body.scrollHeight);
           // Tìm và nhấn nút "Show more results" (Xem thêm kết quả)
           const moreBtn = document.querySelector('input[type="button"][value="Show more results"], input[value="Xem thêm kết quả"], .mye4qd');
           if (moreBtn) moreBtn.click();
         })()
       `)
      await new Promise(r => setTimeout(r, 1200))
    }

    const images = await searchWin.webContents.executeJavaScript(`
      (() => {
        const results = [];
        const isValid = (url) => url && url.startsWith('http') && !url.includes('google.com/');

        // Lấy các kết quả ảnh từ Classic Google Images (nhiều cấu trúc khác nhau)
        const items = document.querySelectorAll('div[data-ri], div.isv-r, .rg_bx');
        items.forEach(item => {
           try {
             const img = item.querySelector('img');
             const titleEl = item.querySelector('h3, .mVDv7c, .WG9uS');
             const title = titleEl ? titleEl.textContent : (img ? img.alt : '');
             const src = img?.src || img?.dataset?.src || img?.dataset?.iurl;
             
             if (isValid(src) && !results.find(r => r.link === src)) {
                results.push({
                  link: src,
                  title: title,
                  image: { thumbnailLink: src }
                });
             }
           } catch(e) {}
        });

        // Dự phòng quét toàn bộ img
        if (results.length < 20) {
           document.querySelectorAll('img').forEach(img => {
              const src = img.src || img.dataset.src || img.dataset.iurl;
              if (isValid(src) && !results.find(r => r.link === src)) {
                 results.push({
                   link: src,
                   title: img.alt || '',
                   image: { thumbnailLink: src }
                 });
              }
           });
        }

        return results.slice(0, 200);
      })()
    `)
    return { success: true, items: images }
  }
  catch (e) {
    console.error('Browser search error:', e)
    return { success: false, error: e.message }
  }
  finally {
    // Đợi một chút trước khi đóng để tránh crash
    setTimeout(() => {
      if (!searchWin.isDestroyed()) searchWin.destroy()
    }, 500)
  }
})

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// Các sự kiện Auto-updater
autoUpdater.on('update-available', () => {
  log.info('Update available.')
})

autoUpdater.on('update-downloaded', () => {
  log.info('Update downloaded; will install in 5 seconds')
  // Bạn có thể thông báo cho người dùng ở đây trước khi restart
  autoUpdater.quitAndInstall()
})
