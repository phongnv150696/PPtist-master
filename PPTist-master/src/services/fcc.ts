import { getFccKey } from '@/utils/storage'

const FCC_API_URL = 'http://localhost:8082/v1/messages'

/**
 * Stream content generation using Free-Claude-Code Proxy
 */
export const streamGenerateContent = async (model: string, messages: any[]) => {
  const authToken = getFccKey() || 'freecc' 
  
  try {
    // Format messages for Anthropic
    const anthropicMessages = messages.map(msg => ({
      role: msg.role === 'model' ? 'assistant' : 'user',
      content: msg.parts ? msg.parts[0].text : msg.content
    }))

    // Thêm AbortController để timeout sau 30s
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 30000)

    const response = await fetch(FCC_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': authToken
      },
      body: JSON.stringify({
        model: model, // FCC will route based on this
        messages: anthropicMessages,
        max_tokens: 4000,
        stream: true
      }),
      signal: controller.signal
    })
    clearTimeout(timeoutId)

    if (!response.ok) {
      const error = await response.json().catch(() => ({}))
      return { state: -1, message: error.error?.message || `FCC Error (${response.status})` }
    }

    const body = response.body
    if (!body) return { state: -1, message: 'Phản hồi trống' }

    const reader = body.getReader()
    const decoder = new TextDecoder()
    
    const stream = new ReadableStream({
      async start(ctrl) {
        let buffer = ''
        try {
          let reading = true
          while (reading) {
            const result = await reader.read()
            if (result.done) {
              reading = false
              break
            }

            buffer += decoder.decode(result.value, { stream: true })
            const lines = buffer.split('\n')
            buffer = lines.pop() || ''

            for (const line of lines) {
              const trimmed = line.trim()
              if (!trimmed || trimmed === 'data: [DONE]') continue
              if (trimmed.startsWith('data: ')) {
                try {
                  const data = JSON.parse(trimmed.slice(6))
                  if (data.type === 'content_block_delta' && data.delta?.text) {
                    ctrl.enqueue(new TextEncoder().encode(data.delta.text))
                  }
                  else if (data.choices?.[0]?.delta?.content) {
                    ctrl.enqueue(new TextEncoder().encode(data.choices[0].delta.content))
                  }
                }
                catch (e) { /* ignore parse errors */ }
              }
            }
          }
          ctrl.close()
        }
        catch (e) {
          ctrl.error(e)
        }
      }
    })

    return new Response(stream)
  }
  catch (err: any) {
    return { state: -1, message: err.message || 'Lỗi kết nối tới FCC Proxy' }
  }
}

export default {
  AIPPT_Outline(content: string, language: string, model: string): Promise<any> {
    const prompt = `You are a professional presentation outline generator. Topic: ${content}. Language: ${language}. Use Markdown. H1 for title, H2 for chapters, bullet points for slides (12-15 slides total). If the input is structured Markdown, prioritize its sections.`
    return streamGenerateContent(model.replace('fcc/', ''), [{ role: 'user', content: prompt }])
  },

  AIPPT(content: string, language: string, model: string): Promise<any> {
    const prompt = `You are a PPT JSON generator. Convert this outline to structured JSON slide objects in ${language}.
    OUTLINE: ${content}

    RULES:
    1. Output EACH slide as a separate JSON object { ... }. 
    2. DO NOT wrap them in a JSON array [ ]. Just output them one after another.
    3. Output ONLY the JSON objects. NO markdown code blocks, NO explanations.
    4. Each slide object must have: 
       - "type": one of ("cover", "contents", "transition", "content", "end")
       - "title": the slide title
       - "text": (optional) summary
       - "items": 
         - For "content" type: MUST be an array of objects: [{ "title": "Point 1", "text": "desc" }, ...]
         - For "contents" type: MUST be an array of strings: ["Point 1", "Point 2", ...]
    5. Last slide type must be "end".
    6. STRICT ADHERENCE: You MUST NOT invent, add, or hallucinate any new content that is not present in the provided Outline. Keep the original meaning and structure intact.`
    return streamGenerateContent(model.replace('fcc/', ''), [{ role: 'user', content: prompt }])
  },

  AI_Writing(content: string, command: string, model: string): Promise<any> {
    const prompt = `Command: ${command}\nContent: ${content}\nOutput ONLY the result text.`
    return streamGenerateContent(model.replace('fcc/', ''), [{ role: 'user', content: prompt }])
  },
}
