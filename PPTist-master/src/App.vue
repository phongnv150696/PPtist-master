<template>
  <template v-if="isInitialized">
    <!-- Bypass đăng nhập: Vào thẳng Dashboard -->
    <!-- Chế độ Dashboard mới -->
    <template v-if="true">
      <Screen v-if="screening" />
      <Dashboard v-else-if="viewMode === 'dashboard'" />
      <Editor v-else-if="_isPC" />
      <Mobile v-else />
    </template>
  </template>

  <div v-else class="init-loading">
    <div class="init-logo-wrapper">
      <img class="init-logo" src="/logo.png" alt="Logo" />
      <div class="init-brand">PPTarmy</div>
    </div>
    <div v-if="initTimeout" class="force-start-box">
      <button
        @click="forceStart()"
        style="padding: 12px 24px; background: linear-gradient(135deg, #6366f1, #a855f7); color: #fff; border: none; border-radius: 8px; cursor: pointer; font-weight: bold; font-size: 16px; box-shadow: 0 4px 10px rgba(99,102,241,0.3);"
      >
        VÀO ỨNG DỤNG NGAY
      </button>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, provide } from 'vue'
import { storeToRefs } from 'pinia'
import { nanoid } from 'nanoid'
import { useScreenStore, useMainStore, useSnapshotStore, useSlidesStore, useAuthStore } from '@/store'
import { LOCALSTORAGE_KEY_DISCARDED_DB } from '@/configs/storage'
import { db, deleteDiscardedDB } from '@/utils/database'
import { isPC } from '@/utils/common'
import api from '@/services'

import Editor from './views/Editor/index.vue'
import Dashboard from './views/Dashboard/index.vue'
import Screen from './views/Screen/index.vue'
import Mobile from './views/Mobile/index.vue'
import AuthOverlay from './views/Auth/index.vue'

const _isPC = isPC()

const authStore = useAuthStore()
const mainStore = useMainStore()
const slidesStore = useSlidesStore()
const snapshotStore = useSnapshotStore()
const screenStore = useScreenStore()
const { databaseId, isInitialized, viewMode } = storeToRefs(mainStore)
const { slides } = storeToRefs(slidesStore)
const { screening } = storeToRefs(screenStore)
const { isLoggedIn } = storeToRefs(authStore)

const isAudienceMode = new URLSearchParams(window.location.search).get('mode') === 'audience'
const isElectron = navigator.userAgent.toLowerCase().indexOf(' electron/') > -1

if (import.meta.env.MODE !== 'development') {
  window.onbeforeunload = () => false
}

const initTimeout = ref(false)
const showAuth = ref(false)
const authMode = ref<'login' | 'register'>('login')
const forceShowLanding = ref(isElectron ? false : false) // Vẫn để false mặc định, nhưng có thể điều chỉnh sau

// Nếu là Electron, bỏ qua Landing page
if (isElectron) {
  console.log('[ELECTRON] Running in Desktop mode')
}

const goHome = () => {
  console.log('[NAV] Returning to Dashboard')
  mainStore.setViewMode('dashboard')
}

const openAuth = (mode: 'login' | 'register' = 'login') => {
  authMode.value = mode
  showAuth.value = true
}

provide('openAuth', openAuth)
provide('goHome', goHome)

// Debugging state changes
import { watch } from 'vue'
watch(forceShowLanding, (val) => {
  console.log('[STATE] forceShowLanding changed to:', val)
})

onMounted(async () => {
  // Lắng nghe sự kiện logout từ axios interceptor (khi nhận 401)
  window.addEventListener('pptist:logout', () => {
    authStore.logout()
  })

  const timeoutId = setTimeout(() => {
    initTimeout.value = true
  }, 3000)

  if (isAudienceMode) {
    slidesStore.setSlides([{
      id: nanoid(10),
      elements: [],
    }])
    screenStore.setScreening(true)
    clearTimeout(timeoutId)
  }
  else {
    try {
      console.log('[INIT] Starting application...')
      const snapshots = await db.snapshots.toArray().catch((e) => {
        console.error('[INIT] IndexedDB Error:', e)
        return []
      })
      
      if (snapshots && snapshots.length > 0) {
        console.log('[INIT] Loading from Snapshots')
        const latestSnapshot = snapshots[snapshots.length - 1]
        slidesStore.setSlides(latestSnapshot.slides)
        slidesStore.updateSlideIndex(latestSnapshot.index || 0)
        snapshotStore.setSnapshotCursor(snapshots.length - 1)
        snapshotStore.setSnapshotLength(snapshots.length)
      }
      else {
        console.log('[INIT] Loading Mock Data')
        const slides = await api.getMockData('slides').catch((e) => {
          console.error('[INIT] Mock Data Error:', e)
          return null
        })
        if (slides) {
          slidesStore.setSlides(slides)
          await snapshotStore.initSnapshotDatabase().catch(() => {})
        }
        else {
          console.warn('[INIT] Using fallback empty slide')
          slidesStore.setSlides([{ id: nanoid(10), elements: [] }])
        }
      }
    }
    catch (err) {
      console.error('[INIT] General Error:', err)
      slidesStore.setSlides([{ id: nanoid(10), elements: [] }])
    }
    finally {
      clearTimeout(timeoutId)
      try {
        api.remoteLog('Frontend Connected & Initialized', 'info')
      }
      catch (e) {}
      // Ensure we have at least 1 slide before showing the app to avoid blank screen
      if (slidesStore.slides.length === 0) {
        slidesStore.setSlides([{ id: nanoid(10), elements: [] }])
      }
      mainStore.setInitialized(true)
      await deleteDiscardedDB().catch(() => {})
    }
  }
})

const forceStart = () => {
  slidesStore.setSlides([{ id: nanoid(10), elements: [] }])
  mainStore.setInitialized(true)
}

// 应用注销时向 localStorage 中记录下本次 indexedDB 的数据库ID，用于之后清除数据库
window.addEventListener('beforeunload', () => {
  const discardedDB = localStorage.getItem(LOCALSTORAGE_KEY_DISCARDED_DB)
  const discardedDBList: string[] = discardedDB ? JSON.parse(discardedDB) : []

  discardedDBList.push(databaseId.value)

  const newDiscardedDB = JSON.stringify(discardedDBList)
  localStorage.setItem(LOCALSTORAGE_KEY_DISCARDED_DB, newDiscardedDB)
})
</script>

<style lang="scss">
#app {
  height: 100%;
}
.init-loading {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 9999;
  background: #fff;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;

  .init-logo-wrapper {
    display: flex;
    flex-direction: column;
    align-items: center;
    animation: init-pulse 1.5s ease-in-out infinite;
  }

  .init-logo {
    width: 150px;
    height: 150px;
    border-radius: 36px;
    object-fit: cover;
  }

  .init-brand {
    margin-top: 20px;
    font-size: 40px;
    font-weight: 800;
    background: linear-gradient(135deg, #6366f1, #a855f7);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }

  .force-start-box {
    margin-top: 40px;
    text-align: center;
    z-index: 10000;
  }

  @keyframes init-pulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50% { opacity: 0.7; transform: scale(0.95); }
  }
}
</style>