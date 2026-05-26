import { getGroqAPIKey, getHuggingFaceAPIKey } from '@/utils/storage'

const STORAGE_KEY = 'pptist_image_library'

export interface LibraryImage {
  id: string
  name: string // Tên file / mô tả (vd: "marketing-strategy")
  url: string // URL ảnh (online hoặc base64)
  tags: string[] // Các tag chủ đề (vd: ["marketing", "chiến lược"])
  width?: number
  height?: number
}

// ─── CRUD ─────────────────────────────────────────────────────────────────────

export const getImageLibrary = (): LibraryImage[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  }
  catch {
    return []
  }
}

export const saveImageLibrary = (images: LibraryImage[]): void => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(images))
}

export const addImagesToLibrary = (images: LibraryImage[]): void => {
  const existing = getImageLibrary()
  const merged = [...existing]
  for (const img of images) {
    if (!merged.find(e => e.id === img.id)) merged.push(img)
  }
  saveImageLibrary(merged)
}

export const removeImageFromLibrary = (id: string): void => {
  const existing = getImageLibrary().filter(img => img.id !== id)
  saveImageLibrary(existing)
}

export const clearImageLibrary = (): void => {
  localStorage.removeItem(STORAGE_KEY)
}

// ─── IMPORT FROM JSON FILE ───────────────────────────────────────────────────

/**
 * Cho phép user import thư viện ảnh từ file JSON
 * Format JSON hỗ trợ:
 * [{ "name": "marketing", "url": "https://...", "tags": ["marketing", "kinh doanh"] }]
 */
export const importFromJsonFile = (): Promise<LibraryImage[]> => {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) {
        resolve([])
        return
      }
      try {
        const text = await file.text()
        const raw = JSON.parse(text)
        const images: LibraryImage[] = raw.map((item: any, idx: number) => ({
          id: item.id || `lib_${Date.now()}_${idx}`,
          name: item.name || `Image ${idx + 1}`,
          url: item.url || '',
          tags: Array.isArray(item.tags) ? item.tags : (item.tags ? [item.tags] : []),
          width: item.width,
          height: item.height,
        })).filter((img: LibraryImage) => img.url)
        resolve(images)
      }
      catch (err) {
        reject(err)
      }
    }
    input.click()
  })
}

/**
 * Nén ảnh để tiết kiệm bộ nhớ, tránh lỗi localStorage
 */
const compressImage = (base64: string, maxWidth = 800): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image()
    img.src = base64
    img.onload = () => {
      const canvas = document.createElement('canvas')
      let width = img.width
      let height = img.height

      if (width > maxWidth) {
        height = (maxWidth / width) * height
        width = maxWidth
      }

      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      ctx?.drawImage(img, 0, 0, width, height)
      resolve(canvas.toDataURL('image/jpeg', 0.7)) // Nén xuống chất lượng 70%
    }
  })
}

/**
 * Cho phép user chọn nhiều file ảnh trực tiếp từ máy tính
 * Tên file sẽ được dùng làm tag để AI so khớp sau này
 */
export const importFromImageFiles = (): Promise<LibraryImage[]> => {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.multiple = true
    input.onchange = async (e) => {
      const files = Array.from((e.target as HTMLInputElement).files || [])
      if (files.length === 0) {
        resolve([])
        return
      }

      const promises = files.map(file => {
        return new Promise<LibraryImage>((res) => {
          const reader = new FileReader()
          reader.onload = async (ev) => {
            const base64 = ev.target?.result as string
            const compressed = await compressImage(base64)
            res({
              id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
              name: file.name.split('.')[0], 
              url: compressed, 
              tags: [file.name.split('.')[0].replace(/[-_]/g, ' ')],
            })
          }
          reader.readAsDataURL(file)
        })
      })

      const images = await Promise.all(promises)
      resolve(images)
    }
    input.click()
  })
}

// ─── IMAGE MATCHING ──────────────────────────────────────────────────────────

// OPTIMIZATION: Concurrency limiter for AI image matching API calls
const MAX_CONCURRENT_MATCHES = 2
let activeMatchRequests = 0
const matchRequestQueue: (() => void)[] = []

