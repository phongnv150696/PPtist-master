import axios from 'axios'
import i18n from '@/i18n'
import message from '@/utils/message'

const instance = axios.create({ timeout: 1000 * 300 })

instance.interceptors.request.use(
  config => {
    const token = localStorage.getItem('pptist_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  error => Promise.reject(error)
)

instance.interceptors.response.use(
  response => {
    if (response.status >= 200 && response.status < 400) {
      return Promise.resolve(response.data)
    }

    message.error(i18n.global.t('toast.unknownError'))
    return Promise.reject(response)
  },
  error => {
    if (error && error.response) {
      // Bỏ qua 401 cho các endpoint xác thực
      const isAuthEndpoint = error.config?.url?.includes('/api/auth/')
      if (error.response.status === 401 && !isAuthEndpoint) {
        localStorage.removeItem('pptist_token')
        localStorage.removeItem('pptist_user')
        // Không reload cứng — để Vue reactivity tự cập nhật UI
        window.dispatchEvent(new CustomEvent('pptist:logout'))
      }
      if (error.response.status >= 400 && error.response.status < 500) {
        return Promise.reject(error.message)
      }
      else if (error.response.status >= 500) {
        return Promise.reject(error.message)
      }
      
      message.error(i18n.global.t('toast.serverError'))
      return Promise.reject(error.message)
    }

    message.error(i18n.global.t('toast.timeoutError'))
    return Promise.reject(error)
  }
)

export default instance