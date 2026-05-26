/**
 * Agent Tools — Các công cụ hành động của hệ thống Agent
 * Đây là lớp "công cụ" (Tools) trong kiến trúc Agentic
 * Tools = các hàm xác định, có thể gọi được, không phụ thuộc LLM
 */

import type { SlideDraft } from '@/types/agent'

// ─────────────────────────────────────────────
// TOOL: validateMarkdown
// Kiểm tra slide có đúng định dạng Markdown không
// ─────────────────────────────────────────────
export function validateMarkdown(slides: SlideDraft[]): {
  valid: boolean
  errors: string[]
} {
  const errors: string[] = []

  slides.forEach((slide, i) => {
    if (!slide.title || slide.title.trim().length === 0) {
      errors.push(`Slide ${i + 1}: Thiếu tiêu đề`)
    }
    if (slide.title && slide.title.split(' ').length > 15) {
      errors.push(`Slide ${i + 1}: Tiêu đề quá dài (${slide.title.split(' ').length} từ)`)
    }
    if (!slide.content || slide.content.trim().length === 0) {
      errors.push(`Slide ${i + 1}: Nội dung trống`)
    }
    const bulletCount = (slide.content.match(/^- /gm) || []).length
    if (bulletCount > 6) {
      errors.push(`Slide ${i + 1}: Quá nhiều bullet points (${bulletCount}/6)`)
    }
  })

  return { valid: errors.length === 0, errors }
}

// ─────────────────────────────────────────────
// TOOL: countSlides
// Đếm số lượng slide và phân loại
// ─────────────────────────────────────────────
export function countSlides(slides: SlideDraft[]): {
  total: number
  withContent: number
  empty: number
  warning: boolean
} {
  const withContent = slides.filter(s => s.content && s.content.trim().length > 0).length
  const empty = slides.length - withContent
  return {
    total: slides.length,
    withContent,
    empty,
    warning: slides.length > 20
  }
}

// ─────────────────────────────────────────────
// TOOL: extractLayoutHint
// Đọc layout hint từ tiêu đề slide ([layout: TYPE])
// ─────────────────────────────────────────────
export function extractLayoutHint(title: string): {
  cleanTitle: string
  layoutHint: string
} {
  const match = title.match(/\[layout:\s*(\w[\w-]*)\]/)
  if (match) {
    return {
      cleanTitle: title.replace(match[0], '').trim(),
      layoutHint: match[1]
    }
  }
  return { cleanTitle: title, layoutHint: 'content' }
}

// ─────────────────────────────────────────────
// TOOL: mapLayoutToSlideType
// Map layout hint → AIPPTSlide type
// Dựa trên SKILL: layout-selector
// ─────────────────────────────────────────────
export function mapLayoutToSlideType(
  layoutHint: string,
  index: number,
  total: number
): 'cover' | 'content' | 'end' | 'transition' {
  if (index === 0) return 'cover'
  if (index === total - 1) return 'end'
  if (layoutHint === 'transition') return 'transition'
  return 'content'
}

// ─────────────────────────────────────────────
// TOOL: saveAgentLog
// Ghi log hoạt động của agent vào localStorage
// ─────────────────────────────────────────────
export function saveAgentLog(event: string, data?: any) {
  try {
    const logs = JSON.parse(localStorage.getItem('pptist_agent_logs') || '[]')
    logs.push({ timestamp: new Date().toISOString(), event, data })
    // Giữ tối đa 50 logs
    if (logs.length > 50) logs.splice(0, logs.length - 50)
    localStorage.setItem('pptist_agent_logs', JSON.stringify(logs))
  }
  catch { 
    /* ignore */ 
  }
}

// ─────────────────────────────────────────────
// TOOL: sanitizeContent
// Làm sạch văn bản thô trước khi gửi AI
// ─────────────────────────────────────────────
export function sanitizeContent(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/[^\x20-\x7E\xA0-\u1EF9\n\r\t]/g, '')
    .trim()
}

// ─────────────────────────────────────────────
// TOOL: parseBulletsFromContent
// Chuyển nội dung text thành mảng bullet items
// ─────────────────────────────────────────────
export function parseBulletsFromContent(content: string): string[] {
  return content
    .split('\n')
    .filter(l => l.trim().startsWith('-'))
    .map(l => l.replace(/^-+\s*/, '').trim())
    .filter(l => l.length > 0)
}
