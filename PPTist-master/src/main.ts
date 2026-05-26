import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'

import 'prosemirror-view/style/prosemirror.css'
import 'animate.css'
import '@/assets/styles/prosemirror.scss'
import '@/assets/styles/global.scss'
import '@/assets/styles/font.scss'

import Directive from '@/directive'
import i18n from '@/i18n'

const app = createApp(App)

// Global Error Logging for Debugging (Lazy loaded to avoid circular deps)
window.onerror = (message, source, lineno, colno, error) => {
  import('@/services').then(({ default: api }) => {
    api.remoteLog(`GLOBAL_ERROR: ${message}`, 'error', { source, lineno, colno, stack: error?.stack })
  }).catch(() => {})
}
window.onunhandledrejection = (event) => {
  import('@/services').then(({ default: api }) => {
    api.remoteLog(`UNHANDLED_PROMISE: ${event.reason?.message || event.reason}`, 'error', { stack: event.reason?.stack })
  }).catch(() => {})
}

app.use(Directive)
app.use(createPinia())
app.use(i18n)
app.mount('#app')
