<template>
  <MoveablePanel
    class="notes-panel"
    :width="380"
    :height="360"
    :title="t('markup.title')"
    :left="-350"
    :top="90"
    @close="close()"
  >
    <div class="container">
      <div class="row">
        <div class="row-label">{{ $t('markup.slideType') }}</div>
        <Select
          class="row-select"
          :value="slideType"
          @update:value="value => updateSlide(value as SlideType | '')"
          :options="slideTypeOptions"
        />
      </div>
      <div class="row" v-if="handleElement && (handleElement.type === 'text' || (handleElement.type === 'shape' && handleElement.text))">
        <div class="row-label">{{ $t('markup.textType') }}</div>
        <Select
          class="row-select"
          :value="textType"
          @update:value="value => updateElement(value as TextType | '')"
          :options="textTypeOptions"
        />
      </div>
      <div class="row" v-else-if="handleElement && handleElement.type === 'image'">
        <div class="row-label">{{ $t('markup.imageType') }}</div>
        <Select
          class="row-select"
          :value="imageType"
          @update:value="value => updateElement(value as ImageType | '')"
          :options="imageTypeOptions"
        />
      </div>
      <div class="placeholder" v-else>{{ $t('markup.placeholder') }}</div>

      <!-- Tích hợp Tóm tắt thành phần AI vào đây -->
      <div class="tag-summary-panel">
        <div class="tag-summary-title">{{ $t('markup.summaryTitle') }}</div>
        <div class="tag-summary-item" :class="{ 'empty': tagSummary.title === 0 }">
          <span class="label">{{ $t('markup.textTitle') }} (title):</span>
          <span class="count">{{ tagSummary.title }}</span>
        </div>
        <div class="tag-summary-item" :class="{ 'empty': tagSummary.subtitle === 0 }">
          <span class="label">{{ $t('markup.textSubtitle') }} (subtitle):</span>
          <span class="count">{{ tagSummary.subtitle }}</span>
        </div>
        <div class="tag-summary-item" :class="{ 'empty': tagSummary.item === 0 }">
          <span class="label">{{ $t('markup.textItem') }} (item):</span>
          <span class="count">{{ tagSummary.item }}</span>
        </div>
        <div class="tag-summary-item" :class="{ 'empty': tagSummary.image === 0 }">
          <span class="label">{{ $t('markup.imagePageFigure') }} (image):</span>
          <span class="count">{{ tagSummary.image }}</span>
        </div>
        <div class="tag-summary-tip" v-if="Object.values(tagSummary).every(v => v === 0)">
          {{ $t('markup.summaryEmpty') }}
        </div>
      </div>
    </div>
  </MoveablePanel>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { storeToRefs } from 'pinia'
import { useMainStore, useSlidesStore } from '@/store'
import type { ImageType, SlideType, TextType } from '@/types/slides'

import MoveablePanel from '@/components/MoveablePanel.vue'
import Select from '@/components/Select.vue'

const { t } = useI18n()
const slidesStore = useSlidesStore()
const mainStore = useMainStore()
const { currentSlide } = storeToRefs(slidesStore)
const { handleElement, handleElementId } = storeToRefs(mainStore)

const slideTypeOptions = computed(() => [
  { label: t('markup.unmarked'), value: '' },
  { label: t('markup.slideCover'), value: 'cover' },
  { label: t('markup.slideContents'), value: 'contents' },
  { label: t('markup.slideTransition'), value: 'transition' },
  { label: t('markup.slideContent'), value: 'content' },
  { label: t('markup.slideEnd'), value: 'end' },
])

const textTypeOptions = computed(() => [
  { label: t('markup.unmarked'), value: '' },
  { label: t('markup.textTitle'), value: 'title' },
  { label: t('markup.textSubtitle'), value: 'subtitle' },
  { label: t('markup.textContent'), value: 'content' },
  { label: t('markup.textItem'), value: 'item' },
  { label: t('markup.textItemTitle'), value: 'itemTitle' },
  { label: t('markup.textNotes'), value: 'notes' },
  { label: t('markup.textHeader'), value: 'header' },
  { label: t('markup.textFooter'), value: 'footer' },
  { label: t('markup.textPartNumber'), value: 'partNumber' },
  { label: t('markup.textItemNumber'), value: 'itemNumber' },
])

