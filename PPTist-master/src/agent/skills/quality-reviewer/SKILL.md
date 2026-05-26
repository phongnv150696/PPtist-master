# SKILL: Quality Reviewer

## Metadata
- **id**: quality-reviewer
- **version**: 1.0
- **trigger**: Sau ContentRefinementAgent, trước khi hiển thị cho user xác nhận
- **input**: Mảng slide đã qua các agent
- **output**: Báo cáo lỗi + danh sách slide đã pass

## Objective
Kiểm soát chất lượng đầu ra trước khi user xem và xác nhận. Bắt các lỗi phổ biến và đề xuất sửa.

## Checklist (Tự động kiểm tra)

### Cấu trúc
- [ ] Slide đầu tiên có type `cover`
- [ ] Slide cuối cùng có type `end`
- [ ] Không có slide trống (không có title và không có content)
- [ ] Không có 2 slide có title giống nhau

### Nội dung
- [ ] Tiêu đề slide ≤ 10 từ
- [ ] Mỗi slide ≤ 6 bullet points
- [ ] Không có bullet point rỗng
- [ ] Không có văn bản thô (dòng không bắt đầu bằng `- ` hoặc số)

### Số lượng
- [ ] Tổng số slide ≤ 30 (cảnh báo nếu > 20)
- [ ] Không có slide nào chỉ có tiêu đề mà không có nội dung

## Warning vs Error

| Loại | Ngưỡng | Hành động |
|------|--------|-----------|
| WARNING | Slide count > 20 | Hiện cảnh báo, vẫn cho tiếp tục |
| ERROR | Slide trống | Tự động loại bỏ hoặc merge |
| ERROR | Tiêu đề > 15 từ | Đề xuất rút gọn |
| WARNING | Bullet > 6 | Đề xuất tách slide |

## Output Schema
```typescript
interface QualityReport {
  passed: boolean
  totalSlides: number
  errors: Array<{ slideIndex: number; issue: string; severity: 'error' | 'warning' }>
  suggestions: string[]
  cleanedSlides: SlideDraft[]
}
```
