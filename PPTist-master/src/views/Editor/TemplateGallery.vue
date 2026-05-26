<template>
  <div class="template-gallery">
    <div class="header">
      <span class="title">{{ $t('templateGallery.title') }}</span>
      <div class="tabs">
        <div class="tab" :class="{ active: tab === 'official' }" @click="tab = 'official'">{{ $t('templateGallery.systemTemplate') }}</div>
        <div class="tab" :class="{ active: tab === 'mine' }" @click="tab = 'mine'">{{ $t('templateGallery.myTemplate') }}</div>
      </div>
      <div class="close-btn" @click="close()">
        <i-icon-park-outline:close />
      </div>
    </div>
    
    <div class="gallery-content">
      <!-- Mẫu hệ thống -->
      <div class="templates" v-if="tab === 'official'">
        <div class="template-card" 
          v-for="template in templates" 
          :key="template.id"
          @click="applyOfficialTemplate(template.id)"
        >
          <div class="cover">
            <img :src="template.cover" :alt="template.name">
            <div class="overlay">
              <div class="use-btn">{{ $t('templateGallery.useThisTemplate') }}</div>
            </div>
          </div>
          <div class="info">
            <span class="name">{{ template.id.replace('_', ' ').toUpperCase() }}</span>
            <span class="tag official">{{ $t('templateGallery.chinhHang') }}</span>
          </div>
        </div>
      </div>

      <!-- Mẫu của tôi -->
      <div class="templates" v-else>
        <div class="template-card mine" 
          v-for="item in myTemplates" 
          :key="item.id"
        >
          <div class="cover" @click="applyMyTemplate(item)">
            <div class="no-cover" v-if="!item.cover">
              <i-icon-park-outline:ppt style="font-size: 40px; color: #ccc;" />
            </div>
            <img v-else :src="item.cover" :alt="item.name">
            <div class="overlay">
              <div class="use-btn">{{ $t('templateGallery.viewAndSelect') }}</div>
            </div>
          </div>
          <div class="info">
            <div class="name-box">
              <span class="name">{{ item.name }}</span>
              <span class="count">{{ item.slides.length }} slide</span>
            </div>
            <div class="actions">
              <span class="tag mine">{{ $t('templateGallery.cuaToi') }}</span>
              <div class="del-btn-icon" :title="$t('templateGallery.deleteTemplate')" @click.stop="deleteMyTemplate(item.id)">
                <i-icon-park-outline:delete-five />
              </div>
            </div>
          </div>
        </div>
        <div v-if="!myTemplates.length" class="empty">{{ $t('templateGallery.empty') }}</div>
      </div>
    </div>

    <!-- Bảng xem trước và xóa slide lẻ -->
    <div class="template-preview-modal" v-if="previewingTemplate">
      <div class="preview-header">
        <div class="back" @click="previewingTemplate = null"><i-icon-park-outline:left /> {{ $t('templateGallery.back') }}</div>
        <div class="p-title">{{ $t('templateGallery.detail') }}: {{ previewingTemplate.name }}</div>
        <div class="p-actions">
          <Button @click="skeletonizePreview()" style="margin-right: 10px;">{{ $t('templateGallery.skeletonize') }}</Button>
          <Button type="primary" @click="applySelectedSlides()">{{ $t('templateGallery.applySelected', { count: previewingTemplate.slides.length }) }}</Button>
        </div>
      </div>
      <div class="preview-list">
        <div class="preview-item" v-for="(slide, index) in previewingTemplate.slides" :key="index">
          <div class="index">{{ $t('templateGallery.pageIndex', { index: Number(index) + 1 }) }}</div>
          <div class="thumbnail">
             <!-- Giả lập thumbnail cho slide lẻ -->
             <div class="thumb-content">
                <i-icon-park-outline:doc-detail />
                <span>{{ $t('templateGallery.slideContent') }}</span>
             </div>
             <div class="remove-btn" @click="removeSlideFromPreview(Number(index))"><i-icon-park-outline:close-small /></div>
          </div>
        </div>
      </div>
    </div>

    <FullscreenSpin :loading="loading" :tip="$t('templateGallery.transforming')" />
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import { useMainStore, useSlidesStore, useSnapshotStore } from '@/store'
import api from '@/services'
import message from '@/utils/message'
import FullscreenSpin from '@/components/FullscreenSpin.vue'

const { t } = useI18n()

const mainStore = useMainStore()
const slidesStore = useSlidesStore()
const snapshotStore = useSnapshotStore()
const { templates } = storeToRefs(slidesStore)

const tab = ref<'official' | 'mine'>('official')

watch(tab, (newVal) => {
  if (newVal === 'mine') fetchMyTemplates()
})
const loading = ref(false)
const myTemplates = ref<any[]>([])
const previewingTemplate = ref<any>(null) // Mẫu đang được xem trước

