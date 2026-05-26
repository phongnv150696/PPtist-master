import { getGroqAPIKey } from '@/utils/storage'

const GROQ_API_URL = 'http://127.0.0.1:5005/api/tools/groq'

interface GroqMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

const streamGenerateContent = async (model: string, messages: GroqMessage[]) => {
  const apiKey = getGroqAPIKey()
  
  if (!apiKey || apiKey.trim() === '') {
    return { state: -1, message: 'Bạn chưa nhập Groq API Key trong phần cài đặt!' }
  }

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        stream: true,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Groq API Error:', errorText) // eslint-disable-line no-console
      return { state: -1, message: `[Groq ${response.status}] ${errorText.slice(0, 100)}` }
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
    console.error('FRONTEND_GROQ_ERROR:', error) // eslint-disable-line no-console
    return { 
      state: -1, 
      message: `[LỖI MỚI] Không thể kết nối tới Server tại 127.0.0.1:5005. Chi tiết: ${error.message}` 
    }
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
5. IMPORTANT: The first chapter (after H1) MUST be "Ý định bài giảng" with seven sub-sections: "Mục I", "Mục II", "Mục III", "Mục IV", "Mục V", "Mục VI", and "Mục VII".
6. Use bullet points for slide details/content. BE DETAILED AND COMPREHENSIVE.
7. Provide about 12-15 slides in total.
8. MANDATORY: Respond ONLY in ${language}.
9. Ensure each chapter has at least 3-4 detailed bullet points.

Format example:
# Project Title
## Ý định bài giảng
### Mục I
- Detail 1
### Mục II
- Detail 1
### Mục III
- Detail 1
### Mục IV
- Detail 1
### Mục V
- Detail 1
### Mục VI
- Detail 1
### Mục VII
- Detail 1
## Chapter 1: Introduction
- Background
- Objectives
...`

    return streamGenerateContent(model, [{ role: 'user', content: prompt }])
  },

  AIPPT(content: string, language: string, model: string): Promise<any> {
    const prompt = `You are an AI presentation content generator. 
Based on the following Markdown outline, generate the content for each slide in a structured JSON format.

Outline:
${content}

Language: ${language}


EXAMPLE OF CORRECT OUTPUT:
{"type":"cover","data":{"title":"AI trong Y tế","text":"Khám phá cách AI đang thay đổi ngành y tế"}}
{"type":"content","data":{"title":"Mục I","items":[{"title":"Khái niệm","text":"Giải thích chi tiết về ý định bài giảng phần một..."}]}}
{"type":"transition","data":{"title":"Giới thiệu","text":"Tổng quan về AI trong y tế"}}
{"type":"content","data":{"title":"AI là gì?","items":[{"title":"Định nghĩa","text":"Trí tuệ nhân tạo (AI) là lĩnh vực khoa học máy tính tập trung vào việc tạo ra các hệ thống thông minh có khả năng thực hiện các nhiệm vụ đòi hỏi trí thông minh của con người."},{"title":"Lịch sử phát triển","text":"AI đã trải qua nhiều giai đoạn phát triển từ những năm 1950, từ các hệ thống dựa trên quy tắc đến học sâu hiện đại."}]}}
{"type":"end","data":{}}

5. CRITICAL: THE ENTIRE PRESENTATION CONTENT MUST BE IN ${language.toUpperCase()}. DO NOT USE ANY OTHER LANGUAGE. YOU MUST TRANSLATE ALL CONCEPTS TO ${language}.

Sequence:
1. Generate 1 'cover' slide.
2. Generate 7 'content' slides for the section "Ý định bài giảng" (Mục I through Mục VII).
3. For each remaining chapter in the outline:
   a. Generate 1 'transition' slide for the chapter.
   b. Generate 1-2 'content' slides for the details within that chapter.
4. Generate 1 'end' slide.

Additional Content Rules:
- Each 'content' slide MUST have 3-5 sub-items.
- Each item 'text' MUST be a detailed explanation (2-3 sentences, at least 30 words).
- Professional, academic, and insightful tone.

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
}
