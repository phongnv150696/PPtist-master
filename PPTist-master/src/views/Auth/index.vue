<template>
  <div class="auth-container">
    <!-- Left: Branding Panel -->
    <div class="brand-panel">
      <div class="brand-content">
        <div class="brand-logo">
          <img src="/logo.png" alt="PPTarmy" class="logo-img" />
        </div>
        <h1 class="brand-title">PPTarmy</h1>
        <p class="brand-tagline">Sáng tạo bài thuyết trình<br />chuyên nghiệp với AI</p>
        <div class="brand-features">
          <div class="feature-item">
            <i-icon-park-outline:check-one class="feature-icon" />
            <span>Tạo slide tự động bằng AI</span>
          </div>
          <div class="feature-item">
            <i-icon-park-outline:check-one class="feature-icon" />
            <span>Chuyên nghiệp, đa định dạng</span>
          </div>
          <div class="feature-item">
            <i-icon-park-outline:check-one class="feature-icon" />
            <span>Miễn phí, không cần thẻ tín dụng</span>
          </div>
        </div>
      </div>
      <!-- Decorative orbs -->
      <div class="orb orb-1"></div>
      <div class="orb orb-2"></div>
      <div class="orb orb-3"></div>
    </div>

    <!-- Right: Auth Form -->
    <div class="form-panel">
      <div class="form-wrapper">
        <div class="form-header">
          <div class="form-logo-mobile">
            <img src="/logo.png" alt="PPTarmy" class="logo-img-small" />
            <span class="form-brand-name">PPTarmy</span>
          </div>
          <h2 class="form-title">{{ modeText }}</h2>
          <p class="form-subtitle">{{ modeSubtext }}</p>
        </div>

        <div class="form-body">
          <transition name="fade-slide" mode="out-in">
            <!-- LOGIN MODE -->
            <div v-if="mode === 'login'" :key="'login'" class="form-group">
              <div class="input-wrapper">
                <i-icon-park-outline:mail class="input-icon" />
                <input v-model="form.email" type="email" placeholder="Email" class="auth-input" />
              </div>
              <div class="input-wrapper">
                <i-icon-park-outline:lock class="input-icon" />
                <input v-model="form.password" type="password" placeholder="Mật khẩu" class="auth-input" />
              </div>
              <button @click="handleLogin" :disabled="loading" class="auth-btn primary">
                {{ loading ? 'Đang xử lý...' : 'Đăng nhập' }}
              </button>
              <div class="auth-footer">
                <span @click="mode = 'register'">Đăng ký tài khoản</span>
                <span @click="mode = 'forgot'">Quên mật khẩu?</span>
              </div>
            </div>

            <!-- REGISTER MODE -->
            <div v-else-if="mode === 'register'" :key="'register'" class="form-group">
              <div class="input-wrapper">
                <i-icon-park-outline:mail class="input-icon" />
                <input v-model="form.email" type="email" placeholder="Email" class="auth-input" />
              </div>
              <div class="input-wrapper">
                <i-icon-park-outline:lock class="input-icon" />
                <input v-model="form.password" type="password" placeholder="Mật khẩu" class="auth-input" />
              </div>
              <button @click="handleRegister" :disabled="loading" class="auth-btn primary">
                {{ loading ? 'Đang gửi mã...' : 'Nhận mã xác minh' }}
              </button>
              <div class="auth-footer">
                <span @click="mode = 'login'">Quay lại Đăng nhập</span>
              </div>
            </div>

            <!-- VERIFY MODE -->
            <div v-else-if="mode === 'verify'" :key="'verify'" class="form-group">
              <p class="info-text">Mã xác minh đã được gửi tới <b>{{ form.email }}</b></p>
              <input v-model="form.code" type="text" maxlength="6" placeholder="Mã 6 số" class="auth-input code-input" />
              <button @click="handleVerify" :disabled="loading" class="auth-btn primary">
                Xác nhận
              </button>
              <div class="auth-footer">
                <span @click="mode = 'register'">Gửi lại mã</span>
              </div>
            </div>

            <!-- FORGOT MODE -->
            <div v-else-if="mode === 'forgot'" :key="'forgot'" class="form-group">
              <div class="input-wrapper">
                <i-icon-park-outline:mail class="input-icon" />
                <input v-model="form.email" type="email" placeholder="Email của bạn" class="auth-input" />
              </div>
              <button @click="handleForgot" :disabled="loading" class="auth-btn primary">
                Khôi phục mật khẩu
              </button>
              <div class="auth-footer">
                <span @click="mode = 'login'">Quay lại Đăng nhập</span>
              </div>
            </div>
          </transition>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, reactive } from 'vue'
