import { defineStore } from 'pinia'

interface User {
  email: string
  isAdmin: boolean
}

export interface AuthState {
  token: string | null
  user: User | null
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    token: localStorage.getItem('pptist_token'),
    user: JSON.parse(localStorage.getItem('pptist_user') || 'null'),
  }),
  getters: {
    isLoggedIn: (state) => !!state.token,
  },
  actions: {
    setAuth(token: string, user: User) {
      this.token = token
      this.user = user
      localStorage.setItem('pptist_token', token)
      localStorage.setItem('pptist_user', JSON.stringify(user))
    },
    logout() {
      this.token = null
      this.user = null
      localStorage.removeItem('pptist_token')
      localStorage.removeItem('pptist_user')
      // Vue reactivity tự cập nhật UI — không cần reload cứng
    },
  },
})
