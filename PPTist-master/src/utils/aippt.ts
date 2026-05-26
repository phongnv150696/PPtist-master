import { nanoid } from 'nanoid'

/**
 * Hàm hỗ trợ trộn dữ liệu từ AI vào Template JSON
 * @param templateSlide - Đối tượng slide mẫu từ file JSON
 * @param data - Dữ liệu AI sinh ra (ví dụ: { title: "...", items: [...] })
 * @returns Slide đã được điền đầy đủ dữ liệu và cấp ID mới
 */
export const mergeDataToTemplate = (templateSlide: any, data: any) => {
  // Tạo bản sao sâu để tránh ghi đè vào template gốc
  const slide = JSON.parse(JSON.stringify(templateSlide))
  
  // Gán ID mới cho slide
  slide.id = nanoid(10)

  // Đệ quy xử lý các element trong slide
  if (slide.elements && Array.isArray(slide.elements)) {
    slide.elements.forEach((el: any) => {
      el.id = nanoid(10) // Cấp ID mới cho từng element

      // 1. Xử lý nội dung văn bản (Text elements)
      if (el.type === 'text' && el.content) {
        el.content = replaceSlots(el.content, data)
      }

      // 2. Xử lý nội dung trong Shape (Shapes with text)
      if (el.type === 'shape' && el.text && el.text.content) {
        el.text.content = replaceSlots(el.text.content, data)
      }

      // 3. Xử lý hình ảnh (Image elements)
      // Nếu AI có sinh ảnh hoặc key 'image_url'
      if (el.type === 'image' && data.image_url) {
        el.src = data.image_url
      }
    })
  }

  return slide
}

/**
 * Thay thế các chuỗi {{KEY}} trong văn bản bằng dữ liệu tương ứng
 */
const replaceSlots = (content: string, data: any) => {
  return content.replace(/{{(\w+)}}/g, (match, key) => {
    const val = data[key.toLowerCase()] || data[key]
    
    // Xử lý trường hợp mảng (items/bullets)
    // Nếu là mảng, ta thường lấy phần tử tương ứng nếu slot có dạng {{ITEM_1}}, {{ITEM_2}}
    if (key.startsWith('ITEM_')) {
      const index = parseInt(key.split('_')[1]) - 1
      if (Array.isArray(data.items) && data.items[index]) {
        return data.items[index]
      }
    }

    return val !== undefined ? val : ''
  })
}

/**
 * Parser cho luồng JSONL (JSON Lines)
 * Giúp đọc dữ liệu stream từ AI và trả về từng Object hoàn chỉnh
 */
export async function* parseJSONLStream(reader: ReadableStreamDefaultReader<Uint8Array>) {
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    
    // Giữ lại phần chưa hoàn chỉnh cuối cùng vào buffer
    buffer = lines.pop() || ''

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed) continue
      
      try {
        yield JSON.parse(trimmed)
      }
      catch (e) {
        console.warn('Bỏ qua dòng JSON lỗi:', trimmed)
      }
    }
  }

  // Xử lý dòng cuối cùng nếu còn
  if (buffer.trim()) {
    try {
      yield JSON.parse(buffer.trim())
    }
    catch (e) {}
  }
}
