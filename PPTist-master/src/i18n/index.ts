import { createI18n } from 'vue-i18n'
import en from '../locales/en-US'
import vi from '../locales/vi-VN'

const messages = {
  'en-US': en,
  'vi-VN': vi,
}

const i18n = createI18n({
  legacy: false,
  locale: localStorage.getItem('lang') || 'vi-VN',
  fallbackLocale: 'vi-VN',
  messages,
})

export default i18n