const imageTypeOptions = computed(() => [
  { label: t('markup.unmarked'), value: '' },
  { label: t('markup.imagePageFigure'), value: 'pageFigure' },
  { label: t('markup.imageItemFigure'), value: 'itemFigure' },
  { label: t('markup.imageBackground'), value: 'background' },
])

const slideType = computed(() => currentSlide.value?.type || '')
const textType = computed(() => {
  if (!handleElement.value) return ''
  if (handleElement.value.type === 'text') return handleElement.value.textType || ''
  if (handleElement.value.type === 'shape' && handleElement.value.text) return handleElement.value.text.type || ''
  return ''
})
const imageType = computed(() => {
  if (!handleElement.value) return ''
  if (handleElement.value.type === 'image') return handleElement.value.imageType || ''
  return ''
})

const tagSummary = computed(() => {
  const summary = { title: 0, subtitle: 0, item: 0, image: 0 }
  if (!currentSlide.value) return summary
  
  for (const el of currentSlide.value.elements) {
    const textTag = String((el as any).textType || (el.type === 'shape' && el.text ? (el.text as any).textType : '') || '').toLowerCase()
    const imgTag = String((el as any).imageType || '').toLowerCase()

    if (textTag.includes('title') && !textTag.includes('subtitle')) summary.title++
    else if (textTag.includes('subtitle')) summary.subtitle++
    else if (textTag.includes('item')) summary.item++
    else if (imgTag.includes('figure') || imgTag.includes('background')) summary.image++
  }
  return summary
})

const updateSlide = (type: SlideType | '') => {
  if (type) slidesStore.updateSlide({ type })
  else {
    slidesStore.removeSlideProps({
      id: currentSlide.value.id,
      propName: 'type',
    })
  }
}

const updateElement = (type: TextType | ImageType | '') => {
  if (!handleElement.value) return
  if (handleElement.value.type === 'image') {
    if (type) {
      slidesStore.updateElement({ id: handleElementId.value, props: { imageType: type as ImageType } })
    }
    else {
      slidesStore.removeElementProps({
        id: handleElementId.value,
        propName: 'imageType',
      })
    }
  }
  if (handleElement.value.type === 'text') {
    if (type) {
      slidesStore.updateElement({ id: handleElementId.value, props: { textType: type as TextType } })
    }
    else {
      slidesStore.removeElementProps({
        id: handleElementId.value,
        propName: 'textType',
      })
    }
  }
  if (handleElement.value.type === 'shape') {
    const text = handleElement.value.text
    if (!text) return

    if (type) {
      slidesStore.updateElement({
        id: handleElementId.value,
        props: { text: { ...text, type: type as TextType } },
      })
    }
    else {
      delete text.type
      slidesStore.updateElement({
        id: handleElementId.value,
        props: { text },
      })
    }
  }
}

const close = () => {
  mainStore.setMarkupPanelState(false)
}
</script>

<style lang="scss" scoped>
.notes-panel {
  height: 100%;
  font-size: 12px;
  user-select: none;
}
.container {
  height: 100%;
  display: flex;
  flex-direction: column;
}
.row {
  width: 100%;
  display: flex;
  align-items: center;

  & + .row {
    margin-top: 5px;
  }
}
.row-label {
  width: 45%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
}
.row-select {
  width: 55%;
}
.placeholder {
  height: 30px;
  line-height: 30px;
  text-align: center;
  color: #999;
  font-style: italic;
  border: 1px dashed #ccc;
  border-radius: $borderRadius;
  margin-top: 5px;
}
.tag-summary-panel {
  margin-top: 15px;
  padding: 12px;
  background-color: #fcfcfc;
  border-radius: 6px;
  border: 1px solid #eee;

  .tag-summary-title {
    font-weight: bold;
    margin-bottom: 10px;
    padding-bottom: 8px;
    border-bottom: 1px solid $borderColor;
    color: $themeColor;
  }
  .tag-summary-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 6px;
    font-size: 13px;

    &.empty {
      color: #999;
      .count { color: #ff4d4f; }
    }

    .count {
      font-weight: bold;
      background: #f5f5f5;
      padding: 0 6px;
      border-radius: 4px;
      min-width: 20px;
      text-align: center;
    }
  }
  .tag-summary-tip {
    font-size: 11px;
    color: #ff4d4f;
    margin-top: 10px;
    font-style: italic;
  }
}
</style>