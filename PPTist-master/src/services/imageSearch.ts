import axios from 'axios'
import { generateImage } from './novita'

/**
 * Danh mục dịch từ khóa phổ biến (Việt -> Anh) để tìm ảnh chính xác hơn
 * Nếu từ khóa không có trong đây, hệ thống sẽ dùng cơ chế lọc từ thô
 */
const DICTIONARY: Record<string, string> = {
  'giới thiệu': 'introduction, welcome',
  'mục tiêu': 'goals, target, mission',
  'kết quả': 'results, success, data',
  'chiến lược': 'strategy, planning',
  'kinh tế': 'economy, finance, money',
  'quân sự': 'military, army, soldier',
  'công nghệ': 'technology, digital, future',
  'giáo dục': 'education, learning, school',
  'môi trường': 'environment, nature, green',
  'hợp tác': 'partnership, handshake, team',
  'kế hoạch': 'plan, project, management',
  'kết luận': 'conclusion, summary',
  'cảm ơn': 'thank you, appreciation',
}

/**
 * Dịch và làm sạch từ khóa
 */
const prepareKeyword = (text: string): string => {
  let clean = text.toLowerCase()
    .replace(/^(mục|phần|chương|bài|slide|trang)\s+\d+[:.]?\s*/i, '')
    .replace(/[^\w\sàáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệđìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵ]/gi, '')
    .trim()
  
  // Tìm trong từ điển
  for (const [vn, en] of Object.entries(DICTIONARY)) {
    if (clean.includes(vn)) return en
  }

  // Nếu không có trong từ điển, lấy 2-3 từ đầu tiên
  return clean.split(/\s+/).slice(0, 3).join(' ')
}

/**
 * Tìm kiếm ảnh chuyên nghiệp bằng cách sinh ảnh AI tự động (fallback cho Unsplash API bị hỏng)
 */
export const searchUnsplashImage = async (keyword: string): Promise<string | null> => {
  try {
    const query = prepareKeyword(keyword)
    if (!query) return null

    // Vẽ ảnh nghệ thuật AI độ nét cao, tỉ lệ ngang chuẩn cho Slide
    const aiUrl = await generateImage(query, 1600, 900)
    if (aiUrl) return aiUrl

    return 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?q=80&w=2070&auto=format&fit=crop'
  } catch (error) {
    return 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?q=80&w=2070&auto=format&fit=crop'
  }
}

/**
 * Tự động chọn ảnh cho Slide dựa trên tiêu đề và nội dung
 */
export const getSmartImageForSlide = async (title: string, content: string): Promise<string | null> => {
  const keyword = title || content.slice(0, 50)
  return await searchUnsplashImage(keyword)
}
