import sys
import os
import json
import re
import fitz  # PyMuPDF
from docx import Document
from collections import Counter

def clean_text_spelling(text):
    if not text: return ""
    # Xóa khoảng trắng thừa
    text = re.sub(r'\s+', ' ', text).strip()
    # Thêm dấu cách sau dấu câu nếu thiếu (vd: "biển,đảo" -> "biển, đảo")
    text = re.sub(r'([,.;:!])(?=[^\s\d])', r'\1 ', text)
    return text

def extract_sentences(text):
    if not text: return ""
    
    clean_text = clean_text_spelling(text)
    if not clean_text: return ""
    
    # Đảm bảo nội dung luôn bắt đầu bằng dấu gạch đầu dòng (-, +, *, •)
    if not re.match(r'^([-+*•])\s+', clean_text):
        clean_text = f"- {clean_text}"
        
    sentences = re.split(r'(?<=[.!?])\s+', clean_text)
    sentences = [s.strip() for s in sentences if s.strip()]
    
    if not sentences:
        return clean_text
        
    limit = 2 if len(clean_text) < 100 else 1
    return " ".join(sentences[:limit])

def process_content_structure(blocks):
    """
    Xử lý cấu trúc nội dung: Giữ nguyên tiêu đề và toàn bộ nội dung.
    """
    processed = []
    for line in blocks:
        line = line.strip()
        if not line:
            continue
        processed.append(line)
                
    return "\n\n".join(processed)

def parse_pdf(file_path):
    doc = fitz.open(file_path)
    font_sizes = []
    for page in doc:
        blocks = page.get_text("dict")["blocks"]
        for b in blocks:
            if "lines" in b:
                for l in b["lines"]:
                    for s in l["spans"]:
                        font_sizes.append(round(s["size"]))
    
    if not font_sizes:
        return ""
        
    common_size = Counter(font_sizes).most_common(1)[0][0]
    full_blocks = []
    
    for page in doc:
        blocks = page.get_text("dict")["blocks"]
        blocks.sort(key=lambda x: x["bbox"][1])
        
        for b in blocks:
            if "lines" in b:
                block_text = ""
                max_size = 0
                is_bold = False
                
                for l in b["lines"]:
                    line_text = ""
                    for s in l["spans"]:
                        line_text += s["text"]
                        max_size = max(max_size, s["size"])
                        if s["flags"] & 2:
                            is_bold = True
                    block_text += line_text + " "
                
                block_text = block_text.strip()
                if not block_text:
                    continue
                
                if max_size > common_size * 1.5:
                    full_blocks.append(f"# {block_text}")
                elif max_size > common_size * 1.2 or (is_bold and max_size >= common_size):
                    full_blocks.append(f"## {block_text}")
                else:
                    full_blocks.append(block_text)
                    
    doc.close()
    return process_content_structure(full_blocks)

