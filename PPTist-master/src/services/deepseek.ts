import i18n from '@/i18n'
import { getDeepSeekAPIKey } from '@/utils/storage'

const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions'

interface DeepSeekMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

const streamGenerateContent = async (model: string, messages: DeepSeekMessage[]) => {
  const apiKey = getDeepSeekAPIKey()
  
  if (!apiKey || apiKey.trim() === '') {
    return { state: -1, message: 'Vui lòng cấu hình DeepSeek API Key' }
  }

  try {
    const response = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model.replace('deepseek/', ''),
        messages,
        stream: true,
      }),
    })

    if (!response.ok) {
      const error = await response.json()
      return { state: -1, message: error.error?.message || 'DeepSeek API Error' }
    }

    const reader = response.body?.getReader()
    const encoder = new TextEncoder()
    const decoder = new TextDecoder()
    const transformer = new ReadableStream({
      async start(controller) {
        if (!reader) return
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          
          const chunk = decoder.decode(value, { stream: true })
          const lines = chunk.split('\n')
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6)
              if (data === '[DONE]') continue
              try {
                const json = JSON.parse(data)
                const content = json.choices[0]?.delta?.content || ''
                if (content) {
                  // Gửi về dưới dạng Uint8Array để TextDecoder ở UI có thể đọc được
                  controller.enqueue(encoder.encode(content))
                }
              }
              catch (e) {}
            }
          }
        }
        controller.close()
      },
    })

    return new Response(transformer)
  }
  catch (error: any) {
    return { state: -1, message: 'Lỗi kết nối DeepSeek API' }
  }
}

export default {
  AIPPT_Outline(content: string, language: string, model: string, customPrompt?: string): Promise<any> {
    const prompt = customPrompt || `You are a professional presentation content architect. 
Your task is to RESTRUCTURE the provided document/topic into a CLEAN, HIERARCHICAL Markdown outline.

Topic/Document: ${content}
Language: ${language}

LOGICAL HIERARCHY RULES:
1. Use "# " (H1) for the main presentation title (Cover slide).
2. Use "## " (H2) for chapter titles (Section Transitions). The first H2 after the title MUST be "MỤC LỤC" (Table of Contents).
3. Use "### " (H3) for individual SLIDE TITLES.
4. Use bullet points (-) for detailed content inside each slide.

Rules:
1. NEVER output long paragraphs. Break information into concise bullet points.
2. Provide about 15-20 slides in total.
3. MANDATORY: Respond ONLY in ${language}.
4. IMPORTANT: The second chapter (after MỤC LỤC) MUST be "Ý định bài giảng" with seven detailed slides (H3): "Mục I", "Mục II", "Mục III", "Mục IV", "Mục V", "Mục VI", and "Mục VII".

Format example:
# Title of Presentation
## MỤC LỤC
## Ý định bài giảng
### Mục I
- Detail 1 with explanation
...
## Chapter 1: Introduction
### Overview
- Detailed point 1
- Detailed point 2`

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

Sequence:
1. Generate 1 'cover' slide.
2. Generate 7 'content' slides for the section "Ý định bài giảng" (Mục I through Mục VII).
3. For each remaining chapter in the outline:
   a. Generate 1 'transition' slide for the chapter.
   b. Generate 1-2 'content' slides for the details within that chapter.
4. Generate 1 'end' slide.

IMPORTANT EXECUTION RULES:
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
    const prompt = `You are a professional writing assistant. 
Command: ${command}
Target Content:
${content}

Please process the content according to the command. Output ONLY the resulting text, no explanations.`

    return streamGenerateContent(model, [{ role: 'user', content: prompt }])
  },

  streamChat(model: string, messages: any[]): Promise<any> {
    return streamGenerateContent(model, messages)
  },
}
