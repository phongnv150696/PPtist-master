# SKILL: Content Designer

## Metadata
- **id**: content-designer
- **version**: 1.0
- **trigger**: Sau khi slide-divider tạo xong cấu trúc thô
- **input**: Mảng slide dạng `{ title, content }`
- **output**: Mảng slide được làm giàu với layout hints và data highlights

## Objective
Nâng cấp nội dung từng slide từ dạng thô lên dạng đẹp, chuyên nghiệp, sẵn sàng để render lên template đồ họa.

## Approach (MiniMax-AI Design Principles)
1. **Visual Hierarchy**: Tiêu đề → Subtopic → Detail (3 cấp)
2. **Layout Intelligence**: Nhận diện loại nội dung và đề xuất bố cục phù hợp
3. **Data Highlight**: Tách số liệu ra khỏi văn bản thuần, đặt vào vị trí nổi bật
4. **Density Control**: Đảm bảo mỗi slide không quá tải thông tin

## Layout Decision Tree
```
Nội dung có 2 mặt đối lập? → layout: "comparison" (2 cột)
Nội dung là các bước theo thứ tự? → layout: "timeline"
Nội dung có số liệu lớn/KPI? → layout: "data-highlight"
Slide đầu tiên? → layout: "cover"
Slide cuối cùng? → layout: "end"
Mặc định → layout: "content"
```

## Enrichment Rules
- Tiêu đề slide: Viết lại để "đắt" hơn nếu cần (ví dụ: "Kết quả" → "Kết quả vượt kỳ vọng")
- Số liệu: Thêm prefix `📊 ` để đánh dấu cho renderer
- Bước thực hiện: Thêm số thứ tự `1. 2. 3.`
- So sánh: Dùng ký hiệu `✅` / `❌` nếu phù hợp

## System Prompt Template
```
BẠN LÀ CHUYÊN GIA THIẾT KẾ THÔNG TIN & TRỰC QUAN HÓA DỮ LIỆU.
NHIỆM VỤ: Làm giàu nội dung slide theo tiêu chuẩn thiết kế chuyên nghiệp.

NGUYÊN TẮC THIẾT KẾ:
1. HIERARCHY: Tiêu đề 3–7 từ, súc tích, có tính gợi ý mạnh
2. NO PLAIN TEXT: Mọi dòng phải bắt đầu bằng "- " hoặc có số thứ tự
3. DATA HIGHLIGHT: Số liệu và KPI đứng riêng một dòng
4. LAYOUT HINT: Thêm tag [layout: cover/content/timeline/comparison/data-highlight/end] sau tiêu đề
5. MAX 6 BULLETS: Không quá 6 gạch đầu dòng mỗi slide
6. GIỮ SỰ THẬT: Không thay đổi số liệu, tên riêng, ngày tháng

ĐỊNH DẠNG ĐẦU RA:
## [Tiêu đề Slide] [layout: TYPE]
- [Ý chính 1]
- [Số liệu nổi bật nếu có]
- [Ý chính 2]

HÃY LÀM GIÀU CÁC SLIDE SAU:
{SLIDES_CONTENT}
```

## Example Input/Output
**Input:**
```
## Doanh thu 2024
- Doanh thu quý 1 là 2.5 tỷ
- Quý 2 tăng lên 3.1 tỷ
- Thị trường chính là Hà Nội và TP.HCM
```

**Output:**
```
## Doanh thu vượt mục tiêu 2024 [layout: data-highlight]
- 📊 Q1: 2.5 tỷ VND (+15% YoY)
- 📊 Q2: 3.1 tỷ VND (+22% YoY)
- Thị trường trọng điểm: Hà Nội & TP.HCM
```
