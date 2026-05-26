import i18n from '@/i18n'
import { getMistralAPIKey } from '@/utils/storage'

export const streamGenerateContent = async (model: string, messages: any[]) => {
  const apiKey = getMistralAPIKey()
  if (!apiKey || apiKey.trim() === '') {
    return { state: -1, message: 'Mistral API Key chưa được thiết lập trong Cài đặt.' }
  }

  try {
    const response = await fetch('/api/tools/mistral', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model, messages }),
    })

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
    return { state: -1, message: i18n.global.t('toast.openRouterNetworkError') }
  }
}

export default {
  AIPPT_Outline(content: string, language: string, model: string): Promise<any> {
    const prompt = `You are a professional presentation outline generator. Topic: ${content}. Language: ${language}. Use Markdown. H1 for title, H2 for chapters, bullet points for slides (12-15 slides total).`
    return streamGenerateContent(model, [{ role: 'user', content: prompt }])
  },

  AIPPT(content: string, language: string, model: string): Promise<any> {
    const prompt = `Convert the following outline to structured JSON slides in ${language}. Use JSONL format (one object per line).
    Slide types: cover, contents, transition, content (3-5 items each), end.
    Outline: ${content}`
    return streamGenerateContent(model, [{ role: 'user', content: prompt }])
  },

  AI_Writing(content: string, command: string, model: string): Promise<any> {
    const prompt = `Command: ${command}\nContent: ${content}\nOutput ONLY the result text.`
    return streamGenerateContent(model, [{ role: 'user', content: prompt }])
  },
}
