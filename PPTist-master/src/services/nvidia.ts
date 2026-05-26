import i18n from '@/i18n'
import { getNvidiaAPIKey } from '@/utils/storage'

/**
 * Stream content generation using NVIDIA NIM API
 */
export const streamGenerateContent = async (model: string, messages: any[]) => {
  const apiKey = getNvidiaAPIKey()
  if (!apiKey || apiKey.trim() === '') {
    return { state: -1, message: 'NVIDIA API Key chưa được thiết lập trong Cài đặt.' }
  }

  try {
    const cleanModel = model.replace('nvidia/', '')
    const payload: any = { model: cleanModel, messages, stream: true }

    // Sử dụng Vite proxy (không cần full URL) để tránh CORS issues
    const url = `/api/tools/nvidia`
    // eslint-disable-next-line no-console
    console.log(`%c[NVIDIA] Calling: ${url}`, 'color:#888')

    // Tạo AbortController để timeout sau 120s
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 120000)

    const response = await window.fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    })
    clearTimeout(timeoutId)

    // eslint-disable-next-line no-console
    console.log(`%c[NVIDIA] Response Status: ${response.status}`, response.ok ? 'color:#00cc66' : 'color:#ff4444')

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      const msg = errorData.message || `Lỗi hệ thống (${response.status})`
      // eslint-disable-next-line no-console
      console.error('[NVIDIA] Request failed:', msg)
      return { state: -1, message: msg }
    }

    const body = response.body
    if (!body) {
      // eslint-disable-next-line no-console
      console.error('[NVIDIA] Response body is null')
      return { state: -1, message: 'Phản hồi từ Server trống' }
    }

    const reader = body.getReader()
    const decoder = new TextDecoder()
    
    const stream = new ReadableStream({
      async start(controller) {
        let buffer = ''
        try {
          while (true) {
            const { done, value } = await reader.read()
            if (done) break

            buffer += decoder.decode(value, { stream: true })
            const lines = buffer.split('\n')
            buffer = lines.pop() || '' // Keep last partial line

            for (const line of lines) {
              const trimmed = line.trim()
              if (!trimmed || trimmed === 'data: [DONE]') continue
              if (trimmed.startsWith('data: ')) {
                try {
                  const data = JSON.parse(trimmed.slice(6))
                  const content = data.choices?.[0]?.delta?.content || data.choices?.[0]?.text || data.content || ''
                  if (content) {
                    controller.enqueue(new TextEncoder().encode(content))
                  }
                }
                catch (e) { /* skip invalid JSON */ }
              }
            }
          }
          controller.close()
        }
        catch (e) {
          controller.error(e)
        }
      }
    })

    return new Response(stream)
  }
  catch (error: any) {
    console.error('[NVIDIA Service] Network Error:', error) // eslint-disable-line no-console
    return { state: -1, message: i18n.global.t('toast.openRouterNetworkError') }
  }
}

export default {
  AIPPT_Outline(content: string, language: string, model: string, customPrompt?: string): Promise<any> {
    const prompt = customPrompt || `You are a professional presentation outline generator. Topic: ${content}. Language: ${language}. Use Markdown. H1 for title, H2 for chapters, bullet points for slides (12-15 slides total). IMPORTANT: The first chapter MUST be "Ý định bài giảng" with sub-sections Mục I, Mục II, Mục III, Mục IV, Mục V, Mục VI, and Mục VII.`
    return streamGenerateContent(model, [{ role: 'user', content: prompt }])
  },

  AIPPT(content: string, language: string, model: string): Promise<any> {
    const prompt = `You are an AI presentation content generator. 
Based on the following Markdown outline, generate the content for each slide in a structured JSON format.

Outline:
${content}

Language: ${language}

Rules:
1. Output each slide as a VALID JSON object.
2. Put ALL slide content inside a "data" object.
3. FLEXIBLE MARKDOWN MAPPING:
   - # Title -> Create 1 'cover' slide.
   - ## Chapter (e.g. "Phần một", "Mục I") -> Create 1 'transition' slide.
   - ## Numbered Title (e.g. "I. ...", "1. ...", "VII. ...") -> Create 1 'content' slide.
   - If a ## section has NO bullet points, use the paragraphs below it as slide content.
   - For long paragraphs, break them into 3-4 concise bullet points for the slide.
4. JSON Schemas:
   - cover: {"type": "cover", "data": {"title": "...", "text": "..."}}
   - transition: {"type": "transition", "data": {"title": "...", "text": "..."}}
   - content: {"type": "content", "data": {"title": "...", "items": [{"title": "...", "text": "..."}, ...]}}
   - end: {"type": "end", "data": {"title": "CẢM ƠN", "text": "..."}}

5. Sequence:
   - Generate 1 'cover' slide.
   - Generate 7 'content' slides for "Ý định bài giảng" (Mục I through Mục VII).
   - For each remaining chapter: 1 'transition' + 1-2 'content' slides.
   - Generate 1 'end' slide.

6. IMPORTANT EXECUTION RULES:
- ALWAYS prioritize any "PHASE" or "INSTRUCTION" provided at the very beginning of the Outline.
- Language: ${language.toUpperCase()}.
- DO NOT use markdown code blocks. Just raw JSON.

CONTENT QUALITY RULES (CRITICAL):
- Avoid sparse or empty slides! If the outline text is short, you MUST EXPAND and EXPLAIN it.
- Each 'content' slide MUST have at least 3-4 items (bullet points).
- For each item, provide a clear 'title' (3-5 words) and a detailed 'text' explanation (at least 20-30 words).
- Make the presentation look professional and informative.

Start generating now:`
    return streamGenerateContent(model, [{ role: 'user', content: prompt }])
  },

  AI_Writing(content: string, command: string, model: string): Promise<any> {
    const prompt = `Command: ${command}\nContent: ${content}\nOutput ONLY the result text.`
    return streamGenerateContent(model, [{ role: 'user', content: prompt }])
  },
}
