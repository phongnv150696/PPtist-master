<template>
  <MoveablePanel 
    class="image-lib-panel" 
    :width="360" 
    :height="580" 
    :left="-270" 
    :top="90"
    :contentStyle="{
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
    }"
    :title="$t('imageLib.title')" 
    @close="close()"
  >
    <div class="container" v-loading="{ state: loading, text: $t('imageLib.loading') }">
      <div class="tools">
        <Input class="input" v-model:value="searchWord" :placeholder="$t('imageLib.searchPlaceholder')" @enter="search()">
          <template #prefix>
            <Popover class="more-icon" trigger="click" v-model:value="orientationVisible">
              <template #content>
                <PopoverMenuItem
                  class="popover-menu-item"
                  :class="{ 'active': item.key === orientation }"
                  center
                  v-for="item in orientationOptions"
                  :key="item.key"
                  @click="setOrientation(item.key); orientationVisible = false"
                >{{ item.label }}</PopoverMenuItem>
              </template>
              <div class="search-orientation">{{ orientationMap[orientation] }} <i-icon-park-outline:down style="margin-left: 4px;" /></div>
            </Popover>
          </template>
          <template #suffix>
            <div class="search-actions">
              <div class="quality-toggle" :class="{ 'active': isHighQuality }" @click="toggleQuality()" title="Chất lượng cao">
                HD
              </div>
              <div class="search-divider"></div>
              <div class="search-btn" @click="search()"><i-icon-park-outline:search /></div>
            </div>
          </template>
        </Input>
      </div>

      <ImageWaterfallViewer 
        class="imgs-wrap"
        :list="imgs"
        :columnSpacing="5"
        :columnWidth="160"
        @scrollToBottom="loadMore()"
      >
        <template v-slot:default="props">
          <div class="img-item">
            <img :src="props.src">
            <div class="img-title" v-if="props.title">{{ props.title }}</div>
            <div class="mask">
              <Button type="primary" size="small" @click="createImageElement(props.src, props.title)">{{ $t('imageLib.insert') }}</Button>
            </div>
          </div>
        </template>
      </ImageWaterfallViewer>
    </div>
  </MoveablePanel>
</template>

