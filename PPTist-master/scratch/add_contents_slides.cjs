/**
 * Script tự động tạo slide "contents" (Mục lục) cho tất cả 8 template PPTist
 * Dựa trên slide intro có nhiều item nhất, clone và thêm:
 * - type: "contents"
 * - Tiêu đề "MỤC LỤC / CONTENTS"
 * - itemNumber cho từng mục
 * - item text cho từng mục
 */

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const nanoid = (len = 10) => crypto.randomBytes(len).toString('base64').replace(/[^a-zA-Z0-9]/g, '').substring(0, len)

const TEMPLATES = [
  { file: 'template_1', themeColor: '#85120f' },
  { file: 'template_2', themeColor: '#1e497b' },
  { file: 'template_3', themeColor: '#6f42c1' },
  { file: 'template_4', themeColor: '#3c763d' },
  { file: 'template_5', themeColor: '#5b9bd5' },
  { file: 'template_6', themeColor: '#492d22' },
  { file: 'template_7', themeColor: '#003153' },
  { file: 'template_8', themeColor: '#94c7f1' },
]

const MOCKS_DIR = path.join(__dirname, '../public/mocks')

// Lấy màu fill của shape số thứ tự từ slide intro (để kế thừa màu theme đúng)
function getThemeShapeColor(slide) {
  const shapes = slide.elements.filter(e => e.type === 'shape' && e.fill && e.fill !== 'none' && e.fill !== 'transparent')
  if (shapes.length > 0) {
    return shapes[0].fill
  }
  return '#85120f'
}

// Lấy màu text từ các phần tử text của slide
function getTextColor(slide) {
  const textEls = slide.elements.filter(e => e.type === 'text' && e.defaultColor)
  if (textEls.length > 0) return textEls[0].defaultColor
  return '#333333'
}

// Lấy font name từ slide
function getFontName(slide) {
  const textEls = slide.elements.filter(e => e.type === 'text' && e.defaultFontName)
  if (textEls.length > 0) return textEls[0].defaultFontName
  return ''
}

// Tạo element text
function makeText({ id, left, top, width, height, content, textType, color = '#333333', fontSize = 18, fontName = '', bold = false, align = 'left' }) {
  const styleAttr = [
    fontSize ? `font-size: ${fontSize}px;` : '',
    bold ? 'font-weight: bold;' : '',
    color ? `color: ${color};` : '',
    `text-align: ${align};`,
  ].filter(Boolean).join(' ')

  return {
    type: 'text',
    id: id || nanoid(),
    left, top, width, height,
    content: `<p style="${styleAttr}"><span>${content}</span></p>`,
    rotate: 0,
    defaultFontName: fontName,
    defaultColor: color,
    vertical: false,
    ...(textType ? { textType } : {}),
  }
}

// Tạo element shape (hình chữ nhật - số thứ tự)
function makeNumberBox({ id, left, top, width, height, fillColor, numberText, textColor = '#ffffff', fontSize = 16 }) {
  return {
    type: 'shape',
    id: id || nanoid(),
    left, top, width, height,
    viewBox: [200, 200],
    path: 'M 0 0 L 200 0 L 200 200 L 0 200 Z',
    fill: fillColor,
    fixedRatio: false,
    rotate: 0,
    textType: 'itemNumber',
    text: {
      content: `<p style="text-align: center; font-size: ${fontSize}px; color: ${textColor}; font-weight: bold;"><span>${numberText}</span></p>`,
      defaultFontName: '',
      defaultColor: textColor,
      align: 'middle',
    },
  }
}

