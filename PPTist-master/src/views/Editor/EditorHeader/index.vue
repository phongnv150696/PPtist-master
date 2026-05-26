<template>
  <div class="editor-header">
    <div class="left">
      <Popover trigger="click" placement="bottom-start" v-model:value="mainMenuVisible">
        <template #content>
          <div class="main-menu">
            <PopoverMenuItem class="popover-menu-item ai-item" @click="openAIPPTDialog(); mainMenuVisible = false">
              <i-custom:click class="icon" /> 
              <span class="text">{{ $t('header.aippt') }}</span>
              <span class="sub">{{ $t('header.aipptSubtitle') }}</span>
            </PopoverMenuItem>

            <Divider :margin="5" />

            <div class="import-menu-item">
              <FileInput class="import-trigger" accept="application/vnd.openxmlformats-officedocument.presentationml.presentation" @change="files => {
                importPPTXFile(files, { cover: importOverwrite })
                mainMenuVisible = false
              }">
                <i-icon-park-outline:upload class="icon" />
                <span class="text">{{ $t('header.importFile') }} (PPTX)</span>
              </FileInput>
              <Checkbox class="compact-check" v-model:value="importOverwrite">{{ $t('header.importOverwrite') }}</Checkbox>
            </div>


            <Divider :margin="5" />

            <PopoverMenuItem class="popover-menu-item" @click="setDialogForExport('pptx')">
              <i-icon-park-outline:download class="icon" /> {{ $t('header.export') }}
            </PopoverMenuItem>
            
            <PopoverMenuItem class="popover-menu-item" @click="resetSlides(); mainMenuVisible = false">
              <i-icon-park-outline:refresh class="icon" /> {{ $t('header.resetSlides') }}
            </PopoverMenuItem>
            
            <PopoverMenuItem class="popover-menu-item" @click="openMarkupPanel(); mainMenuVisible = false">
              <i-icon-park-outline:mark class="icon" /> {{ $t('header.markup') }}
            </PopoverMenuItem>
            
            <PopoverMenuItem class="popover-menu-item" @click="mainMenuVisible = false; hotkeyDrawerVisible = true">
              <i-icon-park-outline:command class="icon" /> {{ $t('header.hotkeys') }}
            </PopoverMenuItem>
            
            <PopoverMenuItem class="popover-menu-item" @click="goLink('https://github.com/pipipi-pikachu/PPTist/issues')">
              <i-icon-park-outline:comment class="icon" /> {{ $t('header.feedback') }}
            </PopoverMenuItem>

            <Divider :margin="5" />
            <div class="statement">{{ $t('header.statement') }}</div>
          </div>
        </template>
        <div class="menu-item"><i-icon-park-outline:hamburger-button class="icon" /></div>
      </Popover>

      <div class="back-dashboard" @click="goHomeAction()" v-tooltip="'Quay lại Dashboard'">
        <i-icon-park-outline:left class="icon" />
      </div>

      <div class="logo-box" @click="goHomeAction()">
        <img src="/logo.png" alt="Logo" class="logo-img" />
      </div>

      <div class="title">
        <Input 
          class="title-input" 
          ref="titleInputRef"
          v-model:value="titleValue" 
          @blur="handleUpdateTitle()" 
          v-if="editingTitle" 
        ></Input>
        <div 
          class="title-text"
          @click="startEditTitle()"
          :title="title"
          v-else
        >{{ title }}</div>
      </div>
    </div>

    <div class="right">
      <div class="group-menu-item">
        <div class="menu-item" v-tooltip="$t('header.presentation')" @click="enterScreening()">
          <i-icon-park-outline:ppt class="icon" />
        </div>
        <Popover trigger="click" center>
          <template #content>
            <PopoverMenuItem class="popover-menu-item" @click="enterScreeningFromStart()"><i-icon-park-outline:slide-two class="icon" /> {{ $t('header.startFromBeginning') }}</PopoverMenuItem>
            <PopoverMenuItem class="popover-menu-item" @click="enterScreening()"><i-icon-park-outline:ppt class="icon" /> {{ $t('header.startFromCurrent') }}</PopoverMenuItem>
          </template>
          <div class="arrow-btn"><i-icon-park-outline:down class="arrow" /></div>
        </Popover>
      </div>
      <div class="menu-item" v-tooltip="$t('header.saveChanges')" @click="saveToCloud()">
        <i-icon-park-outline:check class="icon" v-if="currentProjectId" />
        <i-icon-park-outline:upload class="icon" v-else />
      </div>
      <div class="menu-item" v-tooltip="$t('header.saveAsNew')" @click="saveAsNew()" v-if="currentProjectId">
        <i-icon-park-outline:copy-one class="icon" />
      </div>
      <div class="menu-item" v-tooltip="$t('header.saveAsTemplate')" @click="saveAsTemplate()">
        <i-icon-park-outline:star class="icon" />
      </div>
      <div class="menu-item" v-tooltip="$t('header.projectList')" @click="projectListVisible = true">
        <i-icon-park-outline:plus class="icon" />
      </div>

      <Popover trigger="click" center v-model:value="projectListVisible">
        <template #content>
          <div class="main-menu" style="width: 250px; max-height: 400px; overflow-y: auto;">
            <div class="popover-menu-item" style="border-bottom: 2px solid #eee; margin-bottom: 5px; color: #4472c4; font-weight: bold;" @click="createNewProject()">
              <i-icon-park-outline:plus class="icon" /> {{ $t('header.createNewProject') }}
            </div>
            <div class="import-label" style="padding: 10px;">{{ currentProjectId ? $t('header.openProject') : $t('header.savedProject') }}</div>
            <div 
              v-for="proj in mainStore.projectList" 
              :key="proj.id" 
              class="popover-menu-item project-item" 
              :class="{ 'active': currentProjectId === proj.id }"
            >
              <div class="project-info" @click="loadProject(proj.id)">
                <i-icon-park-outline:ppt class="icon" /> 
                <div style="display: flex; flex-direction: column;">
                  <span>{{ proj.title }}</span>
                  <span style="font-size: 10px; color: #999;">{{ new Date(proj.updatedAt).toLocaleString() }}</span>
                </div>
              </div>
              <div class="project-del" v-tooltip="$t('header.deleteProject')" @click.stop="deleteProject(proj.id)">
                <i-icon-park-outline:delete-five class="icon-del" />
              </div>
            </div>
            <div v-if="!mainStore.projectList.length" style="padding: 20px; text-align: center; color: #999; font-style: italic;">
              {{ $t('header.noProject') }}
            </div>
          </div>
        </template>
        <div class="menu-item" v-tooltip="$t('header.projectListTitle')">
          <i-icon-park-outline:hamburger-button class="icon" />
        </div>
      </Popover>

      <div class="menu-item" v-if="isElectron" v-tooltip="'Mở từ máy tính'" @click="openLocalFile()">
        <i-icon-park-outline:folder-open class="icon" />
      </div>
      <div class="menu-item" v-if="isElectron" v-tooltip="'Lưu vào máy tính'" @click="saveLocalFile()">
        <i-icon-park-outline:save-one class="icon" />
      </div>

      <FileInput @change="files => quickInsertImage(Array.from(files))">
        <div class="menu-item" v-tooltip="$t('header.quickInsertImage')">
          <i-icon-park-outline:pic class="icon" />
        </div>
      </FileInput>
      <div class="menu-item" v-tooltip="$t('header.aiGenerate')" @click="openAIPPTDialog(); mainMenuVisible = false">
        <span class="text ai">AI</span>
      </div>
      <div class="menu-item" v-tooltip="$t('header.templateGallery')" @click="mainStore.setTemplateGalleryState(true)">
        <i-icon-park-outline:application-two class="icon" />
      </div>

      <div class="menu-item" v-tooltip="$t('header.insertImageSuper')" @click="insertImageQuickly()">
        <i-icon-park-outline:pic class="icon" />
      </div>

      <div class="menu-item" v-tooltip="$t('header.clearSlide')" @click="clearCurrentSlide()">
        <i-icon-park-outline:delete-three class="icon" />
      </div>

      <div class="menu-item" v-tooltip="'Select the pane'" @click="mainStore.setSelectPanelState(!showSelectPanel)">
        <i-icon-park-outline:mouse-one class="icon" />
      </div>

      <div class="menu-item" v-tooltip="$t('header.export')" @click="setDialogForExport('pptx')">
        <i-icon-park-outline:download class="icon" />
      </div>

      <Popover trigger="click" center v-model:value="langPopoverVisible">
        <template #content>
          <PopoverMenuItem
            class="popover-menu-item"
            :class="{ 'active': language === 'en-US' }"
            @click="mainStore.setLanguage('en-US'); langPopoverVisible = false"
          >English</PopoverMenuItem>
          <PopoverMenuItem
            class="popover-menu-item"
            :class="{ 'active': language === 'vi-VN' }"
            @click="mainStore.setLanguage('vi-VN'); langPopoverVisible = false"
          >Tiếng Việt</PopoverMenuItem>
        </template>
        <div class="menu-item" v-tooltip="$t('header.language')">
          <i-icon-park-outline:international class="icon" />
        </div>
      </Popover>

      <Popover trigger="click" placement="bottom-end" v-model:value="userPopoverVisible">
        <template #content>
          <div class="user-menu" style="width: 200px; padding: 10px;">
            <div class="user-info" style="margin-bottom: 10px; padding-bottom: 10px; border-bottom: 1px solid #eee;">
              <div style="font-weight: bold; font-size: 14px; overflow: hidden; text-overflow: ellipsis;">{{ user?.email }}</div>
              <div style="font-size: 12px; color: #999;">{{ user?.isAdmin ? 'Quản trị viên' : 'Thành viên' }}</div>
            </div>
            <PopoverMenuItem class="popover-menu-item" v-if="user?.isAdmin" @click="openAdminPanel()">
              <i-icon-park-outline:setting-config class="icon" /> Bảng quản trị
            </PopoverMenuItem>
            
            <PopoverMenuItem class="popover-menu-item" @click="openChangePassword()">
              <i-icon-park-outline:key class="icon" /> Đổi mật khẩu
            </PopoverMenuItem>

            <PopoverMenuItem class="popover-menu-item" @click="openAppSettings()">
              <i-icon-park-outline:setting-two class="icon" /> Cài đặt ứng dụng
            </PopoverMenuItem>

            <Divider :margin="5" />

            <PopoverMenuItem class="popover-menu-item" @click="logout()">
              <i-icon-park-outline:logout class="icon" style="color: #ff4d4f;" /> <span style="color: #ff4d4f;">Đăng xuất</span>
            </PopoverMenuItem>
          </div>
        </template>
        <div class="menu-item user-avatar">
          <i-icon-park-outline:user class="icon" />
        </div>
      </Popover>

    </div>

    <Drawer
      :width="320"
      v-model:visible="hotkeyDrawerVisible"
      placement="right"
    >
      <HotkeyDoc />
      <template v-slot:title>{{ $t('header.hotkeys') }}</template>
    </Drawer>

    <!-- Modal đặt tên khi lưu mẫu thiết kế -->
    <Modal v-model:visible="saveTemplateModalVisible" :width="450">
      <div style="padding: 20px;">
        <div style="font-weight: bold; font-size: 16px; margin-bottom: 16px;">{{ $t('header.saveAsTemplate') }}</div>
        
        <div style="margin-bottom: 8px; font-size: 13px; color: #666;">{{ $t('header.promptTemplateName') }}</div>
        <Input v-model:value="templateName" placeholder="Nhập tên mẫu..." />

        <div style="margin-top: 15px; margin-bottom: 8px; font-size: 13px; color: #666;">Ảnh đại diện mẫu (Tùy chọn)</div>
        <div style="display: flex; gap: 10px; align-items: flex-end;">
          <div v-if="customPreview" style="width: 120px; height: 67px; border: 1px solid #ddd; overflow: hidden; border-radius: 4px;">
            <img :src="customPreview" style="width: 100%; height: 100%; object-fit: cover;" />
          </div>
          <FileInput @change="files => handleCustomPreview(files)">
            <Button size="small">
              <i-icon-park-outline:pic class="icon" /> {{ customPreview ? 'Thay đổi ảnh' : 'Tải ảnh lên' }}
            </Button>
          </FileInput>
          <Button v-if="customPreview" size="small" @click="customPreview = ''">Xóa</Button>
        </div>
        <div style="font-size: 11px; color: #999; margin-top: 5px;">* Nếu không tải ảnh, hệ thống sẽ tự động chụp màn hình slide hiện tại.</div>

        <div style="margin-top: 30px; display: flex; justify-content: flex-end; gap: 10px;">
          <Button @click="saveTemplateModalVisible = false">{{ $t('modal.cancel') }}</Button>
          <Button type="primary" @click="confirmSaveTemplate" :disabled="!templateName.trim()">{{ $t('modal.confirm') }}</Button>
        </div>
      </div>
    </Modal>

    <AppSettings 
      v-model:visible="appSettingsVisible" 
      @showHotkeys="hotkeyDrawerVisible = true"
    />
    
    <ChangePassword v-model:visible="changePasswordVisible" />
  </div>
