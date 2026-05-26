# SKILL: Layout Selector

## Metadata
- **id**: layout-selector
- **version**: 1.0
- **trigger**: Trước khi render từng slide lên template
- **input**: Slide với layout hint từ content-designer
- **output**: AIPPTSlide object với type đúng (cover/content/end/transition)

## Objective
Map giữa layout hint (ngữ nghĩa) và slide type kỹ thuật (cover/content/end) mà hệ thống render hiểu.

## Mapping Table

| Layout Hint | Slide Type | Mô tả |
|-------------|-----------|-------|
| `cover` | `cover` | Trang bìa, slide đầu tiên |
| `content` | `content` | Slide nội dung thông thường |
| `timeline` | `content` | Dùng items có số thứ tự |
| `comparison` | `content` | Dùng text dạng đối chiếu |
| `data-highlight` | `content` | Ưu tiên template có vùng số lớn |
| `end` | `end` | Slide kết thúc, cảm ơn |
| `transition` | `transition` | Slide chuyển tiếp mục |

## Rules
- Slide đầu tiên LUÔN là `cover` dù có hint hay không
- Slide cuối cùng LUÔN là `end` dù có hint hay không
- `transition` chỉ dùng khi có >= 3 nội dung mục lớn
- Mặc định không nhận diện được → `content`

## Data Transformation
```typescript
// Input (từ content-designer)
{ title: "Tổng quan Q1 2024 [layout: data-highlight]", content: "- 📊 ..." }

// Output (cho renderer)
{
  type: "content",
  layoutHint: "data-highlight",
  data: {
    title: "Tổng quan Q1 2024",
    items: ["📊 ..."],
    text: "..."
  }
}
```
