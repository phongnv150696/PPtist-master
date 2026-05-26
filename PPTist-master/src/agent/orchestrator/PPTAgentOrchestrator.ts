/**
 * PPTAgentOrchestrator — Não điều phối toàn bộ Agent Workflow
 * 
 * Triết lý: Perceive → Reason → Act → Observe → Repeat
 * 
 * Orchestrator này điều phối 4 subagent theo thứ tự:
 *   1. DocumentParserAgent   (Perceive)
 *   2. SlideStructureAgent   (Reason + Act via AI)
 *   3. ContentRefinementAgent (Act - deterministic)
 *   4. QualityReviewAgent    (Observe)
 *
 * Sau đó trả kết quả về cho Vue component để user xác nhận (Repeat nếu cần).
 */

import { ref } from 'vue'
import { DocumentParserAgent } from '@/agent/subagents/DocumentParserAgent'
import { SlideStructureAgent } from '@/agent/subagents/SlideStructureAgent'
import { ContentRefinementAgent } from '@/agent/subagents/ContentRefinementAgent'
import { QualityReviewAgent } from '@/agent/subagents/QualityReviewAgent'
import { hookOnSlideEdit } from '@/agent/hooks/agentHooks'
import { saveAgentLog } from '@/agent/tools/agentTools'
import type {
  AgentState,
  OrchestratorOptions,
  SlideDraft
} from '@/types/agent'

export function usePPTAgentOrchestrator() {
  // ─── Reactive State ──────────────────────────
  const state = ref<AgentState>({
    phase: 'idle',
    progress: 0,
    message: '',
    slides: [],
    report: null,
    error: null
  })

  // ─── Core Workflow ────────────────────────────
  /**
   * Chạy toàn bộ pipeline Agent
   * Perceive → Reason → Act → Observe
   */
  async function run(options: OrchestratorOptions): Promise<SlideDraft[]> {
    const { language, model, rawText } = options
    saveAgentLog('orchestrator:run:start')

    try {
      // ── PHASE 1: Perceive (Parse Document) ──────
      setState({ phase: 'parsing', progress: 10, message: 'Đang phân tích tài liệu...' })
      const parserAgent = new DocumentParserAgent()
      const parsedDoc = await parserAgent.run(rawText)
      saveAgentLog('orchestrator:parsed', { structureType: parsedDoc.structureType })

      // ── PHASE 2: Reason + Act (Divide into Slides via AI) ──
      const textLength = parsedDoc.cleanedText.length
      const isLongText = textLength > 4000
      const progressMsg = isLongText 
        ? `AI đang chia tài liệu dài (${Math.ceil(textLength / 1000)}k ký tự) thành các slide nhỏ... (xử lý song song để nhanh hơn)`
        : 'AI đang chia tài liệu thành các slide...'
      setState({ phase: 'structuring', progress: 35, message: progressMsg })
      const structureAgent = new SlideStructureAgent({ language, model })
      const rawSlides = await structureAgent.run(parsedDoc)
      saveAgentLog('orchestrator:structured', { slideCount: rawSlides.length })

      // ── PHASE 3: Act (Refine Content) ───────────
      setState({ phase: 'refining', progress: 70, message: 'Đang tối ưu hóa nội dung từng slide...' })
      const refinementAgent = new ContentRefinementAgent()
      
      // SAFETY: Lọc sạch undefined/null trước khi refine
      const rawSlidesSafe = (rawSlides || []).filter((s): s is SlideDraft => {
        if (!s || typeof s !== 'object') return false
        // Kiểm tra content tồn tại (có thể là '')
        return 'content' in s
      })
      
      if (rawSlidesSafe.length === 0) {
        saveAgentLog('orchestrator:no-valid-slides', { rawLength: (rawSlides || []).length })
        throw new Error('Không tìm thấy slide hợp lệ từ AI. Vui lòng kiểm tra lại nội dung đầu vào.')
      }
      
      const refinedSlides = refinementAgent.run(rawSlidesSafe)
      
      // Convert RefinedSlide[] → SlideDraft[] cho UI (giữ title/subtitle/content để user sửa)
      const uiSlides: SlideDraft[] = refinedSlides
        .filter((s): s is NonNullable<typeof s> => !!s && typeof s === 'object' && 'title' in s)
        .map(s => ({
          title: s.title || '',
          subtitle: s.subtitle || '',
          content: s.content || ''
        }))

      // ── PHASE 4: Observe (Quality Review) ───────
      setState({ phase: 'reviewing', progress: 90, message: 'Đang kiểm tra chất lượng...' })
      const reviewAgent = new QualityReviewAgent()
      const report = reviewAgent.run(uiSlides)

      // ── Done ──────────────────────────────────
      setState({
        phase: 'done',
        progress: 100,
        message: `Hoàn thành! ${report.cleanedSlides.length} slide sẵn sàng.`,
        slides: report.cleanedSlides,
        report
      })

      saveAgentLog('orchestrator:run:done', {
        finalSlides: report.cleanedSlides.length,
        passed: report.passed
      })

      return report.cleanedSlides

    }
    catch (err: any) {
      setState({ phase: 'error', error: err.message, progress: 0, message: 'Đã xảy ra lỗi' })
      saveAgentLog('orchestrator:run:error', { error: err.message })
      throw err
    }
  }

  /**
   * Hook khi user sửa slide card (auto-save)
   */
  function onSlideEdited(slides: SlideDraft[]) {
    state.value.slides = slides
    hookOnSlideEdit(slides)
  }

  /**
   * Reset về trạng thái ban đầu
   */
  function reset() {
    state.value = {
      phase: 'idle',
      progress: 0,
      message: '',
      slides: [],
      report: null,
      error: null
    }
  }

  // ─── Helpers ────────────────────────────────
  function setState(patch: Partial<AgentState>) {
    Object.assign(state.value, patch)
  }

  return {
    state, // Reactive state để bind vào UI
    run, // Chạy toàn bộ pipeline
    onSlideEdited,
    reset
  }
}
