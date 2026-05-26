/**
 * Subagent 1: DocumentParserAgent
 * VAI TRÒ: Đọc và chuẩn hóa văn bản thô từ file Word/PDF
 * CONTEXT: Chỉ thấy raw text, không biết về slide structure
 * SKILL: slide-divider (giai đoạn 1 - phân tích cấu trúc)
 */

import { sanitizeContent, saveAgentLog } from '@/agent/tools/agentTools'
import { hookPreParse } from '@/agent/hooks/agentHooks'
import type { ParsedDocument } from '@/types/agent'

export class DocumentParserAgent {
  private agentName = 'DocumentParserAgent'

  /**
   * Nhận văn bản thô, trả về tài liệu đã chuẩn hóa
   */
  async run(rawText: string): Promise<ParsedDocument> {
    saveAgentLog(`${this.agentName}:start`, { inputLength: rawText.length })

    // 1. Pre-parse hook: sanitize và kiểm tra độ dài
    const cleanedText = hookPreParse(rawText)

    // 2. Phân tích cấu trúc tài liệu (không dùng AI, dùng regex)
    const structure = this.analyzeStructure(cleanedText)

    // 3. Ước tính số slide dự kiến
    const estimatedSlides = this.estimateSlideCount(cleanedText)

    saveAgentLog(`${this.agentName}:done`, {
      structureType: structure.type,
      estimatedSlides
    })

    return {
      cleanedText,
      structureType: structure.type,
      hasHeaders: structure.hasHeaders,
      hasBullets: structure.hasBullets,
      estimatedSlides,
      wordCount: cleanedText.split(/\s+/).length
    }
  }

  /**
   * Phân tích xem tài liệu có cấu trúc rõ ràng không
   */
  private analyzeStructure(text: string): {
    type: 'structured' | 'unstructured' | 'markdown'
    hasHeaders: boolean
    hasBullets: boolean
  } {
    const hasMarkdownHeaders = /^#{1,3}\s+.+/m.test(text)
    const hasRomanNumerals = /^(?:I{1,3}V?|V?I{0,3}|IX|IV)\.\s+/m.test(text)
    const hasNumberedHeaders = /^\d+\.\s+[A-ZÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚĂĐĨŨƠƯẠ]/m.test(text)
    const hasBullets = /^[-*•]\s+/m.test(text)

    const hasHeaders = hasMarkdownHeaders || hasRomanNumerals || hasNumberedHeaders

    let type: 'structured' | 'unstructured' | 'markdown' = 'unstructured'
    if (hasMarkdownHeaders) type = 'markdown'
    else if (hasHeaders) type = 'structured'

    return { type, hasHeaders, hasBullets }
  }

  /**
   * Ước tính số slide dựa trên cấu trúc và độ dài văn bản
   */
  private estimateSlideCount(text: string): number {
    const headerCount = (text.match(/^#{1,3}\s+|^\d+\.\s+|^[IVXLC]+\.\s+/gm) || []).length
    if (headerCount > 1) return headerCount

    // Fallback: ước tính theo độ dài (~300 từ/slide)
    const wordCount = text.split(/\s+/).length
    return Math.min(Math.ceil(wordCount / 300), 20)
  }
}
