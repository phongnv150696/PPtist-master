<template>
  <div class="ai-chat-widget">
    <!-- Floating Toggle Button -->
    <div class="chat-toggle-btn" :class="{ 'active': isOpen }" @click="toggleChat" title="AI Slide Assistant">
      <i-icon-park-outline:robot v-if="!isOpen" class="btn-icon" />
      <i-icon-park-outline:close v-else class="btn-icon" />
      <div class="btn-badge" v-if="messages.length > 0 && !isOpen">{{ messages.length }}</div>
    </div>

    <!-- Chat Panel -->
    <Transition name="chat-slide">
      <div class="chat-panel" v-if="isOpen">
        <!-- Header -->
        <div class="chat-header">
          <div class="header-info">
            <div class="header-icon">
              <i-icon-park-outline:robot />
            </div>
            <div>
              <div class="header-title">AI Slide Editor</div>
              <div class="header-subtitle" v-if="currentSlideIndex >= 0">
                Slide {{ currentSlideIndex + 1 }}/{{ totalSlides }}
              </div>
            </div>
          </div>
          <div class="header-actions">
            <div class="model-select-wrapper" v-if="showSettings">
               <Select 
                 class="chat-model-select"
                 v-model:value="selectedModel"
                 :options="[...GROQ_MODELS, ...NVIDIA_MODELS, ...DEEPSEEK_MODELS]"
                 size="small"
               />
            </div>
            <div class="clear-btn" @click="showSettings = !showSettings" :class="{ 'active': showSettings }" title="Cấu hình AI">
              <i-icon-park-outline:setting-config />
            </div>
            <div class="clear-btn" @click="clearChat" title="Xóa lịch sử">
              <i-icon-park-outline:delete />
            </div>
          </div>
        </div>

        <!-- Settings Panel Expanded -->
        <div class="settings-panel-expanded" v-if="showSettings">
          <div class="settings-group">
            <div class="settings-label">Groq API Key</div>
            <Input v-model:value="groqKey" placeholder="Nhập Groq API Key..." type="password" size="small" />
          </div>
          <div class="settings-group">
            <div class="settings-label">NVIDIA API Key</div>
            <Input v-model:value="nvidiaKey" placeholder="Nhập NVIDIA API Key..." type="password" size="small" />
          </div>
        </div>

        <!-- Current Slide Preview Badge -->
        <div class="slide-context-bar" v-if="currentSlideTitle">
          <i-icon-park-outline:application class="ctx-icon" />
          <span class="ctx-text">Đang chỉnh: <strong>{{ currentSlideTitle }}</strong></span>
        </div>

        <!-- Selective Selection Badge -->
        <div class="selective-context-bar" v-if="activeElementIdList.length > 0">
          <div class="selective-header">
            <div class="sel-title-wrapper">
              <i-icon-park-outline:check-one class="sel-title-icon" />
              <span class="sel-title-text">Đang chọn <strong>{{ activeElementIdList.length }}</strong> phần tử</span>
            </div>
            <button class="clear-selection-btn" @click="clearSelection" title="Hủy chọn tất cả">
              <i-icon-park-outline:close-one class="clear-icon" />
            </button>
          </div>
          <div class="selection-preview-list">
            <div 
              v-for="el in activeElementList.slice(0, 3)" 
              :key="el.id"
              class="selection-preview-item"
            >
              <span class="el-type-tag" :class="el.type">{{ el.type }}</span>
              <span class="el-preview-text">{{ getElementPreviewText(el) }}</span>
            </div>
            <div class="selection-preview-more" v-if="activeElementList.length > 3">
              và {{ activeElementList.length - 3 }} phần tử khác...
            </div>
          </div>
          <div class="selective-info-hint">
            ⚠️ Lệnh AI sẽ chỉ áp dụng cho phần tử được chọn ở trên.
          </div>
        </div>

        <!-- ⚡ AI QUICK ACTION BOARD (1-CLICK HIGH-END EDITS) -->
        <div class="ai-quick-actions-board" v-if="currentSlide">
          <div class="board-label">⚡ LỆNH AI NÂNG CAO (1-CLICK):</div>
          <div class="board-btns">
            <button class="a-btn layout-btn" @click="autoApplyContextLayout" title="Tự động phân tích ngữ nghĩa và chuyển slide sang bố cục tối ưu nhất (So sánh, Timeline, Số liệu)">
              <i-icon-park-outline:magic-wand class="icon" /> <span>Auto Layout</span>
            </button>
            <button class="a-btn card-btn" @click="convertToGridCards" title="Chuyển list gạch đầu dòng thành dạng thẻ card song song">
              <i-icon-park-outline:grid-two class="icon" /> <span>List &rarr; Thẻ Grid</span>
            </button>
            <button class="a-btn theme-btn" @click="applySmartTheme" title="Tự động phối màu nền & chữ nghệ thuật theo ngữ cảnh tiêu đề">
              <i-icon-park-outline:color-card class="icon" /> <span>Smart Theme</span>
            </button>
            <button class="a-btn glass-btn" @click="applyGlassmorphism" title="Áp dụng viền phát sáng & kính mờ cao cấp cho tất cả hình khối">
              <i-icon-park-outline:layers class="icon" /> <span>Kính Mờ</span>
            </button>
            <button class="a-btn safezone-btn" @click="applySafeZoneGuard" title="Phát hiện và tự động sửa lỗi tràn chữ, co font, căn lề và tạo khoảng thở tối ưu trên slide">
              <i-icon-park-outline:protect class="icon" /> <span>Safe Zone</span>
            </button>
            <button class="a-btn balance-btn" @click="autoBalanceLayout" title="Tự động căn chỉnh lại vị trí các phần tử để cân bằng bố cục slide">
              <i-icon-park-outline:alignment-horizontal-center class="icon" /> <span>Cân Bằng</span>
            </button>
          </div>
        </div>

        <!-- Messages -->
        <div class="messages-container" ref="messagesRef">
          <!-- Welcome -->
          <div class="welcome-msg" v-if="messages.length === 0">
            <div class="welcome-icon">✨</div>
            <div class="welcome-title">Xin chào! Tôi là AI Editor</div>
            <div class="welcome-desc">Tôi có thể chỉnh sửa slide của bạn theo lệnh. Hãy thử:</div>
            <div class="suggestions">
              <div class="suggestion" v-for="s in dynamicSuggestions" :key="s" @click="sendSuggestion(s)">{{ s }}</div>
            </div>
          </div>

          <!-- Message List -->
          <div 
            v-for="msg in messages" 
            :key="msg.timestamp"
            class="message"
            :class="msg.role"
          >
            <div class="msg-avatar">
              <i-icon-park-outline:robot v-if="msg.role === 'assistant'" />
              <i-icon-park-outline:user v-else />
            </div>
            <div class="msg-content">
              <div class="msg-text" v-html="formatMessage(msg.content)"></div>
              <div class="msg-time">{{ formatTime(msg.timestamp) }}</div>
            </div>
          </div>

          <!-- Thinking indicator -->
          <div class="message assistant thinking" v-if="isThinking">
            <div class="msg-avatar"><i-icon-park-outline:robot /></div>
            <div class="msg-content">
              <div class="thinking-dots">
                <span></span><span></span><span></span>
              </div>
            </div>
          </div>
        </div>

        <!-- Input Area -->
        <div class="input-area">
          <div class="input-wrapper">
            <textarea
              ref="inputRef"
              v-model="inputText"
              class="chat-input"
              :placeholder="isThinking ? 'Đang xử lý...' : 'Nhập lệnh chỉnh sửa slide...'"
              :disabled="isThinking"
              rows="1"
              @keydown.enter.exact.prevent="sendMessage"
              @input="autoResize"
            />
            <button 
              class="send-btn" 
              :disabled="!inputText.trim() || isThinking"
              @click="sendMessage"
            >
              <i-icon-park-outline:send class="send-icon" />
            </button>
          </div>
          <div class="input-hint">Enter để gửi · Shift+Enter xuống dòng</div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, nextTick, watch, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { nanoid } from 'nanoid'
import { useMainStore, useSlidesStore, useSnapshotStore } from '@/store'
import { ShapePathFormulasKeys } from '@/types/slides'
import { editSlide, type ChatMessage } from '@/services/slideAI'
import { searchUnsplashImage } from '@/services/imageSearch'
import message from '@/utils/message'
import { 
  DEEPSEEK_MODELS,
  FREELLM_MODELS,
  GROQ_MODELS,
  NVIDIA_MODELS
} from '@/configs/ai'
import { 
  getGroqAPIKey, setGroqAPIKey,
  getNvidiaAPIKey, setNvidiaAPIKey
} from '@/utils/storage'
import Select from '@/components/Select.vue'
import Input from '@/components/Input.vue'

const mainStore = useMainStore()
const slidesStore = useSlidesStore()
const snapshotStore = useSnapshotStore()
const { slides, slideIndex } = storeToRefs(slidesStore)
const { activeElementIdList, activeElementList } = storeToRefs(mainStore)

onMounted(() => {
  console.log('[AI-CHAT] Widget mounted')
})

const isOpen = ref(false)
const isThinking = ref(false)
const inputText = ref('')
const showSettings = ref(false)
const selectedModel = ref(localStorage.getItem('pptist_ai_model') || 'groq/llama-3.3-70b-versatile')
const groqKey = ref(getGroqAPIKey())
const nvidiaKey = ref(getNvidiaAPIKey())

watch(selectedModel, (val) => localStorage.setItem('pptist_ai_model', val))
watch(groqKey, (val) => setGroqAPIKey(val))
watch(nvidiaKey, (val) => setNvidiaAPIKey(val))
const messages = ref<ChatMessage[]>([])
const messagesRef = ref<HTMLElement | null>(null)
const inputRef = ref<HTMLTextAreaElement | null>(null)

const currentSlideIndex = computed(() => slideIndex.value)
const totalSlides = computed(() => slides.value.length)
const currentSlide = computed(() => slides.value[slideIndex.value] || null)
const currentSlideTitle = computed(() => {
  if (!currentSlide.value) return ''
  const titleEl = currentSlide.value.elements.find((el: any) => 
    (el.type === 'text' && el.textType === 'title') ||
    (el.type === 'shape' && el.text?.type === 'title')
  )
  if (!titleEl) return `Slide ${slideIndex.value + 1}`
  // Extract plain text from title element
  try {
    const content = (titleEl as any).content
    if (typeof content === 'string') return content.replace(/<[^>]+>/g, '').slice(0, 30)
  }
  catch { /* ignore */ }
  return `Slide ${slideIndex.value + 1}`
})

const getElementPreviewText = (el: any) => {
  if (el.type === 'text' && el.content) {
    return htmlToPlainText(el.content).slice(0, 40)
  }
  if (el.type === 'shape' && el.text?.content) {
    return htmlToPlainText(el.text.content).slice(0, 40)
  }
  if (el.type === 'image') {
    return 'Hình ảnh'
  }
  return 'Phần tử ' + el.type
}

const clearSelection = () => {
  mainStore.setActiveElementIdList([])
}