// Tạo slide "contents" cho 1 template
function createContentsSlide(baseSlide, themeColor) {
  const shapeColor = getThemeShapeColor(baseSlide)
  const textColor = getTextColor(baseSlide)
  const fontName = getFontName(baseSlide)

  const MAX_ITEMS = 8  // Tối đa 8 mục (2 cột x 4 hàng)

  // --- Layout cơ bản (1000 x 562.5) ---
  const SLIDE_W = 1000
  const TITLE_X = 50
  const TITLE_Y = 35
  const SUBTITLE_Y = 93
  const DIVIDER_Y = 138
  const CONTENT_START_Y = 165

  const COL_LEFT_X = 50    // Cột trái bắt đầu x
  const COL_RIGHT_X = 510  // Cột phải bắt đầu x
  const NUM_BOX_W = 44
  const NUM_BOX_H = 38
  const ITEM_OFFSET_X = 54 // Khoảng cách từ đầu cột đến text
  const ITEM_W = 390
  const ITEM_H = 40
  const ROW_GAP = 75       // Khoảng cách giữa các hàng

  const elements = []

  // --- Tiêu đề "MỤC LỤC" ---
  elements.push(makeText({
    id: nanoid(),
    left: TITLE_X, top: TITLE_Y, width: 450, height: 55,
    content: 'MỤC LỤC',
    textType: 'title',
    fontSize: 36, bold: true, color: textColor, fontName,
  }))

  // --- Dòng nhỏ "CONTENTS" ---
  elements.push(makeText({
    id: nanoid(),
    left: TITLE_X, top: SUBTITLE_Y, width: 350, height: 30,
    content: 'C O N T E N T S',
    fontSize: 13, color: '#888888', fontName,
  }))

  // --- Đường kẻ ngang (shape rectangle mỏng) ---
  elements.push({
    type: 'shape',
    id: nanoid(),
    left: TITLE_X, top: DIVIDER_Y,
    width: SLIDE_W - TITLE_X * 2, height: 3,
    viewBox: [200, 200],
    path: 'M 0 0 L 200 0 L 200 200 L 0 200 Z',
    fill: shapeColor,
    fixedRatio: false, rotate: 0, lock: true,
  })

  // --- Nhỏ hơn ở đầu đường kẻ (điểm nhấn) ---
  elements.push({
    type: 'shape',
    id: nanoid(),
    left: TITLE_X, top: DIVIDER_Y,
    width: 90, height: 3,
    viewBox: [200, 200],
    path: 'M 0 0 L 200 0 L 200 200 L 0 200 Z',
    fill: shapeColor,
    fixedRatio: false, rotate: 0, lock: true,
  })

  // --- Các mục (2 cột x 4 hàng = 8 mục) ---
  for (let i = 0; i < MAX_ITEMS; i++) {
    const col = i >= 4 ? 1 : 0
    const row = i % 4
    const startX = col === 0 ? COL_LEFT_X : COL_RIGHT_X
    const y = CONTENT_START_Y + row * ROW_GAP

    // Số thứ tự (01, 02,...)
    const numStr = String(i + 1).padStart(2, '0')
    elements.push(makeNumberBox({
      id: nanoid(),
      left: startX, top: y,
      width: NUM_BOX_W, height: NUM_BOX_H,
      fillColor: shapeColor,
      numberText: numStr,
      textColor: '#ffffff',
      fontSize: 14,
    }))

    // Text mục
    elements.push(makeText({
      id: nanoid(),
      left: startX + ITEM_OFFSET_X, top: y + 2,
      width: ITEM_W, height: ITEM_H,
      content: `Mục ${i + 1}`,
      textType: 'item',
      fontSize: 16, color: textColor, fontName,
    }))
  }

  return {
    id: nanoid(10),
    type: 'contents',
    background: baseSlide.background || { type: 'solid', color: '#ffffff' },
    elements,
  }
}

// Xử lý từng template
let totalAdded = 0

TEMPLATES.forEach(({ file, themeColor }) => {
  const filePath = path.join(MOCKS_DIR, file + '.json')
  
  if (!fs.existsSync(filePath)) {
    console.log(`⚠️  Không tìm thấy: ${file}.json`)
    return
  }

  const templateData = JSON.parse(fs.readFileSync(filePath, 'utf8'))
  
  // Kiểm tra đã có contents chưa
  const hasContents = templateData.slides.some(s => s.type === 'contents')
  if (hasContents) {
    console.log(`✅ ${file}: Đã có slide contents, bỏ qua.`)
    return
  }

  // Tìm slide intro có nhiều item nhất để lấy style
  const introSlides = templateData.slides.filter(s => s.type === 'intro')
  if (introSlides.length === 0) {
    console.log(`⚠️  ${file}: Không có slide intro để lấy style.`)
    return
  }

  const bestIntro = introSlides.sort((a, b) => {
    const getItems = s => s.elements.filter(e => (e.textType || (e.text && e.text.textType)) === 'item').length
    return getItems(b) - getItems(a)
  })[0]

  // Tạo slide contents
  const contentsSlide = createContentsSlide(bestIntro, themeColor)

  // Chèn ngay sau slide cover cuối cùng
  const lastCoverIndex = templateData.slides.reduce((acc, s, i) => s.type === 'cover' ? i : acc, -1)
  const insertIndex = lastCoverIndex + 1

  templateData.slides.splice(insertIndex, 0, contentsSlide)

  // Lưu lại
  fs.writeFileSync(filePath, JSON.stringify(templateData, null, 2), 'utf8')
  console.log(`✅ ${file}: Đã thêm slide contents tại vị trí ${insertIndex + 1} (sau ${lastCoverIndex + 1} slide cover)`)
  totalAdded++
})

console.log(`\n🎉 Hoàn thành! Đã thêm slide contents vào ${totalAdded}/${TEMPLATES.length} template.`)
