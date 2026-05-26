/**
 * useAILayout — AI Layout Switcher
 * Phân tích nội dung slide và áp dụng bố cục mới (không gọi API, chỉ dùng rules)
 *
 * Canvas: viewportSize=1000, viewportRatio=0.5625 → height ≈ 562
 */

import type { PPTElement, PPTTextElement, PPTShapeElement } from '@/types/slides'
import type { Slide } from '@/types/slides'

// ─── Loại bố cục ─────────────────────────────────
export type LayoutType = 'split' | 'grid3' | 'grid4' | 'quote' | 'timeline' | 'hero' | 'classic'

export interface LayoutOption {
  type: LayoutType
  label: string
  description: string
  icon: string
  /** Điều kiện phù hợp (0–100) — AI scoring */
  score: number
  /** Số element text cần thiết tối thiểu */
  minElements: number
}

// ─── Viewport constants ───────────────────────────
const VP_W = 1000
const VP_H = 562
const PAD = 40  // padding ngoài

// ─── Layout definitions (tọa độ chuẩn hóa theo viewport 1000×562) ───
type ElementGeom = { left: number; top: number; width: number; height: number }

/**
 * Gán vị trí cho các element dựa theo textType
 * Trả về map: textType → geometry
 */
export type LayoutMap = Partial<Record<string, ElementGeom[]>>