const acquireMatchSlot = (): Promise<void> => {
  if (activeMatchRequests < MAX_CONCURRENT_MATCHES) {
    activeMatchRequests++
    return Promise.resolve()
  }
  return new Promise((resolve) => {
    matchRequestQueue.push(resolve)
  })
}

const releaseMatchSlot = (): void => {
  if (matchRequestQueue.length > 0) {
    const next = matchRequestQueue.shift()
    if (next) next()
  }
  else {
    activeMatchRequests--
  }
}

/**
 * So khớp ảnh phù hợp nhất từ thư viện cho slide dựa trên tiêu đề/nội dung
 * Bước 1: Keyword matching nhanh (không cần API)
 * Bước 2: Nếu keyword không match → dùng Groq AI để chọn thông minh hơn
 */
export const matchImageToSlide = async (
  slideTitle: string,
  slideText: string,
  library: LibraryImage[],
  usedIds: Set<string> = new Set(),
): Promise<LibraryImage | null> => {
  if (!library.length) return null

  // Filter ảnh chưa dùng
  const available = library.filter(img => !usedIds.has(img.id))
  const pool = available.length > 0 ? available : library // reuse nếu hết

  if (pool.length === 0) return null

  // ── Bước 1: Keyword matching nhanh (không cần API) ─────────────────────────
  const titleLower = (slideTitle + ' ' + slideText).toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // bỏ dấu tiếng Việt
    .replace(/[^\w\s]/g, ' ')

  const titleWords = titleLower.split(/\s+/).filter(w => w.length > 2)

  const scored = pool.map(img => {
    const searchText = [
      img.name,
      ...img.tags,
    ].join(' ').toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')

    let score = 0
    for (const word of titleWords) {
      if (searchText.includes(word)) score++
    }
    return { img, score }
  })

  scored.sort((a, b) => b.score - a.score)
  if (scored[0].score > 0) {
    return scored[0].img
  }

  // Acquire concurrency slot before making API calls
  await acquireMatchSlot()
  
  try {
    // ── Bước 2: Groq AI matching nếu keyword thất bại ─────────────────────────
    const groqKey = getGroqAPIKey()
    if (groqKey) {
      try {
        const imageList = pool.map((img, i) =>
          `${i}: "${img.name}" [${img.tags.join(', ')}]`
        ).join('\n')

        const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${groqKey}`,
          },
          body: JSON.stringify({
            model: 'llama-3.1-8b-instant',
            messages: [{
              role: 'user',
              content: `Slide Title: "${slideTitle}"\nSlide Content: "${slideText}"\n\nImage Library:\n${imageList}\n\nTask: Return ONLY the index number of the most relevant image. If none match well, return "none".`,
            }],
          }),
        })

        if (resp.ok) {
          const data = await resp.json()
          const idx = parseInt(data.choices[0].message.content.trim())
          if (!isNaN(idx) && pool[idx]) {
            return pool[idx]
          }
        }
      }
      catch (err) {
        // silent
      }
    }

    // ── Bước 2.5: HuggingFace fallback nếu Groq lỗi hoặc không có Key ──────────
    const hfKey = getHuggingFaceAPIKey()
    if (hfKey) {
      try {
        const imageList = pool.map((img, i) =>
          `${i}: "${img.name}" [${img.tags.join(', ')}]`
        ).join('\n')

        const resp = await fetch('https://api-inference.huggingface.co/models/meta-llama/Llama-3.2-3B-Instruct', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${hfKey}`,
          },
          body: JSON.stringify({
            inputs: `Slide Title: "${slideTitle}"\nSlide Content: "${slideText}"\n\nImage Library:\n${imageList}\n\nTask: Return ONLY the index number of the most relevant image. If none match well, return "none".\n\nAnswer:`,
            parameters: { max_new_tokens: 5, temperature: 0.1 },
          }),
        })

        if (resp.ok) {
          const result = await resp.json()
          const text = Array.isArray(result) ? result[0].generated_text : result.generated_text
          const match = text.match(/(\d+)/)
          if (match) {
            const idx = parseInt(match[1])
            if (pool[idx]) return pool[idx]
          }
        }
      }
      catch (err) {
        // silent
      }
    }
  }
  finally {
    releaseMatchSlot()
  }

  // ── Bước 3: Random fallback ───────────────────────────────────────────────
  return pool[Math.floor(Math.random() * pool.length)]
}

