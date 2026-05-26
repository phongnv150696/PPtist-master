import { ref, nextTick } from 'vue'
import { nanoid } from 'nanoid'
import message from '@/utils/message'
import type { PPTElement, PPTImageElement, PPTShapeElement, PPTTextElement, Slide, TextType } from '@/types/slides'
import type { AIPPTSlide } from '@/types/AIPPT'
import { useSlidesStore } from '@/store'
import api from '@/services'
import { getSmartImageForSlide } from '@/services/imageSearch'

interface ImgPoolItem {
  id: string
  src: string
  width: number
  height: number
}

const getSmartIconForContent = (text: string): string => {
  const clean = text.toLowerCase()
  
  // Military/Defense/Security
  if (clean.includes('quân sự') || clean.includes('quân đội') || clean.includes('quốc phòng') || clean.includes('an ninh') || clean.includes('chủ quyền') || clean.includes('bảo vệ') || clean.includes('chiếc khiên') || clean.includes('military') || clean.includes('defense') || clean.includes('security') || clean.includes('shield')) {
    return '🛡️'
  }
  // Growth/Finance/Increase
  if (clean.includes('tăng trưởng') || clean.includes('phát triển') || clean.includes('doanh thu') || clean.includes('lợi nhuận') || clean.includes('growth') || clean.includes('revenue') || clean.includes('profit') || clean.includes('đi lên') || clean.includes('tăng lên')) {
    return '📈'
  }
  // Risk/Decrease/Challenge
  if (clean.includes('sụt giảm') || clean.includes('thách thức') || clean.includes('rủi ro') || clean.includes('hạn chế') || clean.includes('suy thoái') || clean.includes('khó khăn') || clean.includes('decline') || clean.includes('risk') || clean.includes('threat') || clean.includes('challenge')) {
    return '📉'
  }
  // Target/Goal/Plan
  if (clean.includes('mục tiêu') || clean.includes('kế hoạch') || clean.includes('định hướng') || clean.includes('target') || clean.includes('goal') || clean.includes('objective') || clean.includes('plan')) {
    return '🎯'
  }
  // Idea/Innovation/Lightbulb
  if (clean.includes('sáng tạo') || clean.includes('ý tưởng') || clean.includes('đột phá') || clean.includes('cải tiến') || clean.includes('phát minh') || clean.includes('creative') || clean.includes('idea') || clean.includes('innovation') || clean.includes('breakthrough')) {
    return '💡'
  }
  // Technology/AI/Computer
  if (clean.includes('công nghệ') || clean.includes('trí tuệ nhân tạo') || clean.includes('ai') || clean.includes('phần mềm') || clean.includes('số hóa') || clean.includes('technology') || clean.includes('software') || clean.includes('digital') || clean.includes('smart') || clean.includes('computer')) {
    return '💻'
  }
  // Education/Books/Learning
  if (clean.includes('giáo dục') || clean.includes('học tập') || clean.includes('trường học') || clean.includes('sách') || clean.includes('đào tạo') || clean.includes('education') || clean.includes('learning') || clean.includes('training') || clean.includes('school') || clean.includes('book')) {
    return '📚'
  }
  // Environment/Nature/Green
  if (clean.includes('môi trường') || clean.includes('thiên nhiên') || clean.includes('xanh') || clean.includes('sinh thái') || clean.includes('rừng') || clean.includes('environment') || clean.includes('nature') || clean.includes('ecology') || clean.includes('green')) {
    return '🌱'
  }
  // Collaboration/Handshake/Team
  if (clean.includes('hợp tác') || clean.includes('đối tác') || clean.includes('liên kết') || clean.includes('tập thể') || clean.includes('đoàn kết') || clean.includes('handshake') || clean.includes('partnership') || clean.includes('collaboration') || clean.includes('team') || clean.includes('cooperation')) {
    return '🤝'
  }
  // Success/Award/Trophy
  if (clean.includes('thành công') || clean.includes('kết quả') || clean.includes('đạt được') || clean.includes('giải thưởng') || clean.includes('vinh danh') || clean.includes('cúp') || clean.includes('success') || clean.includes('result') || clean.includes('award') || clean.includes('trophy')) {
    return '🏆'
  }
  // Global/Network/Integration
  if (clean.includes('thế giới') || clean.includes('toàn cầu') || clean.includes('mạng lưới') || clean.includes('hội nhập') || clean.includes('quốc tế') || clean.includes('global') || clean.includes('world') || clean.includes('network') || clean.includes('integration') || clean.includes('international')) {
    return '🌐'
  }
  // Mission/Vision/Value
  if (clean.includes('sứ mệnh') || clean.includes('tầm nhìn') || clean.includes('giá trị') || clean.includes('mission') || clean.includes('vision') || clean.includes('value')) {
    return '✨'
  }
  // Medical/Health/Doctor
  if (clean.includes('y tế') || clean.includes('sức khỏe') || clean.includes('bác sĩ') || clean.includes('bệnh viện') || clean.includes('thuốc') || clean.includes('dược') || clean.includes('health') || clean.includes('medical') || clean.includes('doctor') || clean.includes('hospital') || clean.includes('medicine')) {
    return '🩺'
  }
  // Science/Research/Analysis/Data
  if (clean.includes('phân tích') || clean.includes('nghiên cứu') || clean.includes('khoa học') || clean.includes('dữ liệu') || clean.includes('tìm kiếm') || clean.includes('báo cáo') || clean.includes('analysis') || clean.includes('research') || clean.includes('science') || clean.includes('data') || clean.includes('report')) {
    return '🔍'
  }
  // Rocket/Launch/Speed
  if (clean.includes('khởi chạy') || clean.includes('bắt đầu') || clean.includes('tăng tốc') || clean.includes('phóng') || clean.includes('nhanh') || clean.includes('rocket') || clean.includes('launch') || clean.includes('start') || clean.includes('speed') || clean.includes('fast')) {
    return '🚀'
  }
  // Time/History/Roadmap/Phase
  if (clean.includes('thời gian') || clean.includes('lịch sử') || clean.includes('tương lai') || clean.includes('chu kỳ') || clean.includes('giai đoạn') || clean.includes('lộ trình') || clean.includes('tiến trình') || clean.includes('time') || clean.includes('history') || clean.includes('clock') || clean.includes('phase') || clean.includes('roadmap')) {
    return '⏳'
  }
  // Warning/Alert/Caution
  if (clean.includes('cảnh báo') || clean.includes('nguy hiểm') || clean.includes('chú ý') || clean.includes('lưu ý') || clean.includes('quan trọng') || clean.includes('warning') || clean.includes('danger') || clean.includes('caution') || clean.includes('note') || clean.includes('alert')) {
    return '⚠️'
  }
  // User/Customer/Staff/People
  if (clean.includes('người dùng') || clean.includes('khách hàng') || clean.includes('nhân viên') || clean.includes('nhân sự') || clean.includes('con người') || clean.includes('cá nhân') || clean.includes('user') || clean.includes('customer') || clean.includes('staff') || clean.includes('people') || clean.includes('human')) {
    return '👤'
  }
  // Energy/Performance/Flash
  if (clean.includes('năng lượng') || clean.includes('hiệu năng') || clean.includes('sức mạnh') || clean.includes('tốc độ xử lý') || clean.includes('energy') || clean.includes('performance') || clean.includes('power') || clean.includes('flash')) {
    return '⚡'
  }
  // Finance/Investment/Money/Budget
  if (clean.includes('tiền') || clean.includes('tài chính') || clean.includes('đầu tư') || clean.includes('ngân sách') || clean.includes('chi phí') || clean.includes('giá cả') || clean.includes('ngân hàng') || clean.includes('money') || clean.includes('investment') || clean.includes('budget') || clean.includes('cost') || clean.includes('price')) {
    return '💵'
  }
  // Solution/Puzzle/Strategy
  if (clean.includes('giải pháp') || clean.includes('chiến lược') || clean.includes('mảnh ghép') || clean.includes('cấu trúc') || clean.includes('phương án') || clean.includes('solution') || clean.includes('strategy') || clean.includes('puzzle')) {
    return '🧩'
  }
  // Geographic/Location/Map
  if (clean.includes('địa điểm') || clean.includes('bản đồ') || clean.includes('vị trí') || clean.includes('quốc gia') || clean.includes('khu vực') || clean.includes('location') || clean.includes('map') || clean.includes('region') || clean.includes('area')) {
    return '📍'
  }

  // Default bullet
  return '📍'
}

const formatItemTextWithIcon = (text: string): string => {
  if (!text) return ''
  const cleanText = text.replace(/^[-*+•\d.]+\s*/, '').trim()
  const icon = getSmartIconForContent(cleanText)
  return `${icon} ${cleanText}`
}

