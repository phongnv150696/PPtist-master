/**
 * Subagent 2: SlideStructureAgent (OPTIMIZED v3)
 * VAI TRÒ: Gửi văn bản cho AI để chia thành cấu trúc slide Markdown phân cấp logic
 */

import api from '@/services'
import { saveAgentLog } from '@/agent/tools/agentTools'
import { hookPostDivide } from '@/agent/hooks/agentHooks'
import type { ParsedDocument, SlideDraft } from '@/types/agent'

const SLIDE_DIVIDER_PROMPT = `BẠN LÀ CHUYÊN GIA BIÊN TẬP SLIDE CHUYÊN NGHIỆP.
NHIỆM VỤ: Trích xuất và chia văn bản thành cấu trúc Markdown phân cấp LOGIC:
# [Tiêu đề toàn bài] - Duy nhất 1 dòng đầu tiên làm trang bìa.
## [Tên phần/chương lớn] - Dành cho các mục tiêu đề lớn nhất (ví dụ: PHẦN I, PHẦN II).
### [Tiêu đề slide chi tiết] - Dành cho từng slide nội dung chi tiết. Mỗi ### là 1 slide.
#### [Tiêu đề phụ hoặc nhóm ý] - Hiển thị bên trong slide nội dung.

QUY TẮC PHÂN CẤP (QUAN TRỌNG):
1. TIÊU ĐỀ BÀI (#): Lấy tiêu đề chính của tài liệu.
2. CHƯƠNG MỤC (##): Các mục lớn (I, II, III hoặc CHƯƠNG 1, 2...) PHẢI dùng ##.
3. TIÊU ĐỀ SLIDE (###): Các ý chi tiết cần tách thành slide riêng PHẢI dùng ###.
4. NỘI DUNG (-): Các ý nhỏ trong slide dùng gạch đầu dòng.
5. CHỈ TRẢ VỀ MARKDOWN: Không giải thích, không viết văn dẫn nhập.
6. ĐẦY ĐỦ: Không bỏ sót thông tin từ văn bản gốc.

⚡ QUY TẮC MẬT ĐỘ NỘI DUNG (BẮT BUỘC TUÂN THỦ):
7. MỖI SLIDE PHẢI CÓ TỐI THIỂU 3 Ý: Mỗi slide (###) phải có ÍT NHẤT 3 điểm gạch đầu dòng (-) hoặc 1 đoạn văn từ 2 câu trở lên. KHÔNG được tạo slide chỉ có tiêu đề mà không có nội dung.
8. KHÔNG TẠO SLIDE TIÊU ĐỀ RỖNG: Nếu một chủ đề chỉ có 1-2 ý, hãy GỘP vào slide liền kề có chủ đề gần nhất thay vì tạo slide riêng.
9. PHÂN BỐ ĐỀU: Đảm bảo mỗi slide có lượng nội dung tương đương nhau (không có slide quá ít và slide quá nhiều). Nếu 1 chủ đề có quá ít nội dung, bổ sung thêm 2-3 ý phân tích liên quan từ văn bản gốc.
10. GỘP MỤC NHỎ: Nếu có các mục ## hoặc ### chỉ có 1 ý con, hãy gộp chúng vào slide trước/sau có nội dung liên quan.

⚡ QUY TẮC ĐA DẠNG BỐ CỤC (QUAN TRỌNG - NÂNG CẤP):
11. Bất cứ khi nào tạo slide chi tiết (###), hãy phân tích nội dung bên dưới và TỰ ĐỘNG THÊM nhãn bố cục phù hợp nhất vào ngay sau tiêu đề dưới dạng "### Tiêu đề Slide [layout: TÊN_LAYOUT]".
Các nhãn bố cục được hỗ trợ:
- "[layout: comparison]" : Sử dụng khi slide so sánh, đối chiếu, có 2 ý kiến đối lập (ưu/nhược điểm, trước/sau, thuận lợi/khó khăn, kế hoạch vs thực tế).
- "[layout: timeline]" : Sử dụng khi slide mô tả các giai đoạn phát triển, lịch sử, lộ trình kế hoạch theo năm/tháng, hoặc quy trình từng bước có thứ tự.
- "[layout: data-highlight]" : Sử dụng khi slide có các chỉ số tài chính quan trọng, số liệu thống kê lớn, % tăng trưởng cao, hoặc một trích dẫn lớn ấn tượng.
- "[layout: content]" : Sử dụng mặc định cho các slide trình bày nội dung gạch đầu dòng thông thường.

Ví dụ tiêu đề hợp lệ:
- "### So sánh các giải pháp [layout: comparison]"
- "### Lộ trình phát triển 2026 [layout: timeline]"
- "### Tăng trưởng doanh thu đạt 150% [layout: data-highlight]"

VĂN BẢN CẦN CHIA:`;