import { useAuthStore } from '@/store'
import api from '@/services'
import message from '@/utils/message'

type AuthMode = 'login' | 'register' | 'verify' | 'forgot'

const props = defineProps<{
  initialMode?: 'login' | 'register'
  closable?: boolean
}>()

const emit = defineEmits(['close'])

const authStore = useAuthStore()
const mode = ref<AuthMode>(props.initialMode || 'login')
const closable = computed(() => props.closable !== false)
const loading = ref(false)

const form = reactive({
  email: '',
  password: '',
  code: ''
})

const modeText = computed(() => {
  if (mode.value === 'login') return 'Đăng nhập'
  if (mode.value === 'register') return 'Đăng ký tài khoản'
  if (mode.value === 'verify') return 'Xác minh tài khoản'
  return 'Khôi phục mật khẩu'
})

const modeSubtext = computed(() => {
  if (mode.value === 'login') return 'Chào mừng bạn trở lại với PPTarmy'
  if (mode.value === 'register') return 'Tham gia PPTarmy ngay'
  if (mode.value === 'verify') return 'Nhập mã xác minh đã gửi tới email'
  return 'Nhập email để khôi phục quyền truy cập'
})

const handleLogin = async () => {
  if (!form.email || !form.password) return message.error('Vui lòng điền đủ thông tin')
  loading.value = true
  try {
    const res: any = await api.login(form.email, form.password)
    if (res.token) {
      authStore.setAuth(res.token, res.user)
      message.success('Đăng nhập thành công!')
      emit('close')
    }
  }
  catch (err: any) {
    message.error(err.response?.data?.error || 'Lỗi đăng nhập')
  }
  finally {
    loading.value = false
  }
}

const handleRegister = async () => {
  if (!form.email || !form.password) return message.error('Vui lòng điền đủ thông tin')
  loading.value = true
  try {
    await api.register(form.email, form.password)
    mode.value = 'verify'
    message.success('Mã xác minh đã được gửi!')
  }
  catch (err: any) {
    message.error(err.response?.data?.error || 'Lỗi đăng ký')
  }
  finally {
    loading.value = false
  }
}

const handleVerify = async () => {
  if (!form.code) return message.error('Vui lòng nhập mã')
  loading.value = true
  try {
    const res: any = await api.verifyEmail(form.email, form.code)
    if (res.token) {
      authStore.setAuth(res.token, res.user)
      message.success('Xác minh thành công!')
      emit('close')
    }
  }
  catch (err: any) {
    message.error(err.response?.data?.error || 'Mã xác minh không đúng')
  }
  finally {
    loading.value = false
  }
}

const handleForgot = () => {
  message.info('Tính năng này đang được phát triển')
}
</script>

<style lang="scss" scoped>
.auth-container {
  --color-primary: #6366f1;
  --color-secondary: #a855f7;
  --color-accent: #10b981;
  --color-text: #1e293b;
  --color-muted: #64748b;
  --color-border: #e2e8f0;
  --color-surface: #ffffff;
  --color-bg: #f8fafc;
  --rounded-md: 14px;
  --rounded-lg: 28px;

  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  z-index: 99999;
  overflow: hidden;
}