</template>

<script lang="ts" setup>
import { nextTick, ref, useTemplateRef, watch, inject } from 'vue'
import { useI18n } from 'vue-i18n'
import { nanoid } from 'nanoid'
import { storeToRefs } from 'pinia'
import { useMainStore, useSlidesStore, useSnapshotStore, useAuthStore } from '@/store'
import { db, projectsDb } from '@/utils/database'
import useScreening from '@/hooks/useScreening'
import useImport from '@/hooks/useImport'
import { toJpeg } from 'html-to-image'
import useSlideHandler from '@/hooks/useSlideHandler'
import type { DialogForExportTypes } from '@/types/export'

import FileInput from '@/components/FileInput.vue'
import HotkeyDoc from './HotkeyDoc.vue'
import Drawer from '@/components/Drawer.vue'
import Modal from '@/components/Modal.vue'
import Input from '@/components/Input.vue'
import Popover from '@/components/Popover.vue'
import PopoverMenuItem from '@/components/PopoverMenuItem.vue'
import Divider from '@/components/Divider.vue'
import Checkbox from '@/components/Checkbox.vue'
import Button from '@/components/Button.vue'

import api from '@/services'
import message from '@/utils/message'

import AppSettings from './AppSettings.vue'
import ChangePassword from './ChangePassword.vue'

