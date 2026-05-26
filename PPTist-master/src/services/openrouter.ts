import i18n from '@/i18n'
import { getOpenRouterAPIKey } from '@/utils/storage'

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions'

interface OpenRouterMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

const streamGenerateContent = async (model: string, messages: OpenRouterMessage[]) => {
  const apiKey = getOpenRouterAPIKey()
  
  if (!apiKey || apiKey.trim() === '') {
    return { state: -1, message: i18n.global.t('toast.openRouterKeyEmpty') }
  }

  try {
    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': 'https://github.com/pipipi-pikachu/PPTist', // Required by OpenRouter
        'X-Title': 'PPTist',
      },
      body: JSON.stringify({
        model: model.replace('openrouter/', ''),
        messages,
        stream: true,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      try {
        const error = JSON.parse(errorText)
        return { state: -1, message: `[${response.status}] ` + (error.error?.message || i18n.global.t('toast.openRouterError')) }
      }
      catch (e) {
        return { state: -1, message: `[${response.status}] Error: ${errorText.slice(0, 100)}` }
      }
    }

    const decoder = new TextDecoder()
    
    const transformer = new TransformStream({
      transform(chunk, controller) {
        const text = decoder.decode(chunk)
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
    return { state: -1, message: i18n.global.t('toast.openRouterNetworkError') }
  }
}

export default {
  AIPPT_Outline(content: string, language: string, model: string): Promise<any> {
    const prompt = `You are a professional presentation content architect. 
Your task is to RESTRUCTURE the provided document/topic into a CLEAN, HIERARCHICAL Markdown outline.

Topic/Document: ${content}
Language: ${language}

Rules:
1. NEVER output long paragraphs.
2. Break EVERY important piece of information into a detailed bullet point (-).
3. Use H1 (#) for the overall presentation title.
4. Use H2 (##) for main chapters or sections.
5. Under each H2, provide 4-7 detailed bullet points representing individual slides or key points.
6. MANDATORY: Respond ONLY in ${language}.
7. Remove unnecessary metadata like timestamps (e.g. 00.05) or purely conversational filler.
8. IMPORTANT: The first chapter (after H1) MUST be "Ý định bài giảng" with seven sub-sections: "Mục I", "Mục II", "Mục III", "Mục IV", "Mục V", "Mục VI", and "Mục VII".

Format example:
# Title of Presentation
## Ý định bài giảng
### Mục I
- Detail 1
...
## Chapter 1: Introduction
- Detailed point 1 with explanation
- ...`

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
