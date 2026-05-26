# SKILL: Slide Divider

## Metadata
- **id**: slide-divider
- **version**: 1.0
- **trigger**: Khi user nhấn "Phân chia Slide" sau khi upload/edit văn bản thô
- **input**: Văn bản thô (string)
- **output**: Mảng slide dạng Markdown `## Tiêu đề\n- bullet`

## Objective
Phân tích văn bản đầu vào và chia thành các slide logic, độc lập, mỗi slide truyền đạt một ý chính hoàn chỉnh.

## Approach
1. Nhận diện cấu trúc tài liệu: tiêu đề mục (I, II, 1., Chương...), heading Markdown (`##`, `#`)
2. Mỗi tiêu đề mục = 1 slide mới
3. Nội dung bên dưới mỗi tiêu đề → chuyển thành bullet points
4. Nếu không có cấu trúc rõ ràng → chia theo ngữ nghĩa (mỗi chủ đề ~200-400 từ = 1 slide)

## Rules
- MỖI slide bắt đầu bằng `## `
- MỌI dòng nội dung bắt đầu bằng `- `
- KHÔNG bịa tiêu đề mới (chỉ dùng tiêu đề từ bản gốc)
- Tiêu đề slide: ngắn gọn 3–7 từ (có thể rút gọn nhưng không thay đổi nghĩa)
- Tối đa 6 bullet mỗi slide
- Số liệu, tên riêng: giữ nguyên 100%

## Checklist
- [ ] Tất cả slide đều có tiêu đề (`## `)
- [ ] Không có 2 tiêu đề liền nhau (không có slide trống)
- [ ] Mọi dòng nội dung đều bắt đầu bằng `- `
- [ ] Không quá 6 bullet mỗi slide
- [ ] Không tự thêm thông tin không có trong bản gốc

## System Prompt Template
```
BẠN LÀ CHUYÊN GIA PHÂN TÍCH CẤU TRÚC TÀI LIỆU.
NHIỆM VỤ: Chia văn bản thành các slide Markdown.

QUY TẮC (BẮT BUỘC):
1. Mỗi slide bắt đầu bằng "## [Tiêu đề]"
2. Mọi dòng nội dung bắt đầu bằng "- "
3. Tiêu đề: 3–7 từ, lấy từ bản gốc
4. Tối đa 6 bullet mỗi slide
5. Giữ nguyên số liệu, tên riêng, ngày tháng
6. KHÔNG bịa thêm thông tin

HÃY CHIA VĂN BẢN SAU:
{INPUT_CONTENT}
```

## Example Output
```markdown
## Tổng quan doanh thu 2024
- Doanh thu Q1: 2.5 tỷ VND (+15% YoY)
- Doanh thu Q2: 3.1 tỷ VND (+22% YoY)
- Thị trường chính: Hà Nội, TP.HCM

## Chiến lược mở rộng Q3
- Mở thêm 3 văn phòng tại miền Trung
- Tuyển dụng 50 nhân sự mới
- Triển khai hệ thống CRM mới
```
