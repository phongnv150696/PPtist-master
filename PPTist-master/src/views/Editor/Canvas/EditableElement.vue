<template>
  <div 
    class="editable-element"
    ref="elementRef"
    :id="`editable-element-${elementInfo.id}`"
    :style="{
      zIndex: elementIndex,
    }"
    @mouseenter="hovering = true"
    @mouseleave="hovering = false"
  >
    <component
      :is="currentElementComponent"
      :elementInfo="elementInfo"
      :selectElement="selectElement"
      :contextmenus="contextmenus"
    ></component>

    <div v-if="hovering && aiTag" class="ai-tag-overlay">
      <div class="ai-tag-badge">{{ aiTag }}</div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElementTypes, type PPTElement, type PPTShapeElement } from '@/types/slides'
import type { ContextmenuItem } from '@/components/Contextmenu/types'
import { useSlidesStore } from '@/store'
import message from '@/utils/message'

import useLockElement from '@/hooks/useLockElement'
import useDeleteElement from '@/hooks/useDeleteElement'
import useCombineElement from '@/hooks/useCombineElement'
import useOrderElement from '@/hooks/useOrderElement'
import useAlignElementToCanvas from '@/hooks/useAlignElementToCanvas'
import useCopyAndPasteElement from '@/hooks/useCopyAndPasteElement'
import useSelectElement from '@/hooks/useSelectElement'

import { ElementOrderCommands, ElementAlignCommands } from '@/types/edit'

import ImageElement from '@/views/components/element/ImageElement/index.vue'
import TextElement from '@/views/components/element/TextElement/index.vue'
import ShapeElement from '@/views/components/element/ShapeElement/index.vue'
import LineElement from '@/views/components/element/LineElement/index.vue'
import ChartElement from '@/views/components/element/ChartElement/index.vue'
import TableElement from '@/views/components/element/TableElement/index.vue'
import LatexElement from '@/views/components/element/LatexElement/index.vue'
import VideoElement from '@/views/components/element/VideoElement/index.vue'
import AudioElement from '@/views/components/element/AudioElement/index.vue'

const props = defineProps<{
  elementInfo: PPTElement
  elementIndex: number
  isMultiSelect: boolean
  selectElement: (e: MouseEvent | TouchEvent, element: PPTElement, canMove?: boolean) => void
  openLinkDialog: () => void
}>()

const currentElementComponent = computed<unknown>(() => {
  const elementTypeMap = {
    [ElementTypes.IMAGE]: ImageElement,
    [ElementTypes.TEXT]: TextElement,
    [ElementTypes.SHAPE]: ShapeElement,
    [ElementTypes.LINE]: LineElement,
    [ElementTypes.CHART]: ChartElement,
    [ElementTypes.TABLE]: TableElement,
    [ElementTypes.LATEX]: LatexElement,
    [ElementTypes.VIDEO]: VideoElement,
    [ElementTypes.AUDIO]: AudioElement,
  }
  return elementTypeMap[props.elementInfo.type] || null
})

const { t } = useI18n()
const { orderElement } = useOrderElement()
const { alignElementToCanvas } = useAlignElementToCanvas()
const { combineElements, uncombineElements } = useCombineElement()
const { deleteElement } = useDeleteElement()
const { lockElement, unlockElement } = useLockElement()
const { copyElement, pasteElement, cutElement } = useCopyAndPasteElement()
const { selectAllElements } = useSelectElement()

const hovering = ref(false)

const aiTag = computed(() => {
  const { elementInfo } = props
  if (elementInfo.type === 'text') return elementInfo.textType
  if (elementInfo.type === 'shape') return elementInfo.text?.type
  if (elementInfo.type === 'image') return (elementInfo as any).imageType
  return ''
})