export const LAYOUT_DEFINITIONS: Record<LayoutType, {
  label: string
  description: string
  icon: string
  getLayout: (textElements: TextElementInfo[]) => LayoutMap
}> = {
  classic: {
    label: 'Cổ điển',
    description: 'Tiêu đề trên, nội dung bên dưới chiếm toàn bộ chiều rộng',
    icon: 'classic',
    getLayout: (els) => {
      const titleEls = els.filter(e => e.textType === 'title')
      const contentEls = els.filter(e => e.textType !== 'title')
      const map: LayoutMap = {}
      titleEls.forEach((_, i) => {
        const key = `title_${i}`
        map[key] = [{ left: PAD, top: PAD, width: VP_W - PAD * 2, height: 80 }]
      })
      contentEls.forEach((_, i) => {
        const key = `content_${i}`
        const top = 140 + i * 0
        map[key] = [{ left: PAD, top: 130, width: VP_W - PAD * 2, height: VP_H - 130 - PAD }]
      })
      return map
    }
  },
  split: {
    label: '2 Cột',
    description: 'Tiêu đề chiếm hàng đầu, nội dung chia đôi 2 cột bên dưới',
    icon: 'split',
    getLayout: (els) => {
      const map: LayoutMap = {}
      const titleEls = els.filter(e => e.textType === 'title')
      const contentEls = els.filter(e => e.textType !== 'title')

      // Title spans full width
      titleEls.forEach((_, i) => {
        map[`title_${i}`] = [{ left: PAD, top: PAD, width: VP_W - PAD * 2, height: 75 }]
      })

      // Content split into 2 columns
      const colW = (VP_W - PAD * 2 - 30) / 2
      const contentTop = 130
      const contentH = VP_H - contentTop - PAD

      contentEls.forEach((_, i) => {
        const col = i % 2
        const left = PAD + col * (colW + 30)
        map[`content_${i}`] = [{ left, top: contentTop, width: colW, height: contentH }]
      })
      return map
    }
  },
  grid3: {
    label: 'Lưới 3 thẻ',
    description: 'Tiêu đề hàng đầu, nội dung hiển thị dạng 3 thẻ song song',
    icon: 'grid3',
    getLayout: (els) => {
      const map: LayoutMap = {}
      const titleEls = els.filter(e => e.textType === 'title')
      const contentEls = els.filter(e => e.textType !== 'title')

      titleEls.forEach((_, i) => {
        map[`title_${i}`] = [{ left: PAD, top: PAD, width: VP_W - PAD * 2, height: 70 }]
      })

      const cardW = (VP_W - PAD * 2 - 40) / 3
      const cardTop = 120
      const cardH = VP_H - cardTop - PAD

      contentEls.slice(0, 3).forEach((_, i) => {
        const left = PAD + i * (cardW + 20)
        map[`content_${i}`] = [{ left, top: cardTop, width: cardW, height: cardH }]
      })
      return map
    }
  },
  grid4: {
    label: 'Lưới 4 thẻ',
    description: 'Tiêu đề hàng đầu, nội dung dạng 4 thẻ 2×2',
    icon: 'grid4',
    getLayout: (els) => {
      const map: LayoutMap = {}
      const titleEls = els.filter(e => e.textType === 'title')
      const contentEls = els.filter(e => e.textType !== 'title')

      titleEls.forEach((_, i) => {
        map[`title_${i}`] = [{ left: PAD, top: PAD, width: VP_W - PAD * 2, height: 65 }]
      })

      const cardW = (VP_W - PAD * 2 - 20) / 2
      const cardH = (VP_H - 110 - PAD * 2 - 15) / 2
      const rows = [110, 110 + cardH + 15]
      const cols = [PAD, PAD + cardW + 20]

      contentEls.slice(0, 4).forEach((_, i) => {
        const row = Math.floor(i / 2)
        const col = i % 2
        map[`content_${i}`] = [{ left: cols[col], top: rows[row], width: cardW, height: cardH }]
      })
      return map
    }
  },
  quote: {
    label: 'Trích dẫn lớn',
    description: 'Văn bản trích dẫn lớn chiếm trung tâm, nguồn bên dưới',
    icon: 'quote',
    getLayout: (els) => {
      const map: LayoutMap = {}
      const nonTitle = els.filter(e => e.textType !== 'title')
      const title = els.filter(e => e.textType === 'title')

      // Title nếu có: nhỏ và ở đầu
      title.forEach((_, i) => {
        map[`title_${i}`] = [{ left: PAD, top: 20, width: VP_W - PAD * 2, height: 50 }]
      })

      const quoteTop = title.length ? 80 : 60
      nonTitle.forEach((el, i) => {
        if (i === 0) {
          // Main quote text: large, centered
          map[`content_${i}`] = [{ left: 80, top: quoteTop, width: VP_W - 160, height: 300 }]
        } else {
          // Source: smaller, below
          map[`content_${i}`] = [{ left: 80, top: quoteTop + 320, width: VP_W - 160, height: 60 }]
        }
      })
      return map
    }
  },
  timeline: {
    label: 'Lộ trình',
    description: 'Tiêu đề trên, các bước hiển thị tuần tự từ trái sang phải',
    icon: 'timeline',
    getLayout: (els) => {
      const map: LayoutMap = {}
      const titleEls = els.filter(e => e.textType === 'title')
      const contentEls = els.filter(e => e.textType !== 'title')

      titleEls.forEach((_, i) => {
        map[`title_${i}`] = [{ left: PAD, top: 20, width: VP_W - PAD * 2, height: 65 }]
      })

      const count = Math.min(contentEls.length, 4)
      if (count === 0) return map

      const stepW = (VP_W - PAD * 2 - (count - 1) * 20) / count
      const stepTop = 100
      const stepH = VP_H - stepTop - PAD

      contentEls.slice(0, count).forEach((_, i) => {
        const left = PAD + i * (stepW + 20)
        map[`content_${i}`] = [{ left, top: stepTop, width: stepW, height: stepH }]
      })
      return map
    }
  },
  hero: {
    label: 'Tiêu đề lớn',
    description: 'Tiêu đề chiếm giữa slide với font lớn, subtitle nhỏ bên dưới',
    icon: 'hero',
    getLayout: (els) => {
      const map: LayoutMap = {}
      const titleEls = els.filter(e => e.textType === 'title')
      const contentEls = els.filter(e => e.textType !== 'title')

      titleEls.forEach((_, i) => {
        const top = contentEls.length ? 130 : 180
        map[`title_${i}`] = [{ left: PAD, top, width: VP_W - PAD * 2, height: 140 }]
      })

      contentEls.forEach((_, i) => {
        map[`content_${i}`] = [{ left: PAD + 60, top: 290, width: VP_W - PAD * 2 - 120, height: 80 }]
      })
      return map
    }
  }
}

// ─── Text element info ───────────────────────────
export interface TextElementInfo {
  id: string
  textType: string | null
  contentLength: number
  text: string
}