const CHUNK_SIZE = 2000;
const CHUNK_OVERLAP = 100;
const MAX_CONCURRENT = 5;
const STREAM_TIMEOUT = 60000;

export class SlideStructureAgent {
  private agentName = 'SlideStructureAgent';
  private language: string;
  private model: string;
  private useFallbackMode = false;

  constructor(options: { language: string; model: string }) {
    this.language = options.language;
    this.model = options.model;
  }

  async run(doc: ParsedDocument): Promise<SlideDraft[]> {
    saveAgentLog(`${this.agentName}:start`, {
      structureType: doc.structureType,
      wordCount: doc.wordCount,
      textLength: doc.cleanedText.length
    });

    this.useFallbackMode = false;

    if (doc.structureType === 'markdown' || doc.hasHeaders) {
      const preParsed = this.tryPreParseMarkdown(doc.cleanedText);
      if (preParsed.length >= 2) {
        saveAgentLog(`${this.agentName}:pre-parsed-hit`, { slideCount: preParsed.length });
        return preParsed;
      }
    }

    const text = doc.cleanedText;
    if (text.length <= CHUNK_SIZE) {
      const slides = await this.callAIWithFallback(text);
      return hookPostDivide(slides);
    }

    const chunks = this.splitIntoChunks(text);
    const allSlides = await this.processChunksWithFallback(chunks);
    const merged = this.mergeSlides(allSlides);
    return hookPostDivide(merged);
  }

  private async callAIWithFallback(text: string): Promise<SlideDraft[]> {
    try {
      return await this.callAIWithStream(text);
    } catch (err: any) {
      this.useFallbackMode = true;
      const fallbackSlides = this.tryPreParseMarkdown(text);
      if (fallbackSlides.length >= 1) return fallbackSlides;
      return this.fallbackByParagraph(text);
    }
  }

