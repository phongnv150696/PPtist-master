<template>
  <div class="ai-layout-overlay" @click.self="$emit('close')">
    <div class="ai-layout-panel" role="dialog" aria-modal="true">
      <!-- Header -->
      <div class="panel-header">
        <div class="header-title">
          <span class="ai-badge">✨ AI</span>
          <h2>Chuyển đổi bố cục thông minh</h2>
        </div>
        <p class="header-sub">Chọn cách sắp xếp nội dung slide phù hợp nhất với bạn</p>
        <button class="close-btn" @click="$emit('close')" aria-label="Đóng">✕</button>
      </div>

      <!-- Slide info -->
      <div class="slide-info" v-if="textElements.length">
        <div class="info-chip">
          <span class="chip-icon">📝</span>
          <span>{{ titleCount }} tiêu đề</span>
        </div>
        <div class="info-chip">
          <span class="chip-icon">📄</span>
          <span>{{ contentCount }} nội dung</span>
        </div>
        <div class="info-chip chip-ai">
          <span class="chip-icon">🤖</span>
          <span>{{ layouts.length }} bố cục phù hợp</span>
        </div>
      </div>
      <div class="slide-info empty-warning" v-else>
        <span>⚠️ Slide này không có phần tử văn bản có textType để chuyển đổi bố cục.</span>
      </div>

      <!-- Layout grid -->
      <div class="layout-grid" v-if="textElements.length">
        <div
          v-for="layout in layouts"
          :key="layout.type"
          class="layout-card"
          :class="{
            'selected': selectedLayout === layout.type,
            'best-match': layout === layouts[0]
          }"
          @click="selectedLayout = layout.type"
        >
          <!-- Best match badge -->
          <div class="best-badge" v-if="layout === layouts[0]">⭐ Gợi ý tốt nhất</div>

          <!-- Preview thumbnail (SVG) -->
          <div class="card-preview">
            <LayoutPreview :type="layout.type" :active="selectedLayout === layout.type" />
          </div>

          <!-- Card info -->
          <div class="card-info">
            <div class="card-name">{{ layout.label }}</div>
            <div class="card-desc">{{ layout.description }}</div>
            <div class="card-score">
              <div class="score-bar">
                <div class="score-fill" :style="{ width: layout.score + '%' }"></div>
              </div>
              <span class="score-text">{{ layout.score }}%</span>
            </div>
          </div>

          <!-- Checkmark -->
          <div class="card-check" v-if="selectedLayout === layout.type">✓</div>
        </div>
      </div>

      <!-- Footer actions -->
      <div class="panel-footer">
        <button class="btn-cancel" @click="$emit('close')">Hủy</button>
        <button
          class="btn-apply"
          :disabled="!selectedLayout || !textElements.length || applying"
          @click="applySelected"
        >
          <span v-if="applying" class="spinner"></span>
          <span v-else>✨ Áp dụng bố cục</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useSlidesStore } from '@/store'
import useHistorySnapshot from '@/hooks/useHistorySnapshot'
import message from '@/utils/message'
import {
  analyzeSlideForLayouts,
  applyLayoutToSlide,
  extractTextElements,
  type LayoutType
} from '@/hooks/useAILayout'
import LayoutPreview from './AILayoutPreview.vue'

const emit = defineEmits<{
  close: []
}>()

const slidesStore = useSlidesStore()
const { currentSlide } = storeToRefs(slidesStore)
const { addHistorySnapshot } = useHistorySnapshot()

const selectedLayout = ref<LayoutType | null>(null)
const applying = ref(false)

const textElements = computed(() => {
  if (!currentSlide.value) return []
  return extractTextElements(currentSlide.value)
})

const titleCount = computed(() => textElements.value.filter(e => e.textType === 'title').length)
const contentCount = computed(() => textElements.value.filter(e => e.textType !== 'title').length)

const layouts = computed(() => {
  if (!currentSlide.value) return []
  return analyzeSlideForLayouts(currentSlide.value)
})

onMounted(() => {
  // Tự động chọn layout gợi ý tốt nhất
  if (layouts.value.length > 0) {
    selectedLayout.value = layouts.value[0].type
  }
})

const applySelected = async () => {
  if (!selectedLayout.value || !currentSlide.value) return
  applying.value = true

  try {
    await new Promise(r => setTimeout(r, 300)) // animation delay
    const newElements = applyLayoutToSlide(currentSlide.value, selectedLayout.value)
    slidesStore.updateSlide({ elements: newElements })
    addHistorySnapshot()
    const layoutLabel = layouts.value.find(l => l.type === selectedLayout.value)?.label || selectedLayout.value
    message.success(`✨ Đã áp dụng bố cục "${layoutLabel}" thành công!`)
    emit('close')
  }
  catch (err) {
    message.error('Có lỗi khi áp dụng bố cục. Hãy thử lại.')
  }
  finally {
    applying.value = false
  }
}
</script>

