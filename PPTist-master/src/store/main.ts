import { customAlphabet } from 'nanoid'
import { defineStore } from 'pinia'
import { ToolbarStates } from '@/types/toolbar'
import type { CreatingElement, ShapeFormatPainter, TextFormatPainter } from '@/types/edit'
import type { DialogForExportTypes } from '@/types/export'
import { type TextAttrs, defaultRichTextAttrs } from '@/utils/prosemirror/utils'
import i18n from '@/i18n'

import { useSlidesStore } from './slides'
import type { Slide, PPTElement } from '@/types/slides'
import useAIPPT from '@/hooks/useAIPPT'
import api from '@/services'
import message from '@/utils/message'
import { jsonrepair } from 'jsonrepair'


export interface MainState {
  isInitialized: boolean
  activeElementIdList: string[]
  handleElementId: string
  activeGroupElementId: string
  hiddenElementIdList: string[]
  canvasPercentage: number
  canvasScale: number
  canvasDragged: boolean
  thumbnailsFocus: boolean
  editorAreaFocus: boolean
  disableHotkeys: boolean
  gridLineSize: number
  showRuler: boolean
  creatingElement: CreatingElement | null
  creatingCustomShape: boolean
  toolbarState: ToolbarStates
  clipingImageElementId: string
  isScaling: boolean
  richTextAttrs: TextAttrs
  selectedTableCells: string[]
  selectedSlidesIndex: number[]
  dialogForExport: DialogForExportTypes
  databaseId: string
  textFormatPainter: TextFormatPainter | null
  shapeFormatPainter: ShapeFormatPainter | null
  showSelectPanel: boolean
  showSearchPanel: boolean
  showNotesPanel: boolean
  showSymbolPanel: boolean
  showMarkupPanel: boolean
  showImageLibPanel: boolean
  showAIPPTDialog: boolean | 'running'
  isAIPPTGenerating: boolean
  aipptProgressCount: number
  showAILayoutSwitcher: boolean
  showTemplateGallery: boolean
  language: string
  currentProjectId: string
  projectList: any[]
  viewMode: 'dashboard' | 'editor'
  dashboardCategory: 'home' | 'templates' | 'projects' | 'archive'
}

const nanoid = customAlphabet('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz')
export const databaseId = nanoid(10)