  private fallbackByParagraph(text: string): SlideDraft[] {
    const slides: SlideDraft[] = [];
    const paragraphs = text.split(/\n{2,}/).filter(p => p.trim().length > 10);

    if (paragraphs.length >= 2) {
      paragraphs.forEach((para, i) => {
        const lines = para.trim().split('\n');
        const firstLine = lines[0].trim();
        slides.push({
          title: firstLine.replace(/^[#\-\*\d\.\s]+/, '').trim() || `Phần ${i + 1}`,
          subtitle: '',
          content: lines.slice(1).join('\n').trim() || firstLine
        });
      });
      return slides;
    }
    return [{ title: 'Nội dung', subtitle: '', content: text }];
  }

  private async processChunksWithFallback(chunks: string[]): Promise<SlideDraft[][]> {
    const results: SlideDraft[][] = [];
    for (let i = 0; i < chunks.length; i += MAX_CONCURRENT) {
      const batch = chunks.slice(i, i + MAX_CONCURRENT);
      const batchResults = await Promise.all(
        batch.map(async (chunk) => {
          if (this.useFallbackMode) return this.tryPreParseMarkdown(chunk);
          try {
            return await this.callAIWithStream(chunk);
          } catch {
            this.useFallbackMode = true;
            return this.tryPreParseMarkdown(chunk);
          }
        })
      );
      results.push(...batchResults);
    }
    return results;
  }

  private tryPreParseMarkdown(text: string): SlideDraft[] {
    const slides: SlideDraft[] = [];
    const lines = text.split('\n');
    let currentTitle = '', currentSubtitle = '', currentContent: string[] = [], inSlide = false;

    const flush = () => {
      if (currentTitle.trim()) {
        slides.push({
          title: currentTitle.trim(),
          subtitle: currentSubtitle.trim(),
          content: currentContent.join('\n').trim()
        });
      }
    };

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      const sectionMatch = trimmed.match(/^(?:[-*+>]|\d+\.)?\s*#{1,2}\s+(.*)/);
      const slideMatch = trimmed.match(/^(?:[-*+>]|\d+\.)?\s*###\s+(.*)/);
      const subMatch = trimmed.match(/^(?:[-*+>]|\d+\.)?\s*####\s+(.*)/);

      if (sectionMatch || slideMatch) {
        flush();
        currentTitle = (sectionMatch || slideMatch)![1].trim();
        currentSubtitle = '';
        currentContent = [];
        inSlide = true;
      } else if (subMatch && inSlide) {
        currentSubtitle = subMatch[1].trim();
      } else if (inSlide) {
        currentContent.push(line);
      }
    }
    flush();
    return slides;
  }

  private splitIntoChunks(text: string): string[] {
    const chunks: string[] = [];
    for (let i = 0; i < text.length; i += CHUNK_SIZE - CHUNK_OVERLAP) {
      chunks.push(text.slice(i, i + CHUNK_SIZE));
    }
    return chunks;
  }

  private async callAIWithStream(text: string): Promise<SlideDraft[]> {
    const fullPrompt = `${SLIDE_DIVIDER_PROMPT}\n\n${text}`;
    const stream = await api.AIPPT_Outline({
      content: text,
      language: this.language,
      model: this.model,
      prompt: fullPrompt
    });

    if (!stream || !stream.body) throw new Error('API không phản hồi');
    const reader = stream.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let result = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      result += decoder.decode(value, { stream: true });
    }

    const cleanedResult = this.getMdContent(result);
    return this.parseMarkdownToSlides(cleanedResult);
  }

  private getMdContent(content: string): string {
    const regex = /```markdown\s*([\s\S]*?)```/g;
    const matches = [...content.matchAll(regex)];
    if (matches.length > 0) return matches.map(m => m[1].trim()).join('\n\n');
    return content.replace(/```markdown/gi, '').replace(/```/g, '').trim();
  }

  private parseMarkdownToSlides(markdown: string): SlideDraft[] {
    const slides: SlideDraft[] = [];
    const lines = markdown.split('\n');
    let currentTitle = '', currentSubtitle = '', currentContentLines: string[] = [], inSlide = false;

    const flush = () => {
      if (inSlide && currentTitle.trim()) {
        slides.push({
          title: currentTitle.trim(),
          subtitle: currentSubtitle.trim(),
          content: currentContentLines.join('\n').trim()
        });
      }
    };

    for (const line of lines) {
      const trimmed = line.trim();
      const sectionMatch = trimmed.match(/^(?:[-*+>]|\d+\.)?\s*#{1,2}\s+(.*)/);
      const slideMatch = trimmed.match(/^(?:[-*+>]|\d+\.)?\s*###\s+(.*)/);
      const subMatch = trimmed.match(/^(?:[-*+>]|\d+\.)?\s*####\s+(.*)/);

      if (sectionMatch || slideMatch) {
        flush();
        currentTitle = (sectionMatch || slideMatch)![1].trim();
        currentSubtitle = '';
        currentContentLines = [];
        inSlide = true;
      } else if (subMatch && inSlide) {
        currentSubtitle = subMatch[1].trim();
      } else if (inSlide) {
        currentContentLines.push(line);
      }
    }
    flush();
    return slides;
  }

  private mergeSlides(chunkResults: SlideDraft[][]): SlideDraft[] {
    const merged: SlideDraft[] = [];
    const seen = new Set();
    for (const chunk of chunkResults) {
      for (const slide of chunk) {
        const hash = (slide.title + slide.content).toLowerCase().replace(/\s+/g, '');
        if (!seen.has(hash)) {
          seen.add(hash);
          merged.push(slide);
        }
      }
    }
    return merged;
  }
}
