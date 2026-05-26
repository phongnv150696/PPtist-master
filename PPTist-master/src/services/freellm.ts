import { getFreeLLMAPIKey, getFreeLLMBaseURL } from '@/utils/storage'

const getProxyURL = () => 'http://127.0.0.1:5005/api/tools/freellm'

interface FreeLLMMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

const streamGenerateContent = async (model: string, messages: FreeLLMMessage[]) => {
  const apiKey = getFreeLLMAPIKey()
  const baseURL = getFreeLLMBaseURL()
  
  try {
    const response = await fetch(getProxyURL(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': apiKey ? `Bearer ${apiKey}` : '',
      },
      body: JSON.stringify({
        model,
        messages,
        stream: true,
        baseURL
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      return { state: -1, message: `[FreeLLM ${response.status}] ${errorText.slice(0, 100)}` }
    }

    const body = response.body
    if (!body) return { state: -1, message: 'Phản hồi từ Server trống' }

    const reader = body.getReader()
    const decoder = new TextDecoder()
    
    const stream = new ReadableStream({
      async start(controller) {
        let isDone = false
        while (!isDone) {
          const { done, value } = await reader.read()
          if (done) {
            isDone = true
            controller.close()
            break
          }

          const text = decoder.decode(value, { stream: true })
          const lines = text.split('\n')
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const dataStr = line.slice(6).trim()
              if (dataStr === '[DONE]') continue
              try {
                const data = JSON.parse(dataStr)
                const content = data.choices?.[0]?.delta?.content
                if (content) controller.enqueue(new TextEncoder().encode(content))
              }
              catch (e) { /* ignore partial */ }
            }
          }
        }
      },
    })

    return new Response(stream)
  }
  catch (error: any) {
    return { 
      state: -1, 
      message: `[FreeLLM Error] Không thể kết nối tới Server Proxy. Chi tiết: ${error.message}` 
    }
  }
}

export default {
  AIPPT_Outline(content: string, language: string, model: string, customPrompt?: string): Promise<any> {
    const prompt = customPrompt || `You are a professional presentation outline generator. 
Topic: ${content}
Language: ${language}

Please generate a comprehensive PPT outline using the following LOGICAL HIERARCHY:
1. Use "# " (H1) for the main presentation title (Cover slide).
2. Use "## " (H2) for chapter titles (Section Transitions). The first H2 after the main title MUST be "MỤC LỤC" (Table of Contents).
3. Use "### " (H3) for individual SLIDE TITLES within each chapter.
4. Use bullet points for detailed content inside each slide.

Rules:
1. Summarize key points if the input is long.
2. Provide about 15-20 slides in total.
3. MANDATORY: Respond ONLY in ${language}.
4. IMPORTANT: The second chapter (after MỤC LỤC) MUST be "Ý định bài giảng" with seven detailed slides (H3): "Mục I", "Mục II", "Mục III", "Mục IV", "Mục V", "Mục VI", and "Mục VII".

Format example:
# Project Title
## MỤC LỤC
## Ý định bài giảng
### Mục I
- Detail 1
...
## Chapter 1: Introduction
### Overview
- Background
- Objectives`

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

    return streamGenerateContent(model, [{ role: 'user', content: prompt }])
  },

  streamChat(model: string, messages: any[]): Promise<any> {
    return streamGenerateContent(model, messages)
  },

  AI_Writing(content: string, command: string, model: string): Promise<any> {
    const taskMap: Record<string, string> = {
      'Polish and rewrite': 'Rewrite the text to be more professional, fluent, and beautiful in its original language.',
      'Expand and enrich': 'Expand the text with more details and supporting points in its original language.',
      'Condense and refine': 'Condense the text to its core essence while maintaining key information in its original language.'
    }
    const taskDesc = taskMap[command] || command

    const prompt = `Task: ${taskDesc}
Text: "${content}"

Rules:
1. Return ONLY the transformed text.
2. No chatter, no explanations, no quotes.
3. Keep the original language (if Vietnamese, use a professional and elegant tone).`

    return streamGenerateContent(model, [{ role: 'user', content: prompt }])
  },
}