const { t } = useI18n()
const mainStore = useMainStore()
const slidesStore = useSlidesStore()
const snapshotStore = useSnapshotStore()
const authStore = useAuthStore()

const saveTemplateModalVisible = ref(false)
const templateName = ref('')
const customPreview = ref('')

const handleCustomPreview = (files: FileList) => {
  const file = files[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = (e) => {
    customPreview.value = e.target?.result as string
  }
  reader.readAsDataURL(file)
}

const goHome = inject('goHome') as () => void

const goHomeAction = () => {
  console.log('Editor logo clicked')
  if (goHome) goHome()
  else console.error('goHome not injected')
}

const isElectron = navigator.userAgent.toLowerCase().indexOf(' electron/') > -1

const saveLocalFile = async () => {
  const { slides } = slidesStore
  const content = JSON.stringify(slides)
  const ipc = (window as any).require ? (window as any).require('electron').ipcRenderer : null
  if (ipc) {
    const res = await ipc.invoke('save-to-local', content)
    if (res.success) message.success('Đã lưu file vào: ' + res.path)
  }
}

const openLocalFile = async () => {
  const ipc = (window as any).require ? (window as any).require('electron').ipcRenderer : null
  if (ipc) {
    const res = await ipc.invoke('open-local')
    if (res.success) {
      try {
        const slides = JSON.parse(res.content)
        slidesStore.setSlides(slides)
        message.success('Đã mở file từ: ' + res.path)
      }
      catch (e) {
        message.error('File không đúng định dạng!')
      }
    }
  }
}
const { title, slides, theme, viewportSize, viewportRatio } = storeToRefs(slidesStore)
const { language, currentProjectId, showSelectPanel } = storeToRefs(mainStore)
const { user } = storeToRefs(authStore)
const { enterScreening, enterScreeningFromStart } = useScreening()
const { importPPTXFile, importAsTemplate } = useImport()
const { resetSlides } = useSlideHandler()

const mainMenuVisible = ref(false)
const langPopoverVisible = ref(false)
const projectListVisible = ref(false)
const hotkeyDrawerVisible = ref(false)
const editingTitle = ref(false)
const titleValue = ref('')
const importOverwrite = ref(false)
const titleInputRef = useTemplateRef<InstanceType<typeof Input>>('titleInputRef')

const appSettingsVisible = ref(false)
const changePasswordVisible = ref(false)
const userPopoverVisible = ref(false)

const startEditTitle = () => {
  titleValue.value = title.value
  editingTitle.value = true
  nextTick(() => titleInputRef.value?.focus())
}

const handleUpdateTitle = () => {
  slidesStore.setTitle(titleValue.value)
  editingTitle.value = false
}

const goLink = (url: string) => {
  window.open(url)
  mainMenuVisible.value = false
}

const setDialogForExport = (type: DialogForExportTypes) => {
  mainStore.setDialogForExport(type)
  mainMenuVisible.value = false
}

const openMarkupPanel = () => {
  mainStore.setMarkupPanelState(true)
}

const openAIPPTDialog = () => {
  mainStore.setAIPPTDialogState(true)
}

// Lưu local (IndexedDB)
const saveToCloud = async () => {
  const data = {
    id: currentProjectId.value || nanoid(10),
    title: title.value || t('header.untitledProject'),
    slides: JSON.parse(JSON.stringify(slides.value)),
    theme: JSON.parse(JSON.stringify(theme.value)),
    viewportSize: viewportSize.value,
    viewportRatio: viewportRatio.value,
    updatedAt: Date.now(),
  }

  const loadMsg = message.loading(t('header.saving'), { duration: 0 })
  try {
    await projectsDb.projects.put(data)
    mainStore.setCurrentProjectId(data.id)
    if (currentProjectId.value) {
      message.success(t('header.updateSuccess'))
    } else {
      message.success(t('header.saveSuccess'))
    }
  }
  catch (err) {
    console.error('[projectsDb] Save error:', err)
    message.error(t('header.saveError'))
  }
  finally {
    loadMsg.close()
  }
}

// Lưu thành bản copy mới
const saveAsNew = async () => {
  const newId = nanoid(10)
  const newTitle = title.value + ' (Bản sao)'
  const data = {
    id: newId,
    title: newTitle,
    slides: JSON.parse(JSON.stringify(slides.value)),
    theme: JSON.parse(JSON.stringify(theme.value)),
    viewportSize: viewportSize.value,
    viewportRatio: viewportRatio.value,
    updatedAt: Date.now(),
  }

  const loadMsg = message.loading(t('header.cloning'), { duration: 0 })
  try {
    await projectsDb.projects.put(data)
    mainStore.setCurrentProjectId(newId)
    slidesStore.setTitle(newTitle)
    message.success(t('header.cloneSuccess'))
  }
  catch (err) {
    console.error('[projectsDb] Clone error:', err)
    message.error(t('header.cloneError'))
  }
  finally {
    loadMsg.close()
  }
}

// Tạo dự án mới
const createNewProject = () => {
  resetSlides()
  mainStore.setCurrentProjectId('')
  slidesStore.setTitle(t('header.untitledProject'))
  db.snapshots.clear()
  message.success(t('header.newProjectSuccess'))
}

// Xóa dự án
const deleteProject = async (id: string) => {
  // eslint-disable-next-line no-alert
  if (!window.confirm(t('header.confirmDeleteProject'))) return

  try {
    await projectsDb.projects.delete(id)
    if (currentProjectId.value === id) {
      createNewProject()
    }
    fetchProjects()
    message.success(t('header.deleteProjectSuccess'))
  }
  catch (err) {
    console.error('[projectsDb] Delete error:', err)
    message.error(t('header.deleteProjectError'))
  }
}

// Lưu bài này thành bản mẫu (Chỉ giữ lại khung + Chụp ảnh)
const saveAsTemplate = () => {
  templateName.value = title.value
  customPreview.value = ''
  saveTemplateModalVisible.value = true
}

const confirmSaveTemplate = async () => {
  const name = templateName.value.trim()
  if (!name) return
  
  saveTemplateModalVisible.value = false
  const loadMsg = message.loading(t('header.processingTemplate'), { duration: 0 })

  // 1. Tiến hành "lọc" nội dung Siêu Sạch
  let skeletonSlides = JSON.parse(JSON.stringify(slides.value))
  
  const totalSlides = skeletonSlides.length
  skeletonSlides.forEach((slide: any, sIdx: number) => {
    if (!slide || !slide.elements) return

    // Gỡ bỏ logic cũ ở đây (Sẽ được tính toán lại ở cuối vòng lặp sau khi gán nhãn phần tử)

    // Xóa ảnh nền slide
    if (slide.background?.type === 'image') {
      slide.background.type = 'solid'
      slide.background.color = '#fff'
      delete slide.background.image
    }

    // Lọc từng phần tử
    const uniqueElements = []
    
    // Thu thập các phần tử để gán nhãn tự động dựa trên kích thước (Size-based Auto-tagging)
    const allTextElements = slide.elements.filter((e: any) => e.type === 'text' || (e.type === 'shape' && e.text?.content))
    const allImageElements = slide.elements.filter((e: any) => e.type === 'image')

    // Sắp xếp văn bản thông minh: 1. Ưu tiên cỡ chữ lớn nhất (Tiêu đề), 2. Ưu tiên nằm trên cùng
    const sortedText = [...allTextElements].sort((a: any, b: any) => {
      // Lấy cỡ chữ thực tế của nội dung văn bản (đối với Shape thì lấy từ el.text)
      const aSize = a.type === 'text' ? (a.fontSize || 0) : (a.text?.fontSize || 0)
      const bSize = b.type === 'text' ? (b.fontSize || 0) : (b.text?.fontSize || 0)
      
      // Nếu chênh lệch cỡ chữ đáng kể (> 1px), dùng cỡ chữ làm tiêu chí chính
      if (Math.abs(aSize - bSize) > 1) return bSize - aSize
      
      // Nếu cỡ chữ xấp xỉ nhau, dùng vị trí Top
      const aTop = parseFloat(String(a.top)) || 0
      const bTop = parseFloat(String(b.top)) || 0
      return aTop - bTop
    })
    
    // Sắp xếp ảnh theo diện tích (To nhất là image1)
    const sortedImages = [...allImageElements].sort((a: any, b: any) => (b.width * b.height) - (a.width * a.height))

    // Helper kiểm tra nhãn cố định
    const checkIsFixedCategory = (htmlContent: string): boolean => {
      if (!htmlContent) return false
      const text = htmlContent.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim()
      if (!text) return false
      
      const fixedPatterns = [
        /^Mục\s+[IVXLCDM\d]+/i,
        /^Phần\s+[IVXLCDM\d]+/i,
        /^Chương\s+\d+/i,
        /^Bài\s+\d+/i,
        /^Lesson\s+\d+/i,
        /^Section\s+[IVXLCDM\d]+/i,
        /^Chapter\s+\d+/i,
        /^Part\s+[IVXLCDM\d]+/i,
        /^[IVXLCDM]+\.?\s+/i,
        /^\d+\.?\s+/i
      ]
      return fixedPatterns.some(regex => regex.test(text))
    }
    
    // ⚡ GIAI ĐOẠN 1: XÁC ĐỊNH LOẠI SLIDE DỰA TRÊN ĐỘ "ĐẦY ĐỦ" CỦA THÀNH PHẦN
    const hasSubtitle = slide.elements.some((e: any) => {
      const tag = String((e as any).textType || (e.type === 'shape' && e.text ? (e.text as any).textType : '') || '').toLowerCase()
      return tag.includes('subtitle')
    })
    const hasImage = sortedImages.length > 0
    
    // Nếu có đủ Tiêu đề phụ hoặc Ảnh -> Ưu tiên là slide Nội dung chính
    const isFullComponent = hasSubtitle || hasImage
    
    const isCover = sIdx === 0
    const isEnd = sIdx >= totalSlides - 7
    // Nếu thiếu thành phần (không ảnh, không tiêu đề phụ) -> Ưu tiên là slide Mở đầu/Kết thúc
    const isIntroOrEndZone = isCover || isEnd || !isFullComponent

    for (const el of slide.elements) {
      // 1. Tối ưu giữ ảnh (Bước 1)
      if (el.type === 'image') {
        const isSmallImage = el.width < 300 && el.height < 300
        const isLocked = el.lock === true
        const isDecoration = el.name && /bg|background|template|frame|decor/i.test(el.name)
        
        // Tính diện tích ảnh so với slide
        const slideArea = viewportSize.value * (viewportSize.value * viewportRatio.value)
        const elArea = el.width * el.height
        const isLargeBackground = elArea > slideArea * 0.6 
        
        // Tự động gán nhãn image1, image2... nếu chưa có nhãn đặc biệt
        const existingTag = el.textType || (el as any).imageType
        if (!existingTag || String(existingTag).startsWith('image')) {
          const imgIdx = sortedImages.findIndex(img => img.id === el.id)
          if (imgIdx !== -1) {
            el.textType = `image${imgIdx + 1}`
            if ((el as any).imageType !== undefined) (el as any).imageType = `image${imgIdx + 1}`
          }
        }

        if (!isSmallImage && !isLocked && !isDecoration && !isLargeBackground) continue 
      }

      // 2. Tối ưu mapping textType và metadata (Bước 2 & 4)
      if (el.type === 'text' || (el.type === 'shape' && el.text)) {
        const content = el.type === 'text' ? el.content : el.text.content
        if (!content) continue

        const plainText = content.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim()
        const isFixed = checkIsFixedCategory(content)
        
        // Tự động xác định role dựa trên vị trí và kích thước
        let autoRole = 'content1'
        const textIdx = sortedText.findIndex(t => t.id === el.id)
        const isNumericOnly = /^\d+$/.test(plainText) && plainText.length <= 3

        if (isNumericOnly) autoRole = 'itemNumber'
        else if (isFixed || textIdx === 0) autoRole = 'title1'
        else if (textIdx === 1 && !isIntroOrEndZone) {
          // CHỈ slide Nội dung mới cần tách Tiêu đề phụ (subtitle)
          const titleEl = sortedText[0]
          const isCloseToTitle = Math.abs(el.top - (titleEl.top + (titleEl.height || 0))) < 150
          
          const aSize = el.type === 'text' ? (el.fontSize || 0) : (el.text?.fontSize || 0)
          const tSize = titleEl.type === 'text' ? (titleEl.fontSize || 0) : (titleEl.text?.fontSize || 0)
          const isSmallerThanTitle = aSize < tSize
          
          if (isCloseToTitle && isSmallerThanTitle) autoRole = 'subtitle1'
          else autoRole = 'item1'
        }
        else if (textIdx >= 1) {
          // Với slide Mở đầu/Kết thúc hoặc slide chia khối -> Tất cả là item
          autoRole = `item${textIdx}` 
        }

        // Gán metadata
        el._priority = textIdx
        el._role = autoRole
        
        // Phát hiện cột (Column Detection)
        let column = 'full'
        if (el.width < viewportSize.value * 0.6) {
          if (el.left < viewportSize.value * 0.4) column = 'left'
          else if (el.left > viewportSize.value * 0.4) column = 'right'
        }
        el._column = column

        // ⚡ Cập nhật nhãn AI: Chỉ dán nhãn nếu KHÔNG PHẢI văn bản rác
        const existingTag = el.type === 'text' ? el.textType : el.text?.textType
        const isDefaultTag = !existingTag || ['content', 'item', 'title1'].some(t => String(existingTag).startsWith(t))
        
        // Kiểm tra xem có phải văn bản rác không
        const isPlaceholder = /(nhấp để thêm|click to add|tiêu đề|nội dung|chữ trong hình|shape text|text in shape|văn bản|nhập tiêu đề|nhập nội dung)/i.test(plainText)

        if (isDefaultTag && !isPlaceholder) {
          if (el.type === 'text') el.textType = autoRole
          else if (el.text) el.text.textType = autoRole
        }
        else if (isPlaceholder) {
          // Nếu là placeholder, xóa luôn nhãn để nó trở thành shape trang trí
          if (el.type === 'text') el.textType = ''
          else if (el.text) el.text.textType = ''
        }

        // ⚡ GIỮ NGUYÊN NỘI DUNG VĂN BẢN ĐỂ DỄ NHÌN VỊ TRÍ
      }

      // 3. Giữ nguyên chữ trong bảng
      uniqueElements.push(el)
    }
    slide.elements = uniqueElements

    // ⚡ GIAI ĐOẠN CUỐI: GIỮ NGUYÊN LOẠI SLIDE (SLIDE TYPE) NGƯỜI DÙNG ĐÃ CHỌN
    // Không ép buộc Slide 1 là cover hay Slide cuối là end nữa.
    if (!slide.type) slide.type = 'content'
  })

  // Bước B: Lọc bỏ các slide trùng lặp
  const seenSlides = new Set()
  skeletonSlides = skeletonSlides.filter((slide: any) => {
    const structure = JSON.stringify(slide.elements.map((el: any) => ({ 
      type: el.type, 
      left: el.left, 
      top: el.top,
      width: el.width,
      height: el.height,
      role: el._role, // Thêm role vào so sánh cấu trúc
      column: el._column // Thêm column vào so sánh cấu trúc
    })))
    if (seenSlides.has(structure)) return false
    seenSlides.add(structure)
    return true
  }).slice(0, 30) // Tăng giới hạn slide template lên 30

  // 2. Chụp ảnh slide hiện tại để làm ảnh đại diện (Nếu không có ảnh custom)
  let cover = customPreview.value
  if (!cover) {
    const viewportDom = document.querySelector('#viewport') as HTMLElement
    if (viewportDom) {
      try {
        // Thêm timeout 5s để tránh treo nếu html2canvas/toJpeg lỗi
        cover = await Promise.race([
          toJpeg(viewportDom, { quality: 0.3, width: 400 }),
          new Promise<string>((_, reject) => setTimeout(() => reject(new Error('toJpeg timeout')), 5000))
        ])
      }
      catch (e) { 
        console.warn('[saveAsTemplate] Cover capture failed:', e)
        cover = '' 
      }
    }
  }

  // 3. Chuẩn bị dữ liệu để gửi lên Server (Vẫn gửi bản đã lọc sạch)
  // Giới hạn kích thước cover để tránh request quá lớn
  if (cover && cover.length > 500000) {
    cover = cover.slice(0, 500000) // Giới hạn 500KB
  }

  const data = {
    name,
    slides: skeletonSlides,
    theme: theme.value,
    viewportSize: 1000,
    viewportRatio: 0.5625,
    cover, 
  }

  try {
    await api.saveTemplate(data)
    message.success(t('header.saveTemplateSuccess'))
  }
  catch (err: any) {
    console.error('[saveAsTemplate] Error:', err)
    // Thử lưu không có cover nếu lỗi do kích thước
    if (cover) {
      try {
        const retryData = { ...data, cover: '' }
        await api.saveTemplate(retryData)
        message.success(t('header.saveTemplateSuccess') + ' (không có ảnh đại diện)')
      }
      catch {
        message.error(t('header.saveTemplateError'))
      }
    }
    else {
      message.error(t('header.saveTemplateError'))
    }
  }
  finally {
    loadMsg.close()
  }
}

// Chèn ảnh siêu tốc
const insertImageQuickly = () => {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'image/*'
  input.onchange = (e: any) => {
    const file = e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => {
        const dataURL = event.target?.result as string
        const img = new Image()
        img.src = dataURL
        img.onload = () => {
          slidesStore.addElement({
            type: 'image',
            id: nanoid(10),
            left: 100,
            top: 100,
            width: 400,
            height: 400 * (img.height / img.width),
            src: dataURL,
            fixedRatio: true,
          } as any)
        }
      }
      reader.readAsDataURL(file)
    }
  }
  input.click()
}

