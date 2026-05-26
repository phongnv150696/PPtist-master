/**
 * Danh sách system templates cho AI PPT
 * Mỗi template có:
 * - key: ID duy nhất (khớp với templateKeyToFile)
 * - name: Tên hiển thị
 * - img: Đường dẫn ảnh preview
 * - path: Tên file JSON template (trong public/mocks/)
 * - themeColor: Màu chủ đạo
 * - categories: ['intro', 'body', 'end'] - dùng cho chế độ 3 phần
 */

export interface AISystemTemplate {
  key: string
  name: string
  img: string
  path: string
  themeColor: string
  categories: string[]
}

export const AI_SYSTEM_TEMPLATES: AISystemTemplate[] = [
  { key: '1', name: 'Chuyên nghiệp (Đỏ)', img: '/imgs/template_1.webp', path: 'template_1.json', themeColor: '#85120f', categories: ['intro', 'body', 'end'] },
  { key: '2', name: 'Doanh nghiệp (Xanh)', img: '/imgs/template_2.webp', path: 'template_2.json', themeColor: '#1e497b', categories: ['intro', 'body', 'end'] },
  { key: '3', name: 'Sáng tạo (Tím)', img: '/imgs/template_3.webp', path: 'template_3.json', themeColor: '#6f42c1', categories: ['intro', 'body', 'end'] },
  { key: '4', name: 'Tự nhiên (Xanh lá)', img: '/imgs/template_4.webp', path: 'template_4.json', themeColor: '#3c763d', categories: ['intro', 'body', 'end'] },
  { key: '5', name: 'Hiện đại (Azure)', img: '/imgs/template_5.webp', path: 'template_5.json', themeColor: '#5b9bd5', categories: ['intro', 'body', 'end'] },
  { key: '6', name: 'Cổ điển (Nâu Vàng)', img: '/imgs/template_6.webp', path: 'template_6.json', themeColor: '#492d22', categories: ['intro', 'body', 'end'] },
  { key: '7', name: 'Thanh lịch (Navy)', img: '/imgs/template_7.webp', path: 'template_7.json', themeColor: '#003153', categories: ['intro', 'body', 'end'] },
  { key: '8', name: 'Tối giản (Xanh nhạt)', img: '/imgs/template_8.webp', path: 'template_8.json', themeColor: '#94c7f1', categories: ['intro', 'body', 'end'] },
  { key: '9', name: 'template_test', img: '/imgs/template_1.webp', path: 'template_test.json', themeColor: '#555555', categories: ['intro', 'body', 'end'] },
  { key: '10', name: 'Mẫu Tùy Chỉnh (HD)', img: '/imgs/template_2.webp', path: 'test1.json', themeColor: '#F7A60B', categories: ['intro', 'body', 'end'] },
]

/** Map template key -> tên file JSON (dùng trong getTemplateData) */
export const TEMPLATE_KEY_TO_FILE: Record<string, string> = {
  '1': 'template_1',
  '2': 'template_2',
  '3': 'template_3',
  '4': 'template_4',
  '5': 'template_5',
  '6': 'template_6',
  '7': 'template_7',
  '8': 'template_8',
  '9': 'template_test',
  '10': 'test1',
}
