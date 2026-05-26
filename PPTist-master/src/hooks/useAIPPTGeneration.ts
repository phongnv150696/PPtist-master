import { ref } from 'vue'
import axios from 'axios'
import { nanoid } from 'nanoid'
import message from '@/utils/message'
import api from '@/services'
import { markdownToSlides, type SlideDraft } from '@/utils/markdownToSlides'

export const useAIPPTGeneration = () => {
  const wordContent = ref('')
  const parsedSlides = ref<SlideDraft[]>([])
  const outlineSubStep = ref<'raw' | 'slides'>('raw')
  const outlineCreating = ref(false)
  const isSectionMode = ref(false)
  const language = ref('Vietnamese')
  const model = ref('gemini-2.0-flash')
  const SECTION_CHUNK_SIZE = 4000

  // Lưu debug tệp
  const saveDebugFile = async (slides: SlideDraft[], rawContent: string) => {
    let md = '# BẢN KIỂM TRA PHÂN CHIA SLIDE (AI PPT)\n'
    md += `Thời gian tạo: ${new Date().toLocaleString()}\n`
    md += `Tổng số slide: ${slides.length}\n`
    md += '================================================\n\n'
    md += '### [PHẦN 1] VĂN BẢN ĐÃ TỐI ƯU\n'
    md += (rawContent || '') + '\n'
    md += '================================================\n\n'
    
    slides.forEach((s, i) => {
      md += `--- [SLIDE ${i + 1}] (${(s.type || 'content').toUpperCase()}) ---\n`
      md += `TIÊU ĐỀ: ${s.title}\n`
      md += `NỘI DUNG:\n${s.content}\n`
      md += `------------------------------------------------\n\n`
    })
    
    try {
      await axios.post('http://localhost:5005/api/save-debug', { filename: 'aippt_debug.md', content: md })
      await axios.post('http://localhost:5005/api/save-debug', { filename: 'aippt_extracted.md', content: rawContent })
    } catch (err) { /* ignore */ }
  }

  // Chia slide từ văn bản thô
  const triggerSlideDivision = async () => {
    if (!wordContent.value) return message.warning('Vui lòng nhập nội dung!')
    const slides = markdownToSlides(wordContent.value)
    
    if (slides.length === 0) {
      const { fallbackByParagraph } = await import('@/utils/markdownToSlides')
      const fallbackSlides = fallbackByParagraph(wordContent.value)
      if (fallbackSlides.length > 0) {
        parsedSlides.value = fallbackSlides
        outlineSubStep.value = 'slides'
        return
      }
      return message.warning('Không tìm thấy cấu trúc slide.')
    }
    
    parsedSlides.value = slides
    outlineSubStep.value = 'slides'
    saveDebugFile(slides, wordContent.value)
  }

  // Gọi AI cho từng phần
  const callAIForSectionOutline = async (content: string, sysPrompt: string): Promise<string> => {
    const stream = await api.AIPPT_Outline({
      content,
      language: language.value,
      model: model.value,
      prompt: sysPrompt
    })

    if (!stream || !stream.body) throw new Error('API không phản hồi')
    const reader = stream.body.getReader()
    const decoder = new TextDecoder('utf-8')
    let result = ''
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      result += decoder.decode(value)
    }
    return result
  }

  const splitSectionContent = (content: string): string[] => {
    const chunks: string[] = []
    const lines = content.split('\n')
    let currentChunk = ''
    for (const line of lines) {
      if (/^#{1,3}\s/.test(line) && currentChunk.length > SECTION_CHUNK_SIZE) {
        chunks.push(currentChunk.trim())
        currentChunk = line + '\n'
      } else currentChunk += line + '\n'
    }
    if (currentChunk.trim().length > 50) chunks.push(currentChunk.trim())
    return chunks
  }

  const deletedSlidesStack = ref<SlideDraft[]>([])

  const addSlide = () => {
    parsedSlides.value.push({
      id: nanoid(),
      title: 'Slide mới',
      content: 'Nội dung slide mới',
      type: 'content'
    })
  }

  const removeSlide = (index: number) => {
    const deleted = parsedSlides.value.splice(index, 1)
    if (deleted.length > 0) {
      deletedSlidesStack.value.push(deleted[0])
    }
  }

  const restoreLastDeleted = () => {
    const slide = deletedSlidesStack.value.pop()
    if (slide) parsedSlides.value.push(slide)
  }

  const addSlideAt = (index: number) => {
    parsedSlides.value.splice(index, 0, {
      id: nanoid(),
      title: 'Slide mới',
      content: 'Nội dung chèn mới',
      type: 'content'
    })
  }

  return {
    wordContent,
    parsedSlides,
    outlineSubStep,
    outlineCreating,
    isSectionMode,
    language,
    model,
    triggerSlideDivision,
    callAIForSectionOutline,
    splitSectionContent,
    saveDebugFile,
    deletedSlidesStack,
    addSlide,
    removeSlide,
    restoreLastDeleted,
    addSlideAt
  }
}
