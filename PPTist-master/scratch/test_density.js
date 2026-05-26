const { markdownToSlides } = require('../src/utils/markdownToSlides');

const sampleMarkdown = `
# Báo cáo tình hình an ninh
Báo cáo quý 3 năm 2023.

## I. MỤC TIÊU
Đảm bảo an toàn thông tin.

## II. THỰC TRẠNG
Hệ thống mạng hiện tại.
### 1. Ưu điểm
- Hoạt động ổn định
### 2. Khuyết điểm
- Còn nhiều lỗ hổng
- Nhân sự mỏng

## III. GIẢI PHÁP
Cần có biện pháp khắc phục.

## IV. KẾT LUẬN
Tóm tắt nội dung.
`;

console.log('--- TEST MẬT ĐỘ NỘI DUNG ---');
const slides = markdownToSlides(sampleMarkdown);

slides.forEach((slide, idx) => {
    console.log(`\nSlide ${idx + 1}: [${slide.type}] ${slide.title}`);
    console.log(`Items (${slide.items?.length || 0}):`, slide.items);
    console.log(`Content length: ${slide.content?.length || 0} chars`);
    if (slide.content) {
        console.log(`Preview: ${slide.content.substring(0, 50).replace(/\n/g, ' ')}...`);
    }
});