export default () => {
  const slidesStore = useSlidesStore()

  const imgPool = ref<ImgPoolItem[]>([])
  const transitionIndex = ref(0)
  const transitionTemplate = ref<Slide | null>(null)
  const isFirstRenderOfSession = ref(true)
  const currentSlideTheme = ref<string>('general')

  const resetAIPPTSession = () => {
    isFirstRenderOfSession.value = true
    transitionIndex.value = 0
    api.remoteLog('[HOOK] Session đã được reset.', 'info')
  }

  const postProcessSlide = (newSlide: Slide) => {
    if (!newSlide) return

    // 1. Phối màu theo chủ đề (Semantic Theme Backgrounds)
    if (!newSlide.background || newSlide.background.type !== 'image') {
      if (currentSlideTheme.value === 'tech') {
        newSlide.background = {
          type: 'gradient',
          gradient: {
            type: 'linear',
            rotate: 135,
            colors: [
              { pos: 0, color: '#0B0F19' },
              { pos: 1, color: '#161F30' }
            ]
          }
        }
      } else if (currentSlideTheme.value === 'creative') {
        newSlide.background = {
          type: 'gradient',
          gradient: {
            type: 'linear',
            rotate: 135,
            colors: [
              { pos: 0, color: '#FDFBF7' },
              { pos: 1, color: '#F4EFE6' }
            ]
          }
        }
      } else if (currentSlideTheme.value === 'business') {
        newSlide.background = {
          type: 'gradient',
          gradient: {
            type: 'linear',
            rotate: 135,
            colors: [
              { pos: 0, color: '#F8FAFC' },
              { pos: 1, color: '#EAF0F6' }
            ]
          }
        }
      } else if (currentSlideTheme.value === 'military') {
        newSlide.background = {
          type: 'solid',
          color: '#F8FAFC'
        }
      }
    }

    // 2. Gán hiệu ứng chuyển động động (Dynamic Element Animations)
    const animations: PPTAnimation[] = []
    let animDelayIndex = 0

    // Sắp xếp các phần tử từ trên xuống dưới, từ trái qua phải để chạy hiệu ứng đúng thứ tự tự nhiên
    const sortedElements = [...newSlide.elements].sort((a, b) => {
      const aVal = (a.top * 1000) + a.left
      const bVal = (b.top * 1000) + b.left
      return aVal - bVal
    })

    const animatableElements = sortedElements.filter(el => 
      el.type === 'text' || el.type === 'image' || el.type === 'shape'
    )

    for (const el of animatableElements) {
      let effect = 'fadeInUp'
      let duration = 800

      if (checkTextType(el, 'title')) {
        effect = 'fadeInDown'
        duration = 1000
      } else if (el.type === 'image') {
        effect = 'zoomIn'
        duration = 800
      } else if (checkTextType(el, 'itemNumber') || checkTextType(el, 'partNumber')) {
        effect = 'bounceIn'
        duration = 600
      }

      animations.push({
        id: nanoid(10),
        elId: el.id,
        effect,
        type: 'in',
        duration,
        trigger: animDelayIndex === 0 ? 'click' : 'auto'
      })
      animDelayIndex++
    }

    newSlide.animations = animations
  }

  const findTemplateSlide = (type: string, templates: Slide[]): Slide | null => {
    if (!templates || templates.length === 0) return null

    // 1. Tìm khớp chính xác loại
    const list = templates.filter(s => s.type === type)
    if (list.length > 0) return list[Math.floor(Math.random() * list.length)]

    // 2. Nếu là intro hoặc contents mà không có, fallback sang intro, contents, content hoặc transition
    if (type === 'intro' || type === 'contents') {
      const fallback = templates.filter(s => s.type === 'contents' || s.type === 'intro' || s.type === 'content' || s.type === 'transition')
      if (fallback.length > 0) return fallback[Math.floor(Math.random() * fallback.length)]
    }

    // 3. Nếu là content nhưng không có, ưu tiên tìm slide nào KHÔNG phải cover/end
    if (type === 'content') {
      const middleSlide = templates.find(s => s.type !== 'cover' && s.type !== 'end')
      if (middleSlide) return middleSlide

      // Nếu chỉ có cover và end, thử tìm slide có nhiều ô văn bản nhất (thường là end slide tốt hơn cover)
      const sortedByTextCount = [...templates].sort((a, b) => {
        const aText = a.elements.filter(el => el.type === 'text' || (el.type === 'shape' && el.text)).length
        const bText = b.elements.filter(el => el.type === 'text' || (el.type === 'shape' && el.text)).length
        return bText - aText
      })
      if (sortedByTextCount[0]) return sortedByTextCount[0]
    }

    // Fallback cuối cùng
    return templates[0]
  }

  const checkTextType = (el: PPTElement, type: TextType) => {
    const elTag = String((el as any).textType || (el.type === 'shape' && el.text ? (el.text as any).textType : '') || '').toLowerCase()
    const targetType = String(type).toLowerCase()

    // 1. Khớp chính xác hoặc khớp có đánh số (vd: title1, content1...)
    if (elTag === targetType) return true
    if (elTag.startsWith(targetType)) {
      const suffix = elTag.slice(targetType.length)
      if (!suffix || /^\d+$/.test(suffix)) return true
    }

    // 2. Xử lý bí danh: 'subTitle' khớp với 'subTitle' và 'subtitle'
    if (targetType === 'subtitle') {
      if (elTag.startsWith('subtitle') || elTag.startsWith('sub-title') || elTag.startsWith('sub_title') || elTag.startsWith('phụ đề')) return true
    }

    // ⚡ QUAN TRỌNG: Cho phép khớp chéo thông minh
    // Nếu template chỉ có title và content, mà ta có subtitle -> content có thể nhận subtitle nếu content trống
    // TUY NHIÊN: Tuyệt đối không cho phép 'item' hay 'title' khớp với các ô có nhãn 'number'
    const isNumberBox = elTag.includes('number') || elTag.includes('số')

    if (targetType === 'content' && !isNumberBox && (elTag.startsWith('content') || elTag.startsWith('text') || elTag.startsWith('body') || (elTag.startsWith('item') && elTag !== 'item'))) return true
    if (targetType === 'item' && !isNumberBox && (elTag.startsWith('item') || elTag.startsWith('list') || (elTag.startsWith('content') && elTag !== 'content'))) return true
    if (targetType === 'itemtitle' && !isNumberBox && (elTag.startsWith('itemtitle') || (elTag.startsWith('title') && elTag !== 'title'))) return true

    // 3. Fallback: match by ID for custom templates that aren't tagged
    const id = (el.id || '').toLowerCase()
    if (targetType === 'title' && (id.includes('title') || id.includes('tiêu đề') || id.includes('heading') || id.includes('caption'))) return true
    if (targetType === 'subtitle' && (id.includes('subtitle') || id.includes('sub-title') || id.includes('sub_title') || id.includes('phụ đề') || id.includes('sub'))) return true
    if (targetType === 'content' && (id.includes('content') || id.includes('body') || id.includes('nội dung') || id.includes('text') || id.includes('description') || id.includes('desc'))) return true
    if (targetType === 'itemtitle' && (id.includes('item') || id.includes('mục') || id.includes('bullet') || id.includes('label'))) return true
    if (targetType === 'item' && (id.includes('item') || id.includes('mục') || id.includes('detail') || id.includes('list'))) return true
    if (targetType === 'itemnumber' && (id.includes('number') || id.includes('số') || id.includes('index') || id.includes('count'))) return true
    if (targetType === 'partnumber' && (id.includes('part') || id.includes('phần') || id.includes('section') || id.includes('stt'))) return true

    return false
  }

  const isLikelyPlaceholder = (el: PPTElement) => {
    if (el.type !== 'text' && el.type !== 'shape') return false

    // Nếu là shape và có màu nền hoặc gradient mà không có text, thì đó là phần trang trí, KHÔNG phải placeholder
    if (el.type === 'shape') {
      const hasContent = !!(el.text?.content?.trim())
      const hasDecor = !!(el.fill || el.gradient || (el.outline && el.outline.width && el.outline.width > 0))
      if (hasDecor && !hasContent) return false
    }

    const text = el.type === 'text' ? (el.content || '') : (el.text?.content || '')
    if (!text.trim()) return true
    const placeholders = [
      'nội dung', 'bìa mẫu', 'tiêu đề', 'văn bản', 'giới thiệu', 'lorem ipsum',
      'placeholder', 'sample text', 'nhập vào đây', 'click to add', 'nhập nội dung'
    ]
    const lowerText = text.toLowerCase()
    return placeholders.some(p => lowerText.includes(p))
  }

  /**
   * Kiểm tra xem văn bản trong template có phải là nhãn cố định không (ví dụ: Mục I, Phần 1)
   * Nếu là nhãn cố định, AI sẽ không ghi đè tiêu đề lên đó.
   */
  const isFixedCategory = (htmlContent: string): boolean => {
    if (!htmlContent) return false
    // Loại bỏ thẻ HTML
    const text = htmlContent.replace(/<[^>]*>/g, '').trim()
    if (!text) return false

    // Regex nhận diện Mục I, Mục 1, Phần 1, Chương 1, Lesson 1...
    const fixedPatterns = [
      /^Mục\s+[IVXLCDM\d]+$/i,
      /^Phần\s+[IVXLCDM\d]+$/i,
      /^Chương\s+\d+$/i,
      /^Bài\s+\d+$/i,
      /^Lesson\s+\d+$/i,
      /^Section\s+[IVXLCDM\d]+$/i
    ]

    return fixedPatterns.some(regex => regex.test(text))
  }

  /**
   * ⚡ BỘ NÃO PHÂN TÍCH Ý ĐỒ (INTENT ANALYSIS)
   * Nhận diện mục đích của slide để chọn bố cục phù hợp nhất
   */
  const analyzeContentIntent = (title: string, text: string, items: any[] = []): string => {
    const content = (title + ' ' + text + ' ' + JSON.stringify(items)).toLowerCase()
    
    // 1. Ý đồ so sánh (Comparison)
    if (content.includes('so sánh') || content.includes('ưu nhược điểm') || content.includes(' vs ') || content.includes('mặt khác') || content.includes('khác biệt')) {
      return 'comparison'
    }
    
    // 2. Ý đồ lộ trình/thời gian (Timeline/Roadmap)
    if (content.includes('lộ trình') || content.includes('roadmap') || content.includes('năm 20') || content.includes('giai đoạn') || content.includes('thời gian')) {
      return 'timeline'
    }

    // 3. Ý đồ quy trình (Process/Steps)
    if (content.includes('quy trình') || content.includes('các bước') || content.includes('thực hiện') || content.includes('kế hoạch')) {
      return 'process'
    }

    // 4. Ý đồ thống kê (Data/Stats)
    if (content.includes('%') || content.includes('tăng trưởng') || content.includes('doanh thu') || content.includes('biểu đồ')) {
      return 'data'
    }

    return 'general'
  }


  // ⚡ NHẬN DIỆN CHỦ ĐỀ CHUYÊN BIỆT
  const isMilitaryContext = (title: string, text: string): boolean => {
    const keywords = [
      'quân đội', 'quân sự', 'chiến lược', 'biển đảo', 'tổ quốc', 'chính trị',
      'nghị quyết', 'chủ quyền', 'an ninh', 'quốc phòng', 'đảng', 'nhà nước',
      'đối ngoại', 'tranh chấp', 'lãnh thổ', 'binh sĩ', 'hạ sĩ quan', 'kinh tế biển'
    ]
    const content = (title + ' ' + text).toLowerCase()
    return keywords.some(k => content.includes(k))
  }

  const isTechContext = (title: string, text: string): boolean => {
    const keywords = [
      'công nghệ', 'trí tuệ nhân tạo', 'future', 'tương lai', 'ai', 'robot', 'blockchain',
      'phần mềm', 'software', 'digital', 'số hóa', 'machine learning', 'cyber', 'data science', 'smart'
    ]
    const content = (title + ' ' + text).toLowerCase()
    return keywords.some(k => content.includes(k))
  }

  const isCreativeContext = (title: string, text: string): boolean => {
    const keywords = [
      'giáo dục', 'trường học', 'học tập', 'sáng tạo', 'nghệ thuật', 'thiên nhiên',
      'môi trường', 'organic', 'creative', 'art', 'music', 'trẻ em', 'khám phá'
    ]
    const content = (title + ' ' + text).toLowerCase()
    return keywords.some(k => content.includes(k))
  }

  const isBusinessContext = (title: string, text: string): boolean => {
    const keywords = [
      'doanh nghiệp', 'kinh doanh', 'doanh thu', 'tài chính', 'đối tác', 'startup',
      'strategy', 'investment', 'đầu tư', 'kế hoạch', 'corporate', 'thị trường'
    ]
    const content = (title + ' ' + text).toLowerCase()
    return keywords.some(k => content.includes(k))
  }

  const detectSemanticTheme = (title: string, text: string): 'military' | 'tech' | 'creative' | 'business' | 'general' => {
    if (isMilitaryContext(title, text)) return 'military'
    if (isTechContext(title, text)) return 'tech'
    if (isCreativeContext(title, text)) return 'creative'
    if (isBusinessContext(title, text)) return 'business'
    return 'general'
  }

  const getUseableTemplates = (templates: Slide[], n: number, type: TextType, items: any[] = []) => {
    // ⚡ SMART SELECTION: Nếu nội dung quá dài/đậm đặc, ưu tiên mẫu 1 cột
    const totalChars = items.reduce((sum, it) => {
      const text = typeof it === 'string' ? it : (it.title || '') + (it.text || '')
      return sum + text.length
    }, 0)

    const isVeryDense = totalChars > 250 || items.some(it => {
      const text = typeof it === 'string' ? it : (it.text || '')
      return text.length > 150
    })

    const isSparse = totalChars < 150 && items.length <= 3 && type === 'content'
    const intent = items.length > 0 ? analyzeContentIntent('', '', items) : 'general'

    let target: Slide | null = null

    // ⚡ SMART: Nếu là ý đồ đặc biệt, ưu tiên mẫu có cấu trúc phù hợp
    if (intent !== 'general') {
      const intentTemplates = templates.filter(slide => {
        const textSlots = slide.elements.filter(el => checkTextType(el, 'item') || checkTextType(el, 'content')).length
        const imgSlots = slide.elements.filter(el => el.type === 'image' || (el as any).imageType).length
        
        if (intent === 'comparison') return textSlots === 2 // Ưu tiên 2 cột
        if (intent === 'timeline' || intent === 'process') return textSlots >= 3 // Ưu tiên dạng bước/danh sách
        return false
      })
      if (intentTemplates.length > 0) return intentTemplates
    }

    if (n === 1 || isVeryDense) {
      const list = templates.filter(slide => {
        const slots = slide.elements.filter(el => checkTextType(el, type)).length
        const titles = slide.elements.filter(el => checkTextType(el, 'title'))
        const texts = slide.elements.filter(el => checkTextType(el, 'content'))

        // Nếu quá đậm đặc, CHỈ lấy mẫu có đúng 1 ô nội dung chính
        if (isVeryDense) return slots === 0 && titles.length === 1 && texts.length === 1
        return !slots && titles.length === 1 && texts.length === 1
      })

      if (list.length) return list
    }

    // ⚡ SMART: Nếu slide quá ngắn, ưu tiên mẫu CÓ ẢNH để lấp đầy không gian
    if (isSparse) {
      const imageTemplates = templates.filter(slide => {
        return slide.elements.some(el => el.type === 'image' || (el.type === 'shape' && (el as any).imageType))
      })
      if (imageTemplates.length > 0) return imageTemplates
    }

    const list = templates.filter(slide => {
      const len = slide.elements.filter(el => checkTextType(el, type)).length
      return len >= n
    })
    if (list.length === 0) {
      const sorted = templates.sort((a, b) => {
        const aLen = a.elements.filter(el => checkTextType(el, type)).length
        const bLen = b.elements.filter(el => checkTextType(el, type)).length
        return aLen - bLen
      })
      target = sorted[sorted.length - 1]
    }
    else {
      target = list.reduce((closest, current) => {
        const currentLen = current.elements.filter(el => checkTextType(el, type)).length
        const closestLen = closest.elements.filter(el => checkTextType(el, type)).length
        return (currentLen - n) <= (closestLen - n) ? current : closest
      })
    }

    return templates.filter(slide => {
      const len = slide.elements.filter(el => checkTextType(el, type)).length
      const targetLen = target ? target.elements.filter(el => checkTextType(el, type)).length : 0
      return len === targetLen
    })
  }

  /**
   * ⚡ TÍNH DYNAMIC maxLine: Chữ tự điều chỉnh theo số lượng ký tự và chiều cao ô
   * Ít chữ -> maxLine nhỏ -> font to hơn, dễ đọc hơn
   * Nhiều chữ -> maxLine lớn -> font thu nhỏ để vừa ô
   */
  const getDynamicMaxLine = (text: string, elHeight: number, baseSize = 16): number => {
    const words = text.split(/\s+/).length
    const charCount = text.length

    // ⚡ SMART: Ưu tiên ít dòng nếu ít chữ để font to hơn
    if (words <= 3) return 1
    if (words <= 10) return 2
    if (words <= 20) return 3

    const approxCharsPerLine = 35
    const estimatedLines = Math.ceil(charCount / approxCharsPerLine)
    const lineHeight = baseSize * 1.4
    const maxFit = Math.floor(elHeight / lineHeight)

    return Math.min(Math.max(estimatedLines, 2), Math.max(maxFit, 2), 20)
  }

  /**
   * ⚡ NHẤN MẠNH THÔNG MINH (SMART HIGHLIGHT)
   * Tự động in đậm các từ khóa quan trọng để tăng tính dẫn dắt theo chủ đề
   */
  const smartHighlight = (text: string, theme = 'general'): string => {
    if (!text) return ''
    const keywords = [
      'mục tiêu', 'quan trọng', 'lưu ý', 'kết quả', 'đặc biệt', 'thành công', 
      'quyết định', 'trọng tâm', 'ưu điểm', 'nhược điểm', 'giải pháp', 'thách thức',
      'đề xuất', 'cam kết', 'chiến lược', 'tăng trưởng', 'hiệu quả'
    ]
    
    let highlightColor = ''
    if (theme === 'tech') highlightColor = '#06B6D4'
    else if (theme === 'creative') highlightColor = '#059669'
    else if (theme === 'business') highlightColor = '#2563EB'
    else if (theme === 'military') highlightColor = '#e53e3e'

    let highlightedText = text
    keywords.forEach(kw => {
      const regex = new RegExp(`(${kw})`, 'gi')
      const replacement = highlightColor 
        ? `<strong><span style="color: ${highlightColor}">$1</span></strong>`
        : `<strong>$1</strong>`
      highlightedText = highlightedText.replace(regex, replacement)
    })
    return highlightedText
  }

  const getAdaptedFontsize = (config: {
    text: string;
    fontSize: number;
    fontFamily: string;
    width: number;
    height: number;
    lineHeight: number;
    maxLine: number;
    minSize?: number;
  }) => {
    const { text, fontSize, fontFamily, width, height, lineHeight, maxLine, minSize = 12 } = config
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) return fontSize

    let newFontSize = fontSize
    const check = (size: number) => {
      ctx.font = `${size}px ${fontFamily}`
      // Safeguard: Nếu chiều rộng quá nhỏ, không thể chia dòng chính xác
      if (width <= 20) return true

      const words = text.split(' ')
      let currentLineWidth = 0
      let lines = 1
      for (const word of words) {
        const wordWidth = ctx.measureText(word + ' ').width
        if (wordWidth > width) {
          // Tránh chia cho 0 hoặc số âm
          const charsPerLine = Math.max(1, Math.floor(width / (size * 0.6)))
          lines += Math.ceil(word.length / charsPerLine)
          currentLineWidth = 0
          continue
        }
        if (currentLineWidth + wordWidth > width) {
          lines++
          currentLineWidth = wordWidth
        }
        else currentLineWidth += wordWidth
      }
      
      // Kiểm tra cả số dòng tối đa và giới hạn chiều cao thực tế của box (tránh tràn)
      const currentHeight = lines * size * (lineHeight || 1.2)
      return lines <= maxLine && currentHeight <= height
    }

    while (newFontSize > minSize && !check(newFontSize)) {
      newFontSize -= 1
    }
    return newFontSize
  }

  const getNewTextElement = (config: {
    el: PPTTextElement | PPTShapeElement;
    text: string;
    longestText?: string;
    maxLine: number;
    digitPadding?: boolean;
    slideTheme?: string;
  }) => {
    const { el, text, longestText, maxLine, digitPadding, slideTheme } = config

    // SAFE ACCESS: Get font info based on element type
    const fontInfo = el.type === 'text'
      ? { fontSize: (el as any).fontSize || 0, fontFamily: (el as any).defaultFontName || '', color: (el as any).defaultColor || '' }
      : { fontSize: (el.text as any)?.fontSize || 0, fontFamily: el.text?.defaultFontName || '', color: el.text?.defaultColor || '' }

    let content = el.type === 'text' ? el.content : el.text!.content

    // ⚡ CẢI TIẾN: Nếu property trống, trích xuất từ HTML của template
    if (!fontInfo.fontSize || !fontInfo.fontFamily) {
      const tempDoc = new DOMParser().parseFromString(content, 'text/html')
      const span = tempDoc.querySelector('span, p')
      if (span) {
        const style = (span as HTMLElement).style
        if (!fontInfo.fontSize && style.fontSize) fontInfo.fontSize = parseFloat(style.fontSize)
        if (!fontInfo.fontFamily && style.fontFamily) fontInfo.fontFamily = style.fontFamily.replace(/['"]/g, '')
        if (!fontInfo.color && style.color) fontInfo.color = style.color
      }
    }

    // Fallback nếu vẫn trống
    if (!fontInfo.fontSize) fontInfo.fontSize = 16
    if (!fontInfo.fontFamily) fontInfo.fontFamily = 'Inter, "Microsoft YaHei", "Segoe UI", Roboto, sans-serif'
    if (!fontInfo.color) fontInfo.color = '#333333'

    // ⚡ FIX: Trừ đi padding (lề trong) để tính toán chiều rộng/chiều cao chính xác
    // ⚡ FIX: Tăng Padding (White Space) để slide có "khoảng thở" theo quy tắc vàng
    // Tăng từ [5, 10, 5, 10] lên [20, 30, 20, 30] để chữ không sát viền
    const inset = el.type === 'text' ? ((el as any).inset || [20, 30, 20, 30]) : (el.text?.inset || [20, 30, 20, 30])

    // Safeguard: Đảm bảo width/height không bị âm hoặc quá nhỏ gây lỗi render dọc
    const width = Math.max(20, el.width - (inset[1] + inset[3]))
    const height = Math.max(20, el.height - (inset[0] + inset[2]))
    const lineHeight = el.type === 'text' ? ((el as any).lineHeight || 1.2) : 1.2

    const isTitle = checkTextType(el, 'title')
    const minSize = isTitle ? 18 : 11 // Tăng nhẹ minSize lên 11 để đảm bảo đọc được

    const size = getAdaptedFontsize({
      text: longestText || text,
      fontSize: fontInfo.fontSize,
      fontFamily: fontInfo.fontFamily,
      width,
      height,
      lineHeight,
      maxLine: maxLine + 2,
      minSize
    })

    let finalSize = fontInfo.fontSize
    if (size < fontInfo.fontSize) {
      finalSize = Math.max(size, minSize)
    }

    // ⚡ SEMANTIC THEMES:
    const theme = slideTheme || detectSemanticTheme('', text)
    let finalFont = fontInfo.fontFamily
    let finalColor = fontInfo.color
    let finalAlign = ''

    let forcedSize = 0

    if (theme === 'military') {
      if (checkTextType(el, 'title')) {
        finalFont = 'Montserrat, "Segoe UI Bold", "Times New Roman", sans-serif'
        finalColor = '#002147' // Navy đậm chuẩn
        finalAlign = 'left'
        forcedSize = 38 // ⚡ ÉP SIZE TITLE: 38px
      } else if (checkTextType(el, 'itemTitle')) {
        finalFont = 'Montserrat, sans-serif'
        finalColor = '#002147'
        forcedSize = 24 // ⚡ ÉP SIZE ITEM TITLE: 24px
      } else if (checkTextType(el, 'content') || checkTextType(el, 'item')) {
        finalFont = 'Inter, Aptos, Arial, sans-serif'
        finalColor = '#2d3748' // Xám đậm
        finalAlign = 'left'
        forcedSize = 22 // ⚡ ÉP SIZE CONTENT: 22px
      } else if (checkTextType(el, 'itemNumber')) {
        finalColor = '#ffffff'
        finalSize = 32
      }
    } else if (theme === 'tech') {
      if (checkTextType(el, 'title')) {
        finalFont = 'Outfit, "Segoe UI", sans-serif'
        finalColor = '#FFFFFF'
        finalAlign = 'left'
        forcedSize = 38
      } else if (checkTextType(el, 'itemTitle')) {
        finalFont = 'Outfit, sans-serif'
        finalColor = '#06B6D4' // Cyan accent
        forcedSize = 24
      } else if (checkTextType(el, 'content') || checkTextType(el, 'item')) {
        finalFont = 'Inter, sans-serif'
        finalColor = '#E5E7EB' // High contrast silver grey
        finalAlign = 'left'
        forcedSize = 22
      } else if (checkTextType(el, 'itemNumber')) {
        finalColor = '#06B6D4'
        finalSize = 32
      }
    } else if (theme === 'creative') {
      if (checkTextType(el, 'title')) {
        finalFont = 'Outfit, sans-serif'
        finalColor = '#065F46' // Forest Green
        finalAlign = 'left'
        forcedSize = 38
      } else if (checkTextType(el, 'itemTitle')) {
        finalFont = 'Outfit, sans-serif'
        finalColor = '#059669' // Emerald Green accent
        forcedSize = 24
      } else if (checkTextType(el, 'content') || checkTextType(el, 'item')) {
        finalFont = 'Inter, sans-serif'
        finalColor = '#374151' // Muted charcoal
        finalAlign = 'left'
        forcedSize = 22
      } else if (checkTextType(el, 'itemNumber')) {
        finalColor = '#D97706' // Amber
        finalSize = 32
      }
    } else if (theme === 'business') {
      if (checkTextType(el, 'title')) {
        finalFont = 'Montserrat, sans-serif'
        finalColor = '#0F172A' // Slate dark title
        finalAlign = 'left'
        forcedSize = 38
      } else if (checkTextType(el, 'itemTitle')) {
        finalFont = 'Montserrat, sans-serif'
        finalColor = '#2563EB' // Royal Blue accent
        forcedSize = 24
      } else if (checkTextType(el, 'content') || checkTextType(el, 'item')) {
        finalFont = 'Inter, sans-serif'
        finalColor = '#334155' // Slate body
        finalAlign = 'left'
        forcedSize = 22
      } else if (checkTextType(el, 'itemNumber')) {
        finalColor = '#4F46E5' // Indigo
        finalSize = 32
      }
    }

    if (forcedSize > 0) {
      finalSize = Math.max(Math.min(forcedSize, size), minSize)
    }

    const parser = new DOMParser()
    const doc = parser.parseFromString(content, 'text/html')

    // ⚡ ÁP DỤNG STYLE MỚI VÀO DOM
    const applyThemeStyles = (root: HTMLElement) => {
      const all = root.querySelectorAll('*')
      all.forEach(element => {
        const style = (element as HTMLElement).style
        if (theme !== 'general') {
          style.fontFamily = finalFont
          style.color = finalColor
          if (finalAlign) style.textAlign = finalAlign

          // Tăng font-size tiêu đề lên chuẩn nếu là tiêu đề chính
          if (checkTextType(el, 'title') && finalSize < 36) {
            style.fontSize = '38px'
          }
        }
      })
    }
    applyThemeStyles(doc.body)
    // ⚡ CẢI TIẾN: Duyệt cây DOM để thay thế text nhưng giữ style của từng Node
    const updateTextNodes = (root: Node, newText: string) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
      let node = walker.nextNode()
      let found = false
      
      // Nếu newText có chứa thẻ HTML (như <strong>)
      const hasHtml = /<[a-z][\s\S]*>/i.test(newText)

      while (node) {
        if (!found) {
          const parent = node.parentNode
          if (!parent) return

          if (hasHtml || newText.includes('\n')) {
            const tempDiv = document.createElement('div')
            tempDiv.innerHTML = newText.replace(/\n/g, '<br/>')
            const fragment = document.createDocumentFragment()
            while (tempDiv.firstChild) {
              fragment.appendChild(tempDiv.firstChild)
            }
            parent.replaceChild(fragment, node)
          }
          else {
            if (digitPadding && node.textContent && node.textContent.length === 2 && newText.length === 1) {
              node.textContent = '0' + newText
            }
            else {
              node.textContent = newText
            }
          }
          found = true
        }
        else {
          node.textContent = ''
        }
        node = walker.nextNode()
      }
      if (!found) {
        (root as HTMLElement).innerHTML = hasHtml ? newText.replace(/\n/g, '<br/>') : newText
      }
    }
    
    // ⚡ ÁP DỤNG NHẤN MẠNH THÔNG MINH THEO CHỦ ĐỀ
    let finalProcessedText = smartHighlight(text, theme)
    
    // ⚡ ÉP IN ĐẬM CHO TIÊU ĐỀ CHÍNH
    if (checkTextType(el, 'title')) {
      finalProcessedText = `<strong>${finalProcessedText}</strong>`
    }

    updateTextNodes(doc.body, finalProcessedText)

    // ⚡ ÁP DỤNG CỠ CHỮ ĐÃ THU NHỎ (AUTO-SHRINK) MÀ VẪN GIỮ TỶ LỆ CỦA TEMPLATE
    // Chỉ scale nếu chữ quá dài cần thu nhỏ, không nên can thiệp nếu chữ đã vừa.
    const scale = finalSize / fontInfo.fontSize
    if (scale < 0.95) {
      const allElements = doc.body.querySelectorAll('*')
      allElements.forEach(element => {
        const elStyle = (element as HTMLElement).style
        if (elStyle.fontSize) {
          const currentSize = parseFloat(elStyle.fontSize)
          elStyle.fontSize = (currentSize * scale) + 'px'
        }
      })
    }

    content = doc.body.innerHTML

    // ⚡ ĐỒNG BỘ THUỘC TÍNH GỐC (Tránh việc UI override lại HTML)
    const isMilitary = theme === 'military'
    if (el.type === 'text') {
      const textEl = el as any
      const result = {
        ...textEl,
        content,
        lineHeight: finalSize < 15 ? 1.2 : el.lineHeight
      }
      if (isMilitary) {
        result.defaultColor = finalColor
        result.defaultFontName = finalFont
        if (finalAlign) result.textAlign = finalAlign
      }
      return result
    } else {
      const shapeEl = el as any
      const result = {
        ...shapeEl,
        text: { ...shapeEl.text!, content }
      }
      if (isMilitary && result.text) {
        result.text.defaultColor = finalColor
        result.text.defaultFontName = finalFont
        if (finalAlign) result.text.textAlign = finalAlign
      }
      return result
    }
  }

  const getUseableImage = (el: any): ImgPoolItem | null => {
    let img: ImgPoolItem | null = null
    let imgs = []
    if (el.width === el.height) imgs = imgPool.value.filter(img => img.width === img.height)
    else if (el.width > el.height) imgs = imgPool.value.filter(img => img.width > img.height)
    else imgs = imgPool.value.filter(img => img.width <= img.height)
    if (!imgs.length) imgs = imgPool.value
    img = imgs[Math.floor(Math.random() * imgs.length)]
    if (!img) return null
    imgPool.value = imgPool.value.filter(item => item.id !== img!.id)
    return img
  }

  const getNewImgElement = (
    el: PPTImageElement | PPTShapeElement,
    aiImageGenerator?: (prompt: string, text?: string) => Promise<string | null>,
    title?: string,
    text?: string
  ): PPTImageElement => {
    const poolImg = getUseableImage(el)
    const elementId = nanoid(10)
    const newElement: PPTImageElement = {
      type: 'image',
      id: elementId,
      left: el.left,
      top: el.top,
      width: el.width,
      height: el.height,
      rotate: el.rotate || 0,
      src: '',
      fixedRatio: true,
      clip: (el as any).clip,
    }

    if (poolImg) {
      console.log(`[HOOK] 🖼️ ✅ KHỚP ẢNH: Sử dụng ảnh cho element ${el.id}. Src:`, poolImg.src)
      return { ...newElement, src: poolImg.src }
    }

    console.log(`[HOOK] 🖼️ ⚠️ KHÔNG CÓ ẢNH TRONG KHO cho element ${el.id}.`)

    if (aiImageGenerator || true) { // ⚡ LUÔN BẬT TỰ ĐỘNG TÌM ẢNH
      const effectiveTitle = title || 'presentation'
      void (async () => {
        try {
          // Sử dụng AI Generator nếu có, hoặc dùng Unsplash Search làm mặc định
          const aiSrc = aiImageGenerator ? await aiImageGenerator(effectiveTitle, text) : await getSmartImageForSlide(effectiveTitle, text || '')
          
          if (aiSrc) {
            const slides = slidesStore.slides
            for (const slide of slides) {
              const targetEl = slide.elements.find(e => e.id === elementId)
              if (targetEl && targetEl.type === 'image') {
                slidesStore.updateElement({
                  id: elementId,
                  props: { src: aiSrc }
                })
                break
              }
            }
          }
        }
        catch (e) { /* ignore */ }
      })()

      // Trả về ảnh loading mượt mà trong khi chờ AI tìm ảnh thật
      return {
        ...newElement,
        src: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?q=80&w=2070&auto=format&fit=crop'
      }
    }
    // Nếu không có cả AI Generator và không có ảnh trong kho -> giữ nguyên khung trống
    return { ...newElement, src: '' }
  }

  const getMdContent = (content: string) => {
    if (!content) return ''
    const regex = /```markdown\s*([\s\S]*?)```/g
    const matches = [...content.matchAll(regex)]
    if (matches.length > 0) return matches.map(m => m[1].trim()).join('\n\n')
    const codeRegex = /```\s*([\s\S]*?)```/g
    const codeMatches = [...content.matchAll(codeRegex)]
    if (codeMatches.length > 0) return codeMatches.map(m => m[1].trim()).join('\n\n')
    return content.replace(/```markdown/gi, '').replace(/```/g, '').trim()
  }

  const presetImgPool = (imgs: ImgPoolItem[]) => {
    imgPool.value = imgs
  }

  // Helper để làm sạch phần tử (fail-safe)
  const sanitizeElements = (elements: any[]) => {
    if (!elements || !Array.isArray(elements)) return elements
    const validTags = ['title', 'subtitle', 'content', 'item', 'image']
    const placeholderRegex = /(nhấp để thêm|click to add|tiêu đề|nội dung|chữ trong hình|shape text|text in shape|văn bản|nhập tiêu đề|nhập nội dung|chữ trong hình|nhấp để thêm|tiêu đề|nội dung|văn bẳn|nhập văn bản)/i

    return elements.map(el => {
      const newEl = JSON.parse(JSON.stringify(el))
      const isTextLike = newEl.type === 'text' || (newEl.type === 'shape' && newEl.text?.content !== undefined)

      if (isTextLike) {
        const rawContent = (newEl.type === 'text' ? newEl.content : (newEl.text?.content || '')).trim()
        const plainText = rawContent.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim()
        const currentTag = String(newEl.textType || (newEl.type === 'shape' && newEl.text ? newEl.text.textType : '') || '').toLowerCase()
        const isPrimaryType = validTags.some(tag => currentTag.includes(tag))
        const isNumberType = currentTag.includes('number') || currentTag.includes('số')

        // ⚡ LOGIC LÀM SẠCH THÔNG MINH:
        // 1. Nếu là văn bản rác (Placeholder) -> Xóa luôn để AI điền mới hoặc để trống cho sạch
        if (plainText && placeholderRegex.test(plainText)) {
          if (newEl.type === 'text') newEl.content = ''
          else if (newEl.text) newEl.text.content = ''
        }
        // 2. Nếu là các vùng nội dung chính (Tiêu đề, Nội dung...) nhưng KHÔNG phải là Số thứ tự
        // -> Xóa để AI điền nội dung thật (Tránh việc AI điền đè lên chữ cũ gây lem nhem)
        else if (isPrimaryType && !isNumberType) {
          if (newEl.type === 'text') newEl.content = ''
          else if (newEl.text) newEl.text.content = ''
        }
        // 3. Nếu là văn bản trang trí bình thường (không phải placeholder, không phải vùng AI điền)
        // -> GIỮ NGUYÊN (Sửa lỗi mất chữ trang trí của người dùng)

      }
      return newEl
    })
  }

  const AIPPT = async (
    templateSlides: Slide[],
    _AISlides: AIPPTSlide[],
    aiImageGenerator?: (prompt: string, text?: string) => Promise<string | null>,
    imgs?: ImgPoolItem[],
    strict?: boolean,
    overwrite?: boolean,
    viewportSize?: number,
    viewportRatio?: number
  ) => {
    try {
      // ⚡ ĐỒNG BỘ VIEWPORT TRIỆT ĐỂ (Sửa lỗi slide bị co lệch trái)
      // Luôn ép về chuẩn 1000px cho AI PPT bất kể giá trị đầu vào là gì
      slidesStore.setViewportSize(1000)
      slidesStore.setViewportRatio(0.5625)
      window.dispatchEvent(new Event('resize'))

      // LÀM SẠCH TEMPLATE TRƯỚC KHI DÙNG
      templateSlides = templateSlides.map(slide => ({
        ...slide,
        elements: sanitizeElements(slide.elements)
      }))

      // SAFEGUARD: Ensure templateSlides is always an array to prevent "Cannot read properties of undefined (reading 'filter')"
      if (!templateSlides || !Array.isArray(templateSlides)) {
        api.remoteLog(`[HOOK] templateSlides is ${typeof templateSlides}, defaulting to empty array`, 'warn')
        templateSlides = []
      }
      // SAFEGUARD: Ensure _AISlides is always an array to prevent "Cannot read properties of undefined (reading 'map'/'filter')"
      if (!_AISlides || !Array.isArray(_AISlides)) {
        api.remoteLog(`[HOOK] _AISlides is ${typeof _AISlides}, defaulting to empty array`, 'warn')
        _AISlides = []
      }
      api.remoteLog(`[HOOK] AIPPT bắt đầu xử lý ${_AISlides.length} slides AI... (Strict: ${!!strict}, Overwrite: ${!!overwrite})`, 'info')
      message.info(`🚀 Đang bắt đầu vẽ ${_AISlides.length} slide...`)

      if (_AISlides.length === 0) {
        api.remoteLog('[HOOK] ⚠️ Danh sách _AISlides rỗng, không có gì để render.', 'warn')
        return
      }

      if (imgs) presetImgPool(imgs)
      const logMsg = `[HOOK] 🚀 Bắt đầu tạo slide AI. Kho ảnh: ${imgPool.value.length} ảnh. Template: ${templateSlides.length} slides.`
      console.log(logMsg)
      message.success(`Đã nạp ${imgPool.value.length} ảnh vào kho!`)

      // ⚡ FIX: Bỏ qua logic tự động tách slide ở đây vì markdownToSlides đã làm rất chuẩn rồi.
      // Việc tách lại ở đây gây lặp tiêu đề và lặp nội dung văn bản (text).
      const AISlides: AIPPTSlide[] = []
      AISlides.push(..._AISlides)


      // OPTIMIZATION: Cache template filters to avoid re-filtering on every call
      const coverTemplates = templateSlides.filter(slide => slide.type === 'cover')
      const contentsTemplates = templateSlides.filter(slide => slide.type === 'contents')
      const transitionTemplates = templateSlides.filter(slide => slide.type === 'transition')
      const contentTemplates = templateSlides.filter(slide => slide.type === 'content')
      const endTemplates = templateSlides.filter(slide => slide.type === 'end')
      const introTemplates = templateSlides.filter(slide => slide.type === 'intro')


      if (!transitionTemplate.value && transitionTemplates.length > 0) {
        transitionTemplate.value = transitionTemplates[Math.floor(Math.random() * transitionTemplates.length)]
      }

      // REAL-TIME RENDERING: Render từng slide ngay khi xử lý xong
      // để người dùng thấy slide hiện dần trên màn hình
      for (let i = 0; i < AISlides.length; i++) {
        try {
          const item = AISlides[i]
          console.log(`[HOOK] 🎨 Đang vẽ slide ${i + 1}/${AISlides.length}...`, item)
          const data = (item as any).data || {}

          // ⚡ TRÍ THÔNG MINH PHỐI MÀU (SEMANTIC THEME COORDINATION)
          currentSlideTheme.value = detectSemanticTheme(data.title || '', data.text || '')

          // SAFEGUARD: Skip slides that have no meaningful content to prevent placeholder hallucinations
          const hasTitle = !!data.title && data.title !== 'N/A' && !data.title.includes('Tiêu đề trang')
          const hasText = !!data.text && data.text.length > 5 && !data.text.includes('Nội dung mục')
          const hasItems = Array.isArray(data.items) && data.items.length > 0

          api.remoteLog(`[HOOK] Processing slide ${i + 1}/${AISlides.length}: type=${item.type}, hasTitle=${hasTitle}, hasText=${hasText}, hasItems=${hasItems}`, 'info')

          if (!hasTitle && !hasText && !hasItems) {
            api.remoteLog(`[HOOK] ⏩ Skipping slide ${i + 1} (${item.type}) due to lack of content`, 'warn')
            continue
          }

          // ⚡ PHÁT HIỆN SLIDE CÒI (SPARSE) VÀ Ý ĐỒ
          const isSparse = (data.text?.length || 0) < 200 && (!data.items || data.items.length <= 2) && item.type === 'content'
          const intent = analyzeContentIntent(data.title || '', data.text || '', data.items || [])
          
          let templateSlide = findTemplateSlide(item.type as any, templateSlides)
          
          // ⚡ TRÍ THÔNG MINH BỐ CỤC NÂNG CAO:
          // Nhận diện ý đồ từ cả prompt AI (layoutHint) và nội dung chữ (intent)
          const layoutHint = (item as any).layoutHint || 'content'
          const effectiveLayout = (layoutHint && layoutHint !== 'content') ? layoutHint : intent

          if (item.type === 'content') {
            if (effectiveLayout === 'comparison') {
              // Tìm mẫu có đúng 2 cột (2 ô tiêu đề mục hoặc 2 ô nội dung chính)
              const compTemplate = templateSlides.find(s => 
                s.type === 'content' && 
                (s.elements.filter(el => checkTextType(el, 'itemTitle')).length === 2 || 
                 s.elements.filter(el => checkTextType(el, 'item') || checkTextType(el, 'content')).length === 2)
              )
              if (compTemplate) {
                templateSlide = compTemplate
                console.log(`[LAYOUT-ENGINE] 📊 Khớp thành công mẫu SO SÁNH 2 CỘT cho slide ${i + 1}`)
              }
            } 
            else if (effectiveLayout === 'timeline' || effectiveLayout === 'process') {
              // Tìm mẫu có các số thứ tự (1, 2, 3...) hoặc có thanh tiến trình
              const timelineTemplate = templateSlides.find(s => 
                s.type === 'content' && 
                s.elements.some(el => checkTextType(el, 'itemNumber') || checkTextType(el, 'partNumber'))
              )
              if (timelineTemplate) {
                templateSlide = timelineTemplate
                console.log(`[LAYOUT-ENGINE] ⏳ Khớp thành công mẫu DÒNG THỜI GIAN/QUY TRÌNH cho slide ${i + 1}`)
              }
            } 
            else if (effectiveLayout === 'data-highlight' || effectiveLayout === 'data') {
              // Tìm mẫu có ít ô chữ nhưng kích thước lớn (trích dẫn lớn, số liệu nổi bật)
              const quoteTemplate = templateSlides.find(s => 
                s.type === 'content' && 
                s.elements.filter(el => checkTextType(el, 'content')).length === 1 &&
                !s.elements.some(el => checkTextType(el, 'item'))
              )
              if (quoteTemplate) {
                templateSlide = quoteTemplate
                console.log(`[LAYOUT-ENGINE] 💡 Khớp thành công mẫu TRÍCH DẪN LỚN/SỐ LIỆU NỔI BẬT cho slide ${i + 1}`)
              }
            }
          }

          // Nếu slide còi và chưa có mẫu chuyên biệt, ưu tiên tìm mẫu có ảnh để "lấp đầy" không gian
          if (isSparse && templateSlide && !['comparison', 'timeline', 'process', 'data-highlight', 'data'].includes(effectiveLayout)) {
            const imgTemplate = templateSlides.find(s => s.type === 'content' && s.elements.some(el => el.type === 'image' || (el as any).imageType))
            if (imgTemplate) templateSlide = imgTemplate
          }
          if (templateSlide) {
            console.log(`[HOOK] 📂 Kiểm tra Template cho slide ${i + 1}:`, templateSlide.elements.map(e => ({ id: e.id, type: e.type, tag: (e as any).textType || (e as any).text?.textType || 'No Tag' })))
          }

          let slidePrompt = 'professional presentation slide'
          try {
            const rawPrompt = data.title || data.text || (Array.isArray(data.items) && data.items.length > 0 ? (typeof data.items[0] === 'string' ? data.items[0] : (data.items[0]?.title || '')) : '')
            slidePrompt = rawPrompt || 'professional presentation slide'
          }
          catch (promptErr) {
            api.remoteLog(`[HOOK] Error generating slidePrompt: ${promptErr}`, 'warn')
          }

          let newSlide: Slide | null = null

          if (strict) {
            const templateSlide = templateSlides[i % templateSlides.length]
            if (!templateSlide) {
              api.remoteLog(`[HOOK] No template slide found for index ${i}`, 'warn')
              continue
            }
            const itemsElements = templateSlide.elements.filter(el => checkTextType(el, 'item'))
            const titleItemElements = templateSlide.elements.filter(el => checkTextType(el, 'itemTitle'))
            const numberItemElements = templateSlide.elements.filter(el => checkTextType(el, 'itemNumber'))

            const sortedTitleItemIds = titleItemElements.sort((a, b) => (a.top * 1000 + a.left) - (b.top * 1000 + b.left)).map(el => el.id)
            const sortedTextItemIds = itemsElements.sort((a, b) => (a.top * 1000 + a.left) - (b.top * 1000 + b.left)).map(el => el.id)
            const sortedNumberItemIds = numberItemElements.sort((a, b) => (a.top * 1000 + a.left) - (b.top * 1000 + b.left)).map(el => el.id)

            // ⚡ HÀM TỰ ĐỘNG TRÍCH XUẤT TIÊU ĐỀ NGẮN từ văn bản dài
            const autoExtractTitle = (text: string): string => {
              const clean = text.replace(/^[-*+•\d.]+\s*/, '').trim()
              // Nếu có dấu : hoặc — thì lấy phần trước làm tiêu đề
              const colonMatch = clean.match(/^(.{5,30}?)[：:]\s*/)
              if (colonMatch) return colonMatch[1].trim()
              // Nếu không, lấy 4-6 từ đầu
              const words = clean.split(/\s+/)
              return words.slice(0, Math.min(5, words.length)).join(' ')
            }

            const rawItems = data.items || []
            const normalizedItems = Array.isArray(rawItems) ? rawItems.map((_item: any) => {
              if (typeof _item === 'string') {
                const autoTitle = autoExtractTitle(_item)
                // Nếu title trùng với toàn bộ text, chỉ giữ nguyên text để layout content box
                return { title: autoTitle, text: _item }
              }
              // Nếu item đã là object nhưng không có title, tự tạo từ text
              if (!_item.title && _item.text) {
                return { ..._item, title: autoExtractTitle(_item.text) }
              }
              return _item
            }) : []

            const longestTitle = normalizedItems.length > 0 ? normalizedItems.reduce((l: any, c: any) => (c.title?.length || 0) > (l.title?.length || 0) ? c : l, { title: '' }).title : ''
            const longestText = normalizedItems.length > 0 ? normalizedItems.reduce((l: any, c: any) => (c.text?.length || 0) > (l.text?.length || 0) ? c : l, { text: '' }).text : ''

            const usedContentIds = new Set<string>()
            const usedItemIds = new Set<string>()
            const usedTitleItemIds = new Set<string>()

            let titleUsed = false
            let subtitleUsed = false
            let textUsed = false

            const newElements: PPTElement[] = []
            for (const el of templateSlide.elements) {
              let processedEl: PPTElement | null = null
              if (el.type === 'image' && (el.imageType || aiImageGenerator)) {
                processedEl = getNewImgElement(el as any, aiImageGenerator, data.title || slidePrompt, data.text)
              }
              else if (el.type === 'shape' && checkTextType(el, 'image' as any)) {
                processedEl = getNewImgElement(el as any, aiImageGenerator, data.title || slidePrompt, data.text)
              }
              else if (el.type !== 'text' && el.type !== 'shape') processedEl = el

              // ⚡ ƯU TIÊN SỐ THỨ TỰ VÀ PHẦN THỨ TỰ (itemNumber, partNumber)
              if (checkTextType(el, 'itemNumber')) {
                const index = sortedNumberItemIds.indexOf(el.id)
                if (index !== -1 && index < normalizedItems.length) {
                  processedEl = getNewTextElement({ el: el as any, text: (index + 1).toString(), maxLine: 1, digitPadding: true })
                }
              }
              else if (checkTextType(el, 'partNumber')) {
                processedEl = getNewTextElement({ el: el as any, text: ((data.offset ?? i) + 1).toString(), maxLine: 1, digitPadding: true })
              }

              // ⚡ ƯU TIÊN TIÊU ĐỀ
              else if (checkTextType(el, 'title') && data.title && !titleUsed) {
                titleUsed = true
                processedEl = getNewTextElement({ el: el as any, text: data.title, maxLine: 2 })
              }
              else if ((checkTextType(el, 'subTitle') || checkTextType(el, 'subtitle' as any)) && data.subtitle && !subtitleUsed) {
                if (data.subtitle === data.title) {
                  // Bỏ qua
                }
                else {
                  subtitleUsed = true
                  processedEl = getNewTextElement({ el: el as any, text: data.subtitle, maxLine: 2 })
                }
              }

              // ⚡ XỬ LÝ NỘI DUNG CHÍNH (CONTENT) - Tránh điền trùng
              else if (checkTextType(el, 'content') && data.text && !textUsed && !usedContentIds.has(el.id)) {
                const hasTitle = templateSlide.elements.some(e => checkTextType(e, 'title'))
                const hasSubtitle = templateSlide.elements.some(e => checkTextType(e, 'subtitle') || checkTextType(e, 'subTitle'))

                if ((data.text === data.title && hasTitle) || (data.text === data.subtitle && hasSubtitle)) {
                  // Bỏ qua để tránh lặp
                }
                else {
                  textUsed = true
                  usedContentIds.add(el.id)

                  // ⚡ FUZZY DEDUPLICATION: Cắt bỏ tiêu đề nếu nó lặp lại ở đầu nội dung (không phân biệt dấu câu)
                  let cleanText = data.text
                  if (data.title) {
                    const normalizedTitle = data.title.toLowerCase().replace(/[^\w\sàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/g, '').trim()
                    const startOfContent = cleanText.substring(0, data.title.length + 10).toLowerCase().replace(/[^\w\sàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/g, '').trim()

                    if (startOfContent.startsWith(normalizedTitle)) {
                      // Tìm vị trí cắt thực tế (giữ nguyên format của phần còn lại)
                      const titleWords = data.title.split(/\s+/).length
                      const contentWords = cleanText.split(/\s+/)
                      cleanText = contentWords.slice(titleWords).join(' ').replace(/^[:\s\n\-\.\/]+/, '').trim()
                    }
                  }

                  // ⚡ DYNAMIC maxLine: Ít chữ -> font to, nhiều chữ -> font nhỏ
                  const contentMaxLine = getDynamicMaxLine(cleanText, el.height)
                  processedEl = getNewTextElement({ el: el as any, text: cleanText, maxLine: contentMaxLine })
                }
              }

              // ⚡ XỬ LÝ DANH SÁCH (ITEMS)
              else if (checkTextType(el, 'itemTitle') && !usedTitleItemIds.has(el.id)) {
                const index = sortedTitleItemIds.indexOf(el.id)
                const itemData = normalizedItems[index]
                if (itemData) {
                  // ⚡ SMART MAPPING: Nếu "tiêu đề mục" quá dài (> 40 ký tự), nó không phải tiêu đề, 
                  // đừng ép nó vào ô tiêu đề bé xíu. Hãy để nó trôi xuống ô nội dung.
                  if (itemData.title && itemData.title.length > 45) {
                    processedEl = getNewTextElement({ el: el as any, text: '', maxLine: 1 })
                  }
                  else {
                    // Mặc định thêm số 1, 2, 3... nếu tiêu đề trống
                    const displayTitle = itemData.title || (index + 1).toString()

                    if (itemData.title && itemData.title === itemData.text && templateSlide.elements.some(e => checkTextType(e, 'item'))) {
                      // Bỏ qua để ưu tiên ô item
                    }
                    else {
                      usedTitleItemIds.add(el.id)
                      // Tiêu đề mục luôn ưu tiên to để nổi bật (tối đa 2 dòng)
                      processedEl = getNewTextElement({ el: el as any, text: displayTitle, longestText: longestTitle, maxLine: 2 })
                    }
                  }
                }
                else {
                  // ⚡ FIX: Giữ lại ô tiêu đề mục trống thay vì xóa
                  processedEl = getNewTextElement({ el: el as any, text: '', maxLine: 1 })
                }
              }
              else if (checkTextType(el, 'item') && !usedItemIds.has(el.id)) {
                const index = sortedTextItemIds.indexOf(el.id)
                const isOnlyItemBox = sortedTextItemIds.length === 1
                const isLastItemBox = index === sortedTextItemIds.length - 1

                if (isOnlyItemBox || (isLastItemBox && normalizedItems.length > sortedTextItemIds.length)) {
                  // Gộp tất cả các item còn lại vào ô này
                  const remainingItems = normalizedItems.slice(index)
                  const joinedText = remainingItems.map((it: any) => formatItemTextWithIcon(it.text)).join('\n')
                  usedItemIds.add(el.id)
                  // ⚡ DYNAMIC: Gom item -> tính số dòng cần thiết thực tế
                  const joinedMaxLine = getDynamicMaxLine(joinedText, el.height)
                  processedEl = getNewTextElement({ el: el as any, text: joinedText, longestText: longestText, maxLine: joinedMaxLine })
                }
                else {
                  const itemData = normalizedItems[index]
                  if (itemData?.text) {
                    usedItemIds.add(el.id)
                    // ⚡ DYNAMIC: Ít chữ -> maxLine nhỏ -> font to, đẹp hơn
                    const itemMaxLine = getDynamicMaxLine(itemData.text, el.height)
                    processedEl = getNewTextElement({ el: el as any, text: formatItemTextWithIcon(itemData.text), longestText: longestText, maxLine: itemMaxLine })
                  }
                  else {
                    // ⚡ FIX: Nếu là ô item mà không có dữ liệu, xóa text nhưng GIỮ LẠI element
                    // thay vì để continue ở dưới xóa mất element làm hỏng layout
                    processedEl = getNewTextElement({ el: el as any, text: '', maxLine: 1 })
                  }
                }
              }

              // ⚡ QUY TẮC DỌN DẸP: 
              const isContentPlaceholder = ['title', 'subtitle', 'subTitle', 'content', 'item', 'itemTitle', 'itemNumber', 'partNumber'].some(t => checkTextType(el, t as any))
              if ((isContentPlaceholder || isLikelyPlaceholder(el)) && !processedEl) {
                continue
              }

              newElements.push(processedEl || el)
            }
            newSlide = { ...templateSlide, id: nanoid(10), elements: newElements }
          }
          else if (item.type === 'cover' && templateSlide) {
            const coverTemplate = templateSlide
            const newElements: PPTElement[] = []

            let titleUsed = false
            let subtitleUsed = false
            let textUsed = false

            for (const el of coverTemplate.elements) {
              let processedEl: PPTElement | null = null

              if (el.type === 'image' && (el.imageType || aiImageGenerator)) {
                processedEl = getNewImgElement(el as any, aiImageGenerator, data.title, data.text)
              }
              else if (el.type !== 'text' && el.type !== 'shape') {
                processedEl = el
              }
              else {
                const currentContent = el.type === 'text' ? (el.content || '') : (el.text?.content || '')

                if (checkTextType(el, 'title') && data.title && !titleUsed) {
                  if (isFixedCategory(currentContent)) processedEl = el
                  else {
                    titleUsed = true
                    // ⚡ FIX: Cho phép tiêu đề tối đa 3 dòng để font chữ to và rõ hơn
                    processedEl = getNewTextElement({ el: el as any, text: data.title, maxLine: 3 })
                  }
                }
                else if ((checkTextType(el, 'subTitle') || checkTextType(el, 'subtitle' as any)) && (data.subtitle || data.text) && !subtitleUsed) {
                  if (isFixedCategory(currentContent)) processedEl = el
                  else {
                    subtitleUsed = true
                    processedEl = getNewTextElement({ el: el as any, text: data.subtitle || data.text, maxLine: 2 })
                  }
                }
                else if (checkTextType(el, 'content') && data.text && !textUsed) {
                  textUsed = true
                  processedEl = getNewTextElement({ el: el as any, text: data.text, maxLine: 3 })
                }
              }

              const isContentPlaceholder = ['title', 'subtitle', 'subTitle', 'content'].some(t => checkTextType(el, t as any))
              if ((isContentPlaceholder || isLikelyPlaceholder(el)) && !processedEl) continue

              newElements.push(processedEl || el)
            }
            newSlide = { ...coverTemplate, id: nanoid(10), elements: newElements }
          }

          else if (item.type === 'contents' && contentsTemplates.length > 0) {
            const rawItems = data.items || []
            const items = Array.isArray(rawItems) ? rawItems.map((i: any) => typeof i === 'string' ? i : (i.title || i.text || '')) : []

            api.remoteLog(`[HOOK] Rendering contents slide with ${items.length} items`, 'info')

            const _contentsTemplates = getUseableTemplates(contentsTemplates, items.length, 'item', items)
            const contentsTemplate = _contentsTemplates[Math.floor(Math.random() * _contentsTemplates.length)]

            if (!contentsTemplate) {
              api.remoteLog('[HOOK] ❌ No contents template found!', 'error')
              continue
            }

            const sortedNumberItemIds = contentsTemplate.elements.filter(el => checkTextType(el, 'itemNumber')).sort((a, b) => (a.top * 1000 + a.left) - (b.top * 1000 + b.left)).map(el => el.id)
            const sortedItemIds = contentsTemplate.elements.filter(el => checkTextType(el, 'item')).sort((a, b) => (a.top * 1000 + a.left) - (b.top * 1000 + b.left)).map(el => el.id)

            const longestText = items.length > 0 ? items.reduce((l: string, c: string) => c.length > l.length ? c : l, '') : ''
            const usedItemIds = new Set<string>()
            let titleUsed = false
            const newElements: PPTElement[] = []
            for (const el of contentsTemplate.elements) {
              let processedEl: PPTElement | null = null
              if (el.type === 'image' && (el.imageType || aiImageGenerator)) {
                processedEl = getNewImgElement(el as any, aiImageGenerator, items[0], items.join(' '))
              }
              else if (el.type === 'shape' && checkTextType(el, 'image' as any)) {
                processedEl = getNewImgElement(el as any, aiImageGenerator, items[0], items.join(' '))
              }
              else if (el.type !== 'text' && el.type !== 'shape') processedEl = el
              if (checkTextType(el, 'title') && !titleUsed) {
                titleUsed = true
                processedEl = getNewTextElement({ el: el as any, text: data.title || 'MỤC LỤC', maxLine: 1 })
              }
              else if (checkTextType(el, 'item') && !usedItemIds.has(el.id)) {
                const index = sortedItemIds.indexOf(el.id)
                if (items[index]) {
                  usedItemIds.add(el.id)
                  processedEl = getNewTextElement({ el: el as any, text: items[index], maxLine: 1, longestText })
                }
              }
              else if (checkTextType(el, 'itemNumber')) {
                const index = sortedNumberItemIds.indexOf(el.id)
                if (items[index]) {
                  processedEl = getNewTextElement({ el: el as any, text: index + ((item as any).offset || 0) + 1 + '', maxLine: 1, digitPadding: true })
                }
              }
              else if (checkTextType(el, 'partNumber')) {
                processedEl = getNewTextElement({ el: el as any, text: ((data.offset ?? i) + 1).toString(), maxLine: 1, digitPadding: true })
              }

              const isContentPlaceholder = ['title', 'item', 'itemNumber'].some(t => checkTextType(el, t as any))
              if ((isContentPlaceholder || isLikelyPlaceholder(el)) && !processedEl) continue

              newElements.push(processedEl || el)
            }
            newSlide = { ...contentsTemplate, id: nanoid(10), elements: newElements }
          }
          else if (item.type === 'transition' && templateSlide) {
            transitionIndex.value++

            const rawItems = data.items || []
            const normalizedItems = Array.isArray(rawItems) ? rawItems.map((_item: any) => typeof _item === 'string' ? { title: _item, text: _item } : _item) : []

            const sortedTitleItemIds = templateSlide.elements.filter(el => checkTextType(el, 'itemTitle')).sort((a, b) => (a.top * 1000 + a.left) - (b.top * 1000 + b.left)).map(el => el.id)
            const sortedTextItemIds = templateSlide.elements.filter(el => checkTextType(el, 'item')).sort((a, b) => (a.top * 1000 + a.left) - (b.top * 1000 + b.left)).map(el => el.id)

            const usedTextItemIds = new Set<string>()
            const usedTitleItemIds = new Set<string>()
            let titleUsed = false
            let textUsed = false

            // 1. Xác định số chương
            const partNumValue = (data.offset ?? (transitionIndex.value - 1)) + 1
            const partNum = partNumValue.toString().padStart(2, '0')

            // 2. Quyết định màu nền sẫm cao cấp (Rich Dark Gradients)
            let backdropBg: any = templateSlide.background || null
            if (currentSlideTheme.value === 'tech') {
              backdropBg = {
                type: 'gradient',
                gradient: {
                  type: 'linear',
                  rotate: 135,
                  colors: [
                    { pos: 0, color: '#070312' },
                    { pos: 100, color: '#1a0a2f' }
                  ]
                }
              }
            } else if (currentSlideTheme.value === 'military') {
              backdropBg = {
                type: 'gradient',
                gradient: {
                  type: 'linear',
                  rotate: 135,
                  colors: [
                    { pos: 0, color: '#051510' },
                    { pos: 100, color: '#10281e' }
                  ]
                }
              }
            } else if (currentSlideTheme.value === 'business') {
              backdropBg = {
                type: 'gradient',
                gradient: {
                  type: 'linear',
                  rotate: 135,
                  colors: [
                    { pos: 0, color: '#0a0f1d' },
                    { pos: 100, color: '#172033' }
                  ]
                }
              }
            } else if (currentSlideTheme.value === 'creative') {
              backdropBg = {
                type: 'gradient',
                gradient: {
                  type: 'linear',
                  rotate: 135,
                  colors: [
                    { pos: 0, color: '#012018' },
                    { pos: 100, color: '#054030' }
                  ]
                }
              }
            }

            // 3. Khởi tạo danh sách các phần tử trang trí nền (Native Vector Decorators)
            const backgroundDecorators: PPTElement[] = []

            if (currentSlideTheme.value !== 'general') {

            // A. Khối chữ chìm khổng lồ (Giant Watermark Part Number) ở phía sau
            const watermarkColor = currentSlideTheme.value === 'military' ? '#f59e0b'
                                 : currentSlideTheme.value === 'tech' ? '#818cf8'
                                 : currentSlideTheme.value === 'creative' ? '#fb7185'
                                 : '#60a5fa'
            
            const giantWatermark: PPTElement = {
              type: 'text' as const,
              id: nanoid(10),
              left: 560,
              top: 100,
              width: 380,
              height: 300,
              rotate: 0,
              content: `<p style="text-align: right; margin: 0; line-height: 1;"><span style="font-size: 220px; font-weight: 900; color: ${watermarkColor}; opacity: 0.08; font-family: Outfit, Inter, sans-serif;">${partNum}</span></p>`,
              defaultColor: '#ffffff',
              defaultFontName: 'Outfit',
              lineHeight: 1
            } as any
            backgroundDecorators.push(giantWatermark)

            // B. Khối trang trí đặc trưng theo chủ đề
            if (currentSlideTheme.value === 'military') {
              // Đường biên dọc màu vàng gold quyền lực cạnh tiêu đề
              const goldBar: PPTElement = {
                type: 'shape' as const,
                id: nanoid(10),
                left: 60,
                top: 160,
                width: 8,
                height: 240,
                viewBox: [8, 240] as [number, number],
                path: 'M 0 0 L 8 0 L 8 240 L 0 240 Z',
                fill: '#d4af37',
                fixedRatio: false,
                rotate: 0
              } as any
              backgroundDecorators.push(goldBar)
            } else if (currentSlideTheme.value === 'tech') {
              // Quầng sáng phát quang mờ neon mượt mà
              const techGlow1: PPTElement = {
                type: 'shape' as const,
                id: nanoid(10),
                left: -100,
                top: -100,
                width: 350,
                height: 350,
                viewBox: [350, 350] as [number, number],
                path: 'M 175 0 A 175 175 0 1 1 175 350 A 175 175 0 1 1 175 0 Z',
                fill: 'rgba(99, 102, 241, 0.12)',
                fixedRatio: true,
                rotate: 0
              } as any
              const techGlow2: PPTElement = {
                type: 'shape' as const,
                id: nanoid(10),
                left: 780,
                top: 280,
                width: 280,
                height: 280,
                viewBox: [280, 280] as [number, number],
                path: 'M 140 0 A 140 140 0 1 1 140 280 A 140 140 0 1 1 140 0 Z',
                fill: 'rgba(6, 182, 212, 0.08)',
                fixedRatio: true,
                rotate: 0
              } as any
              backgroundDecorators.push(techGlow1, techGlow2)
            } else if (currentSlideTheme.value === 'business') {
              // Dải chia ngang tối giản tinh xảo
              const bizDivider: PPTElement = {
                type: 'shape' as const,
                id: nanoid(10),
                left: 80,
                top: 360,
                width: 480,
                height: 3,
                viewBox: [480, 3] as [number, number],
                path: 'M 0 0 L 480 0 L 480 3 L 0 3 Z',
                fill: 'rgba(59, 130, 246, 0.4)',
                fixedRatio: false,
                rotate: 0
              } as any
              backgroundDecorators.push(bizDivider)
            } else if (currentSlideTheme.value === 'creative') {
              // Đèn rọi tròn mọc ngọc lục bảo phát sáng nhẹ
              const creativeBlob: PPTElement = {
                type: 'shape' as const,
                id: nanoid(10),
                left: 800,
                top: 40,
                width: 160,
                height: 160,
                viewBox: [160, 160] as [number, number],
                path: 'M 80 0 A 80 80 0 1 1 80 160 A 80 80 0 1 1 80 0 Z',
                fill: 'rgba(251, 191, 36, 0.09)',
                fixedRatio: true,
                rotate: 0
              } as any
              backgroundDecorators.push(creativeBlob)
            }
            }

            const newElements: PPTElement[] = []
            for (const el of templateSlide.elements) {
              let processedEl: PPTElement | null = null
              if (el.type === 'image' && (el.imageType || aiImageGenerator)) {
                processedEl = getNewImgElement(el as any, aiImageGenerator, data.title, data.text)
              }
              else if (el.type === 'shape' && checkTextType(el, 'image' as any)) {
                processedEl = getNewImgElement(el as any, aiImageGenerator, data.title, data.text)
              }
              else if (el.type !== 'text' && el.type !== 'shape') processedEl = el
              else {
                if (checkTextType(el, 'title') && data.title && !titleUsed) {
                  titleUsed = true
                  const baseTitleEl = { ...el }
                  // Nhích tiêu đề sang phải nếu là Quân sự để nhường chỗ cho goldBar
                  if (currentSlideTheme.value === 'military') {
                    baseTitleEl.left = Math.max(baseTitleEl.left, 92)
                  }
                  processedEl = getNewTextElement({ el: baseTitleEl as any, text: data.title, maxLine: 2 })
                  // Ép độ tương phản cao cho chữ trên nền tối
                  if (processedEl && processedEl.type === 'text') {
                    const highlightColor = currentSlideTheme.value === 'military' ? '#fcd34d' : '#ffffff'
                    processedEl.content = processedEl.content.replace(/color:\s*[^;"]+/g, `color: ${highlightColor}`)
                  }
                }
                else if (checkTextType(el, 'content') && data.text && !textUsed) {
                  textUsed = true
                  const baseContentEl = { ...el }
                  if (currentSlideTheme.value === 'military') {
                    baseContentEl.left = Math.max(baseContentEl.left, 92)
                  }
                  processedEl = getNewTextElement({ el: baseContentEl as any, text: data.text, maxLine: 4 })
                  if (processedEl && processedEl.type === 'text') {
                    processedEl.content = processedEl.content.replace(/color:\s*[^;"]+/g, 'color: #cbd5e1')
                  }
                }
                else if (checkTextType(el, 'itemTitle') && !usedTitleItemIds.has(el.id)) {
                  const index = sortedTitleItemIds.indexOf(el.id)
                  const itemData = normalizedItems[index]
                  if (itemData) {
                    usedTitleItemIds.add(el.id)
                    const displayTitle = itemData.title || (index + 1).toString()
                    processedEl = getNewTextElement({ el: el as any, text: displayTitle, maxLine: 1 })
                    if (processedEl && processedEl.type === 'text') {
                      processedEl.content = processedEl.content.replace(/color:\s*[^;"]+/g, 'color: #ffffff')
                    }
                  }
                }
                else if (checkTextType(el, 'item') && !usedTextItemIds.has(el.id)) {
                  const index = sortedTextItemIds.indexOf(el.id)
                  const itemData = normalizedItems[index]
                  if (itemData) {
                    usedTextItemIds.add(el.id)
                    processedEl = getNewTextElement({ el: el as any, text: formatItemTextWithIcon(itemData.text), maxLine: 3 })
                    if (processedEl && processedEl.type === 'text') {
                      processedEl.content = processedEl.content.replace(/color:\s*[^;"]+/g, 'color: #cbd5e1')
                    }
                  }
                }
                else if (checkTextType(el, 'partNumber')) {
                  processedEl = getNewTextElement({ el: el as any, text: partNum, maxLine: 1, digitPadding: true })
                  if (processedEl && processedEl.type === 'text') {
                    const accentColor = currentSlideTheme.value === 'military' ? '#f59e0b'
                                      : currentSlideTheme.value === 'tech' ? '#818cf8'
                                      : currentSlideTheme.value === 'creative' ? '#f472b6'
                                      : '#60a5fa'
                    processedEl.content = processedEl.content.replace(/color:\s*[^;"]+/g, `color: ${accentColor}`)
                  }
                }
              }

              const isContentPlaceholder = ['title', 'content', 'item', 'itemTitle', 'partNumber'].some(t => checkTextType(el, t as any))
              if ((isContentPlaceholder || isLikelyPlaceholder(el)) && !processedEl) continue
              newElements.push(processedEl || el)
            }
            
            // Xếp các quầng sáng/đường kẻ trang trí ra phía sau cùng của elements (z-index thấp hơn văn bản)
            newSlide = { 
              ...templateSlide, 
              id: nanoid(10), 
              background: backdropBg,
              elements: [...backgroundDecorators, ...newElements] 
            }
          }
          else if ((item.type === 'content' || item.type === 'intro') && (item.type === 'intro' ? (introTemplates.length > 0 || contentTemplates.length > 0) : contentTemplates.length > 0)) {
            const activeTemplates = (item.type === 'intro' && introTemplates.length > 0) ? introTemplates : contentTemplates

            const items = data.items || []
            const text = data.text || ''
            const title = data.title || ''

            // ⚡ FIX: isLongContent chỉ true khi KHÔNG có items
            // Trước đây: dựa vào số câu trong text → luôn true với văn bản VN dài → chặn template 3 cột
            const sentenceCount = text ? text.split(/[.!?]+/).filter((s: string) => s.trim().length > 0).length : 0
            const isLongContent = items.length === 0 && sentenceCount >= 3

            // ⚡ CHUẨN HÓA DỮ LIỆU TRƯỚC KHI CHỌN TEMPLATE
            const rawItems = items || []
            const autoExtractTitleNS = (text: string): string => {
              const clean = text.replace(/^[-*+•\d.]+\s*/, '').trim()
              const colonMatch = clean.match(/^(.{5,30}?)[\uff1a:]\s*/)
              if (colonMatch) return colonMatch[1].trim()
              const words = clean.split(/\s+/)
              return words.slice(0, Math.min(5, words.length)).join(' ')
            }
            const normalizedItems = Array.isArray(rawItems) ? rawItems.map((_item: any) => {
              if (typeof _item === 'string') {
                return { title: autoExtractTitleNS(_item), text: _item }
              }
              if (!_item.title && _item.text) {
                return { ..._item, title: autoExtractTitleNS(_item.text) }
              }
              return _item
            }) : []

            let contentTemplate: Slide | null = null
            // ƯU TIÊN 1: Nếu có danh sách nhiều mục (>= 2) -> Luôn tìm template có nhiều ô item
            if (items.length >= 2) {
              const _contentTemplates = getUseableTemplates(activeTemplates, items.length, 'item', normalizedItems)
              contentTemplate = _contentTemplates[Math.floor(Math.random() * _contentTemplates.length)]
            }
            // ƯU TIÊN 2: Nếu là nội dung dài (không chia mục) -> Tìm template có ô content rộng
            else if (isLongContent && title) {
              const longContentTemplates = activeTemplates.filter(slide => {
                const hasTitle = slide.elements.some(el => checkTextType(el, 'title'))
                const hasContent = slide.elements.some(el => checkTextType(el, 'content'))
                return hasTitle && hasContent
              })
              contentTemplate = longContentTemplates.length > 0
                ? longContentTemplates[Math.floor(Math.random() * longContentTemplates.length)]
                : activeTemplates[Math.floor(Math.random() * activeTemplates.length)]
            }
            // ƯU TIÊN 3: Fallback cho nội dung ngắn hoặc 1 mục
            else {
              const _contentTemplates = getUseableTemplates(activeTemplates, items.length || 1, 'item', normalizedItems)
              contentTemplate = _contentTemplates[Math.floor(Math.random() * _contentTemplates.length)]
            }

            if (!contentTemplate) {
              api.remoteLog('[HOOK] ❌ No content template found!', 'error')
              continue
            }


            if (normalizedItems.length >= 5) {
              // ⚡ DYNAMIC MULTI-COLUMN/ROW GRID LAYOUT ENGINE (N = 5..8 items)
              const N = Math.min(normalizedItems.length, 8)
              
              // 1. Phân tách và giữ các phần tử trang trí/background tĩnh từ slide mẫu
              const preservedElements: PPTElement[] = []
              let titleUsed = false
              
              for (const el of contentTemplate.elements) {
                const isPlaceholder = ['item', 'itemTitle', 'itemNumber', 'content'].some(t => checkTextType(el, t as any))
                if (isPlaceholder || isLikelyPlaceholder(el)) {
                  continue
                }
                
                if (checkTextType(el, 'title') && title && !titleUsed) {
                  titleUsed = true
                  preservedElements.push(getNewTextElement({ el: el as any, text: title, maxLine: 3 }) as any)
                } else {
                  preservedElements.push(el)
                }
              }
              
              // 2. Quyết định các thông số màu sắc dựa trên currentSlideTheme.value
              const isDark = currentSlideTheme.value === 'tech'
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
              
              const cols = Math.ceil(N / 2)
              const cardHeight = 135
              const gapY = 15
              const W = (availableWidth - (cols - 1) * gap) / cols
              
              const newCardElements: PPTElement[] = []
              
              for (let i = 0; i < N; i++) {
                const row = Math.floor(i / cols)
                const col = i % cols
                
                // Căn giữa hàng 2 nếu số lượng mục không chia hết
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
                  pathFormula: 'roundRect' as const,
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
                
                const itemData = normalizedItems[i]
                const itemText = typeof itemData === 'string' ? itemData : (itemData.text || '')
                const itemTitle = typeof itemData === 'string' ? '' : (itemData.title || '')
                
                const textInfo = splitBulletText(itemText)
                const displayTitle = itemTitle || textInfo.title
                const displayDesc = itemTitle ? itemText : textInfo.desc
                
                const iconMeta = getSmartVectorIcon(itemText)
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
                
                const descLen = displayDesc ? displayDesc.length : 0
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
                
                let htmlContent = `<p style="margin: 0 0 4px 0; line-height: 1.3;"><span style="font-size: ${titleSize}; font-weight: bold; color: ${titleHtmlColor}; font-family: Inter, system-ui, sans-serif;">${displayTitle}</span></p>`
                if (displayDesc) {
                  htmlContent += `<p style="margin: 0; line-height: ${descLineHeight};"><span style="font-size: ${descSize}; color: ${descHtmlColor}; font-family: Inter, system-ui, sans-serif;">${displayDesc}</span></p>`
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
                
                newCardElements.push(shapeEl as any, iconShapeEl as any, textEl as any)
              }
              
              newSlide = { ...contentTemplate, id: nanoid(10), elements: [...preservedElements, ...newCardElements] }
            } else {
              // ⚡ Cấu trúc slide thông thường (N <= 4)
              const sortedTitleItemIds = contentTemplate.elements.filter(el => checkTextType(el, 'itemTitle')).sort((a, b) => (a.top * 1000 + a.left) - (b.top * 1000 + b.left)).map(el => el.id)
              const sortedTextItemIds = contentTemplate.elements.filter(el => checkTextType(el, 'item')).sort((a, b) => (a.top * 1000 + a.left) - (b.top * 1000 + b.left)).map(el => el.id)
              const sortedNumberItemIds = contentTemplate.elements.filter(el => checkTextType(el, 'itemNumber')).sort((a, b) => (a.top * 1000 + a.left) - (b.top * 1000 + b.left)).map(el => el.id)

              const longestTitle = normalizedItems.length > 0 ? normalizedItems.reduce((l: any, c: any) => (c.title?.length || 0) > (l.title?.length || 0) ? c : l, { title: '' }).title : ''
              const longestText = normalizedItems.length > 0 ? normalizedItems.reduce((l: any, c: any) => (c.text?.length || 0) > (l.text?.length || 0) ? c : l, { text: '' }).text : ''

              const usedContentIds = new Set<string>()
              const usedItemIds = new Set<string>()
              const usedTitleItemIds = new Set<string>()

              let titleUsed = false
              let textUsed = false

              const newElements: PPTElement[] = []

              for (const el of contentTemplate.elements) {
                let processedEl: PPTElement | null = null

                // Xử lý Ảnh
                if (el.type === 'image' && (el.imageType || aiImageGenerator)) {
                  processedEl = getNewImgElement(el as any, aiImageGenerator, title, isLongContent ? text : longestText)
                }
                else if (el.type === 'shape' && checkTextType(el, 'image' as any)) {
                  processedEl = getNewImgElement(el as any, aiImageGenerator, title, isLongContent ? text : longestText)
                }
                else if (el.type !== 'text' && el.type !== 'shape') {
                  processedEl = el
                }
                else {
                  const currentContent = el.type === 'text' ? (el.content || '') : (el.text?.content || '')

                  // Tiêu đề
                  if (checkTextType(el, 'title') && title && !titleUsed) {
                    if (isFixedCategory(currentContent)) processedEl = el
                    else {
                      titleUsed = true
                      // ⚡ FIX: Tiêu đề cho phép 3 dòng để rõ ràng
                      processedEl = getNewTextElement({ el: el as any, text: title, maxLine: 3 })
                    }
                  }
                  // Nội dung dài
                  else if (isLongContent && checkTextType(el, 'content') && text && !textUsed && !usedContentIds.has(el.id)) {
                    textUsed = true
                    usedContentIds.add(el.id)
                    processedEl = getNewTextElement({ el: el as any, text, maxLine: 12 })
                  }
                  // Nội dung ngắn (1 item)
                  else if (!isLongContent && normalizedItems.length === 1 && checkTextType(el, 'content') && normalizedItems[0].text && !textUsed && !usedContentIds.has(el.id)) {
                    textUsed = true
                    usedContentIds.add(el.id)
                    processedEl = getNewTextElement({ el: el as any, text: normalizedItems[0].text, maxLine: 6 })
                  }
                  // Danh sách nhiều items
                  else if (!isLongContent && normalizedItems.length > 1) {
                    if (checkTextType(el, 'itemTitle') && !usedTitleItemIds.has(el.id)) {
                      const index = sortedTitleItemIds.indexOf(el.id)
                      if (normalizedItems[index]?.title) {
                        usedTitleItemIds.add(el.id)
                        processedEl = getNewTextElement({ el: el as any, text: normalizedItems[index].title, longestText: longestTitle, maxLine: 1 })
                      }
                    }
                    else if (checkTextType(el, 'item') && !usedItemIds.has(el.id)) {
                      const index = sortedTextItemIds.indexOf(el.id)
                      if (normalizedItems[index]?.text) {
                        usedItemIds.add(el.id)
                        processedEl = getNewTextElement({ el: el as any, text: formatItemTextWithIcon(normalizedItems[index].text), longestText, maxLine: 4 })
                      }
                    }
                    else if (checkTextType(el, 'itemNumber')) {
                      const index = sortedNumberItemIds.indexOf(el.id)
                      if (normalizedItems[index]) {
                        processedEl = getNewTextElement({ el: el as any, text: (index + ((item as any).offset || 0) + 1).toString(), maxLine: 1, digitPadding: true })
                      }
                    }
                  }
                }

                // Dọn dẹp placeholder
                const isContentPlaceholder = ['title', 'content', 'item', 'itemTitle', 'itemNumber'].some(t => checkTextType(el, t as any))
                if ((isContentPlaceholder || isLikelyPlaceholder(el)) && !processedEl) continue

                newElements.push(processedEl || el)
              }
              newSlide = { ...contentTemplate, id: nanoid(10), elements: newElements }
            }
          }
          else if (item.type === 'end' && endTemplates.length > 0) {
            const endTemplate = endTemplates[Math.floor(Math.random() * endTemplates.length)]
            const elements = endTemplate.elements.map(el => {
              if (el.type === 'image' && (el.imageType || aiImageGenerator)) return getNewImgElement(el as any, aiImageGenerator, slidePrompt)
              return el
            })
            newSlide = { ...endTemplate, id: nanoid(10), elements }
          }

          // FALLBACK: Nếu không có template nào khớp, tạo slide cơ bản với title + content
          if (!newSlide) {
            api.remoteLog(`[HOOK] ⚠️ Không tìm thấy template cho slide type="${item.type}", sử dụng slide bất kỳ từ template làm base`, 'warn')

            const baseTemplate = templateSlides.length > 0
              ? templateSlides[Math.floor(Math.random() * templateSlides.length)]
              : null

            const title = data.title || slidePrompt || 'Slide'
            const text = data.text || (Array.isArray(data.items)
              ? data.items.map((i: any) => {
                  const itemText = typeof i === 'string' ? i : (i.text || i.title || '')
                  return formatItemTextWithIcon(itemText)
                }).join('\n')
              : '')

            if (baseTemplate) {
              let titleFilled = false
              let contentFilled = false

              const elements = baseTemplate.elements.map(el => {
                // 1. Xử lý ảnh (Giữ nguyên logic cũ nhưng có kiểm tra dán nhãn)
                if (el.type === 'image') return getNewImgElement(el, aiImageGenerator, data.title || slidePrompt, data.text)
                if (el.type === 'shape' && checkTextType(el, 'image' as any)) return getNewImgElement(el as any, aiImageGenerator, data.title || slidePrompt, data.text)

                if (el.type !== 'text' && el.type !== 'shape') return el

                // 2. Xử lý Title: Chỉ đổ vào ô đầu tiên tìm thấy mang nhãn 'title'
                if (checkTextType(el, 'title')) {
                  if (title && !titleFilled) {
                    titleFilled = true
                    return getNewTextElement({ el: el as any, text: title, maxLine: 2 })
                  }
                  // Ẩn các ô Title thừa hoặc ô Title trống
                  return { ...el, opacity: 0, width: 0, height: 0 }
                }

                // 3. Xử lý Content: Chỉ đổ vào ô đầu tiên tìm thấy mang nhãn 'content'
                if (checkTextType(el, 'content')) {
                  if (text && !contentFilled) {
                    contentFilled = true
                    return getNewTextElement({ el, text: text, maxLine: 10 })
                  }
                  // Ẩn các ô Content thừa để tránh lộn xộn
                  return { ...el, opacity: 0, width: 0, height: 0 }
                }

                // 4. Với các thành phần khác (placeholder phụ): Ẩn đi nếu không dùng đến
                const isOtherPlaceholder = ['subtitle', 'subTitle', 'item', 'itemTitle', 'itemNumber'].some(t => checkTextType(el, t as any))
                if (isOtherPlaceholder || isLikelyPlaceholder(el)) {
                  return { ...el, opacity: 0, width: 0, height: 0 }
                }
                return el
              })
              newSlide = { ...baseTemplate, id: nanoid(10), elements }
            }
            else {
              newSlide = {
                id: nanoid(10),
                elements: [],
                background: { type: 'solid', color: '#ffffff' }
              }
            }
          }

          // REAL-TIME: Render slide này vào buffer để add theo batch (tối ưu performance)
          if (newSlide) {
            postProcessSlide(newSlide)
            const offset = (item as any).offset || 0
            if (i === 0 && offset === 0 && overwrite && isFirstRenderOfSession.value) {
              api.remoteLog('[HOOK-REALTIME] 🧹 Thực hiện xóa slides cũ để ghi đè nội dung mới.', 'info')
              slidesStore.setSlides([newSlide])
              slidesStore.updateSlideIndex(0)
              isFirstRenderOfSession.value = false
            }
            else {
              slidesStore.addSlide(newSlide)
            }

            // Cập nhật slide index để người dùng theo dõi tiến độ
            const lastIndex = Math.max(0, slidesStore.slides.length - 1)
            slidesStore.updateSlideIndex(lastIndex)

            // Tối ưu hóa render: Nghỉ lâu hơn một chút (300ms) sau mỗi 5 slide để trình duyệt dọn dẹp bộ nhớ
            if (i % 5 === 0) {
              await new Promise(resolve => setTimeout(resolve, 300))
            }
            else {
              await nextTick()
            }
          }
        }
        catch (slideErr: any) {
          api.remoteLog(`[HOOK] ❌ Lỗi tại slide ${i + 1}: ${slideErr.message}`, 'error')
          message.error(`Lỗi tại slide ${i + 1}: ${slideErr.message}`)
        }
      }

      api.remoteLog(`[HOOK] ✅ Hoàn tất xử lý ${AISlides.length} slides AI.`, 'info')
    }
    catch (e: any) {
      api.remoteLog(`CRITICAL AIPPT ERROR: ${e}`, 'error')
      message.error('Lỗi khi xử lý cấu trúc Slide: ' + (e.message || 'Lỗi không xác định'))
    }
  }

  return {
    presetImgPool,
    AIPPT,
    getMdContent,
    resetAIPPTSession,
  }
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
  // 10. Award / Result / Achievement (Thành tựu / Cúp)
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