const close = () => {
  mainStore.setTemplateGalleryState(false)
}

const fetchMyTemplates = async () => {
  try {
    myTemplates.value = await api.getTemplates()
  }
  catch (err) {
    /* ignore */
  }
}

onMounted(fetchMyTemplates)

const applyOfficialTemplate = async (id: string) => {
  loading.value = true
  try {
    const templateData = await api.getMockData(id)
    if (templateData && templateData.slides) {
      slidesStore.setViewportSize(1000)
      slidesStore.setViewportRatio(0.5625)
      slidesStore.setSlides(templateData.slides)
      if (templateData.theme) slidesStore.setTheme(templateData.theme)
      message.success(t('templateGallery.applyOfficialSuccess'))
      close()
    }
  }
  catch (err) {
    message.error(t('templateGallery.loadError'))
  }
  finally {
    loading.value = false
  }
}

// Áp dụng mẫu của tôi ngay lập tức
const applyMyTemplate = (item: any) => {
  const { slides, theme } = item
  
  slidesStore.setViewportSize(1000)
  slidesStore.setViewportRatio(0.5625)
  slidesStore.setSlides(slides)
  if (theme) slidesStore.setTheme(theme)
  
  snapshotStore.addSnapshot()
  message.success(t('templateGallery.applySuccess'))
  close()
}

// Xóa 1 slide khỏi danh sách đang xem trước (Dùng cho mode xem chi tiết nếu vẫn muốn giữ)
const removeSlideFromPreview = (index: number) => {
  previewingTemplate.value.slides.splice(index, 1)
  if (previewingTemplate.value.slides.length === 0) {
    previewingTemplate.value = null
  }
}

// Biến mẫu đang xem thành mẫu sạch (Skeleton)
const skeletonizePreview = () => {
  if (!previewingTemplate.value) return
  
  let skeletonSlides = previewingTemplate.value.slides
  
  // Bước A: Lọc sạch nội dung từng slide
  for (const slide of skeletonSlides) {
    if (slide.background?.type === 'image') {
      slide.background.type = 'solid'
      slide.background.color = '#fff'
      delete slide.background.image
    }

    const uniqueElements = []
    for (const el of slide.elements) {
      if (el.type === 'image') {
        const isSmallImage = el.width < 300 && el.height < 300 
        if (!isSmallImage) continue 
      }
      if (el.type === 'text') {
        el.content = '<p style="text-align: center; color: #aaa;">Nhấp để thêm nội dung...</p>'
      }
      else if (el.type === 'shape' && el.text) {
        el.text.content = '<p style="text-align: center; color: #aaa;">Chữ trong hình</p>'
      }
      if (el.type === 'table') {
        for (const row of el.data) {
          for (const cell of row) {
            cell.value = ''
          }
        }
      }
      uniqueElements.push(el)
    }
    slide.elements = uniqueElements
  }

  // Bước B: Lọc bỏ các slide trùng lặp và giới hạn 20 slide
  const seenSlides = new Set()
  skeletonSlides = skeletonSlides.filter((slide: any) => {
    const structure = JSON.stringify(slide.elements.map((el: any) => ({ 
      type: el.type, 
      left: el.left, 
      top: el.top,
      width: el.width,
      height: el.height,
      rotate: el.rotate,
      animations: JSON.stringify(el.animations || []),
      outline: JSON.stringify(el.outline || {}),
      shadow: JSON.stringify(el.shadow || {})
    })))
    if (seenSlides.has(structure)) return false
    seenSlides.add(structure)
    return true
  }).slice(0, 20)
  previewingTemplate.value.slides = skeletonSlides
  message.success(t('templateGallery.skeletonSuccess'))
}

// Áp dụng các slide đã chọn lọc
const applySelectedSlides = () => {
  if (!previewingTemplate.value) return
  
  const { slides: selectedSlides, theme, viewportSize, viewportRatio } = previewingTemplate.value
  
  // eslint-disable-next-line no-alert
  if (window.confirm(t('templateGallery.confirmReplace'))) {
    slidesStore.setSlides(selectedSlides)
  }
  else {
    // Thêm vào cuối (Append)
    const currentSlides = JSON.parse(JSON.stringify(slidesStore.slides))
    slidesStore.setSlides([...currentSlides, ...selectedSlides])
  }
  snapshotStore.addSnapshot()

  slidesStore.setTheme(theme)
  slidesStore.setViewportSize(1000) // ⚡ Ép về 1000px để khớp nội dung
  slidesStore.setViewportRatio(0.5625) // ⚡ Ép về 16:9
  
  message.success(t('templateGallery.applySuccess'))
  previewingTemplate.value = null
  close()
}