export function extractTextElements(slide: Slide): TextElementInfo[] {
  const temp: { id: string; textType: string | null; contentLength: number; text: string; top: number }[] = []
  if (!slide || !slide.elements) return []
  
  for (const el of slide.elements) {
    if (!el) continue
    if (el.type === 'text') {
      const textEl = el as PPTTextElement
      const text = (textEl.content || '').replace(/<[^>]*>/g, '').trim()
      if (!text) continue
      temp.push({
        id: el.id,
        textType: textEl.textType || null,
        contentLength: text.length,
        text,
        top: el.top
      })
    } else if (el.type === 'shape') {
      const shapeEl = el as PPTShapeElement
      if (shapeEl && shapeEl.text) {
        const text = (shapeEl.text.content || '').replace(/<[^>]*>/g, '').trim()
        if (!text) continue
        temp.push({
          id: el.id,
          textType: shapeEl.text.type || null,
          contentLength: text.length,
          text,
          top: el.top
        })
      }
    }
  }

  // Nếu không có phần tử nào được định nghĩa sẵn textType là 'title' hoặc 'subTitle'
  const hasTitle = temp.some(item => item.textType === 'title' || item.textType === 'subTitle' || item.textType === 'subtitle')
  if (!hasTitle && temp.length > 0) {
    // Sắp xếp các phần tử theo tọa độ top tăng dần (từ trên xuống dưới)
    temp.sort((a, b) => a.top - b.top)
    // Gán phần tử cao nhất làm 'title', các phần tử khác làm 'content'
    temp.forEach((item, idx) => {
      item.textType = idx === 0 ? 'title' : 'content'
    })
  }

  return temp.map(item => ({
    id: item.id,
    textType: item.textType,
    contentLength: item.contentLength,
    text: item.text
  }))
}

/**
 * Phân tích slide và trả về danh sách layout phù hợp (sắp xếp theo độ phù hợp)
 */
export function analyzeSlideForLayouts(slide: Slide): LayoutOption[] {
  const els = extractTextElements(slide)
  const titleCount = els.filter(e => e.textType === 'title').length
  const contentCount = els.filter(e => e.textType !== 'title').length
  const totalText = els.reduce((sum, e) => sum + e.contentLength, 0)
  const avgContentLength = contentCount > 0 ? totalText / contentCount : 0
  const hasTimeKeywords = els.some(e => /\b(bước|giai đoạn|phase|step|stage|tháng|năm|q[1-4])\b/i.test(e.text))

  const score = (type: LayoutType): number => {
    switch (type) {
      case 'classic':
        return 60 // Luôn phù hợp ở mức trung bình
      case 'split':
        if (contentCount >= 2 && contentCount <= 4) return 90
        if (contentCount === 1) return 60
        return 40
      case 'grid3':
        if (contentCount === 3) return 95
        if (contentCount >= 3 && contentCount <= 4) return 80
        return 30
      case 'grid4':
        if (contentCount >= 4) return 92
        if (contentCount === 3) return 65
        return 25
      case 'quote':
        if (contentCount === 1 && avgContentLength > 80) return 90
        if (contentCount <= 2 && avgContentLength > 60) return 70
        return 20
      case 'timeline':
        if (hasTimeKeywords) return 95
        if (contentCount >= 3 && contentCount <= 5) return 75
        return 30
      case 'hero':
        if (contentCount <= 1 && titleCount >= 1) return 85
        if (contentCount === 0) return 90
        return 30
      default:
        return 50
    }
  }

  const layouts: LayoutOption[] = Object.entries(LAYOUT_DEFINITIONS).map(([type, def]) => ({
    type: type as LayoutType,
    label: def.label,
    description: def.description,
    icon: def.icon,
    score: score(type as LayoutType),
    minElements: 0
  }))

  return layouts.sort((a, b) => b.score - a.score)
}

/**
 * Áp dụng bố cục mới vào slide — trả về danh sách elements đã cập nhật geometry
 * (KHÔNG cập nhật store trực tiếp, caller sẽ commit)
 */
export function applyLayoutToSlide(slide: Slide, layoutType: LayoutType): PPTElement[] {
  const textEls = extractTextElements(slide)
  const def = LAYOUT_DEFINITIONS[layoutType]
  if (!def) return slide.elements

  // Gộp theo group: title trước, rồi content theo thứ tự xuất hiện
  const titles = textEls.filter(e => e.textType === 'title')
  const contents = textEls.filter(e => e.textType !== 'title')
  const ordered = [...titles, ...contents]

  // Build layout map bằng index-based key
  const layoutMap = def.getLayout(ordered)

  // Áp dụng geometry vào element
  return slide.elements.map(el => {
    const idx = ordered.findIndex(o => o.id === el.id)
    if (idx < 0) return el

    const prefix = ordered[idx].textType === 'title' ? 'title' : 'content'
    const titleIdx = titles.findIndex(t => t.id === el.id)
    const contentIdx = contents.findIndex(c => c.id === el.id)
    const key = prefix === 'title' ? `title_${titleIdx}` : `content_${contentIdx}`

    const geoms = layoutMap[key]
    if (!geoms || geoms.length === 0) return el

    const geom = geoms[0]
    return {
      ...el,
      left: geom.left,
      top: geom.top,
      width: geom.width,
      height: geom.height,
    } as PPTElement
  })
}
