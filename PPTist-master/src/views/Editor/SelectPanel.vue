<template>
  <MoveablePanel 
    class="select-panel" 
    :width="220" 
    :height="400" 
    :title="`Selection (${activeElementIdList.length}/${currentSlide.elements.length})`" 
    :left="-270" 
    :top="90"
    @close="close()"
  >
    <div class="handler" v-if="elements.length">
      <div class="btns">
        <Button size="small" class="btn" @click="showAllElements()">{{ $t('selectPanel.showAll') }}</Button>
        <Button size="small" class="btn" @click="hideAllElements()">{{ $t('selectPanel.hideAll') }}</Button>
      </div>
      <div class="icon-btns" v-if="handleElement">
        <span class="icon-btn" v-tooltip="'Move Down'" @click="orderElement(handleElement!, ElementOrderCommands.UP)"><i-icon-park-outline:down /></span>
        <span class="icon-btn" v-tooltip="'Move Up'" @click="orderElement(handleElement!, ElementOrderCommands.DOWN)"><i-icon-park-outline:up /></span>
      </div>
    </div>
    <div class="element-list" v-if="elements.length">
      <template v-for="item in elements" :key="item.id">
        <div class="group-els" v-if="item.type === 'group'">
          <div class="group-title">Combination</div>
          <div 
            class="item" 
            :class="{
              'active': activeElementIdList.includes(groupItem.id),
              'group-active': activeGroupElementId.includes(groupItem.id),
              'lock': groupItem.lock,
              'hidden': hiddenElementIdList.includes(groupItem.id)
            }"
            v-for="groupItem in item.elements" 
            :key="groupItem.id" 
            @click="selectGroupEl(item, groupItem.id)"
            @dblclick="enterEdit(groupItem.id)"
          >
            <input 
              :id="`select-panel-input-${groupItem.id}`" 
              :value="groupItem.name || $t(`elements.${groupItem.type}`)" 
              class="input" 
              type="text" 
              v-if="editingElId === groupItem.id" 
              @blur="$event => saveElementName($event, groupItem.id)"
              @keydown.enter="$event => saveElementName($event, groupItem.id)"
            >
            <div v-else class="name">{{groupItem.name || $t(`elements.${groupItem.type}`)}}</div>
            <div class="icons">
              <i-icon-park-outline:lock class="icon lock-icon" @click.stop="unlockElement(groupItem)" v-if="groupItem.lock" />
              <i-icon-park-outline:unlock class="icon unlock-icon" @click.stop="slidesStore.updateElement({ id: groupItem.id, props: { lock: true } })" v-else />
              
              <i-icon-park-outline:preview-close class="icon hide-icon" @click.stop="toggleHideElement(groupItem.id)" v-if="hiddenElementIdList.includes(groupItem.id)" />
              <i-icon-park-outline:preview-open class="icon show-icon" @click.stop="toggleHideElement(groupItem.id)" v-else />
            </div>
          </div>
        </div>
        <div 
          class="item" 
          :class="{
            'active': activeElementIdList.includes(item.id),
            'lock': item.lock,
            'hidden': hiddenElementIdList.includes(item.id)
          }"
          v-else 
          @click="selectElement(item.id)"
          @dblclick="enterEdit(item.id)"
        >
          <input 
            :id="`select-panel-input-${item.id}`" 
            :value="item.name || $t(`elements.${item.type}`)" 
            class="input" 
            type="text" 
            v-if="editingElId === item.id" 
            @blur="$event => saveElementName($event, item.id)"
            @keydown.enter="$event => saveElementName($event, item.id)"
          >
          <div v-else class="name">{{item.name || $t(`elements.${item.type}`)}}</div>
          <div class="icons">
            <i-icon-park-outline:lock class="icon lock-icon" @click.stop="unlockElement(item)" v-if="item.lock" />
            <i-icon-park-outline:unlock class="icon unlock-icon" @click.stop="slidesStore.updateElement({ id: item.id, props: { lock: true } })" v-else />

            <i-icon-park-outline:preview-close class="icon hide-icon" @click.stop="toggleHideElement(item.id)" v-if="hiddenElementIdList.includes(item.id)" />
            <i-icon-park-outline:preview-open class="icon show-icon" @click.stop="toggleHideElement(item.id)" v-else />
          </div>
        </div>
      </template>
    </div>
    <div class="empty" v-if="!elements.length">{{ $t('selectPanel.empty') }}</div>
  </MoveablePanel>
</template>

