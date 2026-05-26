import { getGroqAPIKey } from '@/utils/storage'

const SLIDE_EDIT_URL = '/api/tools/slide-edit'

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  timestamp: number
}

/**
 * Gửi lệnh chỉnh sửa slide tới AI và trả về slide đã được sửa
 * @param command - Lệnh chỉnh sửa bằng ngôn ngữ tự nhiên
 * @param slideJson - JSON string của slide hiện tại
 * @param model - Model AI sử dụng
 * @returns JSON string của slide đã chỉnh sửa, hoặc null nếu thất bại
 */
export const editSlide = (
  command: string,
  slideJson: string,
  model = 'groq/llama-3.3-70b-versatile',
): Promise<Response> => {
  const apiKey = getGroqAPIKey()
  // Note: For simplicity, we use Groq key if available, but the backend handles other keys too.
  
  return fetch(SLIDE_EDIT_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ command, slideJson, model }),
  })
}

export default { editSlide }