const dynamicSuggestions = computed(() => {
  if (activeElementIdList.value.length === 1) {
    const el = activeElementList.value[0]
    if (el && (el.type === 'text' || (el.type === 'shape' && el.text?.content))) {
      return [
        '📝 Dịch đoạn văn này sang tiếng Anh',
        '✍️ Tóm tắt lại ý chính đoạn này',
        '✨ Làm cho văn phong chuyên nghiệp hơn',
        '💡 Chuyển đoạn này thành bullet points',
      ]
    } else if (el && el.type === 'image') {
      return [
        '🖼️ Thay thế bằng ảnh công nghệ hiện đại',
        '🎨 Đổi sang ảnh thiên nhiên tối giản',
        '⚡ Chuyển thành ảnh minh họa sáng tạo',
      ]
    }
  }
  // Fallback to default slide-level suggestions
  return [
    '📝 Làm ngắn gọn nội dung slide này',
    '✨ Thêm 2 điểm bullet vào slide',
    '🎯 Viết lại tiêu đề hấp dẫn hơn',
    '💡 Thêm số liệu thống kê vào nội dung',
  ]
})

const toggleChat = () => {
  isOpen.value = !isOpen.value
  if (isOpen.value) {
    nextTick(() => inputRef.value?.focus())
  }
}

const clearChat = () => {
  messages.value = []
}

const scrollToBottom = () => {
  nextTick(() => {
    if (messagesRef.value) {
      messagesRef.value.scrollTop = messagesRef.value.scrollHeight
    }
  })
}

const formatMessage = (text: string) => {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>')
}

