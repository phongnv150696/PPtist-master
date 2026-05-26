import i18n from '@/i18n'
import { getGeminiAPIKey } from '@/utils/storage'

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models'

interface GeminiMessage {
  role: 'user' | 'model'
  parts: { text: string }[]
}

const streamGenerateContent = async (model: string, messages: GeminiMessage[]) => {
  const apiKey = getGeminiAPIKey()
  
  if (!apiKey || apiKey.trim() === '') {
    return { state: -1, message: i18n.global.t('toast.geminiKeyEmpty') }
  }

  const url = `${GEMINI_API_URL}/${model}:streamGenerateContent?alt=sse&key=${apiKey}`

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: messages,
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 8192,
        },
      }),
    })

    if (!response.ok) {
      const error = await response.json()
      console.error('Gemini API Error:', error) // eslint-disable-line no-console
      return { state: -1, message: error.error?.message || i18n.global.t('toast.geminiError') }
    }

    let buffer = ''
    const decoder = new TextDecoder('utf-8')
    const transformer = new TransformStream({
      transform(chunk, controller) {
        buffer += decoder.decode(chunk, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''
        
        for (const line of lines) {
          const trimmed = line.trim()
          if (trimmed.startsWith('data: ')) {
            try {
              const data = JSON.parse(trimmed.slice(6))
              const part = data.candidates?.[0]?.content?.parts?.[0]?.text
              if (part) controller.enqueue(new TextEncoder().encode(part))
            }
            catch (e) {
              // ignore partial JSON
            }
          }
        }
      },
    })

    return new Response(response.body?.pipeThrough(transformer))
  }
  catch (error: any) {
    // eslint-disable-next-line no-console
    console.error('Gemini API Network Error:', error)
    return { state: -1, message: i18n.global.t('toast.networkError') }
  }
}

export default {
  AIPPT_Outline(content: string, language: string, model: string, customPrompt?: string): Promise<any> {
    const prompt = customPrompt || `You are a professional presentation outline generator. 
Topic: ${content}
Language: ${language}

Please generate a comprehensive PPT outline. 
Rules:
1. If the Topic provided is a long text or document content, summarize the key points first and use those for the outline.
2. Use Markdown format.
3. Use H1 for the main title.
4. Use H2 for chapter titles (parts of the presentation).
5. Use bullet points for slide details/content. BE DETAILED AND COMPREHENSIVE.
6. Provide about 12-15 slides in total.
7. MANDATORY: Respond ONLY in ${language}.
8. Ensure each chapter has at least 3-4 detailed bullet points.
9. If the input Topic is already a structured Markdown (contains # or ##), prioritize and respect its hierarchy and sections while expanding the content.
10. IMPORTANT: The first chapter (after H1) MUST be "Ý định bài giảng" with seven sub-sections: "Mục I", "Mục II", "Mục III", "Mục IV", "Mục V", "Mục VI", and "Mục VII".

Format example:
# Project Title
## Ý định bài giảng
### Mục I
- Detail 1
...
## Chapter 1: Introduction
- Background
- Objectives
...`

    return streamGenerateContent(model, [{ role: 'user', parts: [{ text: prompt }] }])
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
4. TRANSITION/SUMMARY RULE: Transition slides (tóm tắt chương) MUST be extremely concise. Max 6 bullet points.
5. JSON Schemas:
   - cover: {"type": "cover", "data": {"title": "...", "text": "..."}}
   - transition: {"type": "transition", "data": {"title": "...", "text": "..."}}
   - content: {"type": "content", "data": {"title": "...", "items": [{"title": "...", "text": "..."}, ...]}}
   - end: {"type": "end", "data": {"title": "CẢM ƠN", "text": "..."}}

Sequence:
1. Generate 1 'cover' slide.
2. Generate 7 'content' slides for the section "Ý định bài giảng" (Mục I through Mục VII).
3. For each remaining chapter in the outline:
   a. Generate 1 'transition' slide for the chapter (MAX 6 BULLETS).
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

    return streamGenerateContent(model, [{ role: 'user', parts: [{ text: prompt }] }])
  },

  AI_Writing(content: string, command: string, model: string = 'gemini-flash-latest'): Promise<any> {
    const prompt = `You are a professional writing assistant. 
Command: ${command}
Target Content:
${content}

Please process the content according to the command. Output ONLY the resulting text, no explanations.`

    return streamGenerateContent(model, [{ role: 'user', parts: [{ text: prompt }] }])
  },
}
