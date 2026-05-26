/**
 * Subagent 4: QualityReviewAgent
 * VAI TRÒ: Kiểm soát chất lượng toàn bộ danh sách slide trước khi show cho user
 * CONTEXT: Thấy toàn bộ bản nháp sau ContentRefinementAgent
 * SKILL: quality-reviewer
 */

import { validateMarkdown, countSlides, saveAgentLog } from '@/agent/tools/agentTools'
import type { SlideDraft, QualityReport } from '@/types/agent'
import { hasDifferentNumberedPrefix } from '@/utils/markdownToSlides'

export class QualityReviewAgent {
  private agentName = 'QualityReviewAgent'

  /**
   * Kiểm tra chất lượng, trả về báo cáo và danh sách slide sạch
   */
  run(slides: SlideDraft[]): QualityReport {
    saveAgentLog(`${this.agentName}:start`, { count: slides.length })

    const errors: QualityReport['errors'] = []
    const suggestions: string[] = []

    // 1. Validate Markdown format
    const { errors: mdErrors } = validateMarkdown(slides)
    mdErrors.forEach(e => {
      errors.push({ slideIndex: -1, issue: e, severity: 'warning' })
    })

    // 2. Kiểm tra tổng số slide
    const stats = countSlides(slides)
    if (stats.warning) {
      errors.push({
        slideIndex: -1,
        issue: `${stats.total} slide (>20). Nên gộp bớt để bài thuyết trình không quá dài.`,
        severity: 'warning'
      })
      suggestions.push('Cân nhắc gộp các slide có nội dung liên quan để giảm xuống dưới 20 slide.')
    }

    // 3. Kiểm tra slide đầu/cuối
    if (slides.length > 0 && slides[0] && slides[slides.length - 1]) {
      const first = slides[0]
      const last = slides[slides.length - 1]

      const firstTitle = (first.title || '').toLowerCase()
      const lastTitle = (last.title || '').toLowerCase()

      if (firstTitle.includes('kết luận') || firstTitle.includes('tóm tắt')) {
        suggestions.push('Slide đầu tiên trông như slide kết luận. Hãy kiểm tra lại thứ tự.')
      }
      if (!lastTitle.includes('kết') && !lastTitle.includes('cảm ơn') && slides.length > 3) {
        suggestions.push('Cân nhắc thêm slide "Kết luận" hoặc "Cảm ơn" ở cuối.')
      }
    }

    // 4. Loại bỏ slide trùng lặp (giống hệt slide trước đó)
    const uniqueSlides: SlideDraft[] = []
    slides.forEach((s, i) => {
      if (!s) return
      
      const prev = slides[i - 1]
      const isDuplicate = i > 0 && prev &&
        (s.title || '').trim() === (prev.title || '').trim() && 
        (s.subtitle || '').trim() === (prev.subtitle || '').trim() &&
        (s.content || '').trim() === (prev.content || '').trim()
      
      if (isDuplicate) {
        errors.push({ slideIndex: i, issue: 'Slide trùng lặp (đã tự động loại bỏ)', severity: 'warning' })
      }
      else {
        uniqueSlides.push(s)
      }
    })

    // 5. Loại bỏ slide hoàn toàn trống
    const afterEmptyFilter = uniqueSlides.filter(s => {
      const isEmpty = !s.title?.trim() && !s.subtitle?.trim() && !s.content?.trim()
      if (isEmpty) {
        errors.push({ slideIndex: uniqueSlides.indexOf(s), issue: 'Slide trống (đã tự động loại bỏ)', severity: 'error' })
      }
      return !isEmpty
    })

    // 5b. ⚡ Loại bỏ slide Transition "vỏ rỗng": có title nhưng không có nội dung thực chất
    // Đây là các slide kiểu "III. ĐỐI TƯỢNG", "V. THỜI GIAN" không có nội dung bên dưới
    const cleanedSlides: SlideDraft[] = []
    afterEmptyFilter.forEach((s, idx) => {
      const contentLength = (s.content || '').trim().length
      const itemCount = Array.isArray((s as any).items) ? (s as any).items.length : 0
      
      // Slide transition với nội dung rỗng hoặc quá ít (< 20 ký tự, không có items)
      const isEmptyTransition = (s as any).type === 'transition' && contentLength < 20 && itemCount < 2
      
      if (isEmptyTransition) {
        errors.push({
          slideIndex: idx,
          issue: `Slide chuyển tiếp trống "${s.title}" (đã tự động loại bỏ và gộp vào slide kế tiếp)`,
          severity: 'warning'
        })
        saveAgentLog(`${this.agentName}:removed-empty-transition`, { title: s.title })
        
        // Gộp title vào subtitle của slide kế tiếp (nếu tồn tại và chưa có subtitle)
        const nextSlide = afterEmptyFilter[idx + 1]
        if (nextSlide && !nextSlide.subtitle) {
          nextSlide.subtitle = s.title
        }
        return // Bỏ qua slide này
      }

      cleanedSlides.push(s)
    })

    // 5c. ⚡ GỘP SLIDE SPARSE LIÊN TIẾP (Consecutive Sparse Merge)
    // Phát hiện các chuỗi slide content liên tiếp có nội dung quá ít và gộp lại
    const SPARSE_THRESHOLD = 100 // ký tự
    const MAX_SPARSE_MERGE = 3   // tối đa gộp 3 slide thành 1
    const afterSparsemerge: SlideDraft[] = []
    let sparseBuffer: SlideDraft[] = []

    const flushSparseBuffer = () => {
      if (sparseBuffer.length === 0) return
      if (sparseBuffer.length === 1) {
        afterSparsemerge.push(sparseBuffer[0])
      } else {
        // Gộp các slide sparse thành 1
        const mergedTitle = sparseBuffer[0].title
        const mergedItems: any[] = []
        let mergedContent = ''

        sparseBuffer.forEach(sp => {
          // Mỗi slide sparse trở thành một nhóm items trong slide gộp
          const spItems = Array.isArray((sp as any).items) ? (sp as any).items : []
          if (spItems.length > 0) {
            mergedItems.push(...spItems)
          } else if (sp.content) {
            const contentItems = sp.content.split('\n')
              .filter(l => l.trim().length > 3)
              .map(l => l.replace(/^[-*+•]\s*/, '').trim())
              .filter(Boolean)
            mergedItems.push(...contentItems)
          }
          if (mergedContent) mergedContent += '\n'
          mergedContent += sp.content || ''
        })

        saveAgentLog(`${this.agentName}:merged-sparse`, {
          count: sparseBuffer.length,
          title: mergedTitle,
          totalItems: mergedItems.length
        })

        afterSparsemerge.push({
          ...sparseBuffer[0],
          title: mergedTitle,
          content: mergedContent.trim(),
          items: mergedItems.filter(Boolean).slice(0, 10) as any
        })
      }
      sparseBuffer = []
    }

    for (const slide of cleanedSlides) {
      const contentLen = (slide.content || '').trim().length
      const itemCount = Array.isArray((slide as any).items) ? (slide as any).items.length : 0
      const isContent = slide.type === 'content' || !slide.type
      const isSparse = isContent && contentLen < SPARSE_THRESHOLD && itemCount < 2

      if (isSparse && sparseBuffer.length < MAX_SPARSE_MERGE) {
        if (sparseBuffer.length > 0 && hasDifferentNumberedPrefix(sparseBuffer[0].title, slide.title)) {
          flushSparseBuffer()
        }
        sparseBuffer.push(slide)
      } else {
        flushSparseBuffer()
        if (isSparse) {
          sparseBuffer.push(slide) // Bắt đầu buffer mới
        } else {
          afterSparsemerge.push(slide)
        }
      }
    }
    flushSparseBuffer()

    const passed = errors.filter((e: any) => e.severity === 'error').length === 0
    saveAgentLog(`${this.agentName}:done`, {
      passed,
      errorCount: errors.length,
      removedTransitions: afterEmptyFilter.length - cleanedSlides.length,
      mergedSparse: cleanedSlides.length - afterSparsemerge.length
    })

    return {
      passed,
      totalSlides: afterSparsemerge.length,
      errors,
      suggestions,
      cleanedSlides: afterSparsemerge
    }
  }
}