const contextmenus = (): ContextmenuItem[] => {
  if (props.elementInfo.lock) {
    return [{
      text: t('menu.unlock'), 
      handler: () => unlockElement(props.elementInfo),
    }]
  }

  return [
    {
      text: t('menu.cut'),
      subText: 'Ctrl + X',
      handler: cutElement,
    },
    {
      text: t('menu.copy'),
      subText: 'Ctrl + C',
      handler: copyElement,
    },
    {
      text: t('menu.paste'),
      subText: 'Ctrl + V',
      handler: pasteElement,
    },
    { divider: true },
    {
      text: t('menu.centerH'),
      handler: () => alignElementToCanvas(ElementAlignCommands.HORIZONTAL),
      children: [
        { text: t('menu.centerBoth'), handler: () => alignElementToCanvas(ElementAlignCommands.CENTER), },
        { text: t('menu.centerH'), handler: () => alignElementToCanvas(ElementAlignCommands.HORIZONTAL) },
        { text: t('menu.left'), handler: () => alignElementToCanvas(ElementAlignCommands.LEFT) },
        { text: t('menu.right'), handler: () => alignElementToCanvas(ElementAlignCommands.RIGHT) },
      ],
    },
    {
      text: t('menu.centerV'),
      handler: () => alignElementToCanvas(ElementAlignCommands.VERTICAL),
      children: [
        { text: t('menu.centerBoth'), handler: () => alignElementToCanvas(ElementAlignCommands.CENTER) },
        { text: t('menu.centerV'), handler: () => alignElementToCanvas(ElementAlignCommands.VERTICAL) },
        { text: t('menu.topAlign'), handler: () => alignElementToCanvas(ElementAlignCommands.TOP) },
        { text: t('menu.bottomAlign'), handler: () => alignElementToCanvas(ElementAlignCommands.BOTTOM) },
      ],
    },
    { divider: true },
    {
      text: t('menu.top'),
      disable: props.isMultiSelect && !props.elementInfo.groupId,
      handler: () => orderElement(props.elementInfo, ElementOrderCommands.TOP),
      children: [
        { text: t('menu.top'), handler: () => orderElement(props.elementInfo, ElementOrderCommands.TOP) },
        { text: t('menu.up'), handler: () => orderElement(props.elementInfo, ElementOrderCommands.UP) },
      ],
    },
    {
      text: t('menu.bottom'),
      disable: props.isMultiSelect && !props.elementInfo.groupId,
      handler: () => orderElement(props.elementInfo, ElementOrderCommands.BOTTOM),
      children: [
        { text: t('menu.bottom'), handler: () => orderElement(props.elementInfo, ElementOrderCommands.BOTTOM) },
        { text: t('menu.down'), handler: () => orderElement(props.elementInfo, ElementOrderCommands.DOWN) },
      ],
    },
    { divider: true },
    {
      text: t('menu.setLink'),
      handler: props.openLinkDialog,
    },
    {
      text: props.elementInfo.groupId ? t('menu.ungroup') : t('menu.group'),
      subText: 'Ctrl + G',
      handler: props.elementInfo.groupId ? uncombineElements : combineElements,
      hide: !props.isMultiSelect,
    },
    {
      text: t('menu.selectAll'),
      subText: 'Ctrl + A',
      handler: selectAllElements,
    },
    {
      text: t('menu.lock'),
      subText: 'Ctrl + L',
      handler: lockElement,
    },
    {
      text: t('menu.delete'),
      subText: 'Delete',
      handler: deleteElement,
    },
    { divider: true },
    {
      text: 'Dán nhãn AI',
      children: [
        { text: 'title', handler: () => setAITag('title1') },
        { text: 'subtitle', handler: () => setAITag('subtitle1') },
        { text: 'item', handler: () => setAITag('item1') },
        { text: 'image', handler: () => setAITag('image1') },
        { divider: true },
        { text: 'Xóa nhãn', handler: () => setAITag('') },
      ]
    },
  ]
}

const setAITag = (tag: string) => {
  const { elementInfo } = props
  const slidesStore = useSlidesStore()
  if (elementInfo.type === 'text') {
    slidesStore.updateElement({
      id: elementInfo.id,
      props: { textType: tag as any }
    })
  }
  else if (elementInfo.type === 'shape') {
    slidesStore.updateElement({
      id: elementInfo.id,
      props: { 
        text: { 
          ...(elementInfo as PPTShapeElement).text!, 
          type: tag as any 
        } 
      }
    })
  }
  else if (elementInfo.type === 'image') {
    slidesStore.updateElement({
      id: elementInfo.id,
      props: { imageType: tag as any }
    })
  }
  message.success(`Đã dán nhãn: ${tag || 'Trống'}`)
}
</script>

<style lang="scss" scoped>
.editable-element {
  position: absolute;

  &.active {
    outline: 1px dashed $themeColor;
  }
}
.ai-tag-overlay {
  position: absolute;
  top: -24px;
  left: 0;
  z-index: 1000;
  pointer-events: none;
}
.ai-tag-badge {
  background: $themeColor;
  color: #fff;
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 4px;
  white-space: nowrap;
  box-shadow: 0 2px 4px rgba(0,0,0,0.2);
  font-weight: bold;
}
</style>