// Dọn sạch trang này (Chỉ giữ lại nền)
const clearCurrentSlide = () => {
  // eslint-disable-next-line no-alert
  if (!window.confirm(t('header.confirmClearSlide'))) return
  slidesStore.updateSlide({ elements: [] })
  snapshotStore.addSnapshot()
  message.success(t('header.clearSlideSuccess'))
}

// Chèn ảnh nhanh từ máy tính
const quickInsertImage = (files: File[]) => {
  const file = files[0]
  if (!file) return
  
  const reader = new FileReader()
  reader.onload = (e) => {
    const src = e.target?.result as string
    const id = nanoid(10)
    slidesStore.addElement({
      type: 'image',
      id,
      src,
      left: 200,
      top: 200,
      width: 400,
      height: 300,
      rotate: 0,
      fixedRatio: true,
    })
    snapshotStore.addSnapshot()
  }
  reader.readAsDataURL(file)
}

// Lấy danh sách dự án từ local IndexedDB
const fetchProjects = async () => {
  try {
    const list = await projectsDb.projects.orderBy('updatedAt').reverse().toArray()
    mainStore.setProjectList(list)
  }
  catch (err) {
    /* ignore */
  }
}

// Tải dự án từ local IndexedDB
const loadProject = async (id: string) => {
  const loadMsg = message.loading(t('header.loadingProject'), { duration: 0 })
  try {
    const res = await projectsDb.projects.get(id)
    if (!res) throw new Error('Project not found in local storage')
    slidesStore.setTitle(res.title)
    slidesStore.setSlides(res.slides)
    if (res.theme) slidesStore.setTheme(res.theme)
    if (res.viewportSize) slidesStore.setViewportSize(res.viewportSize)
    if (res.viewportRatio) slidesStore.setViewportRatio(res.viewportRatio)
    mainStore.setCurrentProjectId(res.id)
    projectListVisible.value = false
    message.success(t('header.loadProjectSuccess'))
  }
  catch (err: any) {
    console.error('[LOAD PROJECT ERROR]', err) // eslint-disable-line no-console
    message.error(t('header.loadProjectError'))
  }
  finally {
    loadMsg.close()
  }
}