const deleteMyTemplate = async (id: string) => {
  // eslint-disable-next-line no-alert
  if (!window.confirm(t('templateGallery.confirmDelete'))) return
  try {
    await api.deleteTemplate(id)
    fetchMyTemplates()
    message.success(t('templateGallery.deleteSuccess'))
  }
  catch (err) {
    message.error(t('templateGallery.deleteError'))
  }
}
</script>

<style lang="scss" scoped>
.template-gallery {
  height: 85vh;
  min-height: 500px;
  display: flex;
  flex-direction: column;
  background-color: #fff;
}
.header {
  height: 60px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px;
  border-bottom: 1px solid $borderColor;

  .title {
    font-size: 16px;
    font-weight: 700;
  }
  .tabs {
    display: flex;
    background-color: #f1f1f1;
    padding: 3px;
    border-radius: 20px;
    
    .tab {
      padding: 5px 15px;
      border-radius: 17px;
      cursor: pointer;
      font-size: 13px;
      &.active {
        background-color: #fff;
        color: $themeColor;
        font-weight: 700;
        box-shadow: 0 2px 5px rgba(0,0,0,0.05);
      }
    }
  }
  .close-btn {
    cursor: pointer;
    font-size: 20px;
    &:hover { color: $themeColor; }
  }
}
.gallery-content {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
}
.templates {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
}
.template-card {
  border: 1px solid $borderColor;
  border-radius: $borderRadius;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s;
  &:hover {
    transform: translateY(-5px);
    border-color: $themeColor;
    .overlay { opacity: 1; }
  }
  .cover {
    position: relative;
    aspect-ratio: 16 / 9;
    background-color: #f8f9fa;
    img { width: 100%; height: 100%; object-fit: cover; }
    .no-cover { width: 100%; height: 100%; display: flex; justify-content: center; align-items: center; }
    .overlay {
      position: absolute; top:0; left:0; width:100%; height:100%;
      background-color: rgba(0,0,0,0.4);
      display: flex; flex-direction: column; justify-content: center; align-items: center;
      opacity: 0; transition: opacity 0.3s;
    }
    .use-btn { background-color: $themeColor; color: #fff; padding: 6px 15px; border-radius: 20px; font-weight: 700; margin-bottom: 5px; }
    .del-btn { color: #fff; font-size: 12px; &:hover { color: #ff4d4f; } }
  }
  .info {
    padding: 12px; display: flex; flex-direction: column; gap: 5px;
    .name-box {
      display: flex; justify-content: space-between; align-items: center;
      .name { font-weight: 700; font-size: 14px; }
      .count { font-size: 11px; color: #999; }
    }
    .actions {
      display: flex; justify-content: space-between; align-items: center;
      .tag { font-size: 10px; padding: 2px 6px; border-radius: 4px; 
        &.official { background:#e6f7ff; color:#1890ff; }
        &.mine { background:#fff7e6; color:#fa8c16; }
      }
      .del-btn-icon {
        cursor: pointer; color: #ccc; transition: color 0.3s;
        &:hover { color: #ff4d4f; }
        font-size: 16px;
      }
    }
  }
}
.template-preview-modal {
  position: absolute; top: 0; left: 0; width: 100%; height: 100%;
  background-color: #fff; z-index: 10; display: flex; flex-direction: column;
}
.preview-header {
  height: 60px; padding: 0 20px; border-bottom: 1px solid $borderColor;
  display: flex; justify-content: space-between; align-items: center;
  .back { cursor: pointer; color: #666; &:hover { color: $themeColor; } }
  .p-title { font-weight: 700; font-size: 16px; }
  .p-actions { display: flex; align-items: center; }
}
.preview-list {
  flex: 1; padding: 20px; display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 20px; overflow-y: auto;
}
.preview-item {
  .index { font-size: 12px; color: #999; margin-bottom: 5px; }
  .thumbnail {
    position: relative; aspect-ratio: 16 / 9; border: 1px solid $borderColor;
    border-radius: 4px; background: #fbfbfb; display: flex; flex-direction: column;
    justify-content: center; align-items: center; color: #ccc;
    .thumb-content { display: flex; flex-direction: column; align-items:center; font-size: 12px; }
    .remove-btn {
      position: absolute; top: -8px; right: -8px; width: 20px; height: 20px;
      background: #ff4d4f; color: #fff; border-radius: 50%;
      display: flex; justify-content: center; align-items: center;
      cursor: pointer; opacity: 0; transition: opacity 0.3s;
    }
  }
  &:hover .remove-btn { opacity: 1; }
}
.empty { text-align: center; color: #999; padding-top: 50px; font-style: italic; }
</style>
