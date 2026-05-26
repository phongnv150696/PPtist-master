/**
 * Subagent 3: ContentRefinementAgent
 * VAI TRÒ: Làm đẹp nội dung từng slide (không gọi AI, chỉ dùng rules)
 * CONTEXT: Thấy từng SlideDraft từ SlideStructureAgent
 * SKILL: content-designer + layout-selector
 */

import { extractLayoutHint, mapLayoutToSlideType, saveAgentLog } from '@/agent/tools/agentTools'
import type { SlideDraft, RefinedSlide } from '@/types/agent'

// Ngưỡng tối thiểu ký tự để coi slide là có nội dung đủ
const MIN_CONTENT_THRESHOLD = 60

// Bảng từ khóa → gợi ý bullet tự động (không gọi AI)
const CONTENT_KEYWORD_MAP: [RegExp, string[]][] = [
  [/mục tiêu|goal|objective|target/i, [
    'Xác định mục tiêu cụ thể, đo lường được và có thời hạn rõ ràng',
    'Phân công nhiệm vụ và trách nhiệm cho từng bộ phận liên quan',
    'Theo dõi, đánh giá tiến độ và điều chỉnh kịp thời'
  ]],
  [/giải pháp|solution|approach|phương pháp|biện pháp/i, [
    'Phân tích và so sánh các phương án giải quyết khả thi',
    'Lựa chọn giải pháp tối ưu phù hợp với nguồn lực và điều kiện thực tế',
    'Xây dựng lộ trình triển khai chi tiết với các bước cụ thể'
  ]],
  [/kết quả|result|outcome|thành tựu|đạt được/i, [
    'Tổng hợp kết quả đạt được so với chỉ tiêu kế hoạch ban đầu',
    'Phân tích nguyên nhân thành công và những bài học kinh nghiệm',
    'Xác định hướng phát triển và cải tiến cho giai đoạn tiếp theo'
  ]],
  [/thực trạng|hiện trạng|situation|status|bối cảnh/i, [
    'Đánh giá tổng quan thực trạng dựa trên số liệu và dữ liệu thực tế',
    'Nhận diện điểm mạnh cần phát huy và điểm yếu cần khắc phục',
    'So sánh với chuẩn mực và xu hướng phát triển chung của ngành'
  ]],
  [/kế hoạch|plan|roadmap|lộ trình|chiến lược/i, [
    'Xây dựng kế hoạch hành động với mốc thời gian và chỉ số đo lường cụ thể',
    'Phân bổ nguồn lực hợp lý cho từng giai đoạn thực hiện',
    'Xác định các rủi ro tiềm ẩn và phương án ứng phó dự phòng'
  ]],
  [/an ninh|quốc phòng|security|defense|bảo vệ|phòng thủ/i, [
    'Tăng cường năng lực và hiệu quả công tác bảo đảm an ninh trật tự',
    'Phối hợp chặt chẽ giữa các lực lượng và phát huy sức mạnh tổng hợp',
    'Nâng cao cảnh giác và xử lý kịp thời các tình huống phát sinh'
  ]],
  [/công nghệ|technology|digital|số hóa|chuyển đổi số/i, [
    'Ứng dụng công nghệ tiên tiến để nâng cao hiệu quả và chất lượng công việc',
    'Đào tạo và phát triển nguồn nhân lực đáp ứng yêu cầu chuyển đổi số',
    'Đảm bảo an toàn, bảo mật thông tin trong quá trình số hóa'
  ]],
  [/kinh tế|economy|tài chính|finance|ngân sách/i, [
    'Thúc đẩy tăng trưởng kinh tế bền vững gắn với nâng cao chất lượng cuộc sống',
    'Nâng cao năng lực cạnh tranh và huy động các nguồn lực phát triển',
    'Quản lý hiệu quả nguồn lực tài chính và kiểm soát chi phí hợp lý'
  ]],
  [/giáo dục|education|đào tạo|training|dạy học/i, [
    'Nâng cao chất lượng dạy và học theo hướng tiếp cận năng lực người học',
    'Cải tiến chương trình và phương pháp đào tạo phù hợp yêu cầu thực tiễn',
    'Xây dựng môi trường học tập tích cực, sáng tạo và hiệu quả'
  ]],
  [/y tế|sức khỏe|health|medical|bệnh|điều trị/i, [
    'Nâng cao chất lượng dịch vụ y tế và chăm sóc sức khỏe nhân dân',
    'Tăng cường phòng ngừa và kiểm soát dịch bệnh hiệu quả',
    'Phát triển nguồn nhân lực y tế đủ số lượng và chất lượng'
  ]],
]

const DEFAULT_CONTENT_BULLETS = [
  'Phân tích toàn diện các khía cạnh và yếu tố liên quan đến nội dung',
  'Đánh giá khách quan dựa trên số liệu và căn cứ thực tiễn',
  'Đề xuất các hướng giải quyết phù hợp và khả thi trong điều kiện hiện tại'
]

function generateContentFromTitle(title: string): { bullets: string[], items: { title: string; text: string }[] } {
  const lowerTitle = title.toLowerCase()
  for (const [pattern, bullets] of CONTENT_KEYWORD_MAP) {
    if (pattern.test(lowerTitle)) {
      return {
        bullets,
        items: bullets.map(b => ({ title: '', text: b }))
      }
    }
  }
  return {
    bullets: DEFAULT_CONTENT_BULLETS,
    items: DEFAULT_CONTENT_BULLETS.map(b => ({ title: '', text: b }))
  }
}