watch(projectListVisible, (val: boolean) => {
  if (val) fetchProjects()
})

const logout = () => {
  authStore.logout()
}

const openAdminPanel = () => {
  message.info('Tính năng quản trị đang được khởi tạo...')
}

const openChangePassword = () => {
  changePasswordVisible.value = true
  userPopoverVisible.value = false
}

const openAppSettings = () => {
  appSettingsVisible.value = true
  userPopoverVisible.value = false
}
</script>

<style lang="scss" scoped>
.editor-header {
  background-color: #fff;
  user-select: none;
  border-bottom: 1px solid $borderColor;
  display: flex;
  justify-content: space-between;
  padding: 0 5px;
}
.left, .right {
  display: flex;
  justify-content: center;
  align-items: center;
}
.menu-item {
  height: 30px;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 14px;
  padding: 0 10px;
  border-radius: $borderRadius;
  cursor: pointer;

  .icon {
    font-size: 18px;
    color: #666;
  }
  .text {
    width: 18px;
    text-align: center;
    font-size: 17px;
  }
  .ai {
    background: linear-gradient(270deg, #d897fd, #33bcfc);
    background-clip: text;
    color: transparent;
    font-weight: 700;
  }

  &:hover {
    background-color: #f1f1f1;
  }
}
.popover-menu-item {
  display: flex;
  padding: 8px 10px;

  .icon {
    font-size: 18px;
    margin-right: 10px;
  }

  &.active {
    color: $themeColor;
    font-weight: bold;
    background-color: #f1f1f1;
  }
}
.project-item {
  justify-content: space-between;
  align-items: center;
  transition: all 0.2s;

  .project-info {
    display: flex;
    align-items: center;
    flex: 1;
    cursor: pointer;
  }

  .project-del {
    padding: 5px;
    border-radius: 4px;
    opacity: 0;
    transition: opacity 0.2s;

    &:hover {
      background-color: #ff4d4f22;
      .icon-del { color: #ff4d4f; }
    }
  }

  &:hover {
    .project-del { opacity: 1; }
  }
}
.icon-del {
  font-size: 14px;
  color: #999;
}
.statement {
  font-size: 12px;
  color: #999;
  padding: 8px 10px;
  font-style: italic;
}
.main-menu {
  width: 300px;
}
.ai-menu {
  background: linear-gradient(270deg, #f8edff, #d4f1ff);
  color: $themeColor;
  border-radius: $borderRadius;
  padding: 12px 16px;
  display: flex;
  align-items: center;
  cursor: pointer;

  .icon {
    font-size: 22px;
    margin-right: 16px;
  }
  .aippt-content {
    display: flex;
    flex-direction: column;
  }
  .aippt {
    font-weight: 700;
    font-size: 16px;

    span {
      background: linear-gradient(270deg, #d897fd, #33bcfc);
      background-clip: text;
      color: transparent;
    }
  }
  .aippt-subtitle {
    font-size: 12px;
    color: #777;
  }

  &:hover {
    opacity: 0.9;
  }
}
.title {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
  padding-left: 10px;
}
.title-input {
  width: 200px;
  height: 28px;
}
.title-text {
  max-width: 300px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  padding: 5px 8px;
  border-radius: $borderRadius;

  &:hover {
    background-color: #f1f1f1;
  }
}
.import-section {
  padding: 10px;

  .import-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
  }
  .import-label {
    font-weight: 700;
  }
  .import-overwrite {
    font-size: 12px;
  }
}
.ai-item {
  background: linear-gradient(270deg, #f8edff, #d4f1ff);
  margin-bottom: 2px;
  border-radius: $borderRadius;

  .text {
    font-weight: bold;
    background: linear-gradient(270deg, #d897fd, #33bcfc);
    background-clip: text;
    color: transparent;
    margin-right: 10px;
  }
  .sub {
    font-size: 11px;
    color: #888;
  }
}
.left {
  display: flex;
  align-items: center;
}
.back-dashboard {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  color: #666;
  margin-left: 10px;

  &:hover {
    background-color: #f1f5f9;
    color: #6366f1;
  }

  .icon {
    font-size: 20px;
  }
}
.logo-box {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 0 8px;
  cursor: pointer;
  transition: all 0.3s;
  z-index: 10;

  &:hover {
    background-color: rgba(0, 0, 0, 0.05);
  }

  .logo-img {
    height: 24px;
    object-fit: contain;
  }
}
.import-menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 5px 10px;
  cursor: pointer;

  .import-trigger {
    display: flex;
    align-items: center;
    flex: 1;

    .icon {
      font-size: 18px;
      margin-right: 10px;
      color: #666;
    }
    .text {
      font-size: 14px;
    }
  }

  .compact-check {
    font-size: 11px;
    color: #999;
  }

  &:hover {
    background-color: #f1f1f1;
    border-radius: $borderRadius;
  }
}
.group-menu-item {
  display: flex;
  margin-right: 5px;

  .menu-item {
    padding: 0 8px;
    border-radius: $borderRadius 0 0 $borderRadius;
  }
  .arrow-btn {
    display: flex;
    justify-content: center;
    align-items: center;
    width: 20px;
    background-color: transparent;
    border-radius: 0 $borderRadius $borderRadius 0;
    cursor: pointer;

    &:hover {
      background-color: #f1f1f1;
    }

    .arrow {
      font-size: 12px;
      color: #666;
    }
  }
}
</style>