const formatTime = (timestamp: number) => {
  const d = new Date(timestamp)
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`
}

const autoResize = () => {
  if (!inputRef.value) return
  inputRef.value.style.height = 'auto'
  inputRef.value.style.height = Math.min(inputRef.value.scrollHeight, 120) + 'px'
}

const sendSuggestion = (text: string) => {
  inputText.value = text.replace(/^[^\s]+\s/, '')
  sendMessage()
}

const sendMessage = async () => {
  const cmd = inputText.value.trim()
  if (!cmd || isThinking.value) return
  if (!currentSlide.value) {
    message.warning('Vui lòng chọn một slide trước!')
    return
  }

  // Add user message
  messages.value.push({ role: 'user', content: cmd, timestamp: Date.now() })
  inputText.value = ''
  if (inputRef.value) {
    inputRef.value.style.height = 'auto'
  }
  scrollToBottom()

  isThinking.value = true
  scrollToBottom()

  // Prepare a placeholder for the assistant response
  const assistantMsg: ChatMessage = {
    role: 'assistant',
    content: '',
    timestamp: Date.now()
  }
  messages.value.push(assistantMsg)

  try {
    let apiCommand = cmd
    if (activeElementIdList.value.length > 0) {
      const selectedDetails = activeElementList.value.map((el: any) => {
        let detail = `- Element ID: "${el.id}" (Type: ${el.type})`
        if (el.type === 'text' && el.content) {
          detail += `, Content: "${htmlToPlainText(el.content)}"`
        } else if (el.type === 'shape' && el.text?.content) {
          detail += `, Shape Text: "${htmlToPlainText(el.text.content)}"`
        }
        return detail
      }).join('\n')
      
      apiCommand = `[CHẾ ĐỘ CHỈNH SỬA CHỌN LỌC - BẮT BUỘC CHỈ SỬA CÁC PHẦN TỬ ĐƯỢC CHỌN SAU ĐÂY:\n${selectedDetails}\n\nQuy tắc: Giữ nguyên ID, vị trí và nội dung của TẤT CẢ các phần tử khác trên slide. Chỉ cập nhật/chỉnh sửa nội dung hoặc kiểu dáng của các phần tử được chọn ở trên dựa theo yêu cầu của người dùng bên dưới. Không được tự ý thêm hoặc xóa phần tử khác trừ khi người dùng yêu cầu rõ ràng.]\n\nYêu cầu của người dùng: "${cmd}"`
    }

    const slideJson = JSON.stringify(currentSlide.value, null, 2)
    const response = await editSlide(apiCommand, slideJson, selectedModel.value)

    if (!response.ok) {
      const errText = await response.text()
      assistantMsg.content = `❌ Lỗi Server: ${errText.slice(0, 100)}`
      return
    }

    const reader = response.body?.getReader()
    if (!reader) throw new Error('Không thể khởi tạo Stream reader')

    const decoder = new TextDecoder('utf-8')
    let fullText = ''
    let isDone = false

    while (!isDone) {
      const { done, value } = await reader.read()
      if (done) {
        isDone = true
        break
      }

      const chunk = decoder.decode(value, { stream: true })
      const lines = chunk.split('\n')
      
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const dataStr = line.slice(6).trim()
          if (dataStr === '[DONE]') continue
          try {
            const data = JSON.parse(dataStr)
            const delta = data.choices?.[0]?.delta?.content
            if (delta) {
              fullText += delta
              assistantMsg.content = fullText
              scrollToBottom()
            }
          }
          catch (e) { /* partial JSON */ }
        }
      }
    }

    // After stream finishes, try to parse JSON
    try {
      const jsonMatch = fullText.match(/```json\s*([\s\S]*?)\s*```/) || fullText.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        const jsonStr = jsonMatch[1] || jsonMatch[0]
        const result = JSON.parse(jsonStr)
        
        if (result.action === 'update' && result.data) {
          slidesStore.updateSlide({
            ...currentSlide.value,
            ...result.data,
            id: currentSlide.value.id,
          })
          assistantMsg.content += `\n\n✨ **${result.message || 'Đã cập nhật slide!'}**`
        }
        else if (result.action === 'add' && Array.isArray(result.data)) {
          const newSlides = result.data.map((s: any) => ({
            ...s,
            id: nanoid(10),
            elements: (s.elements || []).map((el: any) => ({ ...el, id: nanoid(10) }))
          }))
          const currentSlides = JSON.parse(JSON.stringify(slides.value))
          currentSlides.splice(slideIndex.value + 1, 0, ...newSlides)
          slidesStore.setSlides(currentSlides)
          assistantMsg.content += `\n\n✨ **${result.message || `Đã thêm ${newSlides.length} slide mới!`}**`
        }
        else if (result.action === 'search_image' && result.query) {
          assistantMsg.content += `\n\n🔍 Đang tìm ảnh cho: *${result.query}*...`
          const imageUrl = await searchUnsplashImage(result.query)
          if (imageUrl) {
            if (result.elementId) {
              // Replace existing image
              const updatedElements = currentSlide.value.elements.map((el: any) => {
                if (el.id === result.elementId || el.type === 'image') {
                  return { ...el, src: imageUrl }
                }
                return el
              })
              slidesStore.updateSlide({ elements: updatedElements })
            }
            else {
              // Add new image element
              slidesStore.addElement({
                type: 'image',
                id: nanoid(10),
                left: 200,
                top: 200,
                width: 400,
                height: 300,
                src: imageUrl,
                fixedRatio: true,
              } as any)
            }
            assistantMsg.content += '\n\n✅ **Đã chèn ảnh thành công!**'
          }
        }
        
        snapshotStore.addSnapshot()
      }
    }
    catch (e) {
      console.error('Failed to parse JSON from AI response', e) // eslint-disable-line no-console
    }
  }
  catch (err: any) {
    assistantMsg.content = `❌ Lỗi: ${err.message}`
  }
  finally {
    isThinking.value = false
    scrollToBottom()
  }
}

const autoApplyContextLayout = () => {
  if (!currentSlide.value) return

  const elements = currentSlide.value.elements
  let titleText = ''
  let subtitleText = ''
  const bodyTextPieces: string[] = []

  for (const el of elements) {
    if (el.type === 'text') {
      const isTitle = (el as any).textType === 'title' || (el as any).top < 120
      const isSubtitle = (el as any).textType === 'subtitle' || (el as any).textType === 'subTitle'
      const html = (el as any).content || ''
      const plainText = htmlToPlainText(html).trim()
      if (isTitle) titleText = plainText
      else if (isSubtitle) subtitleText = plainText
      else if (plainText) bodyTextPieces.push(plainText)
    }
  }

  const fullText = (titleText + ' ' + subtitleText + ' ' + bodyTextPieces.join(' ')).toLowerCase()
  
  const allListItems: string[] = []
  for (const el of elements) {
    if ((el as any).type === 'text') {
      const isTitle = (el as any).textType === 'title' || (el as any).top < 120
      const isSubtitle = (el as any).textType === 'subtitle' || (el as any).textType === 'subTitle'
      if (!isTitle && !isSubtitle) {
        allListItems.push(...parseListItems((el as any).content))
      }
    }
  }
  
  const hasComparisonWords = fullText.includes('so sánh') || fullText.includes('ưu nhược điểm') || 
                               fullText.includes(' vs ') || fullText.includes('mặt khác') || 
                               fullText.includes('khác biệt') || fullText.includes('đối chiếu') ||
                               fullText.includes('phương án a')
                               
  const hasTimelineWords = fullText.includes('lộ trình') || fullText.includes('roadmap') || 
                             fullText.includes('giai đoạn') || fullText.includes('thời gian') ||
                             fullText.includes('tiến trình') || fullText.includes('quy trình') ||
                             fullText.includes('các bước') || fullText.includes('bước 1')
                             
  const hasYears = /\b(19|20)\d{2}\b/.test(fullText)
  const isTimeline = hasTimelineWords || hasYears
  
  const hasStats = /%|\b\d+[\d,.\s%+kKmMbB]*\b/.test(fullText) && bodyTextPieces.join(' ').length < 150
  const isDataHighlight = hasStats && bodyTextPieces.join(' ').length < 120 && allListItems.length <= 1
  
  console.log('[AUTO-LAYOUT] Intent detected:', { hasComparisonWords, isTimeline, isDataHighlight, itemsCount: allListItems.length }) // eslint-disable-line no-console
  
  if (hasComparisonWords && allListItems.length >= 2) {
    layoutAsComparison(titleText, subtitleText, allListItems)
  }
  else if (isTimeline && allListItems.length >= 2) {
    layoutAsTimeline(titleText, subtitleText, allListItems)
  }
  else if (isDataHighlight) {
    layoutAsDataHighlight(titleText, subtitleText, bodyTextPieces.join(' '))
  }
  else if (allListItems.length >= 2) {
    convertToGridCards()
  }
  else {
    message.warning('Không thể nhận diện cấu trúc danh sách hoặc số liệu đặc biệt để tự động dàn trang! Hãy thử viết một danh sách gạch đầu dòng hoặc ghi số liệu thống kê.')
  }
}


const layoutAsComparison = (title: string, subtitle: string, items: string[]) => {
  if (!currentSlide.value) return
  
  const isDark = isDarkBackground(currentSlide.value)
  const cardFill = isDark ? 'rgba(255, 255, 255, 0.08)' : '#ffffff'
  const titleHtmlColor = isDark ? '#ffffff' : '#1e293b'
  const descHtmlColor = isDark ? '#cbd5e1' : '#64748b'
  
  const preservedElements = currentSlide.value.elements.filter((el: any) => 
    (el.type === 'text' && el.textType === 'title') || 
    (el.type === 'shape' && el.text?.type === 'title') ||
    (el.type === 'text' && el.top < 120) ||
    (el.type === 'text' && el.textType === 'subtitle') ||
    (el.type === 'text' && el.textType === 'subTitle')
  )
  
  const half = Math.ceil(items.length / 2)
  const leftItems = items.slice(0, half)
  const rightItems = items.slice(half)
  
  const cardTop = 180
  const cardHeight = 300
  const W = 400
  const leftX = 80
  const rightX = 520
  
  const leftCardId = nanoid(10)
  const rightCardId = nanoid(10)
  const radius = Math.min(W, cardHeight) * 0.08
  
  const leftShape = {
    type: 'shape' as const,
    id: leftCardId,
    left: leftX,
    top: cardTop,
    width: W,
    height: cardHeight,
    viewBox: [W, cardHeight] as [number, number],
    path: `M ${radius} 0 L ${W - radius} 0 Q ${W} 0 ${W} ${radius} L ${W} ${cardHeight - radius} Q ${W} ${cardHeight} ${W - radius} ${cardHeight} L ${radius} ${cardHeight} Q 0 ${cardHeight} 0 ${cardHeight - radius} L 0 ${radius} Q 0 0 ${radius} 0 Z`,
    pathFormula: ShapePathFormulasKeys.ROUND_RECT,
    keypoints: [0.08],
    fill: cardFill,
    outline: { color: isDark ? '#6366f1' : '#3b82f6', width: 2, style: 'solid' as const },
    fixedRatio: false,
    rotate: 0,
    shadow: { h: 0, v: 4, blur: 12, color: 'rgba(0, 0, 0, 0.08)' }
  }
  
  let leftHtml = `<p style="margin: 0 0 14px 0; line-height: 1.4;"><span style="font-size: 18px; font-weight: bold; color: ${isDark ? '#818cf8' : '#2563eb'}; font-family: Inter, sans-serif;">👉 PHƯƠNG ÁN A / ƯU ĐIỂM</span></p>`
  leftItems.forEach(it => {
    const info = splitBulletText(it)
    const emoji = getSmartEmoji(it)
    leftHtml += `<p style="margin: 0 0 8px 0; line-height: 1.5;"><span style="font-size: 13.5px; color: ${descHtmlColor}; font-family: Inter, sans-serif;">${emoji} <strong>${info.title}:</strong> ${info.desc || ''}</span></p>`
  })
  
  const leftText = {
    type: 'text' as const,
    id: nanoid(10),
    left: leftX + 20,
    top: cardTop + 20,
    width: W - 40,
    height: cardHeight - 40,
    rotate: 0,
    content: leftHtml,
    defaultColor: descHtmlColor,
    defaultFontName: 'Inter',
    lineHeight: 1.5
  }
  
  const rightShape = {
    type: 'shape' as const,
    id: rightCardId,
    left: rightX,
    top: cardTop,
    width: W,
    height: cardHeight,
    viewBox: [W, cardHeight] as [number, number],
    path: `M ${radius} 0 L ${W - radius} 0 Q ${W} 0 ${W} ${radius} L ${W} ${cardHeight - radius} Q ${W} ${cardHeight} ${W - radius} ${cardHeight} L ${radius} ${cardHeight} Q 0 ${cardHeight} 0 ${cardHeight - radius} L 0 ${radius} Q 0 0 ${radius} 0 Z`,
    pathFormula: ShapePathFormulasKeys.ROUND_RECT,
    keypoints: [0.08],
    fill: cardFill,
    outline: { color: isDark ? '#ec4899' : '#ef4444', width: 2, style: 'solid' as const },
    fixedRatio: false,
    rotate: 0,
    shadow: { h: 0, v: 4, blur: 12, color: 'rgba(0, 0, 0, 0.08)' }
  }
  
  let rightHtml = `<p style="margin: 0 0 14px 0; line-height: 1.4;"><span style="font-size: 18px; font-weight: bold; color: ${isDark ? '#f472b6' : '#dc2626'}; font-family: Inter, sans-serif;">👉 PHƯƠNG ÁN B / NHƯỢC ĐIỂM</span></p>`
  rightItems.forEach(it => {
    const info = splitBulletText(it)
    const emoji = getSmartEmoji(it)
    rightHtml += `<p style="margin: 0 0 8px 0; line-height: 1.5;"><span style="font-size: 13.5px; color: ${descHtmlColor}; font-family: Inter, sans-serif;">${emoji} <strong>${info.title}:</strong> ${info.desc || ''}</span></p>`
  })
  
  const rightText = {
    type: 'text' as const,
    id: nanoid(10),
    left: rightX + 20,
    top: cardTop + 20,
    width: W - 40,
    height: cardHeight - 40,
    rotate: 0,
    content: rightHtml,
    defaultColor: descHtmlColor,
    defaultFontName: 'Inter',
    lineHeight: 1.5
  }
  
  slidesStore.updateSlide({
    elements: [...preservedElements, leftShape, leftText, rightShape, rightText]
  })
  snapshotStore.addSnapshot()
  message.success('⚡ Đã tự động khớp và dàn trang SO SÁNH 2 cột đối ứng!')
}

const layoutAsTimeline = (title: string, subtitle: string, items: string[]) => {
  if (!currentSlide.value) return
  
  const isDark = isDarkBackground(currentSlide.value)
  const lineFill = isDark ? '#475569' : '#cbd5e1'
  const titleHtmlColor = isDark ? '#ffffff' : '#1e293b'
  const descHtmlColor = isDark ? '#cbd5e1' : '#64748b'
  
  const preservedElements = currentSlide.value.elements.filter((el: any) => 
    (el.type === 'text' && el.textType === 'title') || 
    (el.type === 'shape' && el.text?.type === 'title') ||
    (el.type === 'text' && el.top < 120) ||
    (el.type === 'text' && el.textType === 'subtitle') ||
    (el.type === 'text' && el.textType === 'subTitle')
  )
  
  const timelineLine = {
    type: 'shape' as const,
    id: nanoid(10),
    left: 100,
    top: 298,
    width: 800,
    height: 4,
    viewBox: [800, 4] as [number, number],
    path: 'M 0 0 L 800 0 L 800 4 L 0 4 Z',
    fill: lineFill,
    fixedRatio: false,
    rotate: 0
  }
  
  const newTimelineElements: any[] = [timelineLine]
  const N = Math.min(items.length, 4)
  
  const startX = 100
  const availableWidth = 800
  const W = 180
  const gap = (availableWidth - N * W) / (N - 1 || 1)
  
  for (let i = 0; i < N; i++) {
    const left = startX + i * (W + gap)
    const circleSize = 44
    const circleLeft = left + (W - circleSize) / 2
    
    const circleNode = {
      type: 'shape' as const,
      id: nanoid(10),
      left: circleLeft,
      top: 278,
      width: circleSize,
      height: circleSize,
      viewBox: [circleSize, circleSize] as [number, number],
      path: `M ${circleSize/2} 0 A ${circleSize/2} ${circleSize/2} 0 1 1 ${circleSize/2} ${circleSize} A ${circleSize/2} ${circleSize/2} 0 1 1 ${circleSize/2} 0 Z`,
      fill: isDark ? '#1e1b4b' : '#ffffff',
      outline: { color: '#764ba2', width: 3, style: 'solid' as const },
      fixedRatio: true,
      rotate: 0
    }
    
    const iconMeta = getSmartVectorIcon(items[i])
    const iconSize = 24
    const iconShape = {
      type: 'shape' as const,
      id: nanoid(10),
      left: circleLeft + (circleSize - iconSize) / 2,
      top: 278 + (circleSize - iconSize) / 2,
      width: iconSize,
      height: iconSize,
      viewBox: [24, 24] as [number, number],
      path: iconMeta.path,
      fill: isDark ? '#e9d5ff' : '#764ba2',
      fixedRatio: true,
      rotate: 0
    }
    
    const textInfo = splitBulletText(items[i])
    
    const htmlContent = `
      <p style="margin: 0 0 6px 0; text-align: center; line-height: 1.3;"><span style="font-size: 15px; font-weight: bold; color: ${titleHtmlColor};">${textInfo.title}</span></p>
      <p style="margin: 0; text-align: center; line-height: 1.5;"><span style="font-size: 12px; color: ${descHtmlColor};">${textInfo.desc || ''}</span></p>
    `
    
    const textEl = {
      type: 'text' as const,
      id: nanoid(10),
      left,
      top: 334,
      width: W,
      height: 180,
      rotate: 0,
      content: htmlContent,
      defaultColor: descHtmlColor,
      defaultFontName: 'Inter',
      lineHeight: 1.4
    }
    
    newTimelineElements.push(circleNode, iconShape, textEl)
  }
  
  slidesStore.updateSlide({
    elements: [...preservedElements, ...newTimelineElements]
  })
  
  snapshotStore.addSnapshot()
  message.success('⚡ Đã tự động khớp và dàn trang DÒNG THỜI GIAN/QUY TRÌNH!')
}

const layoutAsDataHighlight = (title: string, subtitle: string, fullBodyText: string) => {
  if (!currentSlide.value) return
  
  const isDark = isDarkBackground(currentSlide.value)
  const titleHtmlColor = isDark ? '#ffffff' : '#1e293b'
  const descHtmlColor = isDark ? '#cbd5e1' : '#64748b'
  
  const preservedElements = currentSlide.value.elements.filter((el: any) => 
    (el.type === 'text' && el.textType === 'title') || 
    (el.type === 'shape' && el.text?.type === 'title') ||
    (el.type === 'text' && el.top < 120) ||
    (el.type === 'text' && el.textType === 'subtitle') ||
    (el.type === 'text' && el.textType === 'subTitle')
  )
  
  const numMatch = fullBodyText.match(/\b\d+[\d,.\s%+$kKmMbB]*\b/)
  let statVal = '90%'
  let statDesc = fullBodyText
  
  if (numMatch) {
    statVal = numMatch[0].trim()
    statDesc = fullBodyText.replace(statVal, '').replace(/^[:\s\n\-\.\/]+/, '').trim()
  } else {
    const words = fullBodyText.split(/\s+/)
    if (words.length > 2) {
      statVal = words.slice(0, 2).join(' ')
      statDesc = words.slice(2).join(' ')
    }
  }
  
  const giantStatEl = {
    type: 'text' as const,
    id: nanoid(10),
    left: 100,
    top: 180,
    width: 800,
    height: 160,
    rotate: 0,
    content: `<p style="text-align: center; margin: 0; line-height: 160px;"><span style="font-size: 96px; font-weight: 900; background: linear-gradient(135deg, #764ba2 0%, #667eea 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; color: #764ba2; font-family: Outfit, sans-serif;">${statVal}</span></p>`,
    defaultColor: '#764ba2',
    defaultFontName: 'Outfit',
    lineHeight: 1
  }
  
  const captionEl = {
    type: 'text' as const,
    id: nanoid(10),
    left: 150,
    top: 360,
    width: 700,
    height: 120,
    rotate: 0,
    content: `<p style="text-align: center; margin: 0; line-height: 1.6;"><span style="font-size: 18px; font-weight: 500; color: ${descHtmlColor}; font-family: Inter, sans-serif;">✨ ${statDesc}</span></p>`,
    defaultColor: descHtmlColor,
    defaultFontName: 'Inter',
    lineHeight: 1.6
  }
  
  slidesStore.updateSlide({
    elements: [...preservedElements, giantStatEl, captionEl]
  })
  
  snapshotStore.addSnapshot()
  message.success('⚡ Đã tự động khớp và dàn trang SỐ LIỆU NỔI BẬT/TRÍCH DẪN LỚN!')
}



function parseListItems(html: string): string[] {
  const tempDiv = document.createElement('div')
  tempDiv.innerHTML = html
  
  const listItems: string[] = []
  
  // Try finding <li> elements first
  const lis = tempDiv.getElementsByTagName('li')
  if (lis.length > 0) {
    for (let i = 0; i < lis.length; i++) {
      const text = lis[i].textContent?.trim()
      if (text) listItems.push(text)
    }
  } else {
    // Try finding paragraphs
    const ps = tempDiv.getElementsByTagName('p')
    if (ps.length > 0) {
      for (let i = 0; i < ps.length; i++) {
        const text = ps[i].textContent?.trim()
        if (text) {
          const cleanText = text.replace(/^[\s•\-\*●■▲\d\.\)\uff0d]+\s*/, '')
          if (cleanText) listItems.push(cleanText)
        }
      }
    } else {
      const text = tempDiv.textContent || ''
      const parts = text.split(/\n|<br\s*\/?>/)
      for (const part of parts) {
        const clean = part.trim().replace(/^[\s•\-\*●■▲\d\.\)\uff0d]+\s*/, '')
        if (clean) listItems.push(clean)
      }
    }
  }
  return listItems
}

function splitBulletText(text: string): { title: string, desc: string } {
  let clean = text.trim().replace(/^[\s•\-\*●■▲\d\.\)\uff0d]+\s*/, '')
  
  const splitChars = [':', '：', ' - ', ' – ', ' — ']
  for (const char of splitChars) {
    const idx = clean.indexOf(char)
    if (idx > 0 && idx < 40) {
      const title = clean.slice(0, idx).trim()
      const desc = clean.slice(idx + char.length).trim()
      return { title, desc }
    }
  }
  
  const words = clean.split(/\s+/)
  if (words.length > 4) {
    const title = words.slice(0, 3).join(' ')
    const desc = words.slice(3).join(' ')
    return { title, desc }
  }
  
  return { title: clean, desc: '' }
}

function getSmartEmoji(text: string): string {
  const lower = text.toLowerCase()
  if (lower.includes('mục tiêu') || lower.includes('định hướng') || lower.includes('target') || lower.includes('goal')) return '🎯'
  if (lower.includes('giải pháp') || lower.includes('cách') || lower.includes('solution') || lower.includes('how')) return '💡'
  if (lower.includes('thách thức') || lower.includes('khó khăn') || lower.includes('rủi ro') || lower.includes('vấn đề') || lower.includes('challenge')) return '⚠️'
  if (lower.includes('kết quả') || lower.includes('thành tựu') || lower.includes('đạt được') || lower.includes('result') || lower.includes('achievement')) return '🏆'
  if (lower.includes('thực trạng') || lower.includes('hiện tại') || lower.includes('bối cảnh') || lower.includes('context') || lower.includes('current')) return '📊'
  if (lower.includes('kế hoạch') || lower.includes('lộ trình') || lower.includes('roadmap') || lower.includes('plan')) return '📅'
  if (lower.includes('công nghệ') || lower.includes('tech') || lower.includes('ai') || lower.includes('phần mềm')) return '💻'
  if (lower.includes('ngân sách') || lower.includes('tài chính') || lower.includes('chi phí') || lower.includes('tiền') || lower.includes('money') || lower.includes('budget')) return '💵'
  if (lower.includes('nhân sự') || lower.includes('đội ngũ') || lower.includes('con người') || lower.includes('team') || lower.includes('people')) return '👥'
  if (lower.includes('thị trường') || lower.includes('khách hàng') || lower.includes('market') || lower.includes('customer')) return '🤝'
  if (lower.includes('bảo mật') || lower.includes('an toàn') || lower.includes('security') || lower.includes('safe')) return '🛡️'
  if (lower.includes('tăng trưởng') || lower.includes('phát triển') || lower.includes('growth') || lower.includes('scale')) return '📈'
  
  const defaultEmojis = ['⚡', '✨', '🔥', '🌟', '🚀', '💎']
  return defaultEmojis[Math.floor(Math.random() * defaultEmojis.length)]
}

interface VectorIcon {
  path: string
  colorLight: string
  colorDark: string
}

function getSmartVectorIcon(text: string): VectorIcon {
  const lower = text.toLowerCase()
  
  // 1. Target (Mục tiêu)
  if (lower.includes('mục tiêu') || lower.includes('định hướng') || lower.includes('target') || lower.includes('goal')) {
    return {
      path: 'M 12 2 C 6.48 2 2 6.48 2 12 C 2 17.52 6.48 22 12 22 C 17.52 22 22 17.52 22 12 C 22 6.48 17.52 2 12 2 Z M 12 20 C 7.59 20 4 16.41 4 12 C 4 7.59 7.59 4 12 4 C 16.41 4 20 7.59 20 12 C 20 16.41 16.41 20 12 20 Z M 12 8 C 9.79 8 8 9.79 8 12 C 8 14.21 9.79 16 12 16 C 14.21 16 16 14.21 16 12 C 16 9.79 14.21 8 12 8 Z',
      colorLight: '#0284c7',
      colorDark: '#38bdf8'
    }
  }
  // 2. Solution (Giải pháp)
  if (lower.includes('giải pháp') || lower.includes('cách') || lower.includes('solution') || lower.includes('how') || lower.includes('sáng kiến')) {
    return {
      path: 'M 12 2 C 7.58 2 4 5.58 4 10 C 4 12.68 5.35 15.05 7.42 16.5 C 8.42 17.2 9 18.3 9 19.5 C 9 19.5 9 20 9.5 20 L 14.5 20 C 15 20 15 19.5 15 19.5 C 15 18.3 15.58 17.2 16.58 16.5 C 18.65 15.05 20 12.68 20 10 C 20 5.58 16.42 2 12 2 Z M 9 21 C 9 21.55 9.45 22 10 22 L 14 22 C 14.55 22 15 21.55 15 21 L 15 20 L 9 20 L 9 21 Z',
      colorLight: '#d97706',
      colorDark: '#fbbf24'
    }
  }
  // 3. Risk / Warning (Rủi ro / Cảnh báo)
  if (lower.includes('thách thức') || lower.includes('khó khăn') || lower.includes('rủi ro') || lower.includes('vấn đề') || lower.includes('challenge') || lower.includes('cảnh báo')) {
    return {
      path: 'M 1 21 L 12 2 L 23 21 Z M 12 18 C 12.55 18 13 17.55 13 17 C 13 16.45 12.55 16 12 16 C 11.45 16 11 16.45 11 17 C 11 17.55 11.45 18 12 18 Z M 11 10 L 11 14 C 11 14.55 11.45 15 12 15 C 12.55 15 13 14.55 13 14 L 13 10 C 13 9.45 12.55 9 12 9 C 11.45 9 11 9.45 11 10 Z',
      colorLight: '#e11d48',
      colorDark: '#fb7185'
    }
  }
  // 4. Growth (Tăng trưởng)
  if (lower.includes('tăng trưởng') || lower.includes('phát triển') || lower.includes('growth') || lower.includes('scale') || lower.includes('tiến bộ')) {
    return {
      path: 'M 16 6 L 16 8 L 18.59 8 L 12.72 13.88 L 8.72 9.88 L 2 16.6 L 3.4 18 L 8.72 12.7 L 12.72 16.7 L 20 9.41 L 20 12 L 22 12 L 22 6 Z',
      colorLight: '#059669',
      colorDark: '#34d399'
    }
  }
  // 5. Budget / Cost (Tài chính)
  if (lower.includes('ngân sách') || lower.includes('tài chính') || lower.includes('chi phí') || lower.includes('tiền') || lower.includes('money') || lower.includes('budget') || lower.includes('doanh thu') || lower.includes('giá cả')) {
    return {
      path: 'M 12 2 C 6.48 2 2 6.48 2 12 C 2 17.52 6.48 22 12 22 C 17.52 22 22 17.52 22 12 C 22 6.48 17.52 2 12 2 Z M 12.75 17 L 12.75 18.5 C 12.75 18.91 12.41 19.25 12 19.25 C 11.59 19.25 11.25 18.91 11.25 18.5 L 11.25 17 C 9.5 17 8.5 16 8.5 14.5 C 8.5 14.09 8.84 13.75 9.25 13.75 C 9.66 13.75 10 14.09 10 14.5 C 10 15.25 10.75 15.75 12 15.75 C 13.25 15.75 14 15.25 14 14.25 C 14 13.25 13 12.75 11.5 12.25 C 9.75 11.75 8.75 11.25 8.75 9.75 C 8.75 8.25 9.75 7.25 11.25 7 L 11.25 5.5 C 11.25 5.09 11.59 4.75 12 4.75 C 12.41 4.75 12.75 5.09 12.75 5.5 L 12.75 7 C 14.25 7 15.25 8 15.25 9.5 C 15.25 9.91 14.91 10.25 14.5 10.25 C 14.09 10.25 13.75 9.91 13.75 9.5 C 13.75 8.75 13.25 8.25 12 8.25 C 10.75 8.25 10 8.75 10 9.75 C 10 10.75 11 11.25 12.5 11.75 C 14.25 12.25 15.25 12.75 15.25 14.25 C 15.25 15.75 14.25 16.75 12.75 17 Z',
      colorLight: '#4f46e5',
      colorDark: '#818cf8'
    }
  }
  // 6. Time / Roadmap (Lộ trình / Thời gian)
  if (lower.includes('thời gian') || lower.includes('roadmap') || lower.includes('kế hoạch') || lower.includes('lộ trình') || lower.includes('giai đoạn') || lower.includes('tiến trình') || lower.includes('lịch sử')) {
    return {
      path: 'M 11.99 2 C 6.47 2 2 6.48 2 12 C 2 17.52 6.47 22 11.99 22 C 17.52 22 22 17.52 22 12 C 22 6.48 17.52 2 11.99 2 Z M 12 20 C 7.58 20 4 16.42 4 12 C 4 7.58 7.58 4 12 4 C 16.42 4 20 7.58 20 12 C 20 16.42 16.42 20 12 20 Z M 12.5 7 L 12.5 12 L 16.25 14.25 C 16.58 14.45 16.69 14.89 16.49 15.22 C 16.29 15.55 15.85 15.66 15.52 15.46 L 11.25 12.91 C 11.09 12.81 11 12.66 11 12.5 L 11 7 C 11 6.59 11.34 6.25 11.75 6.25 C 12.16 6.25 12.5 6.59 12.5 7 Z',
      colorLight: '#c026d3',
      colorDark: '#e879f9'
    }
  }
  // 7. Tech / Chip / AI (Công nghệ)
  if (lower.includes('công nghệ') || lower.includes('tech') || lower.includes('ai') || lower.includes('phần mềm') || lower.includes('hệ thống') || lower.includes('dữ liệu') || lower.includes('digital')) {
    return {
      path: 'M 22 9 L 22 7 L 20 7 L 20 5 C 20 3.9 19.1 3 18 3 L 16 3 L 16 1 L 14 1 L 14 3 L 10 3 L 10 1 L 8 1 L 8 3 L 6 3 C 4.9 3 4 3.9 4 5 L 4 7 L 2 7 L 2 9 L 4 9 L 4 13 L 2 13 L 2 15 L 4 15 L 4 17 C 4 18.1 4.9 19 6 19 L 8 19 L 8 21 L 10 21 L 10 19 L 14 19 L 14 21 L 16 21 L 16 19 L 18 19 C 19.1 19 20 18.1 20 17 L 20 15 L 22 15 L 22 13 L 20 13 L 20 9 Z M 18 17 L 6 17 L 6 5 L 18 5 Z M 9 9 L 15 9 L 15 15 L 9 15 Z',
      colorLight: '#0891b2',
      colorDark: '#22d3ee'
    }
  }
  // 8. People / Team (Nhân sự)
  if (lower.includes('nhân sự') || lower.includes('đội ngũ') || lower.includes('con người') || lower.includes('team') || lower.includes('people') || lower.includes('khách hàng') || lower.includes('người dùng')) {
    return {
      path: 'M 16 11 C 17.66 11 19 9.66 19 8 C 19 6.34 17.66 5 16 5 C 14.34 5 13 6.34 13 8 C 13 9.66 14.34 11 16 11 Z M 8 11 C 9.66 11 11 9.66 11 8 C 11 6.34 9.66 5 8 5 C 6.34 5 5 6.34 5 8 C 5 9.66 6.34 11 8 11 Z M 8 13 C 5.33 13 0 14.67 0 17.33 L 0 20 L 16 20 L 16 17.33 C 16 14.67 10.67 13 8 13 Z M 16 13 C 15.71 13 15.38 13.02 15.03 13.05 C 16.2 13.89 17 15.02 17 16.33 L 17 20 L 24 20 L 24 17.33 C 24 14.67 18.67 13 16 13 Z',
      colorLight: '#0d9488',
      colorDark: '#2dd4bf'
    }
  }
  // 9. Security / Shield (An toàn / Bảo mật)
  if (lower.includes('bảo mật') || lower.includes('an toàn') || lower.includes('security') || lower.includes('safe') || lower.includes('phòng thủ')) {
    return {
      path: 'M 12 1 L 3 5 L 3 11 C 3 16.55 6.84 21.74 12 23 C 17.16 21.74 21 16.55 21 11 L 21 5 Z M 12 11.99 L 19 11.99 C 18.47 16.11 15.72 19.78 12 20.93 L 12 11.99 Z',
      colorLight: '#ea580c',
      colorDark: '#ff9d43'
    }
  }
  // 10. Award / Result / Achievement (Kế hoạch / Kết quả / Cup)
  if (lower.includes('kết quả') || lower.includes('thành tựu') || lower.includes('đạt được') || lower.includes('nổi bật') || lower.includes('hoàn thành')) {
    return {
      path: 'M 19 5 h -2 V 3 H 7 v 2 H 5 C 3.9 5 3 5.9 3 7 v 3 c 0 2.21 1.79 4 4 4 h 2.21 c 0.9 1.43 2.44 2.41 4.29 2.59 V 19 h -3 c -0.55 0 -1 0.45 -1 1 v 1 h 8 v -1 c 0 -0.55 -0.45 -1 -1 -1 h -3 v -2.41 c 1.85 -0.18 3.39 -1.16 4.29 -2.59 H 17 c 2.21 0 4 -1.79 4 -4 V 7 c 0 -1.1 -0.9 -2 -2 -2 z M 5 7 h 2 v 5 H 5 Z M 19 12 h -2 V 7 h 2 Z',
      colorLight: '#db2777',
      colorDark: '#f472b6'
    }
  }

  // Fallback defaults
  return {
    path: 'M 12 2 C 6.48 2 2 6.48 2 12 C 2 17.52 6.48 22 12 22 C 17.52 22 22 17.52 22 12 C 22 6.48 17.52 2 12 2 Z M 12 17 L 12 15 L 12 13 L 12 11 L 12 9 L 12 7 Z',
    colorLight: '#7c3aed',
    colorDark: '#a855f7'
  }
}

function isDarkBackground(slide: any): boolean {
  if (!slide.background) return false
  if (slide.background.type === 'solid') {
    const color = slide.background.color
    if (color && color.startsWith('#')) {
      const hex = color.slice(1)
      if (hex.length === 3) {
        const r = parseInt(hex[0] + hex[0], 16)
        const g = parseInt(hex[1] + hex[1], 16)
        const b = parseInt(hex[2] + hex[2], 16)
        return (r * 0.299 + g * 0.587 + b * 0.114) < 128
      } else if (hex.length === 6) {
        const r = parseInt(hex.slice(0, 2), 16)
        const g = parseInt(hex.slice(2, 4), 16)
        const b = parseInt(hex.slice(4, 6), 16)
        return (r * 0.299 + g * 0.587 + b * 0.114) < 128
      }
    }
  }
  else if (slide.background.type === 'gradient') {
    const colors = slide.background.gradient?.colors || []
    if (colors.length > 0) {
      const color = colors[0].color
      if (color && color.startsWith('#')) {
        const hex = color.slice(1)
        if (hex.length === 6) {
          const r = parseInt(hex.slice(0, 2), 16)
          const g = parseInt(hex.slice(2, 4), 16)
          const b = parseInt(hex.slice(4, 6), 16)
          return (r * 0.299 + g * 0.587 + b * 0.114) < 128
        }
      }
    }
  }
  return false
}

function overrideHtmlColor(html: string, newColor: string): string {
  const temp = document.createElement('div')
  temp.innerHTML = html
  const spans = temp.getElementsByTagName('span')
  for (let i = 0; i < spans.length; i++) {
    spans[i].style.color = newColor
  }
  const ps = temp.getElementsByTagName('p')
  for (let i = 0; i < ps.length; i++) {
    if (spans.length === 0) {
      ps[i].style.color = newColor
    }
  }
  if (temp.children.length === 0) {
    return `<p style="text-align: center;"><span style="color: ${newColor};">${html}</span></p>`
  }
  return temp.innerHTML
}

// --- Action Board Functions ---

const convertToGridCards = () => {
  if (!currentSlide.value) return
  
  const elements = currentSlide.value.elements
  const preservedElements: any[] = []
  const listItems: string[] = []
  
  for (const el of elements) {
    const isTitle = (el.type === 'text' && el.textType === 'title') || 
                    (el.type === 'shape' && el.text?.type === 'title') ||
                    (el.type === 'text' && el.top < 120)
                    
    const isSubtitle = (el.type === 'text' && el.textType === 'subtitle') ||
                       (el.type === 'text' && el.textType === 'subTitle')
                       
    if (isTitle || isSubtitle) {
      preservedElements.push(el)
    } else if (el.type === 'text') {
      const items = parseListItems(el.content)
      listItems.push(...items)
    }
  }
  
  if (listItems.length === 0) {
    message.warning('Không tìm thấy danh sách gạch đầu dòng nào để chuyển đổi trên slide này!')
    return
  }
  
  // Hỗ trợ tối đa 8 mục
  const itemsToRender = listItems.slice(0, 8)
  const N = itemsToRender.length
  
  const isDark = isDarkBackground(currentSlide.value)
  const cardFill = isDark ? 'rgba(255, 255, 255, 0.1)' : '#ffffff'
  const cardOutline = isDark 
    ? { color: 'rgba(255, 255, 255, 0.2)', width: 1.5, style: 'solid' as const }
    : { color: '#e2e8f0', width: 1.2, style: 'solid' as const }
  const titleHtmlColor = isDark ? '#ffffff' : '#1e293b'
  const descHtmlColor = isDark ? '#cbd5e1' : '#64748b'
  
  const slideWidth = 1000
  const marginX = 60
  const gap = 20
  const availableWidth = slideWidth - 2 * marginX
  
  const newCardElements: any[] = []
  
  if (N <= 4) {
    // 1 Hàng thẻ lớn
    const cardTop = 180
    const cardHeight = 280
    const W = (availableWidth - (N - 1) * gap) / N
    
    for (let i = 0; i < N; i++) {
      const left = marginX + i * (W + gap)
      const cardId = nanoid(10)
      const radius = Math.min(W, cardHeight) * 0.08
      
      const shapeEl = {
        type: 'shape' as const,
        id: cardId,
        left,
        top: cardTop,
        width: W,
        height: cardHeight,
        viewBox: [W, cardHeight] as [number, number],
        path: `M ${radius} 0 L ${W - radius} 0 Q ${W} 0 ${W} ${radius} L ${W} ${cardHeight - radius} Q ${W} ${cardHeight} ${W - radius} ${cardHeight} L ${radius} ${cardHeight} Q 0 ${cardHeight} 0 ${cardHeight - radius} L 0 ${radius} Q 0 0 ${radius} 0 Z`,
        pathFormula: ShapePathFormulasKeys.ROUND_RECT,
        keypoints: [0.08],
        fill: cardFill,
        outline: cardOutline,
        fixedRatio: false,
        rotate: 0,
        shadow: {
          h: 0,
          v: 4,
          blur: 12,
          color: isDark ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.06)'
        }
      }
      
      const textInfo = splitBulletText(itemsToRender[i])
      const iconMeta = getSmartVectorIcon(itemsToRender[i])
      const iconColor = isDark ? iconMeta.colorDark : iconMeta.colorLight
      
      // Tạo vector icon dạng Native Shape
      const iconSize = 36
      const iconShapeEl = {
        type: 'shape' as const,
        id: nanoid(10),
        left: left + 20,
        top: cardTop + 20,
        width: iconSize,
        height: iconSize,
        viewBox: [24, 24] as [number, number],
        path: iconMeta.path,
        fill: iconColor,
        fixedRatio: true,
        rotate: 0
      }
      
      let htmlContent = `<p style="margin: 0 0 10px 0; line-height: 1.4;"><span style="font-size: 17px; font-weight: bold; color: ${titleHtmlColor}; font-family: Inter, system-ui, sans-serif;">${textInfo.title}</span></p>`
      if (textInfo.desc) {
        htmlContent += `<p style="margin: 0; line-height: 1.6;"><span style="font-size: 13.5px; color: ${descHtmlColor}; font-family: Inter, system-ui, sans-serif;">${textInfo.desc}</span></p>`
      }
      
      const textEl = {
        type: 'text' as const,
        id: nanoid(10),
        left: left + 20,
        top: cardTop + 72, // Tịnh tiến xuống dưới nhường chỗ cho Icon
        width: W - 40,
        height: cardHeight - 88,
        rotate: 0,
        content: htmlContent,
        defaultColor: descHtmlColor,
        defaultFontName: 'Inter',
        lineHeight: 1.5
      }
      
      newCardElements.push(shapeEl, iconShapeEl, textEl)
    }
  } else {
    // 2 Hàng thẻ mỏng tinh tế
    const cols = Math.ceil(N / 2)
    const cardHeight = 135
    const gapY = 15
    const W = (availableWidth - (cols - 1) * gap) / cols
    
    for (let i = 0; i < N; i++) {
      const row = Math.floor(i / cols)
      const col = i % cols
      
      // Xử lý căn giữa hàng thứ 2 nếu hàng thứ 2 có ít phần tử hơn hàng thứ 1
      let left = marginX + col * (W + gap)
      if (row === 1 && N % cols !== 0) {
        const remainingItems = N - cols
        const rowOffsetX = (availableWidth - (remainingItems * W + (remainingItems - 1) * gap)) / 2
        left = marginX + rowOffsetX + col * (W + gap)
      }
      
      const cardTop = 180 + row * (cardHeight + gapY)
      const cardId = nanoid(10)
      const radius = Math.min(W, cardHeight) * 0.08
      
      const shapeEl = {
        type: 'shape' as const,
        id: cardId,
        left,
        top: cardTop,
        width: W,
        height: cardHeight,
        viewBox: [W, cardHeight] as [number, number],
        path: `M ${radius} 0 L ${W - radius} 0 Q ${W} 0 ${W} ${radius} L ${W} ${cardHeight - radius} Q ${W} ${cardHeight} ${W - radius} ${cardHeight} L ${radius} ${cardHeight} Q 0 ${cardHeight} 0 ${cardHeight - radius} L 0 ${radius} Q 0 0 ${radius} 0 Z`,
        pathFormula: ShapePathFormulasKeys.ROUND_RECT,
        keypoints: [0.08],
        fill: cardFill,
        outline: cardOutline,
        fixedRatio: false,
        rotate: 0,
        shadow: {
          h: 0,
          v: 3,
          blur: 8,
          color: isDark ? 'rgba(0, 0, 0, 0.25)' : 'rgba(0, 0, 0, 0.04)'
        }
      }
      
      const textInfo = splitBulletText(itemsToRender[i])
      const iconMeta = getSmartVectorIcon(itemsToRender[i])
      const iconColor = isDark ? iconMeta.colorDark : iconMeta.colorLight
      
      const iconSize = 26
      const iconShapeEl = {
        type: 'shape' as const,
        id: nanoid(10),
        left: left + 15,
        top: cardTop + 15,
        width: iconSize,
        height: iconSize,
        viewBox: [24, 24] as [number, number],
        path: iconMeta.path,
        fill: iconColor,
        fixedRatio: true,
        rotate: 0
      }
      
      // Co nhỏ chữ để vừa vặn chiều cao 135px của thẻ mỏng
      const descText = textInfo.desc || ''
      const descLen = descText.length
      let titleSize = '14.5px'
      let descSize = '12px'
      let descLineHeight = '1.45'
      
      if (descLen > 100) {
        titleSize = '12.5px'
        descSize = '10px'
        descLineHeight = '1.3'
      } else if (descLen > 60) {
        titleSize = '13.5px'
        descSize = '11px'
        descLineHeight = '1.38'
      }
      
      let htmlContent = `<p style="margin: 0 0 4px 0; line-height: 1.3;"><span style="font-size: ${titleSize}; font-weight: bold; color: ${titleHtmlColor}; font-family: Inter, system-ui, sans-serif;">${textInfo.title}</span></p>`
      if (descText) {
        htmlContent += `<p style="margin: 0; line-height: ${descLineHeight};"><span style="font-size: ${descSize}; color: ${descHtmlColor}; font-family: Inter, system-ui, sans-serif;">${descText}</span></p>`
      }
      
      const textEl = {
        type: 'text' as const,
        id: nanoid(10),
        left: left + 15,
        top: cardTop + 50,
        width: W - 30,
        height: cardHeight - 60,
        rotate: 0,
        content: htmlContent,
        defaultColor: descHtmlColor,
        defaultFontName: 'Inter',
        lineHeight: parseFloat(descLineHeight)
      }
      
      newCardElements.push(shapeEl, iconShapeEl, textEl)
    }
  }
  
  slidesStore.updateSlide({
    elements: [...preservedElements, ...newCardElements]
  })
  
  snapshotStore.addSnapshot()
  message.success(`⚡ Đã chuyển đổi List thành ${N} Thẻ Grid chia cột thông minh!`)
}

// --- Smart Theme System ---

function getSemanticTheme(titleText: string) {
  const text = titleText.toLowerCase()
  if (
    text.includes('công nghệ') || text.includes('tech') || text.includes('ai') || 
    text.includes('digital') || text.includes('cyber') || text.includes('phần mềm') ||
    text.includes('hệ thống') || text.includes('dữ liệu') || text.includes('data') ||
    text.includes('blockchain') || text.includes('internet')
  ) {
    return {
      name: 'Cyber Tech',
      background: {
        type: 'gradient' as const,
        gradient: {
          type: 'linear' as const,
          rotate: 135,
          colors: [
            { pos: 0, color: '#090d16' },
            { pos: 100, color: '#160d33' }
          ]
        }
      },
      titleColor: '#e0e7ff',
      textColor: '#94a3b8',
      cardFill: 'rgba(15, 23, 42, 0.65)',
      cardOutline: { color: '#6366f1', width: 1.5, style: 'solid' as const }
    }
  }
  else if (
    text.includes('môi trường') || text.includes('sinh thái') || text.includes('nông nghiệp') ||
    text.includes('xanh') || text.includes('y tế') || text.includes('sức khỏe') ||
    text.includes('y học') || text.includes('eco') || text.includes('nature') ||
    text.includes('bảo tồn') || text.includes('organic')
  ) {
    return {
      name: 'Eco Forest Breeze',
      background: {
        type: 'gradient' as const,
        gradient: {
          type: 'linear' as const,
          rotate: 135,
          colors: [
            { pos: 0, color: '#022c22' },
            { pos: 100, color: '#064e3b' }
          ]
        }
      },
      titleColor: '#f0fdf4',
      textColor: '#a7f3d0',
      cardFill: 'rgba(2, 44, 34, 0.65)',
      cardOutline: { color: '#10b981', width: 1.5, style: 'solid' as const }
    }
  }
  else if (
    text.includes('kinh tế') || text.includes('tài chính') || text.includes('ngân sách') ||
    text.includes('đầu tư') || text.includes('bất động sản') || text.includes('luxury') ||
    text.includes('doanh thu') || text.includes('finance') || text.includes('gold') ||
    text.includes('kinh doanh') || text.includes('thương mại')
  ) {
    return {
      name: 'Premium Gold Executive',
      background: {
        type: 'gradient' as const,
        gradient: {
          type: 'linear' as const,
          rotate: 135,
          colors: [
            { pos: 0, color: '#1c1917' },
            { pos: 100, color: '#2e251e' }
          ]
        }
      },
      titleColor: '#fef08a',
      textColor: '#e7e5e4',
      cardFill: 'rgba(28, 25, 23, 0.7)',
      cardOutline: { color: '#eab308', width: 1.5, style: 'solid' as const }
    }
  }
  else if (
    text.includes('sáng tạo') || text.includes('nghệ thuật') || text.includes('marketing') ||
    text.includes('startup') || text.includes('giáo dục') || text.includes('học tập') ||
    text.includes('thiết kế') || text.includes('design') || text.includes('đổi mới') ||
    text.includes('tầm nhìn')
  ) {
    return {
      name: 'Creative Violet Sunset',
      background: {
        type: 'gradient' as const,
        gradient: {
          type: 'linear' as const,
          rotate: 135,
          colors: [
            { pos: 0, color: '#2e0854' },
            { pos: 100, color: '#4a154b' }
          ]
        }
      },
      titleColor: '#ffffff',
      textColor: '#cbd5e1',
      cardFill: 'rgba(46, 8, 84, 0.65)',
      cardOutline: { color: '#ec4899', width: 1.5, style: 'solid' as const }
    }
  }
  else {
    return {
      name: 'Modern Minimalist',
      background: {
        type: 'gradient' as const,
        gradient: {
          type: 'linear' as const,
          rotate: 135,
          colors: [
            { pos: 0, color: '#f8fafc' },
            { pos: 100, color: '#e2e8f0' }
          ]
        }
      },
      titleColor: '#0f172a',
      textColor: '#334155',
      cardFill: '#ffffff',
      cardOutline: { color: '#cbd5e1', width: 1, style: 'solid' as const }
    }
  }
}

const applySmartTheme = () => {
  if (!currentSlide.value) return
  
  const titleText = currentSlideTitle.value || ''
  const theme = getSemanticTheme(titleText)
  
  slidesStore.updateSlide({
    background: theme.background
  })
  
  const updatedElements = currentSlide.value.elements.map((el: any) => {
    if (el.type === 'text') {
      const isTitle = el.textType === 'title' || el.top < 120
      const targetColor = isTitle ? theme.titleColor : theme.textColor
      
      return {
        ...el,
        defaultColor: targetColor,
        content: overrideHtmlColor(el.content, targetColor)
      }
    } 
    else if (el.type === 'shape') {
      const isRoundRect = el.pathFormula === ShapePathFormulasKeys.ROUND_RECT
      if (isRoundRect) {
        return {
          ...el,
          fill: theme.cardFill,
          outline: theme.cardOutline,
          shadow: {
            h: 0,
            v: 4,
            blur: 12,
            color: theme.name !== 'Modern Minimalist' ? 'rgba(0, 0, 0, 0.3)' : 'rgba(0, 0, 0, 0.06)'
          }
        }
      }
      
      if (el.text) {
        const isTitle = el.text.type === 'title'
        const targetColor = isTitle ? theme.titleColor : theme.textColor
        return {
          ...el,
          text: {
            ...el.text,
            content: overrideHtmlColor(el.text.content, targetColor)
          }
        }
      }
    }
    return el
  })
  
  slidesStore.updateSlide({
    elements: updatedElements
  })
  
  snapshotStore.addSnapshot()
  message.success(`🎨 Đã áp dụng phối màu thông minh: ${theme.name}!`)
}

// --- Glassmorphism / Frosted Glass ---

const applyGlassmorphism = () => {
  if (!currentSlide.value) return
  
  const isLight = !currentSlide.value.background || !isDarkBackground(currentSlide.value)
  if (isLight) {
    slidesStore.updateSlide({
      background: {
        type: 'gradient' as const,
        gradient: {
          type: 'linear' as const,
          rotate: 135,
          colors: [
            { pos: 0, color: '#090d16' },
            { pos: 100, color: '#160d33' }
          ]
        }
      }
    })
  }
  
  const updatedElements = currentSlide.value.elements.map((el: any) => {
    if (el.type === 'shape') {
      return {
        ...el,
        fill: 'rgba(255, 255, 255, 0.12)',
        outline: {
          color: 'rgba(255, 255, 255, 0.35)',
          width: 1.5,
          style: 'solid' as const
        },
        shadow: {
          h: 0,
          v: 8,
          blur: 20,
          color: 'rgba(0, 0, 0, 0.25)'
        }
      }
    }
    else if (el.type === 'text') {
      const isTitle = el.textType === 'title' || el.top < 120
      const targetColor = isTitle ? '#ffffff' : '#cbd5e1'
      return {
        ...el,
        defaultColor: targetColor,
        content: overrideHtmlColor(el.content, targetColor)
      }
    }
    return el
  })
  
  slidesStore.updateSlide({
    elements: updatedElements
  })
  
  snapshotStore.addSnapshot()
  message.success('🔮 Đã phủ hiệu ứng Kính Mờ (Glassmorphism) phát sáng!')
}

watch(messages, () => scrollToBottom(), { deep: true })

// ============================================================
// 🛡️ SAFE ZONE GUARD — Hệ thống Chống Tràn Chữ & Căn Lề Thông Minh
// ============================================================

/**
 * Ước tính số dòng text chiếm khi render trong 1 ô có chiều rộng cố định
 * Dùng Canvas API để đo chính xác (offline, không cần DOM mount)
 */
function estimateTextLines(text: string, fontSize: number, fontFamily: string, boxWidth: number): number {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx || boxWidth <= 0) return 1
  ctx.font = `${fontSize}px ${fontFamily}`
  const words = text.split(/\s+/)
  let currentLineWidth = 0
  let lines = 1
  for (const word of words) {
    const wWidth = ctx.measureText(word + ' ').width
    if (currentLineWidth + wWidth > boxWidth) {
      lines++
      currentLineWidth = wWidth
    } else {
      currentLineWidth += wWidth
    }
  }
  return lines
}

/**
 * Trích xuất font-size từ HTML content của 1 element
 */
function extractFontSizeFromHtml(html: string, fallback = 16): number {
  const match = html.match(/font-size:\s*([\d.]+)px/)
  if (match) return parseFloat(match[1])
  return fallback
}

/**
 * Thu nhỏ tất cả font-size trong HTML xuống một tỷ lệ nhất định
 */
function scaleFontSizesInHtml(html: string, scale: number): string {
  return html.replace(/font-size:\s*([\d.]+)px/g, (_match, size) => {
    const newSize = Math.max(10, Math.round(parseFloat(size) * scale * 10) / 10)
    return `font-size: ${newSize}px`
  })
}

/**
 * Trích xuất plain-text từ HTML
 */
function htmlToPlainText(html: string): string {
  const div = document.createElement('div')
  div.innerHTML = html
  return div.textContent || div.innerText || ''
}

/**
 * 🛡️ SAFE ZONE GUARD — Main Function
 * Duyệt toàn bộ phần tử text trong slide hiện tại:
 *  1. Phát hiện chữ tràn (estimated lines > available lines)
 *  2. Auto-shrink font size đến khi vừa khít
 *  3. Đảm bảo padding an toàn (>=16px mỗi bên)
 *  4. Báo cáo chi tiết từng phần tử đã sửa
 */
const applySafeZoneGuard = () => {
  if (!currentSlide.value) return

  const SLIDE_WIDTH = 1000
  const SLIDE_HEIGHT = 562
  const SAFE_MARGIN = 20           // px — khoảng thở tối thiểu với viền slide
  const SAFE_PADDING = 16          // px — padding tối thiểu bên trong ô text
  const MIN_FONT = 10              // px — cỡ chữ tối thiểu tuyệt đối
  const LINE_HEIGHT_RATIO = 1.45   // hệ số chiều cao mỗi dòng

  let fixedCount = 0
  let overflowCount = 0

  const updatedElements = currentSlide.value.elements.map((el: any) => {
    // Chỉ xử lý phần tử text
    if (el.type !== 'text') return el

    const html: string = el.content || ''
    const plainText = htmlToPlainText(html).trim()
    if (!plainText) return el

    // --- 1. Phát hiện tràn viền slide (vượt ra ngoài khung) ---
    let newLeft = el.left
    let newTop = el.top
    let newWidth = el.width
    let newHeight = el.height
    let changed = false

    // Clamp vị trí + kích thước trong phạm vi an toàn
    if (newLeft < SAFE_MARGIN) {
      newLeft = SAFE_MARGIN
      changed = true
    }
    if (newTop < SAFE_MARGIN) {
      newTop = SAFE_MARGIN
      changed = true
    }
    if (newLeft + newWidth > SLIDE_WIDTH - SAFE_MARGIN) {
      newWidth = SLIDE_WIDTH - SAFE_MARGIN - newLeft
      changed = true
    }
    if (newTop + newHeight > SLIDE_HEIGHT - SAFE_MARGIN) {
      newHeight = SLIDE_HEIGHT - SAFE_MARGIN - newTop
      changed = true
    }

    // --- 2. Phát hiện tràn chữ bên trong ô (text overflow) ---
    const inset = el.inset || [SAFE_PADDING, SAFE_PADDING, SAFE_PADDING, SAFE_PADDING]
    const effectiveWidth = newWidth - (inset[1] || SAFE_PADDING) - (inset[3] || SAFE_PADDING)
    const effectiveHeight = newHeight - (inset[0] || SAFE_PADDING) - (inset[2] || SAFE_PADDING)

    // Lấy font size hiện tại từ HTML hoặc từ thuộc tính
    const baseFontSize = el.fontSize || extractFontSizeFromHtml(html, 16)
    const fontFamily = el.defaultFontName || 'Inter, sans-serif'
    const lineHeight = el.lineHeight || LINE_HEIGHT_RATIO
    const lineHeightPx = baseFontSize * lineHeight

    // Ước tính số dòng hiện tại
    const estimatedLines = estimateTextLines(plainText, baseFontSize, fontFamily, effectiveWidth)
    const maxAllowedLines = Math.max(1, Math.floor(effectiveHeight / lineHeightPx))

    let newHtml = html
    let finalFontSize = baseFontSize

    if (estimatedLines > maxAllowedLines) {
      overflowCount++
      // Tính scale để chữ vừa khít (co tỷ lệ)
      const neededScale = maxAllowedLines / estimatedLines
      const targetSize = Math.max(MIN_FONT, Math.floor(baseFontSize * neededScale))
      const actualScale = targetSize / baseFontSize

      // Apply scale lên toàn bộ font-size trong HTML
      newHtml = scaleFontSizesInHtml(html, actualScale)

      // Nếu HTML không có font-size inline, thêm wrapper
      if (!html.includes('font-size')) {
        newHtml = `<div style="font-size: ${targetSize}px; line-height: ${lineHeight}; font-family: ${fontFamily};">${html}</div>`
      }

      finalFontSize = targetSize
      changed = true
      fixedCount++
    }

    if (!changed) return el

    return {
      ...el,
      left: Math.round(newLeft),
      top: Math.round(newTop),
      width: Math.round(newWidth),
      height: Math.round(newHeight),
      ...(finalFontSize !== baseFontSize ? { fontSize: finalFontSize } : {}),
      content: newHtml
    }
  })

  slidesStore.updateSlide({ elements: updatedElements })
  snapshotStore.addSnapshot()

  if (overflowCount === 0 && fixedCount === 0) {
    message.success('✅ Safe Zone Guard: Slide đã hoàn toàn chuẩn — không phát hiện tràn chữ hay lỗi bố cục!')
  } else {
    message.success(`🛡️ Safe Zone Guard đã sửa ${fixedCount} ô tràn chữ trên ${currentSlide.value?.elements?.length || 0} phần tử!`)
  }
}

/**
 * 🎯 AUTO BALANCE LAYOUT — Căn chỉnh tự động theo cột/hàng
 * Phân nhóm phần tử theo vùng slide, tái phân bổ vị trí đều tay
 * để đảm bảo bố cục hài hòa, có khoảng thở
 */
const autoBalanceLayout = () => {
  if (!currentSlide.value) return

  const SLIDE_WIDTH = 1000
  const SLIDE_HEIGHT = 562
  const MARGIN = 48            // lề bao quanh slide
  const GAP = 20               // khoảng cách giữa các phần tử

  const elements = currentSlide.value.elements

  // Tách nhóm: title/subtitle ở trên cùng, content bên dưới
  const titleEls: any[] = elements.filter((el: any) =>
    (el.type === 'text' && (el.textType === 'title' || el.top < 120)) ||
    (el.type === 'text' && el.textType === 'subtitle') ||
    (el.type === 'text' && el.textType === 'subTitle')
  )

  const contentEls: any[] = elements.filter((el: any) => {
    const isTitle = titleEls.includes(el)
    return !isTitle && (el.type === 'text' || el.type === 'shape' || el.type === 'image')
  })

  const decorEls: any[] = elements.filter((el: any) =>
    !titleEls.includes(el) && !contentEls.includes(el)
  )

  const N = contentEls.length
  if (N === 0) {
    message.warning('Không có phần tử nội dung nào để cân bằng bố cục!')
    return
  }

  // Tính vùng khả dụng (dưới vùng title)
  const titleBottom = titleEls.length > 0
    ? Math.max(...titleEls.map((el: any) => el.top + el.height))
    : 100

  const contentAreaTop = titleBottom + GAP + 10
  const contentAreaHeight = SLIDE_HEIGHT - contentAreaTop - MARGIN
  const contentAreaWidth = SLIDE_WIDTH - 2 * MARGIN

  let balancedContentEls: any[]

  if (N === 1) {
    // 1 phần tử: center hoàn toàn
    const el = contentEls[0]
    const elW = Math.min(el.width, contentAreaWidth)
    const elH = Math.min(el.height, contentAreaHeight)
    balancedContentEls = [{
      ...el,
      left: MARGIN + (contentAreaWidth - elW) / 2,
      top: contentAreaTop + (contentAreaHeight - elH) / 2,
      width: elW,
      height: elH
    }]
  } else if (N <= 4) {
    // 2-4 phần tử: dàn đều theo hàng ngang
    const elW = (contentAreaWidth - (N - 1) * GAP) / N
    const elH = Math.min(contentAreaHeight, 280)
    balancedContentEls = contentEls.map((el: any, i: number) => ({
      ...el,
      left: Math.round(MARGIN + i * (elW + GAP)),
      top: Math.round(contentAreaTop + (contentAreaHeight - elH) / 2),
      width: Math.round(elW),
      height: Math.round(elH)
    }))
  } else {
    // 5+ phần tử: chia lưới 2 hàng
    const cols = Math.ceil(N / 2)
    const rows = 2
    const elW = (contentAreaWidth - (cols - 1) * GAP) / cols
    const elH = (contentAreaHeight - (rows - 1) * GAP) / rows
    balancedContentEls = contentEls.map((el: any, i: number) => {
      const col = i % cols
      const row = Math.floor(i / cols)
      return {
        ...el,
        left: Math.round(MARGIN + col * (elW + GAP)),
        top: Math.round(contentAreaTop + row * (elH + GAP)),
        width: Math.round(elW),
        height: Math.round(elH)
      }
    })
  }

  slidesStore.updateSlide({
    elements: [...titleEls, ...balancedContentEls, ...decorEls]
  })
  snapshotStore.addSnapshot()
  message.success(`🎯 Đã tự động cân bằng bố cục cho ${N} phần tử — mỗi ô có khoảng thở tối ưu!`)
}

watch(messages, () => scrollToBottom(), { deep: true })
</script>

<style lang="scss" scoped>
.ai-chat-widget {
  position: fixed;
  bottom: 30px;
  right: 30px;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 12px;
}

// Toggle Button
.chat-toggle-btn {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 4px 20px rgba(102, 126, 234, 0.5);
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  position: relative;

  &:hover {
    transform: scale(1.1);
    box-shadow: 0 6px 28px rgba(102, 126, 234, 0.7);
  }

  &.active {
    background: linear-gradient(135deg, #f64f59, #c0392b);
    box-shadow: 0 4px 20px rgba(246, 79, 89, 0.5);
  }

  .btn-icon {
    font-size: 24px;
    color: white;
  }

  .btn-badge {
    position: absolute;
    top: -4px;
    right: -4px;
    background: #ff4757;
    color: white;
    border-radius: 10px;
    padding: 1px 5px;
    font-size: 10px;
    font-weight: bold;
    min-width: 18px;
    text-align: center;
  }
}

// Chat Panel
.chat-panel {
  width: 360px;
  height: 520px;
  background: #ffffff;
  border-radius: 20px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15), 0 0 0 1px rgba(0, 0, 0, 0.05);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

// Header
.chat-header {
  padding: 16px 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: space-between;

  .header-info {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .header-icon {
    width: 36px;
    height: 36px;
    background: rgba(255,255,255,0.2);
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    color: white;
  }

  .header-title {
    font-size: 15px;
    font-weight: 700;
    color: white;
  }

  .header-subtitle {
    font-size: 11px;
    color: rgba(255,255,255,0.7);
    margin-top: 2px;
  }

  .header-actions {
    display: flex;
    gap: 8px;
  }

  .clear-btn {
    width: 28px;
    height: 28px;
    border-radius: 8px;
    background: rgba(255,255,255,0.15);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    color: white;
    font-size: 14px;
    transition: all 0.2s;

    &:hover {
      background: rgba(255,255,255,0.3);
    }

    &.active {
      background: white;
      color: #764ba2;
    }
  }
}

.model-select-wrapper {
  background: white;
  border-radius: 6px;
  overflow: hidden;
  margin-right: 4px;
  animation: slide-in-right 0.2s ease-out;
}

@keyframes slide-in-right {
  from { opacity: 0; transform: translateX(10px); }
  to { opacity: 1; transform: translateX(0); }
}

:deep(.chat-model-select) {
  .n-base-selection {
    --n-border: none !important;
    --n-box-shadow-focus: none !important;
    font-size: 12px;
  }
}

// Context Bar
.slide-context-bar {
  padding: 8px 16px;
  background: #f8f0ff;
  border-bottom: 1px solid #e8d5ff;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #6b46c1;

  .ctx-icon {
    font-size: 14px;
    flex-shrink: 0;
  }

  .ctx-text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

// Selective Selection Bar
.selective-context-bar {
  padding: 12px 16px;
  background: linear-gradient(135deg, rgba(127, 86, 217, 0.08) 0%, rgba(105, 65, 198, 0.05) 100%);
  border-bottom: 1.5px dashed rgba(162, 112, 255, 0.35);
  display: flex;
  flex-direction: column;
  gap: 8px;
  animation: slide-down 0.25s cubic-bezier(0.4, 0, 0.2, 1);

  .selective-header {
    display: flex;
    justify-content: space-between;
    align-items: center;

    .sel-title-wrapper {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: #6941c6;
      font-weight: 700;

      .sel-title-icon {
        font-size: 14px;
        color: #7f56d9;
      }
    }

    .clear-selection-btn {
      background: transparent;
      border: none;
      padding: 2px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      color: #98a2b3;
      font-size: 14px;
      border-radius: 4px;
      transition: all 0.2s;

      &:hover {
        color: #f04438;
        background: rgba(240, 68, 56, 0.08);
      }
    }
  }

  .selection-preview-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .selection-preview-item {
    display: flex;
    align-items: center;
    gap: 8px;
    background: rgba(255, 255, 255, 0.85);
    padding: 4px 8px;
    border-radius: 6px;
    border: 1px solid rgba(162, 112, 255, 0.15);
    font-size: 11px;
    color: #344054;
    max-width: 100%;
    overflow: hidden;

    .el-type-tag {
      font-size: 9px;
      font-weight: 700;
      text-transform: uppercase;
      padding: 1px 4px;
      border-radius: 4px;
      letter-spacing: 0.5px;

      &.text {
        background: #f4ebff;
        color: #6941c6;
      }
      &.shape {
        background: #e0f2fe;
        color: #0369a1;
      }
      &.image {
        background: #ecfdf3;
        color: #047857;
      }
      &.line {
        background: #fef3c7;
        color: #b45309;
      }
      &.chart {
        background: #fff1f2;
        color: #be123c;
      }
      &.table {
        background: #f5f5f7;
        color: #4b5563;
      }
    }

    .el-preview-text {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      flex: 1;
    }
  }

  .selection-preview-more {
    font-size: 10px;
    color: #667085;
    padding-left: 4px;
    font-style: italic;
  }

  .selective-info-hint {
    font-size: 10px;
    color: #b54708;
    background: #fffaeb;
    padding: 4px 8px;
    border-radius: 6px;
    border: 1px solid #fec84b;
    font-weight: 500;
    line-height: 1.3;
  }
}

// ⚡ AI QUICK ACTION BOARD STYLING (GLASSMORPHISM PRESET)
.ai-quick-actions-board {
  padding: 10px 16px;
  background: linear-gradient(135deg, #fbfaff 0%, #f6f0ff 100%);
  border-bottom: 1.5px dashed #d6bbfb;
  display: flex;
  flex-direction: column;
  gap: 8px;

  .board-label {
    font-size: 11px;
    font-weight: 700;
    color: #7f56d9;
    letter-spacing: 0.8px;
    text-transform: uppercase;
  }

  .board-btns {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 8px;
  }

  .a-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 8px 4px;
    font-size: 11px;
    font-weight: 600;
    border-radius: 10px;
    border: 1px solid transparent;
    cursor: pointer;
    transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
    outline: none;
    box-shadow: 0 2px 5px rgba(0, 0, 0, 0.05);

    .icon {
      font-size: 13px;
      flex-shrink: 0;
    }

    &.layout-btn {
      background: linear-gradient(135deg, #4f46e5 0%, #764ba2 100%);
      color: #ffffff;
      
      &:hover {
        filter: brightness(1.1);
        transform: translateY(-1.5px);
        box-shadow: 0 4px 10px rgba(79, 70, 229, 0.35);
      }
    }

    &.card-btn {
      background: #ffffff;
      color: #6941c6;
      border-color: #d6bbfb;
      
      &:hover {
        background: #f9f5ff;
        border-color: #9e77ed;
        transform: translateY(-1.5px);
        box-shadow: 0 4px 10px rgba(105, 65, 198, 0.12);
      }
    }

    &.theme-btn {
      background: linear-gradient(135deg, #6941c6 0%, #7f56d9 100%);
      color: #ffffff;
      
      &:hover {
        filter: brightness(1.08);
        transform: translateY(-1.5px);
        box-shadow: 0 4px 10px rgba(127, 86, 217, 0.25);
      }
    }

    &.glass-btn {
      background: rgba(255, 255, 255, 0.8);
      color: #344054;
      border-color: #eaecf0;
      backdrop-filter: blur(4px);
      
      &:hover {
        background: #ffffff;
        border-color: #d0d5dd;
        color: #1d2939;
        transform: translateY(-1.5px);
        box-shadow: 0 4px 10px rgba(0, 0, 0, 0.08);
      }
    }

    // 🛡️ Safe Zone Guard — Xanh bảo vệ
    &.safezone-btn {
      background: linear-gradient(135deg, #059669 0%, #10b981 100%);
      color: #ffffff;
      position: relative;
      overflow: hidden;

      &::before {
        content: '';
        position: absolute;
        inset: 0;
        background: linear-gradient(135deg, rgba(255,255,255,0.15) 0%, transparent 60%);
        pointer-events: none;
      }

      &:hover {
        filter: brightness(1.1);
        transform: translateY(-1.5px);
        box-shadow: 0 4px 12px rgba(5, 150, 105, 0.4);
      }
    }

    // 🎯 Auto Balance — Xanh dương cân bằng
    &.balance-btn {
      background: #ffffff;
      color: #0ea5e9;
      border-color: #bae6fd;

      &:hover {
        background: #f0f9ff;
        border-color: #38bdf8;
        transform: translateY(-1.5px);
        box-shadow: 0 4px 10px rgba(14, 165, 233, 0.15);
      }
    }

    &:active {
      transform: translateY(0);
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    }
  }
}

// Settings Panel Expanded
.settings-panel-expanded {
  padding: 12px 16px;
  background: #fdfdfd;
  border-bottom: 1px solid #eee;
  display: flex;
  flex-direction: column;
  gap: 10px;
  animation: slide-down 0.2s ease-out;

  .settings-group {
    display: flex;
    flex-direction: column;
    gap: 4px;

    .settings-label {
      font-size: 11px;
      font-weight: 600;
      color: #666;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
  }
}

@keyframes slide-down {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}

// Messages
.messages-container {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;

  &::-webkit-scrollbar {
    width: 4px;
  }
  &::-webkit-scrollbar-track {
    background: transparent;
  }
  &::-webkit-scrollbar-thumb {
    background: #e0e0e0;
    border-radius: 2px;
  }
}

// Welcome
.welcome-msg {
  text-align: center;
  padding: 20px 0;

  .welcome-icon {
    font-size: 36px;
    margin-bottom: 8px;
  }

  .welcome-title {
    font-size: 15px;
    font-weight: 700;
    color: #333;
    margin-bottom: 4px;
  }

  .welcome-desc {
    font-size: 12px;
    color: #888;
    margin-bottom: 16px;
  }

  .suggestions {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .suggestion {
    padding: 8px 12px;
    background: #f5f0ff;
    border: 1px solid #e0d0ff;
    border-radius: 10px;
    font-size: 12px;
    color: #6b46c1;
    cursor: pointer;
    text-align: left;
    transition: all 0.2s;

    &:hover {
      background: #ede0ff;
      transform: translateX(2px);
    }
  }
}

// Message bubbles
.message {
  display: flex;
  gap: 10px;
  align-items: flex-start;

  &.user {
    flex-direction: row-reverse;

    .msg-avatar {
      background: linear-gradient(135deg, #667eea, #764ba2);
      color: white;
    }

    .msg-content {
      align-items: flex-end;

      .msg-text {
        background: linear-gradient(135deg, #667eea, #764ba2);
        color: white;
        border-radius: 16px 4px 16px 16px;
      }
    }
  }

  &.assistant {
    .msg-avatar {
      background: #f0f0f0;
      color: #666;
    }

    .msg-content {
      align-items: flex-start;

      .msg-text {
        background: #f5f5f5;
        color: #333;
        border-radius: 4px 16px 16px 16px;
      }
    }
  }

  .msg-avatar {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 16px;
    flex-shrink: 0;
  }

  .msg-content {
    display: flex;
    flex-direction: column;
    gap: 4px;
    max-width: 75%;

    .msg-text {
      padding: 10px 14px;
      font-size: 13px;
      line-height: 1.5;
      word-break: break-word;
    }

    .msg-time {
      font-size: 10px;
      color: #aaa;
      padding: 0 4px;
    }
  }

  &.thinking .msg-content {
    padding-top: 6px;
  }
}

// Thinking dots animation
.thinking-dots {
  display: flex;
  gap: 4px;
  padding: 12px 16px;
  background: #f5f5f5;
  border-radius: 4px 16px 16px 16px;

  span {
    width: 8px;
    height: 8px;
    background: #aaa;
    border-radius: 50%;
    animation: dot-pulse 1.4s ease-in-out infinite;

    &:nth-child(1) { animation-delay: 0s; }
    &:nth-child(2) { animation-delay: 0.2s; }
    &:nth-child(3) { animation-delay: 0.4s; }
  }
}

@keyframes dot-pulse {
  0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
  40% { transform: scale(1); opacity: 1; }
}

// Input Area
.input-area {
  padding: 12px 16px 14px;
  border-top: 1px solid #f0f0f0;
  background: #fafafa;

  .input-wrapper {
    display: flex;
    align-items: flex-end;
    gap: 8px;
    background: white;
    border: 1.5px solid #e0e0e0;
    border-radius: 14px;
    padding: 8px 8px 8px 14px;
    transition: border-color 0.2s;

    &:focus-within {
      border-color: #764ba2;
      box-shadow: 0 0 0 3px rgba(118, 75, 162, 0.1);
    }
  }

  .chat-input {
    flex: 1;
    border: none;
    outline: none;
    background: transparent;
    font-size: 13px;
    line-height: 1.5;
    resize: none;
    max-height: 120px;
    color: #333;

    &::placeholder { color: #aaa; }
    &:disabled { opacity: 0.5; }
  }

  .send-btn {
    width: 34px;
    height: 34px;
    border-radius: 10px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    border: none;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.2s;
    flex-shrink: 0;

    &:hover:not(:disabled) {
      transform: scale(1.05);
      box-shadow: 0 2px 8px rgba(102, 126, 234, 0.5);
    }

    &:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    .send-icon {
      font-size: 16px;
      color: white;
    }
  }

  .input-hint {
    font-size: 10px;
    color: #ccc;
    margin-top: 6px;
    text-align: center;
  }
}

// Transition animation
.chat-slide-enter-active {
  animation: chat-in 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.chat-slide-leave-active {
  animation: chat-out 0.25s ease-in forwards;
}

@keyframes chat-in {
  from {
    opacity: 0;
    transform: scale(0.8) translateY(20px);
    transform-origin: bottom right;
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

@keyframes chat-out {
  from {
    opacity: 1;
    transform: scale(1) translateY(0);
    transform-origin: bottom right;
  }
  to {
    opacity: 0;
    transform: scale(0.8) translateY(20px);
  }
}
</style>
