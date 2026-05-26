import { getNovitaAPIKey } from '@/utils/storage'

// OPTIMIZATION: Concurrency limiter for AI image generation
// Prevents too many simultaneous requests that could overwhelm the network/API
const MAX_CONCURRENT_IMAGES = 3
let activeImageRequests = 0
const imageRequestQueue: (() => void)[] = []

const acquireImageSlot = (): Promise<void> => {
  if (activeImageRequests < MAX_CONCURRENT_IMAGES) {
    activeImageRequests++
    return Promise.resolve()
  }
  // Wait for a slot to free up
  return new Promise((resolve) => {
    imageRequestQueue.push(resolve)
  })
}

const releaseImageSlot = (): void => {
  if (imageRequestQueue.length > 0) {
    const next = imageRequestQueue.shift()
    if (next) next()
  }
  else {
    activeImageRequests--
  }
}

/**
 * Tạo ảnh minh họa hoàn toàn MIỄN PHÍ bằng Pollinations.ai
 * Không cần API Key - chất lượng tốt, tốc độ nhanh
 * @param prompt - Mô tả ảnh bằng tiếng Anh
 * @param width - Chiều rộng ảnh (mặc định 800)
 * @param height - Chiều cao ảnh (mặc định 450)
 * @returns URL ảnh đã tạo, hoặc null nếu thất bại
 */
export const generateImage = async (
  prompt: string,
  width = 800,
  height = 450,
): Promise<string | null> => {
  // Wait for a concurrency slot before proceeding
  await acquireImageSlot()
  
  try {
    const novitaKey = getNovitaAPIKey()

    // Nếu có Novita Key → dùng Novita (chất lượng cao hơn)
    if (novitaKey && novitaKey.trim() !== '') {
      return await generateWithNovita(prompt, width, height, novitaKey)
    }

    // Mặc định → dùng Pollinations.ai (miễn phí, không cần key)
    return await generateWithPollinations(prompt, width, height)
  }
  finally {
    releaseImageSlot()
  }
}


/**
 * Chuyển đổi Blob sang chuỗi Base64
 */
const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => resolve(reader.result as string)
    reader.onerror = () => reject(new Error('Failed to convert blob to base64'))
    reader.readAsDataURL(blob)
  })
}

/**
 * Tạo ảnh bằng Pollinations.ai - HOÀN TOÀN MIỄN PHÍ
 */
const generateWithPollinations = async (
  prompt: string,
  width: number,
  height: number,
): Promise<string | null> => {
  try {
    // Use a short, focused prompt for speed
    const shortPrompt = prompt.substring(0, 120)
    const encodedPrompt = encodeURIComponent(`${shortPrompt}, professional illustration, clean modern style`)
    // flux-schnell is the fastest model on Pollinations (~5s vs 30s for standard)
    const url = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&nologo=true&model=flux-schnell`

    // Actually download the image and convert to base64
    // This ensures the image is permanently stored in the slide data (offline-friendly)
    const response = await fetch(url)
    if (!response.ok) return null

    const blob = await response.blob()
    if (!blob.size) return null

    const base64 = await blobToBase64(blob)
    return base64
  }
  catch {
    return null
  }
}

/**
 * Tạo ảnh bằng Novita AI (premium, cần API Key)
 */
const generateWithNovita = async (
  prompt: string,
  width: number,
  height: number,
  apiKey: string,
): Promise<string | null> => {
  try {
    const response = await fetch('http://127.0.0.1:5005/api/tools/novita', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ prompt, width, height }),
    })

    if (!response.ok) return null

    const data = await response.json()
    return data.url || null
  }
  catch {
    return null
  }
}

export default { generateImage }