def parse_docx(file_path):
    from docx.table import Table
    from docx.text.paragraph import Paragraph
    
    doc = Document(file_path)
    full_blocks = []
    
    # Duyệt qua các phần tử con của body để giữ đúng thứ tự xuất hiện
    for child in doc.element.body.iterchildren():
        # Kiểm tra nếu là Paragraph (thẻ kết thúc bằng 'p')
        if child.tag.endswith('p'):
            para = Paragraph(child, doc)
            text = para.text.strip()
            # ⚡ FILTER: Loại bỏ các mốc thời gian, ghi chú nghỉ giải lao và các mục "Điểm", "Câu" rác
            text = re.sub(r'\(\d{1,2}[\.:\s]\d{2}\)', '', text).strip()
            text = re.sub(r'\(Nghỉ giải lao.*?\)', '', text, flags=re.I).strip()
            
            if not text or text.startswith('- Ví dụ:') or text.startswith('Ví dụ:'):
                continue
            if re.match(r'^(Điểm|Câu)\s+\d+', text, re.I):
                continue
            # Kiểm tra xem có phải là dòng bullet không
            clean_text = text.strip()
            is_bullet_line = re.match(r'^([-+*•])\s+', clean_text)
            is_major_marker = re.match(r'^(Phần|Mục|Chương|Lesson|Part)\s+([0-9IVXLCDM]+|[A-Z])(\.|\b|$)', clean_text) or \
                              re.match(r'^([IVXLCDM]+\.|[A-Z]\.)(\s+|$)', clean_text)

            if para.style.name.startswith('Heading 1') and not is_bullet_line and len(clean_text) < 100:
                full_blocks.append(f"# {text}")
            elif para.style.name.startswith('Heading 2') and not is_bullet_line and len(clean_text) < 100:
                # ⚡ CHỐNG VƯỢT CẤP: Nếu là Heading 2 nhưng không phải Marker lớn -> Đẩy xuống ###
                level = "##" if is_major_marker else "###"
                full_blocks.append(f"{level} {text}")
            elif para.style.name.startswith('Heading 3') and not is_bullet_line and len(clean_text) < 100:
                full_blocks.append(f"### {text}")
            else:
                # Nhận diện tiêu đề dựa trên In đậm hoặc Bắt đầu bằng số thứ tự (I., 1., a))
                bold_text_len = sum(len(run.text) for run in para.runs if run.bold)
                is_mostly_bold = bold_text_len > (len(text) * 0.8)
                # Nhận diện tiêu đề dựa trên In đậm hoặc Bắt đầu bằng số thứ tự (I., 1., a))
                bold_text_len = sum(len(run.text) for run in para.runs if run.bold)
                is_mostly_bold = bold_text_len > (len(text) * 0.8)
                
                # Marker chuẩn: I. II., 1. 2., a) b), *
                is_marker = re.match(r'^([IVXLCDM]+\.|[0-9]+\.|[a-z][.)]|\*)', clean_text, re.I)
                
                # Cực kỳ cẩn thận với tiêu đề tự động (in đậm)
                is_likely_title = (is_mostly_bold or clean_text.endswith(':')) and len(clean_text) < 100 and not clean_text.endswith('.')
                
                # CHỈ CHẤP NHẬN TIÊU ĐỀ NẾU LÀ MARKER HOẶC IN ĐẬM NGẮN
                if (is_likely_title or is_marker) and not re.match(r'^([-+•])\s+', clean_text):
                    if is_major_marker:
                        level = "##"
                    elif re.match(r'^[0-9]+\.', clean_text):
                        level = "###"
                    elif re.match(r'^[a-z][.)]', clean_text, re.I):
                        level = "####"
                    elif clean_text.startswith('*') or clean_text.upper().startswith('HƯỚNG DẪN'):
                        level = "#####"
                    elif clean_text.endswith(':'):
                        level = "#####"
                    else:
                        level = "###"
                        
                    full_blocks.append(f"{level} {clean_text}")
                else:
                    # Chỉ áp dụng quy tắc cắt câu cho nội dung thường
                    full_blocks.append(extract_sentences(text))
        
        # Kiểm tra nếu là Table (thẻ kết thúc bằng 'tbl')
        elif child.tag.endswith('tbl'):
            table = Table(child, doc)
            rows = []
            for i, row in enumerate(table.rows):
                row_content = []
                for cell in row.cells:
                    # Lấy text và xóa các ký tự xuống dòng bên trong cell để không làm hỏng bảng MD
                    cell_text = cell.text.strip().replace('\n', ' ')
                    row_content.append(cell_text)
                
                if any(row_content):
                    rows.append("| " + " | ".join(row_content) + " |")
                    # Thêm dòng phân cách sau hàng đầu tiên (header)
                    if i == 0:
                        separator = "| " + " | ".join(["---"] * len(row_content)) + " |"
                        rows.append(separator)
            
            if rows:
                full_blocks.append("\n".join(rows))
                
    return process_content_structure(full_blocks)

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python doc_parser.py <file_path>")
        sys.exit(1)
        
    file_path = sys.argv[1]
    # Nếu có tham số thứ 2 (tên file gốc), ưu tiên dùng nó để lấy đuôi file
    original_name = sys.argv[2] if len(sys.argv) > 2 else file_path
    ext = os.path.splitext(original_name)[1].lower()
    
    try:
        if ext == '.pdf':
            result = parse_pdf(file_path)
        elif ext in ['.docx', '.doc']:
            result = parse_docx(file_path)
        else:
            with open(file_path, 'r', encoding='utf-8') as f:
                result = f.read().strip()
        
        # Trả về kết quả thô cho Node.js
        print(result)
    except Exception as e:
        print(f"Error: {str(e)}", file=sys.stderr)
        sys.exit(1)