<style lang="scss" scoped>
.ai-layout-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(4px);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: fadeIn 0.2s ease;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.ai-layout-panel {
  background: #fff;
  border-radius: 16px;
  width: 820px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 24px 80px rgba(0,0,0,0.25);
  display: flex;
  flex-direction: column;
  animation: slideUp 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes slideUp {
  from { transform: translateY(30px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

.panel-header {
  padding: 24px 28px 16px;
  border-bottom: 1px solid #f0f0f0;
  position: relative;

  .header-title {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 6px;

    h2 {
      margin: 0;
      font-size: 20px;
      font-weight: 700;
      color: #1a1a2e;
    }
  }

  .ai-badge {
    background: linear-gradient(135deg, #667eea, #764ba2);
    color: #fff;
    font-size: 11px;
    font-weight: 700;
    padding: 3px 8px;
    border-radius: 20px;
    letter-spacing: 0.5px;
  }

  .header-sub {
    margin: 0;
    font-size: 13px;
    color: #888;
  }

  .close-btn {
    position: absolute;
    right: 24px;
    top: 24px;
    background: #f5f5f5;
    border: none;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    cursor: pointer;
    font-size: 14px;
    color: #666;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;

    &:hover {
      background: #ffe5e5;
      color: #e53e3e;
    }
  }
}

.slide-info {
  display: flex;
  gap: 10px;
  padding: 12px 28px;
  background: #f8f9ff;
  border-bottom: 1px solid #eef0ff;
  flex-wrap: wrap;

  &.empty-warning {
    color: #e67e22;
    font-size: 13px;
    align-items: center;
  }
}

.info-chip {
  display: flex;
  align-items: center;
  gap: 5px;
  background: #fff;
  border: 1px solid #e0e4ff;
  border-radius: 20px;
  padding: 4px 12px;
  font-size: 12px;
  color: #555;
  font-weight: 500;

  .chip-icon { font-size: 14px; }

  &.chip-ai {
    background: linear-gradient(135deg, #f0f0ff, #e8e8ff);
    border-color: #c5caf5;
    color: #4a4da0;
  }
}

.layout-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  padding: 20px 28px;
  overflow-y: auto;
  max-height: 420px;
}

.layout-card {
  border: 2px solid #e8e8e8;
  border-radius: 12px;
  cursor: pointer;
  position: relative;
  transition: all 0.2s ease;
  overflow: hidden;
  background: #fafafa;

  &:hover {
    border-color: #8b8ff7;
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(100, 107, 240, 0.15);
  }

  &.selected {
    border-color: #5956f9;
    background: #f5f5ff;
    box-shadow: 0 0 0 3px rgba(89, 86, 249, 0.15);
  }

  &.best-match {
    border-color: #f59e0b;

    &:not(.selected) {
      background: #fffcf0;
    }
    &.selected {
      border-color: #5956f9;
    }
  }

  .best-badge {
    position: absolute;
    top: 8px;
    left: 8px;
    background: linear-gradient(135deg, #f59e0b, #f97316);
    color: #fff;
    font-size: 10px;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 10px;
    z-index: 1;
    white-space: nowrap;
  }

  .card-check {
    position: absolute;
    top: 8px;
    right: 8px;
    width: 22px;
    height: 22px;
    background: #5956f9;
    color: #fff;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    font-weight: bold;
    z-index: 1;
  }
}

.card-preview {
  height: 100px;
  background: #fff;
  border-bottom: 1px solid #eee;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.card-info {
  padding: 10px 12px 12px;

  .card-name {
    font-size: 13px;
    font-weight: 700;
    color: #1a1a2e;
    margin-bottom: 3px;
  }

  .card-desc {
    font-size: 11px;
    color: #888;
    line-height: 1.4;
    margin-bottom: 8px;
  }

  .card-score {
    display: flex;
    align-items: center;
    gap: 8px;

    .score-bar {
      flex: 1;
      height: 4px;
      background: #eee;
      border-radius: 2px;
      overflow: hidden;
    }

    .score-fill {
      height: 100%;
      background: linear-gradient(90deg, #667eea, #764ba2);
      border-radius: 2px;
      transition: width 0.5s ease;
    }

    .score-text {
      font-size: 11px;
      color: #888;
      width: 28px;
      text-align: right;
      flex-shrink: 0;
    }
  }
}

.panel-footer {
  padding: 16px 28px;
  border-top: 1px solid #f0f0f0;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  background: #fafafa;
  border-radius: 0 0 16px 16px;

  .btn-cancel {
    padding: 9px 22px;
    border: 1px solid #ddd;
    border-radius: 8px;
    background: #fff;
    color: #666;
    font-size: 14px;
    cursor: pointer;
    transition: all 0.2s;

    &:hover {
      background: #f5f5f5;
      border-color: #bbb;
    }
  }

  .btn-apply {
    padding: 9px 28px;
    background: linear-gradient(135deg, #667eea, #764ba2);
    color: #fff;
    border: none;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 6px;
    transition: all 0.2s;
    min-width: 150px;
    justify-content: center;

    &:hover:not(:disabled) {
      background: linear-gradient(135deg, #5567e8, #6a3d9e);
      transform: translateY(-1px);
      box-shadow: 0 4px 14px rgba(102, 126, 234, 0.4);
    }

    &:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .spinner {
      width: 14px;
      height: 14px;
      border: 2px solid rgba(255,255,255,0.4);
      border-top-color: #fff;
      border-radius: 50%;
      animation: spin 0.7s linear infinite;
    }
  }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