export const useMainStore = defineStore('main', {
  state: (): MainState => ({
    isInitialized: false,
    activeElementIdList: [],
    handleElementId: '',
    activeGroupElementId: '',
    hiddenElementIdList: [],
    canvasPercentage: 75,
    canvasScale: 1,
    canvasDragged: false,
    thumbnailsFocus: false,
    editorAreaFocus: false,
    disableHotkeys: false,
    gridLineSize: 0,
    showRuler: false,
    creatingElement: null,
    creatingCustomShape: false,
    toolbarState: ToolbarStates.SLIDE_DESIGN,
    clipingImageElementId: '',
    richTextAttrs: defaultRichTextAttrs,
    selectedTableCells: [],
    isScaling: false,
    selectedSlidesIndex: [],
    dialogForExport: '',
    databaseId,
    textFormatPainter: null,
    shapeFormatPainter: null,
    showSelectPanel: false,
    showSearchPanel: false,
    showNotesPanel: false,
    showSymbolPanel: false,
    showMarkupPanel: false,
    showImageLibPanel: false,
    showAIPPTDialog: false,
    isAIPPTGenerating: false,
    aipptProgressCount: 0,
    showAILayoutSwitcher: false,
    showTemplateGallery: false,
    language: localStorage.getItem('lang') || 'vi-VN',
    currentProjectId: '',
    projectList: [],
    viewMode: 'dashboard',
    dashboardCategory: 'home',
  }),

  getters: {
    activeElementList(state) {
      const slidesStore = useSlidesStore()
      const currentSlide = slidesStore.currentSlide
      if (!currentSlide || !currentSlide.elements) return []
      return currentSlide.elements.filter(element => state.activeElementIdList.includes(element.id))
    },

    handleElement(state) {
      const slidesStore = useSlidesStore()
      const currentSlide = slidesStore.currentSlide
      if (!currentSlide || !currentSlide.elements) return null
      return currentSlide.elements.find(element => state.handleElementId === element.id) || null
    },
  },

  actions: {
    setInitialized(isInitialized: boolean) {
      this.isInitialized = isInitialized
    },
    setActiveElementIdList(activeElementIdList: string[]) {
      if (activeElementIdList.length === 1) this.handleElementId = activeElementIdList[0]
      else this.handleElementId = ''
      this.activeElementIdList = activeElementIdList
    },

    setHandleElementId(handleElementId: string) {
      this.handleElementId = handleElementId
    },

    setActiveGroupElementId(activeGroupElementId: string) {
      this.activeGroupElementId = activeGroupElementId
    },

    setHiddenElementIdList(hiddenElementIdList: string[]) {
      this.hiddenElementIdList = hiddenElementIdList
    },

    setCanvasPercentage(percentage: number) {
      this.canvasPercentage = percentage
    },

    setCanvasScale(scale: number) {
      this.canvasScale = scale
    },

    setCanvasDragged(isDragged: boolean) {
      this.canvasDragged = isDragged
    },

    setThumbnailsFocus(isFocus: boolean) {
      this.thumbnailsFocus = isFocus
    },

    setEditorareaFocus(isFocus: boolean) {
      this.editorAreaFocus = isFocus
    },

    setDisableHotkeysState(disable: boolean) {
      this.disableHotkeys = disable
    },

    setGridLineSize(size: number) {
      this.gridLineSize = size
    },

    setRulerState(show: boolean) {
      this.showRuler = show
    },

    setCreatingElement(element: CreatingElement | null) {
      this.creatingElement = element
    },

    setCreatingCustomShapeState(state: boolean) {
      this.creatingCustomShape = state
    },

    setToolbarState(toolbarState: ToolbarStates) {
      this.toolbarState = toolbarState
    },

    setClipingImageElementId(elId: string) {
      this.clipingImageElementId = elId
    },

    setRichtextAttrs(attrs: TextAttrs) {
      this.richTextAttrs = attrs
    },

    setSelectedTableCells(cells: string[]) {
      this.selectedTableCells = cells
    },

    setScalingState(isScaling: boolean) {
      this.isScaling = isScaling
    },

    updateSelectedSlidesIndex(selectedSlidesIndex: number[]) {
      this.selectedSlidesIndex = selectedSlidesIndex
    },

    setDialogForExport(type: DialogForExportTypes) {
      this.dialogForExport = type
    },

    setTextFormatPainter(textFormatPainter: TextFormatPainter | null) {
      this.textFormatPainter = textFormatPainter
    },

    setShapeFormatPainter(shapeFormatPainter: ShapeFormatPainter | null) {
      this.shapeFormatPainter = shapeFormatPainter
    },

    setSelectPanelState(show: boolean) {
      this.showSelectPanel = show
    },

    setSearchPanelState(show: boolean) {
      this.showSearchPanel = show
    },

    setNotesPanelState(show: boolean) {
      this.showNotesPanel = show
    },

    setSymbolPanelState(show: boolean) {
      this.showSymbolPanel = show
    },

    setMarkupPanelState(show: boolean) {
      this.showMarkupPanel = show
    },

    setImageLibPanelState(show: boolean) {
      this.showImageLibPanel = show
    },

    setAIPPTDialogState(show: boolean | 'running') {
      this.showAIPPTDialog = show
    },

    setAIPPTGeneratingState(generating: boolean) {
      this.isAIPPTGenerating = generating
    },

    setAIPPTProgressCount(count: number) {
      this.aipptProgressCount = count
    },

    setTemplateGalleryState(state: boolean) {
      this.showTemplateGallery = state
    },

    setAILayoutSwitcherState(state: boolean) {
      this.showAILayoutSwitcher = state
    },

    setViewMode(mode: 'dashboard' | 'editor') {
      this.viewMode = mode
    },

    setDashboardCategory(category: 'home' | 'templates' | 'projects' | 'archive') {
      this.dashboardCategory = category
    },

    async loadProjectList() {
      // Mock project list for now, we will link to IndexedDB snapshots later
      this.projectList = [
        { id: '1', title: 'Bài giảng Lịch sử 12', updatedAt: new Date(), thumbnail: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=500' },
        { id: '2', title: 'Kế hoạch Kinh doanh 2024', updatedAt: new Date(), thumbnail: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=500' },
      ]
    },

    async generatePPT(options: {
      outline: string,
      language: string,
      style: string,
      model: string,
      templateSlides: any[],
      templateTheme: any,
      overwrite: boolean,
      presetImgPool: (imgs: any[]) => void,
      imgs?: any[],
      aiImageGenerator?: (prompt: string, text?: string) => Promise<string | null>,
      strict?: boolean,
      renderSlides?: (slides: any[]) => Promise<void>
    }) {
      this.isAIPPTGenerating = true
      const loadMsg = message.loading(i18n.global.t('aippt.creating') || 'Creating...', { duration: 0 })

      const slidesStore = useSlidesStore()

      if (options.imgs) options.presetImgPool(options.imgs)

      // XÓA SLIDES CŨ sẽ được thực hiện khi nhận được slide đầu tiên từ AI 
      // hoặc thông qua options.overwrite truyền vào renderer
      if (options.overwrite) {
        api.remoteLog('[AIPPT] Sẽ xóa slides cũ khi nhận được dữ liệu đầu tiên.', 'info')
      }

      try {
        api.remoteLog(`[AIPPT] Bắt đầu tạo PPT với model ${options.model}...`, 'info')
        api.remoteLog(`[AIPPT-OUTLINE] Nội dung dàn ý MD:\n${options.outline.slice(0, 1000)}${options.outline.length > 1000 ? '...' : ''}`, 'info')

        let contentWithTemplateInfo = options.outline
        if (options.strict && options.templateSlides) {
          const templateInfo = options.templateSlides.map((s: any, i: number) => {
            const titleCount = s.elements.filter((el: any) => 
              (el.type === 'text' && el.textType === 'title') || 
              (el.type === 'shape' && el.text?.textType === 'title')
            ).length
            const contentCount = s.elements.filter((el: any) => 
              (el.type === 'text' && (el.textType === 'content' || el.textType === 'item')) || 
              (el.type === 'shape' && (el.text?.textType === 'content' || el.text?.textType === 'item'))
            ).length
            return `Slide ${i + 1} (${s.type || 'content'}): ${titleCount > 0 ? titleCount + ' title placeholders, ' : ''}${contentCount > 0 ? contentCount + ' content placeholders' : ''}`
          }).join('\n')
          contentWithTemplateInfo += `\n\nSTRICT TEMPLATE STRUCTURE (Follow the number of placeholders exactly):\n${templateInfo}`
        }

        const stream = await api.AIPPT({
          content: contentWithTemplateInfo,
          language: options.language,
          model: options.model,
          style: options.style
        })

        if (typeof stream === 'object' && (stream as any).state === -1) {
          this.isAIPPTGenerating = false
          loadMsg.close()
          const errMsg: string = (stream as any).message || ''
          const is429 = errMsg.includes('429')
          message.error(
            is429
              ? '⏱️ Groq API đang bận (quá nhiều yêu cầu). Vui lòng đợi 1-2 phút rồi thử lại!'
              : errMsg || i18n.global.t('toolbar.aiModelBusy')
          )
          throw new Error(errMsg)
        }

        const reader = stream.body.getReader()
        const decoder = new TextDecoder('utf-8')
        let buffer = ''
        let finished = false
        let watchdogTimer: number | null = null
        this.aipptProgressCount = 0
        const pendingSlides: any[] = []
        const renderPromises: Promise<void>[] = []

        const finish = async () => {
          if (finished) return
          finished = true
          if (watchdogTimer) clearTimeout(watchdogTimer)

          // Đợi tất cả render promises hoàn tất trước khi kết thúc
          if (renderPromises.length > 0) {
            await Promise.allSettled(renderPromises)
          }

          this.isAIPPTGenerating = false
          loadMsg.close()
          slidesStore.setTheme(options.templateTheme)
        }

        const resetWatchdog = () => {
          if (watchdogTimer) clearTimeout(watchdogTimer)
          watchdogTimer = window.setTimeout(() => {
            if (!finished) {
              api.remoteLog('AI Generation watchdog triggered: force finishing.', 'warn')
              if (pendingSlides.length > 0) {
                message.info('AI phản hồi chậm - Đang hiển thị các slide đã tạo...')
              }
              else {
                message.warning('Không nhận được dữ liệu hợp lệ từ AI sau 2 phút. Có thể do AI đang "nghĩ" quá lâu hoặc lỗi kết nối.')
              }
              finish()
            }
          }, 120000)
        }

        const processChunk = async (chunk: string) => {
          resetWatchdog()
          try {
            // eslint-disable-next-line no-console
            api.remoteLog(`[processChunk] JSON nhận được: ${chunk.slice(0, 200)}`, 'info')
            if (this.aipptProgressCount === 0) {
              this.aipptProgressCount = 1
            }

            api.remoteLog(`[processChunk] Chunk gốc (trước xử lý): ${chunk}`, 'info')

            let text = chunk.replace(/```jsonl|```json|```/g, '').trim()
            if (!text) {
              api.remoteLog('[processChunk] chunk rỗng sau khi lọc, bỏ qua', 'warn')
              return
            }

            api.remoteLog(`[processChunk] Chunk sau lọc: ${text}`, 'info')

            try {
              text = jsonrepair(text)
            }
            catch (repairErr) {
              api.remoteLog(`[processChunk] jsonrepair lỗi (không nghiêm trọng): ${repairErr}`, 'warn')
            }

            let data: any
            try {
              data = JSON.parse(text)
            }
            catch (parseErr) {
              api.remoteLog(`[processChunk] ❌ JSON.parse lỗi, thử fallback extract từng object: ${parseErr}`, 'warn')
              api.remoteLog(`[processChunk] Chunk gốc: ${text}`, 'info')

              // Fallback: extract từng object { } riêng lẻ và thử parse từng cái
              const objects: any[] = []
              const objRegex = /\{(?:[^{}]|(?:\{[^{}]*\}))*\}/g
              let match
              while ((match = objRegex.exec(text)) !== null) {
                try {
                  const obj = JSON.parse(match[0])
                  if (obj && typeof obj === 'object') objects.push(obj)
                }
                catch {
                  // Thử sửa lỗi JSON đơn giản: thêm dấu , giữa các key:value
                  try {
                    const fixed = match[0]
                      // Sửa lỗi thiếu dấu , giữa các cặp key:value
                      .replace(/"\s+"([a-zA-Z])/g, '", "$1')
                      // Sửa lỗi thiếu dấu " đóng
                      .replace(/"([^"]*?)\s*"/g, (m) => m)
                    const obj = JSON.parse(fixed)
                    if (obj && typeof obj === 'object') objects.push(obj)
                  }
                  catch {
                    api.remoteLog(`[processChunk] ⚠️ Không thể sửa object: ${match[0].slice(0, 80)}`, 'warn')
                  }
                }
              }

              if (objects.length > 0) {
                data = objects
                api.remoteLog(`[processChunk] ✅ Fallback: extract được ${objects.length} objects`, 'info')
              }
              else {
                api.remoteLog('[processChunk] ❌ Không thể extract object nào từ chunk!', 'error')
                return
              }
            }
            const dataList = Array.isArray(data) ? data : [data]
            api.remoteLog(`[processChunk] Parse result (${dataList.length} slides)`, 'info')

            for (const slide of dataList) {
              if (!slide || typeof slide !== 'object') {
                api.remoteLog(`[processChunk] ⚠️ Bỏ qua slide không phải object: ${JSON.stringify(slide)}`, 'warn')
                continue
              }

              if (!slide.type && slide.title) slide.type = 'content'
              if (!slide.type) {
                api.remoteLog(`[processChunk] Bỏ qua slide vì thiếu trường type: ${JSON.stringify(slide)}`, 'warn')
                continue
              }

              // SAFEGUARD: Normalize slide.data to always be an object
              if (!slide.data) {
                slide.data = {}
                if (slide.title) {
                  slide.data.title = slide.title
                  delete slide.title
                }
                if (slide.text) {
                  slide.data.text = slide.text
                  delete slide.text
                }
                if (slide.items) {
                  slide.data.items = slide.items
                  delete slide.items
                }
              }
              else {
                if (typeof slide.data === 'string') {
                  try {
                    slide.data = JSON.parse(slide.data)
                  }
                  catch (e) {
                    slide.data = {}
                  }
                }
                if (!slide.data.title && slide.title) slide.data.title = slide.title
                if (!slide.data.text && slide.text) slide.data.text = slide.text
                if (!slide.data.items && slide.items) slide.data.items = slide.items
              }

              // SAFEGUARD: Normalize items field - if items is a flat object (not array), convert it
              // This handles AI outputting: "items": {"title": "X", "text": "Y"} instead of "items": [{"title": "X", "text": "Y"}]
              const itemsField = slide.data?.items || (slide as any).items
              if (itemsField && typeof itemsField === 'object' && !Array.isArray(itemsField)) {
                // Check if it looks like a single item object (has title/text keys)
                if (itemsField.title || itemsField.text) {
                  api.remoteLog(`[processChunk] 🔧 Chuyển đổi items từ object sang array: ${JSON.stringify(itemsField).slice(0, 60)}`, 'warn')
                  if (slide.data) {
                    slide.data.items = [itemsField]
                  }
                  else {
                    (slide as any).items = [itemsField]
                  }
                }
                else {
                  // It's some other object, try to convert its values to array
                  const values = Object.values(itemsField).filter(v => typeof v === 'string')
                  if (values.length > 0) {
                    api.remoteLog(`[processChunk] 🔧 Chuyển đổi items object values sang array`, 'warn')
                    if (slide.data) {
                      slide.data.items = values
                    }
                    else {
                      (slide as any).items = values
                    }
                  }
                }
              }
              // Also ensure items is always an array if present
              if (slide.data?.items && !Array.isArray(slide.data.items)) {
                api.remoteLog(`[processChunk] 🔧 items không phải array, chuyển đổi: ${typeof slide.data.items}`, 'warn')
                slide.data.items = [slide.data.items]
              }
              if ((slide as any).items && !Array.isArray((slide as any).items)) {
                api.remoteLog(`[processChunk] 🔧 slide.items không phải array, chuyển đổi: ${typeof (slide as any).items}`, 'warn')
                ;(slide as any).items = [(slide as any).items]
              }
              // Ensure content slide items are always array of objects with title/text
              if (slide.type === 'content' && slide.data?.items && Array.isArray(slide.data.items)) {
                slide.data.items = slide.data.items.map((item: any) => {
                  if (typeof item === 'string') {
                    return { title: item, text: item }
                  }
                  return item
                })
              }
              // Ensure contents slide items are always array of strings
              if (slide.type === 'contents' && slide.data?.items && Array.isArray(slide.data.items)) {
                slide.data.items = slide.data.items.map((item: any) => {
                  if (typeof item === 'object' && item !== null) {
                    return item.title || item.text || JSON.stringify(item)
                  }
                  return String(item)
                })
              }
              // Ensure cover/transition slides have title and text
              if ((slide.type === 'cover' || slide.type === 'transition') && slide.data) {
                if (!slide.data.title) slide.data.title = slide.data.text || 'Tiêu đề'
                if (!slide.data.text) slide.data.text = slide.data.title || 'Nội dung'
              }
              // Ensure end slide has data
              if (slide.type === 'end' && !slide.data) {
                slide.data = {}
              }
              // Ensure data is always an object
              if (!slide.data) {
                slide.data = {}
              }
              // Remove any undefined/null values from data
              for (const key of Object.keys(slide.data)) {
                if (slide.data[key] === undefined || slide.data[key] === null) {
                  delete slide.data[key]
                }
              }

              api.remoteLog(`[processChunk] ✅ Thu thập slide type="${slide.type}" title="${slide.data?.title || 'N/A'}"`, 'info')
              pendingSlides.push(slide)
              this.aipptProgressCount = pendingSlides.length

              // REAL-TIME RENDERING: Render từng slide ngay khi nhận được
              // Gọi trực tiếp (không setTimeout) để tránh race condition
              if (slide.type !== 'end' && options.renderSlides) {
                api.remoteLog(`[REAL-TIME RENDER] 🎯 Bắt đầu render slide type="${slide.type}" title="${slide.data?.title || slide.title || 'N/A'}"`, 'info')
                try {
                  await options.renderSlides!([slide])
                  api.remoteLog(`[REAL-TIME RENDER] ✅ Render xong slide type="${slide.type}"`, 'info')
                }
                catch (e) {
                  api.remoteLog(`[REAL-TIME RENDER] ❌ Error rendering single slide: ${e}`, 'error')
                }
              }
              else {
                api.remoteLog(`[REAL-TIME RENDER] ⏭️ Bỏ qua render: type=end=${slide.type === 'end'}, renderSlides=${!!options.renderSlides}`, 'info')
              }

              if (slide.type === 'end') await finish()
            }
          }
          catch (err) {
            api.remoteLog(`[processChunk] ❌ Lỗi parse JSON: ${err}`, 'error')
          }
        }

        const extractAndProcessJSON = () => {
          // eslint-disable-next-line no-async-promise-executor
          return new Promise<void>(async (resolve) => {
            // Remove <thought> tags if present (for reasoning models)
            if (buffer.includes('<thought>')) {
              resetWatchdog()
              if (buffer.includes('</thought>')) {
                buffer = buffer.split('</thought>').pop() || ''
              }
              else {
                resolve()
                return
              }
            }

            // Clean up common AI prefixes/suffixes
            buffer = buffer.replace(/```jsonl|```json|```/g, '').trim()
            if (!buffer) {
              resolve()
              return
            }

            // Try to parse as JSON Array first if it looks like one
            if (buffer.startsWith('[')) {
              try {
                // Only try to repair and parse if it seems reasonably complete
                if (buffer.includes(']')) {
                  const repaired = jsonrepair(buffer)
                  const data = JSON.parse(repaired)
                  if (Array.isArray(data)) {
                    api.remoteLog(`[extract] JSON Array Found: ${data.length} slides`, 'info')
                    for (const slide of data) {
                      if (!slide || typeof slide !== 'object') continue
                      
                      // Process and render if not already processed
                      const slideKey = JSON.stringify(slide).slice(0, 50)
                      if (!processedSlideKeys.has(slideKey)) {
                        processedSlideKeys.add(slideKey)
                        pendingSlides.push(slide)
                        this.aipptProgressCount = pendingSlides.length
                        if (slide.type !== 'end' && options.renderSlides) {
                          await options.renderSlides([slide])
                        }
                      }
                    }
                    // If the array is closed, we can clear the buffer
                    if (buffer.endsWith(']')) buffer = ''
                  }
                }
              }
              catch (e) {
                // Partial array, continue to individual object extraction
              }
            }

            // Extract individual JSON objects by robust brace counting
            
            // PRE-EXTRACTION REPAIR: Fix missing colons to prevent inString traps
            const safeBuffer = buffer
              .replace(/"([a-zA-Z0-9_]+)"\s*(\{)/g, '"$1": $2')
              .replace(/"([a-zA-Z0-9_]+)"\s*(")/g, '"$1": $2')

            let startIdx = safeBuffer.indexOf('{')

            while (startIdx !== -1) {
              let depth = 0
              let inString = false
              let escaped = false
              let endIdx = -1

              for (let j = startIdx; j < safeBuffer.length; j++) {
                const ch = safeBuffer[j]

                if (escaped) {
                  escaped = false
                  continue
                }

                if (ch === '\\') {
                  escaped = true
                  continue
                }

                if (ch === '"') {
                  inString = !inString
                }

                // SELF-CORRECTION: JSON strings cannot contain raw newlines.
                // If we hit a newline while inString is true, the AI likely forgot a closing quote.
                if (inString && ch === '\n') {
                  inString = false
                }

                if (!inString) {
                  if (ch === '{') depth++
                  else if (ch === '}') {
                    depth--
                    if (depth === 0) {
                      endIdx = j
                      break
                    }
                  }
                }
              }

              // If we found a complete-looking object
              if (endIdx !== -1) {
                const jsonStr = buffer.slice(startIdx, endIdx + 1)
                let slide: any = null

                try {
                  slide = JSON.parse(jsonStr)
                }
                catch (e) {
                  // Fallback 1: jsonrepair
                  try {
                    slide = JSON.parse(jsonrepair(jsonStr))
                  }
                  catch (repairErr) {
                    // Fallback 2: Manual regex repair for common AI mistakes
                    try {
                      const fixed = jsonStr
                        // Fix missing colon after data: "data" { or "data" "title":
                        .replace(/"data"\s*\{/g, '"data": {')
                        .replace(/"data"\s+(")/g, '"data": {"$1')
                        // Fix naked strings in data object: "data": { "Some Title", "text": "..." }
                        .replace(/"data"\s*:\s*\{\s*"([^"]+)"\s*,\s*"/g, '"data": {"title": "$1", "')
                        .replace(/"data"\s*:\s*\{\s*"([^":]+)"\s*\}/g, '"data": {"title": "$1"}')
                        // Fix double colons/nested keys without braces: "items":title": -> "items": {"title":
                        .replace(/"([^"]+)"\s*:\s*([a-zA-Z0-9_]+)\s*:/g, '"$1": {"$2":')
                        // Fix unclosed quotes at end of line: "title": "Text \n "nextKey"
                        .replace(/"([^"]+)\s*\n\s*"/g, '"$1"\n  "')
                        // Fix empty keys: "": -> "data": (often happens when AI is confused by schema)
                        .replace(/([\{\,]\s*)""\s*:/g, '$1"data":')
                        // Fix missing colons: "key" "value" -> "key": "value"
                        .replace(/"\s+(")/g, '": $1')
                        // Fix missing opening brace for data: "data": "title": -> "data": {"title":
                        .replace(/"data"\s*:\s*"([a-zA-Z0-9_]+)"\s*:/g, '"data": {"$1":')
                        // Fix missing quotes on keys after comma: ",key": -> ","key":
                        .replace(/,\s*([a-zA-Z0-9_]+)\s*"/g, ', "$1"')
                        // Fix missing commas: "value" "key": -> "value", "key":
                        .replace(/"\s+([a-zA-Z0-9_]+)\s*:/g, '", "$1":')
                        // Fix missing commas after closing brace: } "type": -> }, "type":
                        .replace(/\}\s*"/g, '}, "')
                        // Fix missing quotes on keys: ,items": -> ,"items":
                        .replace(/,\s*([a-zA-Z0-9_]+)"\s*:/g, ', "$1":')
                        // Fix malformed keys: da": -> "data":, tit": -> "title":
                        .replace(/([\{\,]\s*)([a-zA-Z0-9_]+)"?\s*:/g, (m, p1, p2) => {
                          const key = p2.toLowerCase()
                          if (key === 'da' || key === 'dat' || key === 'data') return `${p1}"data":`
                          if (key === 'tit' || key === 'title') return `${p1}"title":`
                          if (key === 'it' || key === 'item' || key === 'items') return `${p1}"items":`
                          if (key === 'te' || key === 'tex' || key === 'text') return `${p1}"text":`
                          return `${p1}"${p2}":`
                        })
                        // Fix missing closing quotes in items
                        .replace(/"title"\s*:\s*"([^"]+)(?!\s*")\s*[,|\}]/g, '"title": "$1",')
                        // Fix double quotes: ""key"" -> "key"
                        .replace(/""([^"]+)""/g, '"$1"')
                      
                      slide = JSON.parse(jsonrepair(fixed))
                    }
                    catch (manualErr) {
                      api.remoteLog(`[extract] ❌ Failed to parse/repair JSON. Attempting final manual repair...`, 'warn')
                      try {
                        const superFixed = jsonStr
                          // Fix "key" { -> "key": {
                          .replace(/"([a-zA-Z0-9_]+)"\s*\{/g, '"$1": {')
                          // Fix "key" "value" -> "key": "value"
                          .replace(/"([a-zA-Z0-9_]+)"\s+"/g, '"$1": "')
                          // Fix missing opening quote for values: "title":Text" -> "title":"Text"
                          .replace(/:\s*([^"{}\s\[][^"]*)"/g, ': "$1"')
                          // Fix naked strings in data object
                          .replace(/"data"\s*:\s*\{\s*"([^":]+)"\s*,\s*/g, '"data": {"title": "$1", ')
                          // Catch any "string", that doesn't have a : before it at the start of any object
                          .replace(/\{\s*"([^":]+)"\s*,\s*/g, '{"title": "$1", ')
                          // Fix "type "content" -> "type": "content"
                          .replace(/"type\s+"([^"]+)"/g, '"type": "$1"')
                          // Remove "json" keyword between objects
                          .replace(/\}\s*json\s*\{/g, '}, {')
                        
                        api.remoteLog(`[extract-debug] SuperFixed string: ${superFixed.slice(0, 300)}`, 'info')
                        slide = JSON.parse(jsonrepair(superFixed))
                        api.remoteLog(`[extract] ✅ Super-repair succeeded!`, 'info')
                      }
                      catch (finalErr) {
                        api.remoteLog(`[extract] ❌ Final repair failed.`, 'error')
                      }
                    }
                  }
                }

                if (slide && typeof slide === 'object') {
                  resetWatchdog()
                  // Ensure basic structure exists: if it has data but no type, it's a content slide
                  if (!slide.type && (slide.data || slide.title)) slide.type = 'content'
                  
                  if (slide.type) {
                    const slideKey = JSON.stringify(slide).slice(0, 100)
                    if (!processedSlideKeys.has(slideKey)) {
                      processedSlideKeys.add(slideKey)
                      api.remoteLog(`[extract] JSON Extracted: type="${slide.type}" title="${slide.title || slide.data?.title || 'N/A'}"`, 'info')
                      api.remoteLog(`[extract-data] Full Slide JSON: ${JSON.stringify(slide)}`, 'info')
                      pendingSlides.push(slide)
                      this.aipptProgressCount = pendingSlides.length
                      if (slide.type !== 'end' && options.renderSlides) {
                        await options.renderSlides([slide])
                      }
                      if (slide.type === 'end') await finish()
                    }
                  }
                }

                buffer = buffer.slice(endIdx + 1).trim()
                // If there's a comma after the object (like in an array), skip it
                if (buffer.startsWith(',')) buffer = buffer.slice(1).trim()
                
                startIdx = buffer.indexOf('{')
              }
              else {
                // No more complete objects in buffer, stop and wait for more data
                startIdx = -1
                break
              }
            }
            resolve()
          })
        }
        const readStream = async () => {
          resetWatchdog()
          try {
            while (!finished) {
              const { done, value } = await reader.read()
              if (done) {
                api.remoteLog('[STREAM] Reader DONE (Stream closed by server)', 'info')
                // Process any remaining partial data in buffer
                if (buffer.trim()) {
                  api.remoteLog(`[STREAM] Processing remaining buffer: ${buffer.length} chars`, 'info')
                  // Try one last repair by adding closing braces
                  let tempBuffer = buffer.trim()
                  const openBraces = (tempBuffer.match(/\{/g) || []).length
                  let closeBraces = (tempBuffer.match(/\}/g) || []).length
                  while (openBraces > closeBraces) {
                    tempBuffer += '}'
                    closeBraces++
                  }
                  buffer = tempBuffer
                  await extractAndProcessJSON()
                }
                await finish()
                break
              }

              const chunk = decoder.decode(value, { stream: true })
              api.remoteLog(`[STREAM] Chunk received: ${chunk.length} chars. Total buffer: ${buffer.length + chunk.length}`, 'info')
              resetWatchdog()
              buffer += chunk

              // Extract whenever we have at least one potential object
              if (buffer.includes('}')) {
                const prevSlideCount = pendingSlides.length
                await extractAndProcessJSON()
                if (pendingSlides.length === prevSlideCount) {
                  // If no new slide was extracted despite having a }
                  api.remoteLog(`[extract-debug] Buffer has } but no slide extracted. Buffer snippet: ${buffer.slice(0, 100)}...[${buffer.length} chars total]`, 'info')
                }
              }
            }
          }
          catch (err) {
            api.remoteLog(`Stream Read Error (Attempting salvage): ${err}`, 'error')
            // Cố gắng cứu vớt phần dữ liệu cuối cùng trong buffer trước khi đóng
            if (buffer.trim()) {
              try {
                await extractAndProcessJSON()
              }
              catch (e) { /* ignore salvage failure */ }
            }
            await finish()
          }
        }

        const processedSlideKeys = new Set<string>()
        await readStream()

        // BATCH RENDER FALLBACK: Chỉ render những slides chưa được render real-time
        // (trường hợp real-time render bị miss do async timing)
        const nonEndSlides = pendingSlides.filter(s => s.type !== 'end')
        if (nonEndSlides.length > 0) {
          // Kiểm tra xem slides đã được render real-time chưa
          const slidesStore = useSlidesStore()
          const existingSlideCount = slidesStore.slides.length

          // Nếu số slides trong store ít hơn số slides AI đã tạo, render phần còn thiếu
          if (existingSlideCount < nonEndSlides.length) {
            const missingSlides = nonEndSlides.slice(existingSlideCount)
            if (missingSlides.length > 0) {
              api.remoteLog(`[BATCH RENDER FALLBACK] Rendering ${missingSlides.length} missing slides...`, 'info')
              try {
                if (options.renderSlides) {
                  await options.renderSlides(missingSlides)
                }
                else {
                  const { AIPPT } = useAIPPT()
                  // SAFEGUARD: Ensure templateSlides is an array before passing to AIPPT
                  const safeTemplateSlides = Array.isArray(options.templateSlides) ? options.templateSlides : []
                  await AIPPT(safeTemplateSlides, missingSlides, options.aiImageGenerator, options.imgs, options.strict)
                }

              }
              catch (e) {
                api.remoteLog(`[BATCH RENDER FALLBACK] Error: ${e}`, 'error')
              }
            }
          }
        }
      }
      catch (err) {
        api.remoteLog(`AIPPT Action Error: ${err}`, 'error')
        this.isAIPPTGenerating = false
        loadMsg.close()
        throw err
      }
    },



    setDatabaseId(id: string) {
      this.databaseId = id
    },

    setLanguage(lang: string) {
      this.language = lang
      localStorage.setItem('lang', lang)
      if (i18n.global.locale && typeof i18n.global.locale !== 'string') {
        // @ts-ignore
        i18n.global.locale.value = lang
      }
      else {
        // @ts-ignore
        i18n.global.locale = lang
      }
    },

    setCurrentProjectId(id: string) {
      this.currentProjectId = id
    },

    setProjectList(list: any[]) {
      this.projectList = list
    },
  },
})