export class ContentRefinementAgent {
  private agentName = 'ContentRefinementAgent'

  /**
   * Refine toàn bộ danh sách slide
   */
  run(slides: SlideDraft[]): RefinedSlide[] {
    saveAgentLog(`${this.agentName}:start`, { count: slides.length })

    const refined = slides.map((slide, index) => {
      return this.refineSlide(slide, index, slides.length)
    })

    // ⚡ BƯỚC LỌC CUỐI: Loại bỏ các slide Transition hoàn toàn không có nội dung
    // sau khi đã refine (có thể items vẫn rỗng và content cũng rỗng)
    const filteredRefined = refined.filter((slide, idx) => {
      const isEmptyTransition = slide.type === 'transition' &&
        (slide.data.items?.length || 0) === 0 &&
        (slide.data.text || '').trim().length < 20
      
      if (isEmptyTransition) {
        saveAgentLog(`${this.agentName}:skipped-empty-transition`, {
          index: idx,
          title: slide.title
        })
      }
      return !isEmptyTransition
    })

    saveAgentLog(`${this.agentName}:done`, { count: filteredRefined.length, skipped: refined.length - filteredRefined.length })
    return filteredRefined
  }

  /**
   * Refine từng slide:
   * 1. Đọc layout hint từ tiêu đề
   * 2. Map sang slide type kỹ thuật
   * 3. Parse bullets từ content
   * 4. ⚡ Bổ sung nội dung nếu slide quá cạn (< MIN_CONTENT_THRESHOLD ký tự)
   */
  private refineSlide(slide: SlideDraft, index: number, total: number): RefinedSlide {
    if (!slide) {
      return {
        title: 'Lỗi', subtitle: '', content: '', layoutHint: 'text',
        type: 'content', data: { title: 'Lỗi', subtitle: '', text: '', items: [] }
      }
    }

    // 1. Đọc layout hint (nếu có từ content-designer skill)
    const { cleanTitle, layoutHint } = extractLayoutHint(slide.title || '')

    // 2. Map layout → slide type
    const slideType = mapLayoutToSlideType(layoutHint, index, total)

    // 3. Parse bullets - hỗ trợ nhiều định dạng hơn
    const content = slide.content || ''
    
    // Tách content thành các dòng và parse bullets với nhiều định dạng
    const contentLines = content.split('\n')
    const items: string[] = []
    
    for (const line of contentLines) {
      const trimmed = line.trim()
      if (!trimmed) continue
      
      // Hỗ trợ: -, *, 1., 2., a., A., bullet unicode
      const bulletMatch = trimmed.match(/^([\-\*\•\▪\▸]|\d+\.|[A-Za-z]\))\s*(.+)$/)
      if (bulletMatch) {
        // Có bullet: lấy phần nội dung sau bullet
        items.push(bulletMatch[2].trim())
      }
      else if (!trimmed.startsWith('#') && !trimmed.startsWith('##') && trimmed.length > 2) {
        // Không có bullet nhưng là text thuần (không phải markdown heading)
        // Chỉ thêm nếu chưa có items (ưu tiên bullet trước)
        if (items.length === 0 || trimmed.length < 100) {
          items.push(trimmed)
        }
      }
    }
    
    // Lọc bỏ items quá ngắn hoặc trùng lặp
    let uniqueItems = items.filter((item, index, self) => 
      item.length > 3 && self.indexOf(item) === index
    )

    // 4. Lấy text thuần (không phải bullet) làm subtitle nếu có
    const textLines = content
      .split('\n')
      .filter(l => {
        const trimmed = l.trim()
        return trimmed.length > 0 && !trimmed.startsWith('-') && !trimmed.startsWith('*') && !trimmed.match(/^[\d\.]/)
      })
      .map(l => l.trim())

    let finalText = textLines.join(' ')

    // ⚡ BƯỚC 5: Kiểm tra mật độ nội dung — BỔ SUNG NẾU THIẾU
    const totalContentLength = finalText.length + uniqueItems.join('').length
    const isContentSlide = slideType === 'content' || slideType === 'intro'

    if (isContentSlide && totalContentLength < MIN_CONTENT_THRESHOLD && uniqueItems.length < 2) {
      const { bullets, items: generatedItems } = generateContentFromTitle(cleanTitle)
      
      saveAgentLog(`${this.agentName}:enrich-sparse`, {
        title: cleanTitle,
        originalLength: totalContentLength,
        addedBullets: bullets.length
      })

      // Bổ sung vào items và text
      if (uniqueItems.length === 0) {
        uniqueItems = bullets
        finalText = finalText || bullets[0]
      } else {
        // Chỉ bổ sung nếu vẫn còn thiếu
        const needed = 2 - uniqueItems.length
        uniqueItems = [...uniqueItems, ...bullets.slice(0, needed)]
      }
    }

    return {
      // Metadata cho UI
      title: cleanTitle,
      subtitle: slide.subtitle || '',
      content: content,
      layoutHint,
      // Dữ liệu cho renderer
      type: slideType,
      data: {
        title: cleanTitle,
        subtitle: slide.subtitle || '',
        text: finalText,
        items: uniqueItems
      }
    }
  }
}