/* ===== LEFT: BRAND PANEL ===== */
.brand-panel {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  background: linear-gradient(135deg, #f0f4ff 0%, #e8eeff 40%, #f5f0ff 100%);
  overflow: hidden;
  padding: 40px;
}

.brand-content {
  position: relative;
  z-index: 2;
  text-align: center;
  color: #1e293b;
  max-width: 420px;
}

.brand-logo {
  margin-bottom: 24px;

  .logo-img {
    width: 96px;
    height: 96px;
    border-radius: 24px;
    box-shadow: 0 8px 32px rgba(99, 102, 241, 0.15);
    object-fit: cover;
  }
}

.brand-title {
  font-size: 48px;
  font-weight: 800;
  margin: 0 0 12px;
  letter-spacing: -1px;
  background: linear-gradient(135deg, #6366f1, #a855f7);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.brand-tagline {
  font-size: 18px;
  line-height: 1.6;
  color: #475569;
  margin: 0 0 40px;
}

.brand-features {
  display: flex;
  flex-direction: column;
  gap: 16px;
  text-align: left;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 15px;
  color: #334155;

  .feature-icon {
    flex-shrink: 0;
    width: 24px;
    height: 24px;
    background: rgba(99, 102, 241, 0.1);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    color: #6366f1;
  }
}

/* Decorative gradient orbs */
.orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  pointer-events: none;
}

.orb-1 {
  width: 300px;
  height: 300px;
  background: #c7d2fe;
  top: -80px;
  left: -80px;
  opacity: 0.5;
}

.orb-2 {
  width: 250px;
  height: 250px;
  background: #ddd6fe;
  bottom: -60px;
  right: -40px;
  opacity: 0.5;
}

.orb-3 {
  width: 200px;
  height: 200px;
  background: #a5b4fc;
  top: 50%;
  left: 60%;
  transform: translate(-50%, -50%);
  opacity: 0.25;
}

/* ===== RIGHT: FORM PANEL ===== */
.form-panel {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-bg);
  padding: 40px;
}

.form-wrapper {
  width: 100%;
  max-width: 400px;
}

.form-header {
  margin-bottom: 32px;
}

.form-logo-mobile {
  display: none;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;

  .logo-img-small {
    width: 36px;
    height: 36px;
    border-radius: 10px;
    object-fit: cover;
  }

  .form-brand-name {
    font-size: 20px;
    font-weight: 700;
    background: linear-gradient(135deg, var(--color-primary), var(--color-secondary));
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }
}

.form-title {
  font-size: 28px;
  font-weight: 700;
  color: var(--color-text);
  margin: 0 0 8px;
}

.form-subtitle {
  font-size: 15px;
  color: var(--color-muted);
  margin: 0;
}

.form-body {
  width: 100%;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.input-wrapper {
  position: relative;

  .input-icon {
    position: absolute;
    left: 16px;
    top: 50%;
    transform: translateY(-50%);
    color: #94a3b8;
    font-size: 18px;
  }
}

.auth-input {
  width: 100%;
  box-sizing: border-box;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  padding: 14px 16px 14px 48px;
  border-radius: var(--rounded-md);
  color: var(--color-text);
  font-size: 15px;
  outline: none;
  transition: all 0.3s;

  &:focus {
    border-color: var(--color-primary);
    box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.1);
  }

  &::placeholder {
    color: #94a3b8;
  }
}

.code-input {
  padding: 16px;
  text-align: center;
  letter-spacing: 12px;
  font-size: 26px;
  font-weight: 800;
  color: var(--color-primary);
}

.auth-btn {
  padding: 14px;
  border-radius: var(--rounded-md);
  border: none;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.3s;
  margin-top: 4px;

  &.primary {
    background: linear-gradient(135deg, var(--color-primary), var(--color-secondary));
    color: #fff;

    &:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 8px 24px rgba(99, 102, 241, 0.35);
    }

    &:active {
      transform: translateY(0);
    }
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
}

.auth-footer {
  margin-top: 16px;
  display: flex;
  justify-content: center;
  gap: 24px;
  font-size: 14px;
  color: var(--color-muted);

  span {
    cursor: pointer;
    font-weight: 500;
    transition: all 0.2s;

    &:hover {
      color: var(--color-primary);
      text-decoration: underline;
    }
  }
}

.info-text {
  color: #475569;
  font-size: 14px;
  margin-bottom: 8px;
}

/* Animations */
.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: all 0.3s ease;
}

.fade-slide-enter-from {
  opacity: 0;
  transform: translateX(20px);
}

.fade-slide-leave-to {
  opacity: 0;
  transform: translateX(-20px);
}

/* ===== RESPONSIVE ===== */
@media (max-width: 768px) {
  .auth-container {
    flex-direction: column;
  }

  .brand-panel {
    flex: none;
    padding: 32px 24px;
    min-height: auto;

    .brand-logo .logo-img {
      width: 64px;
      height: 64px;
      border-radius: 16px;
    }

    .brand-title {
      font-size: 32px;
    }

    .brand-tagline {
      font-size: 15px;
      margin-bottom: 24px;
    }

    .brand-features {
      display: none;
    }
  }

  .form-panel {
    flex: 1;
    padding: 24px;
  }

  .form-logo-mobile {
    display: flex;
  }

  .form-title {
    font-size: 24px;
  }
}
</style>
