import { getHuggingFaceAPIKey } from '@/utils/storage'

const HF_API_URL = '/api/tools/hf'

interface HFMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

const streamGenerateContent = async (model: string, messages: HFMessage[]) => {
  let apiKey = getHuggingFaceAPIKey().trim()
  
  if (!apiKey) {
    return { state: -1, message: 'Bạn chưa nhập HuggingFace API Key trong phần cài đặt!' }
  }

  // Ensure apiKey doesn't have redundant 'Bearer ' if user pasted it
  if (apiKey.startsWith('Bearer ')) apiKey = apiKey.replace('Bearer ', '')

  try {
    const response = await fetch(HF_API_URL, {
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
      return { state: -1, message: `[HF ${response.status}] ${errorText.slice(0, 100)}` }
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
          // HF stream format is slightly different: data: {"token": {"text": "..."}}
          const lines = text.split('\n')
          for (const line of lines) {
            if (line.trim() === 'data: [DONE]') {
              isDone = true
              break
            }
            if (line.startsWith('data: ')) {
              const dataStr = line.slice(6).trim()
              try {
                const data = JSON.parse(dataStr)
                // Support both OpenAI format and legacy HF format
                const content = data.choices?.[0]?.delta?.content || data.token?.text || data.generated_text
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
      message: `Lỗi kết nối HuggingFace: ${error.message}` 
    }
  }
}

export default {
  AIPPT_Outline(content: string, language: string, model: string): Promise<any> {
    const prompt = `Topic: ${content}\nLanguage: ${language}\nTask: Generate a 12-slide PPT outline in Markdown format. Use H1 for title, H2 for chapters, and bullets for slide content. Respond ONLY in ${language}.`
    return streamGenerateContent(model, [{ role: 'user', content: prompt }])
  },

  AIPPT(content: string, language: string, model: string): Promise<any> {
    const prompt = `Based on this outline:\n${content}\nGenerate PPT content in JSONL format (one JSON object per line). Types: cover, contents, transition, content, end. Language: ${language}.`
    return streamGenerateContent(model, [{ role: 'user', content: prompt }])
  }
}