<script lang="ts" setup>
import { onMounted, ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import api from '@/services'
import { useMainStore } from '@/store/main'
import useCreateElement from '@/hooks/useCreateElement'
import message from '@/utils/message'
import Button from '@/components/Button.vue'
import MoveablePanel from '@/components/MoveablePanel.vue'
import ImageWaterfallViewer from '@/components/ImageWaterfallViewer.vue'
import Input from '@/components/Input.vue'
import Popover from '@/components/Popover.vue'
import PopoverMenuItem from '@/components/PopoverMenuItem.vue'

const { t } = useI18n()
interface ImageItem {
  id: number
  width: number
  height: number
  src: string
}

type Orientation = 'landscape' | 'portrait' | 'square' | 'all'

const mainStore = useMainStore()

const { createImageElement } = useCreateElement()

const imgs = ref<ImageItem[]>([])
const loading = ref(false)
const orientationVisible = ref(false)
const searchWord = ref('')
const page = ref(1)
const perPage = ref(10)
const total = ref(0)
const max = ref(100)
const orientation = ref<Orientation>('all')
const isHighQuality = ref(true)

const orientationOptions = computed<{
  key: Orientation
  label: string
}[]>(() => [
  { key: 'all', label: t('imageLib.all') },
  { key: 'landscape', label: t('imageLib.landscape') },
  { key: 'portrait', label: t('imageLib.portrait') },
  { key: 'square', label: t('imageLib.square') },
])

const orientationMap = computed<Record<string, string>>(() => ({
  'all': t('imageLib.all'),
  'landscape': t('imageLib.landscape'),
  'portrait': t('imageLib.portrait'),
  'square': t('imageLib.square'),
}))

const close = () => {
  mainStore.setImageLibPanelState(false)
}

// onMounted(() => {
//   search(t('imageLib.defaultQuery'))
// })

const mapGoogleItems = (items: any[]): ImageItem[] => {
  return (items || []).map((item, idx) => ({
    id: `img-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 9)}` as any,
    width: item.image?.thumbnailWidth || 300,
    height: item.image?.thumbnailHeight || 200,
    src: item.link,
    title: item.title || '',
  }))
}

const search = (q?: string) => {
  const query = q || searchWord.value
  if (!query) return message.error(t('imageLib.inputKeyword'))

  loading.value = true
  page.value = 1

  api.searchImage({
    query,
    per_page: perPage.value,
    page: page.value,
    orientation: orientation.value,
    // @ts-ignore
    quality: isHighQuality.value ? 'large' : 'all',
  }).then((ret: any) => {
    imgs.value = mapGoogleItems(ret.items)
    total.value = parseInt(ret.searchInformation?.totalResults || '100', 10)
    loading.value = false
  }).catch((err: any) => {
    console.error('[Google Images] Error:', err)
    message.error(t('imageLib.searchError'))
    loading.value = false
  })
}

const setOrientation = (value: Orientation) => {
  orientation.value = value
  search()
}

const toggleQuality = () => {
  isHighQuality.value = !isHighQuality.value
  search()
}

const loadMore = () => {
  if (loading.value) return

  loading.value = true
  page.value += 1

  api.searchImage({
    query: searchWord.value || t('imageLib.defaultQuery'),
    per_page: perPage.value,
    page: page.value,
    orientation: orientation.value,
    // @ts-ignore
    quality: isHighQuality.value ? 'large' : 'all',
  }).then((ret: any) => {
    const newItems = mapGoogleItems(ret.items)
    
    // Lọc bỏ những ảnh đã có trong danh sách hiện tại (dựa trên URL src)
    const existingSrcs = new Set(imgs.value.map(i => i.src))
    const filteredNewItems = newItems.filter(item => !existingSrcs.has(item.src))
    
    if (filteredNewItems.length === 0 && newItems.length > 0) {
      // Nếu toàn bộ ảnh bị trùng, có thể cần cuộn sâu hơn nữa ở lần sau
      console.log('All images duplicated, page:', page.value)
    }

    if (newItems.length === 0) message.info(t('imageLib.noMore'))
    imgs.value = [...imgs.value, ...filteredNewItems]
    loading.value = false
  }).catch(() => {
    loading.value = false
  })
}
</script>

<style lang="scss" scoped>
.image-lib-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
}
.container {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.tools {
  flex-shrink: 0;
  margin-bottom: 10px;
}
.popover-menu-item {
  &.active {
    color: $themeColor;
  }
}
.search-orientation {
  color: #999;
  padding-left: 5px;
  display: flex;
  align-items: center;
  cursor: pointer;
}
.search-actions {
  display: flex;
  align-items: center;
}
.search-divider {
  width: 1px;
  height: 14px;
  background-color: #eee;
  margin: 0 8px;
}
.quality-toggle {
  font-size: 10px;
  font-weight: bold;
  color: #ccc;
  cursor: pointer;
  padding: 2px 4px;
  border: 1px solid #eee;
  border-radius: 4px;
  line-height: 1;

  &.active {
    color: #fff;
    background-color: $themeColor;
    border-color: $themeColor;
  }
}
.search-btn {
  width: 24px;
  display: flex;
  justify-content: center;
  align-items: center;
  cursor: pointer;

  &:hover {
    color: $themeColor;
  }
}
.imgs-wrap {
  flex: 1;
}
.img-item {
  border-radius: $borderRadius;
  overflow: hidden;
  position: relative;

  .img-title {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    padding: 4px 6px;
    background: rgba(0, 0, 0, 0.5);
    color: #fff;
    font-size: 10px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    pointer-events: none;
    z-index: 1;
  }

  &:hover .mask {
    display: flex;
  }

  .mask {
    display: none;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    background: rgba(0, 0, 0, .25);
    @include absolute-0();
  }
}
</style>
