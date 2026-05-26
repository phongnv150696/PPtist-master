import api from './index'
import { parseJSONLStream, mergeDataToTemplate } from '@/utils/aippt'
import { useMainStore, useSlidesStore } from '@/store'
import message from '@/utils/message'

/**
 * Service chính điều phối Pipeline sinh PPT bằng AI
 */
export const generateAIPPT = async (payload: {
  content: string;
  language: string;
  style: string;
  model: string;
  templatePath: string; // Đường dẫn tới file JSON mẫu (ví dụ: template_1.json)
}) => {
  const mainStore = useMainStore()
  const slidesStore = useSlidesStore()
  
  // 1. Tải Template Gốc (Dùng bản AI-Ready để demo luồng mới)
  let masterTemplate: any = null
  try {
    masterTemplate = await api.getMockData('ai_templates')
  }
  catch (e) {
    message.error('Không thể tải file mẫu AI-Ready')
    return
  }

  // Phân loại slide mẫu theo textType hoặc type để mapping
  const templatePool = {
    cover: masterTemplate.slides.find((s: any) => s.type === 'cover'),
    transition: masterTemplate.slides.find((s: any) => s.type === 'transition'),
    content: masterTemplate.slides.find((s: any) => s.type === 'content' || s.type === 'standard'),
    end: masterTemplate.slides.find((s: any) => s.type === 'end')
  }

  // 2. STAGE 1: Sinh Outline + Structural Tagging (Nếu chưa có outline)
  let outlineText = ''
  
  // Kiểm tra xem nội dung đầu vào đã là Outline có gắn Tag chưa
  const hasTags = payload.content.includes('[Type:')
  
  if (hasTags) {
    outlineText = payload.content
    api.remoteLog('Sử dụng dàn ý có sẵn (đã gắn tag)', 'info')
  }
  else {
    mainStore.setAIPPTProgressCount(0)
    const outlinePrompt = `Bạn là chuyên gia kiến trúc nội dung. 
Nhiệm vụ: Chuyển chủ đề sau thành Outline PPT chi tiết có gắn Tag loại slide.
Chủ đề: ${payload.content}
Ngôn ngữ: ${payload.language}

Yêu cầu định dạng Outline:
Sử dụng các Tag sau ở đầu mỗi slide:
- [Type: cover] cho trang đầu.
- [Type: transition] cho trang chuyển mục.
- [Type: content] cho trang nội dung bình thường.
- [Type: end] cho trang kết thúc.

Mỗi slide nội dung phải có ít nhất 4-5 ý chi tiết.
Chỉ trả về Markdown.`

    const outlineResponse = await api.AIPPT_Outline({
      content: outlinePrompt,
      language: payload.language,
      model: payload.model
    })

    if (outlineResponse && outlineResponse.state === -1) {
      message.error('Lỗi sinh dàn ý: ' + outlineResponse.message)
      return
    }

    outlineText = await (outlineResponse instanceof Response ? outlineResponse.text() : outlineResponse)
    
    // Fallback: Nếu AI quên gắn tag, ta vẫn tiếp tục nhưng log cảnh báo
    if (!outlineText.includes('[Type:')) {
      api.remoteLog('Cảnh báo: AI sinh dàn ý không gắn tag cấu trúc', 'warn')
    }
  }
  
  // 3. STAGE 2 & 3: Sinh JSONL (Data Only) & Merge trực tiếp
  const mappingPrompt = `Bạn là công cụ xuất dữ liệu JSONL chuyên nghiệp. 
Dựa vào Outline bên dưới, hãy xuất dữ liệu cho TỪNG slide theo định dạng JSONL (mỗi slide 1 dòng JSON).

Outline:
${outlineText}

QUY TẮC SINH DỮ LIỆU (SCHEMA):
1. [Type: cover] -> {"type": "cover", "title": "...", "subtitle": "..."}
2. [Type: transition] -> {"type": "transition", "title": "...", "text": "..."}
3. [Type: content] -> {"type": "content", "title": "...", "items": ["ý 1", "ý 2", "ý 3", "ý 4", "ý 5"]}
4. [Type: end] -> {"type": "end", "title": "Cảm ơn", "text": "..."}

LƯU Ý CỰC KỲ QUAN TRỌNG:
- CHỈ TRẢ VỀ JSONL. KHÔNG CÓ VĂN BẢN GIẢI THÍCH.
- KHÔNG DÙNG BLOCK CODE (\`\`\`json).
- NGÔN NGỮ: ${payload.language.toUpperCase()}.`

  const streamResponse = await api.streamChat(payload.model, [
    { role: 'system', content: 'Bạn là công cụ xuất dữ liệu JSONL chuyên nghiệp. CHỈ TRẢ VỀ JSONL. KHÔNG CÓ VĂN BẢN GIẢI THÍCH NÀO KHÁC.' },
    { role: 'user', content: mappingPrompt }
  ])

  if (!(streamResponse instanceof Response)) {
    message.error('Lỗi kết nối luồng AI')
    return
  }

  const reader = streamResponse.body?.getReader()
  if (!reader) return

  // Bắt đầu xử lý Stream JSONL
  const slideList: any[] = []
  mainStore.setAIPPTGenerating(true)

  for await (const slideData of parseJSONLStream(reader)) {
    // Stage 3: Merge dữ liệu vào Template tương ứng
    const template = templatePool[slideData.type as keyof typeof templatePool] || templatePool.content
    const renderedSlide = mergeDataToTemplate(template, slideData)
    
    slideList.push(renderedSlide)
    
    // Cập nhật Store để hiển thị slide ngay lập tức (Streaming UI)
    slidesStore.setSlides([...slideList])
    mainStore.setAIPPTProgressCount(slideList.length)
  }

  mainStore.setAIPPTGenerating(false)
  message.success('Đã hoàn thành sinh bản trình bày!')
}