<script lang="ts" setup>
import { computed, nextTick, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { storeToRefs } from 'pinia'
import { useSlidesStore, useMainStore } from '@/store'
import type { PPTElement } from '@/types/slides'
import useOrderElement from '@/hooks/useOrderElement'
import useHideElement from '@/hooks/useHideElement'
import useSelectElement from '@/hooks/useSelectElement'
import useLockElement from '@/hooks/useLockElement'
import { ElementOrderCommands } from '@/types/edit'

import MoveablePanel from '@/components/MoveablePanel.vue'
import Button from '@/components/Button.vue'

const { t } = useI18n()

const slidesStore = useSlidesStore()
const mainStore = useMainStore()
const { currentSlide } = storeToRefs(slidesStore)
const { handleElement, handleElementId, activeElementIdList, activeGroupElementId, hiddenElementIdList } = storeToRefs(mainStore)

const { orderElement } = useOrderElement()
const { selectElement } = useSelectElement()
const { toggleHideElement, showAllElements, hideAllElements } = useHideElement()
const { unlockElement } = useLockElement()

interface GroupElements {
  type: 'group'
  id: string
  elements: PPTElement[]
}
type ElementItem = PPTElement | GroupElements

const elements = computed<ElementItem[]>(() => {
  const _elements: ElementItem[] = []

  for (const el of currentSlide.value.elements) {
    if (el.groupId) {
      const lastItem = _elements[_elements.length - 1]

      if (lastItem && lastItem.type === 'group' && lastItem.id && lastItem.id === el.groupId) {
        lastItem.elements.push(el)
      }
      else _elements.push({ type: 'group', id: el.groupId, elements: [el] })
    }
    else _elements.push(el)
  }

  return _elements
})

const selectGroupEl = (item: GroupElements, id: string) => {
  if (handleElementId.value === id) return
  if (hiddenElementIdList.value.includes(id)) return

  const idList = item.elements.filter(item => !item.lock).map(el => el.id)

  if (idList.length) {
    mainStore.setActiveElementIdList(idList)
    mainStore.setHandleElementId(id)
    nextTick(() => mainStore.setActiveGroupElementId(id))
  }
}

const editingElId = ref('')

const saveElementName = (e: FocusEvent | KeyboardEvent, id: string) => {
  const name = (e.target as HTMLInputElement).value
  slidesStore.updateElement({ id, props: { name } })
  editingElId.value = ''
}

const enterEdit = (id: string) => {
  editingElId.value = id
  nextTick(() => {
    const inputRef = document.querySelector(`#select-panel-input-${id}`) as HTMLInputElement
    inputRef.focus()
  })
}

const close = () => {
  mainStore.setSelectPanelState(false)
}
</script>

<style lang="scss" scoped>
.select-panel {
  height: 100%;
  font-size: 13px;
  user-select: none;
  background-color: #fff;
}
.handler {
  height: 32px;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #f0f0f0;
  padding-bottom: 8px;

  .btns {
    display: flex;
    gap: 4px;
    
    .btn {
      padding: 2px 8px;
      font-size: 11px;
    }
  }

  .icon-btns {
    height: 100%;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .icon-btn {
    width: 20px;
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    border-radius: 4px;
    color: #666;

    &:hover {
      background-color: #f5f5f5;
      color: $themeColor;
    }
  }
}
.empty {
  width: 100%;
  height: 100%;
  color: #ccc;
  font-style: italic;
  display: flex;
  justify-content: center;
  align-items: center;
}
.element-list {
  height: calc(100% - 44px);
  padding-right: 4px;
  overflow: auto;

  &::-webkit-scrollbar {
    width: 4px;
  }
  &::-webkit-scrollbar-thumb {
    background-color: #eee;
    border-radius: 2px;
  }
}
.item {
  padding: 6px 8px;
  font-size: 12px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  cursor: pointer;
  margin-bottom: 2px;
  transition: all 0.2s;
  color: #444;

  &.active {
    background-color: rgba($color: $themeColor, $alpha: 0.08);
    color: $themeColor;
    font-weight: 500;
  }
  &.group-active {
    background-color: rgba($color: $themeColor, $alpha: 0.12);
  }
  &.lock {
    color: #999;
  }
  &.hidden {
    opacity: 0.6;
    color: #999;
  }

  &:hover {
    background-color: #f8f9fa;
  }
  
  &.active:hover {
    background-color: rgba($color: $themeColor, $alpha: 0.12);
  }

  .name {
    height: 20px;
    line-height: 20px;
    flex: 1;
    @include ellipsis-oneline();
  }
  .icons {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-left: 8px;
    opacity: 0.3;
    transition: opacity 0.2s;

    .icon {
      cursor: pointer;
      font-size: 14px;

      &:hover {
        color: $themeColor;
      }
    }
  }
  
  &:hover .icons, &.active .icons, &.lock .icons, &.hidden .icons {
    opacity: 1;
  }

  .lock-icon { color: #f5222d; }
  .unlock-icon { color: #bfbfbf; }
  .show-icon { color: #bfbfbf; }
  .hide-icon { color: #faad14; }
}
.group-els {
  padding: 4px 0;
  border-left: 2px solid #f0f0f0;
  margin-left: 4px;
  margin-bottom: 8px;

  .group-title {
    margin-bottom: 4px;
    padding: 0 8px;
    font-weight: bold;
    font-size: 11px;
    color: #999;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .item {
    margin-left: 8px;
  }
}
.input {
  width: 100%;
  height: 18px;
  border: 1px solid $themeColor;
  outline: 0;
  padding: 0 4px;
  flex: 1;
  font-size: 12px;
  background-color: #fff;
  border-radius: 2px;
}
</style>