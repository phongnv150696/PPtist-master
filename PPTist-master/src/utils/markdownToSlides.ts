/**
 * Parse Markdown thành mảng SlideDraft[]
 * 
 * Quy tắc phân cấp LOGIC MỚI:
 * - `# `   → Trang bìa (Cover) - Duy nhất 1 slide đầu
 * - `## `  → Tên Phần/Chương (Section Transition) - Tạo slide chuyển phần + Mục lục con
 * - `### ` → Tiêu đề Slide nội dung (Slide Title) - Mỗi ### là 1 slide
 * - `#### `→ Tiêu đề phụ (Subtitle) hoặc Nhóm nội dung trong slide
 */

export interface SlideDraft {
  title: string
  subtitle?: string
  content: string
  /** 
   * ⚡ SMART TYPE DETECTION:
   * - 'cover'    → Slide đầu tiên (trang bìa)
   * - 'contents' → Slide thứ hai nếu có nhiều mục (mục lục)
   * - 'content'  → Các slide nội dung thông thường
   * - 'end'      → Slide cuối cùng (kết thúc)
   * - 'transition' → Slide chuyển tiếp giữa các phần lớn
   * 
   * Tự động phát hiện dựa trên vị trí và nội dung tiêu đề.
   */
  type?: 'cover' | 'contents' | 'content' | 'end' | 'transition' | 'intro'
  /**
   * ⚡ FIXED MARKER DETECTION:
   * Nếu tiêu đề chứa nhãn cố định như "Mục I", "Phần II", "Chương 1"...
   * thì đánh dấu để AI không ghi đè lên template.
   */
  isFixedMarker?: boolean
  /**
   * ⚡ ITEMS ARRAY:
   * Danh sách các mục con để AI thực hiện Smart Mapping (chọn slide mẫu theo số lượng ô).
   */
  items?: string[]
  /**
   * ⚡ SECTION BADGE:
   * Quy tắc ngầm dùng để đánh dấu nhóm cho slide mà không hiện lên template (vd: Phần Mở đầu)
   */
  badge?: string
  /**
   * ⚡ LAYOUT HINT:
   * Gợi ý bố cục thiết kế cho slide (so sánh, dòng thời gian, số liệu lớn,...)
   */
  layoutHint?: string
}

const MERGE_SIBLING_THRESHOLD = 1200 // TĂNG MẠNH từ 350 lên 1200: Để gộp các slide nhỏ lại với nhau, giảm tổng số lượng slide.
const isStrictItemMapping = false // Đặt mặc định là false để tránh mất nội dung khi hiển thị/gộp

// ─── Ngưỡng tối thiểu để tạo slide Transition ──────────────────
// Một slide transition chỉ được tạo nếu đáp ứng ÍT NHẤT 1 điều kiện:
// 1. Có >= MIN_TRANSITION_CHILDREN con có nội dung thực chất (>= MIN_CHILD_CONTENT_LENGTH ký tự)
// 2. Bản thân node có content trực tiếp >= MIN_DIRECT_CONTENT ký tự
const MIN_TRANSITION_CHILDREN = 2       // Cần ít nhất 2 mục con có nội dung
const MIN_CHILD_CONTENT_LENGTH = 20     // Mỗi mục con cần ít nhất 20 ký tự (loại trừ tiêu đề trống)
const MIN_DIRECT_CONTENT = 50           // Hoặc node tự có 50 ký tự nội dung trực tiếp

/**
 * ⚡ Kiểm tra xem một node ## có đủ điều kiện để tạo slide Transition không.
 * Điều kiện: phải có ít nhất MIN_TRANSITION_CHILDREN con có nội dung thực chất,
 * HOẶC bản thân node có nội dung trực tiếp >= MIN_DIRECT_CONTENT ký tự.
 *
 * Mục đích: Ngăn tạo slide rỗng kiểu "III. ĐỐI TƯỢNG", "IV. PHƯƠNG PHÁP"
 * khi các mục này không có nội dung chi tiết bên dưới.
 */
function shouldCreateTransitionSlide(node: SectionNode): boolean {
  const title = node.title.trim()
  // Điều kiện 1: Bản thân node có nội dung trực tiếp đủ dài
  const directContent = flattenNodeContent(node)
  
  // Kiểm tra xem tiêu đề có chứa từ khóa của chương lớn/phần lớn không
  const isMajorChapter = /^(Phần|Chương|Part|Chapter|Bài|Lời\s+mở\s+đầu|Mục\s+lục|Kết\s+luận|Mở\s+đầu|Tổng\s+kết)\b/i.test(title)

  // Điều kiện 2: Có đủ số mục con CÓ NỘI DUNG THỰC SỰ
  const meaningfulChildren = node.children.filter(child => {
    const childContent = flattenNodeContent(child)
    const hasDirectContent = childContent.length >= MIN_CHILD_CONTENT_LENGTH
    const hasGrandChildren = child.children.length > 0
    return hasDirectContent || hasGrandChildren
  })

  if (isMajorChapter) {
    // Chương lớn: Chỉ cần có ít nhất 1 mục con hoặc nội dung trực tiếp >= 30 ký tự
    return meaningfulChildren.length >= 1 || directContent.length >= 30
  } else {
    // Không phải chương lớn (ví dụ: "I. MỤC ĐÍCH YÊU CẦU"):
    // Siết chặt điều kiện: Chỉ tạo slide transition nếu có ít nhất 4 mục con thực sự (tập hợp lớn)
    // HOẶC nội dung trực tiếp siêu dài (>= 150 ký tự)
    return meaningfulChildren.length >= 4 || directContent.length >= 150
  }
}

/**
 * ⚡ Tiền xử lý các văn bản có cấu trúc tiêu đề bị ngược (Inverted Headings).
 * Ví dụ: Chương/Phần dùng H3 (### Phần một: ...) còn các Mục con dùng H2 (## I. Mục đích...).
 * Chuyển các H3 đại diện cho Chương/Phần thành H2 (##), chuyển các H2 (các mục) thành H3 (###),
 * và hạ các H3/H4 thông thường thành H4/H5 để giữ đúng cấu trúc cây phân cấp hoàn hảo.
 */
function preprocessInvertedHeadings(md: string): string {
  const hasH3Chapter = /^\s*###\s+(?:Phần|Chương|Part|Chapter|Bài)\s+/im.test(md)
  const hasH2Section = /^\s*##\s+(?:[IVXLCDM\d]+|[\d]+)\b/im.test(md)

  if (hasH3Chapter && hasH2Section) {
    console.log('[PREPROCESS] Detected inverted heading hierarchy (H3 chapters, H2 sections). Swapping...')
    const lines = md.split('\n')
    const processedLines = lines.map(line => {
      const trimmed = line.trim()
      if (!trimmed) return line

      const match = trimmed.match(/^(#{1,5})\s+(.*)$/)
      if (!match) return line

      const hashCount = match[1].length
      const title = match[2].trim()

      if (hashCount === 1) {
        return line // H1 giữ nguyên
      }
      if (hashCount === 2) {
        // H2 (các mục) -> chuyển thành H3 (các slide nội dung)
        return `### ${title}`
      }
      if (hashCount === 3) {
        // H3 (nếu là Chương/Phần/Bài) -> chuyển thành H2 (các slide chuyển phần / transition)
        const isChapter = /^(Phần|Chương|Part|Chapter|Bài|Lời mở đầu|LỜI MỞ ĐẦU|Mục lục|MỤC LỤC)\b/i.test(title)
        if (isChapter) {
          return `## ${title}`
        } else {
          // H3 thông thường -> hạ cấp thành H4
          return `#### ${title}`
        }
      }
      if (hashCount === 4) {
        // H4 -> hạ cấp thành H5
        return `##### ${title}`
      }
      if (hashCount === 5) {
        // H5 -> hạ cấp thành H6
        return `###### ${title}`
      }
      return line
    })

    return processedLines.join('\n')
  }

  return md
}

/**
 * Parse Markdown text thành mảng SlideDraft
 * Hoạt động hoàn toàn ở client, không gọi AI
 */
export function markdownToSlides(md: string): SlideDraft[] {
  if (!md) return []
  if (typeof md !== 'string') {
    // console.error('[markdownToSlides] Expected string, got:', typeof md, md)
    return []
  }
  if (!md.trim()) return []

  // ⚡ Tiền xử lý cấu trúc tiêu đề bị ngược
  const normalizedMd = preprocessInvertedHeadings(md)

  // Bước 1: Parse dòng thành cấu trúc cây (Phần > Mục > Tiểu mục > Nội dung)
  const root: SectionNode[] = parseToTree(normalizedMd)

  // Bước 2: Chuyển cây thành slide
  const slides = treeToSlides(root)

  // Bước 3: Làm sạch và trích xuất layoutHint
  for (const slide of slides) {
    slide.content = slide.content.trim()
    slide.title = slide.title.trim()
    
    // Trích xuất layoutHint từ tiêu đề dưới dạng [layout: TYPE]
    const match = slide.title.match(/\[layout:\s*(\w[\w-]*)\]/)
    if (match) {
      slide.layoutHint = match[1]
      slide.title = slide.title.replace(match[0], '').trim()
    } else {
      slide.layoutHint = 'content'
    }

    if (slide.subtitle) slide.subtitle = slide.subtitle.trim()
  }

  // Bước 4: ⚡ Tự động nhận diện loại slide (cover, contents, content, end, transition)
  const detected = detectSlideTypes(slides)

  // Bước 5: ⚡ ÉP MẬT ĐỘ (DENSITY): Gộp các slide quá ngắn
  const dense = mergeSparseSlides(detected)

  // Bước 6: ⚡ LÀM GIÀU NỘI DUNG: Tự động bổ sung bullet cho slide thiếu nội dung
  const enriched = enrichSparseSlides(dense)

  // Bước 7: ⚡ ÉP SỐ LƯỢNG SLIDE XUỐNG KHOẢNG 30-40 (NẾU VẪN CÒN QUÁ NHIỀU)
  return compressSlides(enriched, 40)
}

// ─── Cấu trúc cây ──────────────────────────────
interface SectionNode {
  level: 1 | 2 | 3 | 4 | 5 // #=1, ##=2, ###=3, ####=4, #####=5
  title: string
  content: string[] // Nội dung thô (dòng không phải heading)
  children: SectionNode[] // Các node con
  badge?: string
}

function shortenTitle(title: string): string {
  if (!title) return ''
  const t = title.trim().replace(/^[\-\*•]+\s+/, '')
  return t
}

/**
 * Parse Markdown thành cây SectionNode
 */
function parseToTree(md: string): SectionNode[] {
  const root: SectionNode[] = []
  const stack: SectionNode[] = [] // Stack để theo dõi parent-child

  const lines = md.split('\n')

  for (const rawLine of lines) {
    const trimmed = rawLine.trim()
    if (!trimmed) continue

    // Nhận diện heading
    const headingMatch = trimmed.match(/^(#{1,5})\s+(.+)/)
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3 | 4 | 5
      let title = headingMatch[2].trim()

      // ⚡ PRUNING: Xử lý "Phần một, Phần hai..."
      if (level >= 3 && /^(Phần|Mục)\s+(một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|I|II|III|IV|V)/i.test(title)) {
        // Nếu tiêu đề có dạng "Phần một: Tiêu đề thực", ta cắt bỏ phần tiền tố
        if (title.includes(':')) {
          const suffix = title.split(':').slice(1).join(':').trim()
          // Nếu phần sau dấu hai chấm chỉ là "NỘI DUNG", "TIỂU MỤC"... -> Bỏ qua hoàn toàn
          if (/^(Nội dung|Tiểu mục|Mục lục|Kế hoạch|Kết luận|Giới thiệu)$/i.test(suffix)) {
            continue
          }
          title = suffix
        }
        else {
          // Nếu chỉ là "Phần một" trơ trọi -> Bỏ qua hoàn toàn
          continue
        }
      }

      // Cho phép tất cả các cấp độ tiêu đề

      const node: SectionNode = {
        level,
        title,
        content: [],
        children: []
      }

      // Pop stack cho đến khi tìm đúng parent
      while (stack.length > 0 && stack[stack.length - 1].level >= level) {
        stack.pop()
      }

      if (stack.length === 0) {
        // Root level
        root.push(node)
      }
      else {
        // Con của node cuối trong stack
        stack[stack.length - 1].children.push(node)
      }

      stack.push(node)
      continue
    }

    // Nội dung thường → thêm vào node hiện tại (cuối stack)
    if (stack.length > 0) {
      stack[stack.length - 1].content.push(rawLine)
    }
  }

  return root
}

function flattenNodeContent(node: SectionNode): string {
  // Chỉ lấy nội dung trực tiếp của node này
  const content = node.content.join('\n').trim()
  return content
}

/**
 * Tạo nội dung tóm tắt (danh sách các mục con) cho slide Phần (#)
 */
function generateSummaryContent(node: SectionNode): string {
  let content = node.content.join('\n').trim()

  if (node.children.length > 0) {
    if (content) content += '\n\n'
    // Liệt kê tiêu đề các mục con (##)
    const summary = node.children
      .map(child => `- ${child.title}`)
      .join('\n')
    content += summary
  }

  return content
}

/**
 * Chuyển cây SectionNode thành mảng SlideDraft
 * Áp dụng luật gộp thông minh
 */
function treeToSlides(nodes: SectionNode[]): SlideDraft[] {
  const slides: SlideDraft[] = []

  for (const node of nodes) {
    if (node.level === 1) {
      // # (Cấp 1) → LUÔN LÀ TRANG BÌA (COVER)
      slides.push({
        title: shortenTitle(node.title),
        subtitle: 'Bản thuyết trình chuyên nghiệp',
        content: flattenNodeContent(node),
        type: 'cover',
        badge: 'Trang bìa'
      })
      // Xử lý các con (##, ###)
      slides.push(...processChildren(node.children))
    }
    else if (node.level === 2) {
      // ## (Cấp 2) → SLIDE CHUYỂN PHẦN (TRANSITION)
      // ⚡ CHỈ TẠO NẾU NODE CÓ NỘI DUNG THỰC CHẤT (kiểm tra shouldCreateTransitionSlide)
      // Điều này ngăn tạo slide rỗng như "III. ĐỐI TƯỢNG", "V. THỜI GIAN"...
      if (shouldCreateTransitionSlide(node)) {
        // Lọc: chỉ liệt kê các con có nội dung thực chất vào content mục lục
        const meaningfulChildTitles = node.children
          .filter(c => flattenNodeContent(c).length >= MIN_CHILD_CONTENT_LENGTH || c.children.length > 0)
          .slice(0, 6)
          .map(c => `- ${c.title}`)
        
        const directContent = flattenNodeContent(node)
        const transitionContent = meaningfulChildTitles.length > 0
          ? meaningfulChildTitles.join('\n')
          : directContent

        slides.push({
          title: shortenTitle(node.title),
          subtitle: 'Nội dung trọng tâm',
          content: transitionContent,
          items: node.children
            .filter(c => flattenNodeContent(c).length >= MIN_CHILD_CONTENT_LENGTH || c.children.length > 0)
            .slice(0, 6).map(c => c.title),
          type: 'transition',
          badge: node.title
        })
        // Xử lý các con (###)
        slides.push(...processChildren(node.children))
      } else {
        // ⚡ KHÔNG tạo slide transition rỗng:
        // Xử lý trực tiếp các con với badge từ node cha để theo dõi nhóm
        const childSlides = processChildren(node.children)
        if (childSlides.length > 0) {
          childSlides.forEach(s => {
            // Gán badge của node cha để grouping logic vẫn hoạt động đúng
            if (!s.badge) s.badge = node.title
          })
          slides.push(...childSlides)
        } else {
          // ⚡ ĐẶC BIỆT: Nếu H2 không có node con nào, nhưng bản thân node có nội dung trực tiếp
          // thì không được vứt bỏ! Hãy biến nó thành một slide nội dung (content) thông thường.
          const directContent = flattenNodeContent(node)
          if (directContent.trim().length > 0) {
            slides.push({
              title: shortenTitle(node.title),
              subtitle: '',
              content: directContent,
              type: 'content',
              badge: node.title
            })
          }
        }
      }
    }
    else if (node.level === 3) {
      // ### (Cấp 3) → SLIDE NỘI DUNG CHI TIẾT
      slides.push(...processSection(node, 'content'))
    }
    else {
      // ####... gộp vào nội dung
      slides.push(...processSection(node, 'content'))
    }
  }

  return slides
}

/**
 * Gộp các slide ## liền kề có dung lượng nhỏ (< 200 ký tự) vào 1 slide
 * Ví dụ: I (150 ký tự), II (100 ký tự), III (80 ký tự) → gộp thành 1 slide
 */
function mergeAdjacentSmallSections(slides: SlideDraft[]): SlideDraft[] {
  if (slides.length <= 1) return slides

  const merged: SlideDraft[] = []
  let buffer: SlideDraft[] = []

  for (const slide of slides) {
    const totalSize = slide.title.length + (slide.subtitle?.length || 0) + slide.content.length
    const isProtectedMarker = /^(?:Mục\s+)?(?:[IVXLCDM]+|[\d]+)(?:\.|\:|$)/i.test(slide.title)

    if (totalSize <= MERGE_SIBLING_THRESHOLD && !isProtectedMarker) {
      // Slide nhỏ → đưa vào buffer để gộp
      buffer.push(slide)
    }
    else {
      // Slide lớn → flush buffer trước, rồi thêm slide này
      if (buffer.length > 0) {
        merged.push(mergeSlideGroup(buffer))
        buffer = []
      }
      merged.push(slide)
    }
  }

  // Flush buffer cuối
  if (buffer.length > 0) {
    merged.push(mergeSlideGroup(buffer))
  }

  return merged
}

/**
 * Gộp một nhóm slide nhỏ thành 1 slide
 * Các mục đồng cấp: mỗi mục giữ nguyên heading ## của nó trong content
 * Vì các mục đều đồng cấp (I, II, III...), không cần tiêu đề chính
 * → title để rỗng, subtitle để rỗng, chỉ có content chứa các ## heading
 */
/**
 * Trích xuất tiêu đề từ nội dung (Lấy 2 tiểu đề **...** đầu tiên)
 */
function extractTitleFromContent(content: string): string {
  if (!content) return ''
  // Tìm các đoạn nằm trong dấu **
  const matches = content.match(/\*\*(.+?)\*\*/g)
  let result = ''
  if (matches && matches.length >= 2) {
    const t1 = matches[0].replace(/\*\*/g, '').replace(/:$/, '').trim()
    const t2 = matches[1].replace(/\*\*/g, '').replace(/:$/, '').trim()
    result = `${t1} & ${t2}`
  }
  else if (matches && matches.length === 1) {
    result = matches[0].replace(/\*\*/g, '').replace(/:$/, '').trim()
  }

  // Truncate if too long (> 70 chars)
  if (result.length > 70) {
    result = result.substring(0, 67) + '...'
  }
  return result
}

function mergeSlideGroup(group: SlideDraft[]): SlideDraft {
  if (group.length === 0) return { title: '', subtitle: '', content: '' }
  if (group.length === 1) return group[0]

  const first = group[0]
  let mergedContent = first.content.trim()

  // Duyệt từ slide thứ 2 trở đi
  for (let i = 1; i < group.length; i++) {
    const s = group[i]
    const sContent = s.content.trim()
    if (mergedContent) mergedContent += '\n\n'

    // Chỉ thêm tiêu đề vào content nếu nó khác với tiêu đề chính của slide
    // KHÔNG THÊM ## hoặc ### để tránh lẫn tiêu đề
    if (sContent) mergedContent += sContent
  }

  // Gộp items từ tất cả các slide trong nhóm
  const allItems: any[] = []
  group.forEach(s => {
    if (s.items && Array.isArray(s.items)) {
      allItems.push(...s.items)
    }
    else if (s.content) {
      // Fallback: trích xuất từ content nếu items rỗng
      const extracted = s.content.split('\n').map(l => {
        const clean = l.replace(/^[-+*•]\s+/, '').trim()
        const match = clean.match(/^(\*\*|)(.+?)(\*\*|)\s*[:：\-]\s*(.+)$/)
        if (match) return { title: match[2].trim(), text: match[4].trim() }
        return { title: '', text: clean }
      }).filter(l => l.text)
      allItems.push(...extracted)
    }
  })

  return {
    title: first.title,
    subtitle: first.subtitle || '',
    content: mergedContent,
    items: allItems,
    type: first.type
  }
}

/**
 * Xử lý danh sách các node con của 1 Phần/Mục
 */
function processChildren(children: SectionNode[], sectionType: SlideDraft['type'] = 'content'): SlideDraft[] {
  const slides: SlideDraft[] = []
  children.forEach(child => {
    slides.push(...processSection(child, sectionType))
  })
  return slides
}

/**
 * Xử lý đệ quy một node và các node con của nó
 */
function processSection(node: SectionNode, sectionType: SlideDraft['type'] = 'content'): SlideDraft[] {
  const slides: SlideDraft[] = []
  const ownContent = node.content.join('\n').trim()
  const title = shortenTitle(node.title)

  if (node.children.length > 0 && node.level <= 2 && sectionType !== 'intro' && sectionType !== 'end') {
    // ⚡ TẠO SLIDE TÓM TẮT CHUYỂN MỤC:
    // Chỉ tạo nếu có đủ số mục con có nội dung thực chất
    const validChildren = node.children.filter(c => {
      return c.title && c.title.length > 5 &&
        (flattenNodeContent(c).length >= MIN_CHILD_CONTENT_LENGTH || c.children.length > 0)
    })
    if (validChildren.length >= MIN_TRANSITION_CHILDREN) { // CHỈ TẠO SLIDE TÓM TẮT NẾU CÓ TỪ 2 MỤC CON CÓ NỘI DUNG TRỞ LÊN
      const summaryContent = validChildren.slice(0, 6).map(c => `- ${c.title}`).join('\n')
      slides.push({
        title,
        subtitle: 'Nội dung chính',
        content: summaryContent,
        items: validChildren.slice(0, 6).map(c => c.title),
        type: 'transition', // Đánh dấu là slide chuyển tiếp/tóm tắt mục
        badge: node.badge
      })
    }
  }

  // 1. Xử lý nội dung của chính node này
  if (ownContent) {
    // ⚡ Cho intro/end: dùng splitByBullets để phân tách items[] chuẩn xác,
    // sau đó ép lại type đúng (tránh bị ghi đè thành 'content')
    if (sectionType === 'intro' || sectionType === 'end') {
      const splitSlides = splitByBullets(title, ownContent, '', sectionType)
      splitSlides.forEach(s => {
        s.type = sectionType 
        if (node.badge) s.badge = node.badge
      })
      slides.push(...splitSlides)
    }
    else {
      const splitSlides = splitByBullets(title, ownContent, '', sectionType)
      splitSlides.forEach(s => {
        if (node.badge) s.badge = node.badge
      })
      slides.push(...splitSlides)
    }
  }
  // 2. Xử lý các con thành các slide riêng biệt (Đệ quy)
  const processedChildren = mergeEmptyChildren(node.children)
  processedChildren.forEach(child => {
    // ⚡ TRUYỀN CỜ (sectionType) XUỐNG CHO CÁC CON ĐỂ KHÔNG BỊ MẤT NHÃN INTRO/END
    const childSlides = processSection(child, sectionType)
    
    // Gán title/subtitle cho các slide con
    childSlides.forEach(s => {
      if (child.badge) s.badge = child.badge
      if (!s.subtitle) {
        s.subtitle = s.title
        s.title = title
      }
      slides.push(s)
    })
  })

  return slides
}


/**
 * Chia nội dung theo bullet (-, +, *) thành nhiều slide
 * Mỗi bullet là 1 content riêng, gộp với title chính
 * @param mainTitle Tiêu đề chính (##)
 * @param content Nội dung thô chứa các bullet
 * @param subtitle Tiêu đề phụ (###) nếu có
 */
function splitByBullets(mainTitle: string, content: string, subtitle?: string, sectionType: SlideDraft['type'] = 'content'): SlideDraft[] {
  const slides: SlideDraft[] = []

  // Tách các dòng và loại bỏ trùng lặp triệt để
  const rawLines = content.split('\n').map(l => l.trim()).filter(l => l)

  // ⚡ CẢI TIẾN TRÍCH XUẤT ITEMS CHUẨN XÁC (Tách các ý bị gộp trên cùng 1 dòng)
  // Xử lý trường hợp: "- 1. Mục đích - Giáo dục... - 2. Yêu cầu..." trên cùng 1 dòng
  let lines: string[] = []
  rawLines.forEach(line => {
    if (line.length > 80) {
      // Tìm các dấu hiệu bắt đầu ý mới (Ví dụ: " - ", ". - ", " 1. ", " 2. ")
      // Split theo dạng: " - " (có khoảng trắng trước và sau), hoặc "1. " nếu trước đó là dấu câu
      const splitRegex = /(?:\s+[-+*•]\s+)|(?<=[.!?])\s+(?=\d+\.\s+)/g
      const parts = line.split(splitRegex)

      parts.forEach((part, idx) => {
        let cleanPart = part.trim()
        if (cleanPart) {
          // Khôi phục lại dấu bullet nếu nó bị mất do split, ngoại trừ ý đầu tiên (đã có sẵn)
          if (idx > 0 && !/^[-+*•\d\.]+\s/.test(cleanPart)) {
            cleanPart = '- ' + cleanPart
          }
          lines.push(cleanPart)
        }
      })
    }
    else {
      lines.push(line)
    }
  })

  // ⚡ DE-DUPLICATION: Loại bỏ các dòng giống hệt nhau
  lines = Array.from(new Set(lines))

  // ⚡ TITLE FILTERING: Loại bỏ dòng trùng với tiêu đề chính hoặc tiêu đề phụ
  lines = lines.filter(l => {
    const cleanLine = l.replace(/^[-+*•]\s+/, '').trim()
    return cleanLine !== mainTitle.trim() && cleanLine !== (subtitle || '').trim()
  })

  // ⚡ CẢI TIẾN: Luôn đảm bảo nội dung được bulletize để Mapping Items dễ dàng hơn
  const hasBullets = lines.some(l => /^[-+*•\d\.]+\s/.test(l))
  let processedLines = lines
  if (!hasBullets && lines.length > 0) {
    // Nếu chỉ có 1 dòng dài, chia theo câu. Nếu có nhiều dòng, mỗi dòng là 1 bullet.
    if (lines.length === 1 && lines[0].length > 100) {
      const allSentences = lines[0].match(/[^.!?]+[.!?]+/g) || [lines[0]]
      processedLines = allSentences.map(s => '- ' + s.trim())
    }
    else {
      processedLines = lines.map(l => l.startsWith('-') ? l : '- ' + l)
    }
  }

  // ⚡ XÓA NỘI DUNG GỘP (content) KHI ĐÃ CÓ ITEMS ĐỂ ÉP KHUÔN TEMPLATE
  // Phục hồi lại = true để ép việc phân tách item ra các hộp text riêng biệt (như chức năng ban đầu)
  const isStrictItemMapping = false // Đặt mặc định là false để tránh mất nội dung khi hiển thị/gộp

  const bulletGroups: string[][] = []
  let currentGroup: string[] = []

  for (const line of processedLines) {
    const t = line.trim()
    const isStandardBullet = /^[-+*•]\s/.test(t)
    const isVerbalBullet = /^(Một|Hai|Ba|Bốn|Năm|Sáu|Bảy|Tám|Chín|Mười)\s+là\s*,?\s*/i.test(t)
    const isBullet = isStandardBullet || isVerbalBullet

    // Nếu là bullet mới hoặc group đã quá 8 dòng -> Tách slide
    if (isBullet) {
      const firstIsBullet = currentGroup.length > 0 && (/^[-+*•]\s/.test(currentGroup[0]) || /^(Một|Hai|Ba|Bốn|Năm|Sáu|Bảy|Tám|Chín|Mười)\s+là\s*,?\s*/i.test(currentGroup[0].trim()))

      // ⚡ GIẢM GIỚI HẠN: Nếu group hiện tại đã có 10 mục (Thay vì 5)
      // HOẶC nếu dòng hiện tại quá dài (> 500 ký tự), ta tách slide ngay để không bị tràn
      if (currentGroup.length >= 10 || (currentGroup.length > 0 && !firstIsBullet) || t.length > 500) {
        if (currentGroup.length > 0) bulletGroups.push([...currentGroup])
        currentGroup = [line]
      }
      else {
        currentGroup.push(line)
      }

      // ⚡ ĐẶC BIỆT: Nếu dòng hiện tại CỰC KỲ DÀI (> 300 ký tự), ta ép tách thành các slide riêng ngay lập tức
      if (currentGroup.length === 1 && t.length > 300) {
        const sentences = t.replace(/^[-+*•]\s+/, '').match(/[^.!?]+[.!?]+/g) || [t]
        if (sentences.length > 1) {
          bulletGroups.push([currentGroup[0]]) 
          currentGroup = [] 
          sentences.forEach(s => bulletGroups.push(['- ' + s.trim()]))
        }
      }
    }
    else {
      if (currentGroup.length > 0) {
        currentGroup.push(line)
      }
      else {
        currentGroup = [line]
      }

      // Nếu text thường quá dài (> 300 ký tự), tách slide ngay để không tràn khung
      if (line.length > 300) {
        const sentences = line.match(/[^.!?]+[.!?]+/g) || [line]
        if (sentences.length > 1) {
          if (currentGroup.length > 0) bulletGroups.push(currentGroup)
          sentences.forEach(s => bulletGroups.push(['- ' + s.trim()]))
          currentGroup = []
        }
        else {
          bulletGroups.push(currentGroup)
          currentGroup = []
        }
      }
    }
  }
  if (currentGroup.length > 0) {
    bulletGroups.push(currentGroup)
  }

  if (bulletGroups.length === 0) {
    const items = content.split('\n').map(l => {
      const clean = l.replace(/^[-+*•]\s+/, '').trim()
      // Regex hỗ trợ cả dấu : và dấu - làm vách ngăn tiêu đề (ví dụ: "Mục đích: ..." hoặc "Yêu cầu - ...")
      const match = clean.match(/^(\*\*|)(.+?)(\*\*|)\s*[:：\-]\s*(.+)$/)
      if (match) {
        const title = match[2].trim()
        const text = match[4].trim()
        // Chỉ coi là tiêu đề nếu tiêu đề ngắn (< 50 ký tự)
        if (title.length < 50) return { title, text }
      }
      return { title: '', text: clean }
    }).filter(l => l.text)

    slides.push({
      title: mainTitle,
      subtitle: subtitle || '',
      content: isStrictItemMapping ? '' : content,
      items: items as any,
      type: sectionType
    })
    return slides
  }

  // Tạo các slide từ group
  bulletGroups.forEach(group => {
    let sTitle = mainTitle
    const sSubtitle = subtitle || ''

    const groupContent = group.join('\n')

    // ⚡ TỰ ĐỘNG LẤY TIÊU ĐỀ: Chỉ khi tiêu đề hiện tại quá chung chung hoặc rỗng
    const cleanTitle = sTitle.trim()
    const isMarker = /^[IVXLCDM]+\./i.test(cleanTitle) ||
      /^\d+\./.test(cleanTitle) ||
      /^(Phần|Mục|Chương|Lesson|Part)/i.test(cleanTitle)

    const isGeneric = !cleanTitle ||
      cleanTitle.toLowerCase() === 'giới thiệu' ||
      cleanTitle.toLowerCase() === 'nội dung' ||
      cleanTitle.toLowerCase() === 'nội dung chi tiết' ||
      cleanTitle.toLowerCase() === 'phần tiếp theo'

    // Nếu có marker thì KHÔNG bao giờ override
    if (!isMarker && isGeneric) {
      const extracted = extractTitleFromContent(groupContent)
      if (extracted) sTitle = extracted
    }

    // Nếu có nhiều slide cho cùng 1 tiêu đề, đánh số hoặc ghi chú "tiếp theo"
    const finalSubtitle = sSubtitle
    const finalTitle = sTitle

    // ⚡ RULE: Lấy 1 câu (nếu dài) hoặc 2 câu (nếu ngắn < 100 char) cho mỗi bullet
    // ⚡ TRUNCATE: Nếu sau khi xử lý vẫn > 250 char, cắt ngắn bằng ...
    const processedGroup = group.map(l => {
      let text = l
      const isBullet = /^[-+*•]\s/.test(l.trim()) || /^(Một|Hai|Ba|Bốn|Năm|Sáu|Bảy|Tám|Chín|Mười)\s+là\s*,?\s*/i.test(l.trim())
      if (isBullet) {
        const sentences = l.match(/[^.!?]+[.!?]+/g) || [l]
        const limit = l.length < 100 ? 2 : 1
        if (sentences.length > limit) text = sentences.slice(0, limit).join(' ').trim()
      }

      if (text.length > 500) {
        const part = text.substring(0, 500)
        const lastSpace = part.lastIndexOf(' ')
        text = text.substring(0, lastSpace > 450 ? lastSpace : 497).trim() + '...'
      }
      return text
    })

    slides.push({
      title: finalTitle,
      subtitle: finalSubtitle,
      content: isStrictItemMapping ? '' : processedGroup.join('\n'),
      items: processedGroup.map(l => {
        const clean = l.replace(/^[-+*•]\s+/, '').trim()
        const match = clean.match(/^(\*\*|)(.+?)(\*\*|)\s*[:：\-]\s*(.+)$/)
        if (match) {
          const itTitle = match[2].trim()
          const itText = match[4].trim()
          if (itTitle.length < 50) return { title: itTitle, text: itText }
        }
        return { title: '', text: clean }
      }).filter(l => l.text) as any,
      type: sectionType
    })
  })

  return slides
}

/**
 * Gộp các ### con không có content vào ### trước đó
 */
function mergeEmptyChildren(children: SectionNode[]): SectionNode[] {
  const merged: SectionNode[] = []

  for (const child of children) {
    const hasContent = flattenNodeContent(child).length >= 20
    const isProtectedMarker = /Mục\s+[IVXLCDM\d]+/i.test(child.title)
    const isMarker = isFixedMarker(child.title) || isProtectedMarker

    if (!hasContent && !isMarker && merged.length > 0) {
      // Gộp vào node trước
      const prev = merged[merged.length - 1]
      // Thêm title làm bullet in đậm vào content
      if (prev.content.length > 0) {
        prev.content.push(`- **${child.title}**`)
      }
      else {
        prev.content = [`- **${child.title}**`]
      }
    }
    else {
      merged.push({ ...child, content: [...child.content] })
    }
  }

  return merged
}

// ═══════════════════════════════════════════════════════════════
// ⚡ SMART SLIDE TYPE DETECTION
// ═══════════════════════════════════════════════════════════════

/**
 * Regex nhận diện nhãn cố định (Fixed Markers) trong tiêu đề
 * Các mẫu: "Mục I", "Phần II", "Chương 1", "I.", "II.", "1.", "2."
 * Hỗ trợ cả tiếng Việt và tiếng Anh
 */
const FIXED_MARKER_PATTERNS = [
  /^Mục\s+[IVXLCDM\d]+/i, // Mục I, Mục II, Mục 1
  /^Phần\s+[IVXLCDM\d]+/i, // Phần I, Phần II, Phần 1
  /^Chương\s+\d+/i, // Chương 1, Chương 2
  /^Bài\s+\d+/i, // Bài 1, Bài 2
  /^Lesson\s+\d+/i, // Lesson 1, Lesson 2
  /^Section\s+[IVXLCDM\d]+/i, // Section I, Section 1
  /^Chapter\s+\d+/i, // Chapter 1, Chapter 2
  /^Part\s+[IVXLCDM\d]+/i, // Part I, Part II
  /^[IVXLCDM]+[\.\:]\s+\S/, // I. Nội dung, II: Phân tích
  /^\d+[\.\:]\s+\S/, // 1. Giới thiệu, 2: Phương pháp
  /^[a-zđ][\.\)]\s+\S/i, // a) Mục tiêu, đ. Giải pháp
]

/**
 * Kiểm tra xem tiêu đề có chứa nhãn cố định không
 */
function isFixedMarker(title: string): boolean {
  if (!title) return false
  return FIXED_MARKER_PATTERNS.some(pattern => pattern.test(title.trim()))
}

/**
 * ⚡ Tự động nhận diện loại slide và nhãn cố định
 * 
 * Quy tắc:
 * 1. Slide đầu tiên (index 0) → type: 'cover'
 * 2. Slide thứ hai (index 1) nếu có >= 3 slide → type: 'contents' (mục lục)
 * 3. Slide cuối cùng (index last) nếu có >= 3 slide → type: 'end'
 * 4. Slide có tiêu đề chứa nhãn cố định (Mục I, Phần II...) → isFixedMarker: true
 * 5. Slide có tiêu đề là số La Mã hoặc số thường (I., II., 1., 2.) → isFixedMarker: true
 * 6. Các slide còn lại → type: 'content'
 * 
 * @param slides Mảng SlideDraft đã parse
 * @returns Mảng SlideDraft với type và isFixedMarker đã được gán
 */
export function detectSlideTypes(slides: SlideDraft[]): SlideDraft[] {
  if (!slides || slides.length === 0) return slides

  const total = slides.length

  for (let i = 0; i < total; i++) {
    const slide = slides[i]
    const title = slide.title || ''

    // ── Bước 1: Nhận diện loại slide dựa trên vị trí ──
    // ⚡ BẢO LƯU CÁC TYPE ĐẶC BIỆT (trừ transition ở vị trí thứ 2 để cho phép nhận diện Mục lục)
    const isTOCPattern = i === 1 && total >= 3 && /^(Nội dung|Mục lục|NỘI DUNG|Ý định|Lời mở đầu|Kế hoạch)/i.test(title)
    
    if (slide.type === 'intro' || slide.type === 'end' || (slide.type === 'transition' && !isTOCPattern)) {
      // Không ghi đè các loại đã xác định chắc chắn
    }
    else if (i === 0) {
      // Slide đầu tiên luôn là cover
      slide.type = 'cover'
    }
    else if (isTOCPattern) {
      // ⚡ Slide thứ 2 nếu có tiêu đề mục lục -> đánh dấu là contents (ưu tiên hơn transition)
      slide.type = 'contents'
    }
    else if (i === total - 1 && total >= 3) {
      // Slide cuối cùng nếu có >= 3 slide → end
      slide.type = 'end'
    }
    else if (!slide.type || slide.type === 'content') {
      // Các slide còn lại → content
      slide.type = 'content'
    }

    // ── Bước 2: Nhận diện nhãn cố định (Fixed Markers) ──
    slide.isFixedMarker = isFixedMarker(title)

    // ── Bước 3: Đảm bảo a), b), c), đ) luôn là tiêu đề phụ ──
    const isSubMarker = /^[a-hj-np-rt-uw-zđ][\.\)]\s+/i.test(title) || /^[a-zđ][\.\)]\s+/.test(title)
    if (isSubMarker) {
      slide.subtitle = slide.title

      // Lấy lại tiêu đề chính từ slide trước đó nếu slide này bị trống tiêu đề
      if (i > 0) {
        slide.title = slides[i - 1].title
      }
    }
  }

  return slides
}

/**
 * Fallback: chia văn bản theo paragraph khi không có heading
 */
export function fallbackByParagraph(text: string): SlideDraft[] {
  const slides: SlideDraft[] = []

  // Chia theo dòng trống (paragraph)
  const paragraphs = text.split(/\n{2,}/).filter(p => p.trim().length > 10)

  if (paragraphs.length >= 2) {
    paragraphs.forEach((para, i) => {
      const lines = para.trim().split('\n')
      const firstLine = lines[0].trim()
      const title = firstLine.replace(/^[#\-\*\d\.\s]+/, '').trim() || `Phần ${i + 1}`
      const content = lines.slice(1).join('\n').trim() || firstLine

      slides.push({
        title: title.slice(0, 100),
        subtitle: '',
        content: content
      })
    })
    return detectSlideTypes(slides)
  }

  // Nếu chỉ có 1 paragraph, chia theo list item
  const lines = text.split('\n').filter(l => l.trim().length > 0)
  const listItemIndices: number[] = []

  lines.forEach((line, i) => {
    const t = line.trim()
    if (t.match(/^\d{1,2}\.\s/) || t.match(/^-\s/) || t.match(/^[a-z]\)\s/)) {
      listItemIndices.push(i)
    }
  })

  if (listItemIndices.length >= 3) {
    for (let i = 0; i < listItemIndices.length; i++) {
      const startIdx = listItemIndices[i]
      const endIdx = i + 1 < listItemIndices.length ? listItemIndices[i + 1] : lines.length
      const itemLines = lines.slice(startIdx, endIdx)
      const firstLine = itemLines[0].trim()
      const title = firstLine.replace(/^[\d\-a-z\)\.\s]+/, '').trim() || `Mục ${i + 1}`
      const content = itemLines.slice(1).join('\n').trim()

      slides.push({
        title: title.slice(0, 100),
        subtitle: '',
        content: content || firstLine
      })
    }
    return slides
  }

  // Cuối cùng: 1 slide duy nhất chứa toàn bộ text
  return [{
    title: 'Nội dung',
    subtitle: '',
    content: text
  }]
}
export function hasDifferentNumberedPrefix(t1: string, t2: string): boolean {
  if (!t1 || !t2) return false
  
  // Clean titles by removing HTML tags and leading markdown symbols
  const clean1 = t1.replace(/<[^>]+>/g, '').replace(/^[#\s\-*+•]+/g, '').trim()
  const clean2 = t2.replace(/<[^>]+>/g, '').replace(/^[#\s\-*+•]+/g, '').trim()
  
  // Regex to match leading number patterns, e.g., "3.", "Mục 3", "Phần 3", "Bài 3", "Chương 3"
  const prefixRegex = /^((?:mục|phần|bài|chương|lesson|section|part)?\s*(?:[ivxlcdm\d]+))\b/i
  
  const m1 = clean1.match(prefixRegex)
  const m2 = clean2.match(prefixRegex)
  
  // If one has a numbered prefix and the other does not -> DO NOT MERGE!
  if ((m1 && !m2) || (!m1 && m2)) {
    return true
  }
  
  if (m1 && m2) {
    const p1 = m1[1].toLowerCase().replace(/\s+/g, '')
    const p2 = m2[1].toLowerCase().replace(/\s+/g, '')
    if (p1 !== p2) {
      return true // They have different numbered prefixes, do not merge!
    }
  }
  
  // Also detect if one starts with a number and the other starts with a different number
  const numRegex = /^(\d+)\b/
  const n1 = clean1.match(numRegex)
  const n2 = clean2.match(numRegex)
  
  if ((n1 && !n2) || (!n1 && n2)) {
    return true
  }
  
  if (n1 && n2 && n1[1] !== n2[1]) {
    return true
  }
  
  return false
}

/**
 * Gộp các slide có nội dung quá ngắn (< 500 ký tự) để tránh slide trống trải
 * ⚡ Nâng cấp: Tái cơ cấu items khi gộp thay vì chỉ nối text thô
 */
function mergeSparseSlides(slides: SlideDraft[]): SlideDraft[] {
  if (slides.length <= 5) return slides

  const result: SlideDraft[] = []
  let current: SlideDraft | null = null
  const MAX_MERGED_SIZE = 1400 // Giới hạn tổng để tránh slide quá tải

  for (const slide of slides) {
    if (!current) {
      current = { ...slide, items: [...(slide.items || [])] }
      continue
    }

    const isCurrentSparse = (current.content.length < 500) && (current.type === 'content' || !current.type)
    const isNextSparse = (slide.content.length < 500) && (slide.type === 'content' || !slide.type)
    const combinedSize = current.content.length + slide.content.length
    const canMerge = combinedSize < MAX_MERGED_SIZE

    // Nếu slide hiện tại quá ngắn và slide tiếp theo là content, gộp lại
    if (isCurrentSparse && (slide.type === 'content' || !slide.type) && canMerge && !hasDifferentNumberedPrefix(current.title, slide.title)) {
      // Tái cơ cấu: Gộp items thực sự thay vì nối content thô
      const currentItems = current.items && current.items.length > 0
        ? current.items
        : current.content.split('\n').filter(l => l.trim().length > 3).map(l => l.replace(/^[-*+•]\s*/, '').trim())
      const nextItems = slide.items && slide.items.length > 0
        ? slide.items
        : slide.content.split('\n').filter(l => l.trim().length > 3).map(l => l.replace(/^[-*+•]\s*/, '').trim())

      // Nếu hai slide có tiêu đề khác nhau, thêm tiêu đề vào items
      const mergedItems: any[] = []
      if (current.title !== slide.title && slide.title) {
        currentItems.forEach(it => mergedItems.push(typeof it === 'string' ? it : it))
        // Ngăn cách bằng tiêu đề phụ ngắn (không xuất hiện trên slide, chỉ dùng để context)
        nextItems.forEach(it => mergedItems.push(typeof it === 'string' ? it : it))
      } else {
        mergedItems.push(...currentItems, ...nextItems)
      }

      const combinedTitle = current.title === slide.title
        ? current.title
        : `${current.title} & ${slide.title}`

      current.title = combinedTitle
      current.content = (current.content + '\n' + slide.content).trim()
      current.items = mergedItems.filter(Boolean).slice(0, 10) // Tối đa 10 items
    }
    // Hoặc nếu slide tiếp theo quá ngắn, gộp vào slide hiện tại
    else if (isNextSparse && (current.type === 'content' || !current.type) && canMerge && !hasDifferentNumberedPrefix(current.title, slide.title)) {
      const currentItems = current.items && current.items.length > 0
        ? current.items
        : current.content.split('\n').filter(l => l.trim().length > 3).map(l => l.replace(/^[-*+•]\s*/, '').trim())
      const nextItems = slide.items && slide.items.length > 0
        ? slide.items
        : slide.content.split('\n').filter(l => l.trim().length > 3).map(l => l.replace(/^[-*+•]\s*/, '').trim())

      const combinedTitle = current.title === slide.title
        ? current.title
        : `${current.title} & ${slide.title}`

      current.title = combinedTitle
      current.content = (current.content + '\n' + slide.content).trim()
      current.items = [...currentItems, ...nextItems].filter(Boolean).slice(0, 10)
    }
    else {
      result.push(current)
      current = { ...slide, items: [...(slide.items || [])] }
    }
  }

  if (current) result.push(current)
  console.log(`[MERGE-SPARSE] Gộp slide hoàn tất. Từ ${slides.length} xuống còn ${result.length} slide mật độ cao.`)
  return result
}

/**
 * Thuật toán nén slide: Gộp các slide nhỏ nhất lại cho đến khi đạt số lượng mục tiêu
 */
function compressSlides(slides: SlideDraft[], target: number): SlideDraft[] {
  if (slides.length <= target) return slides

  let currentSlides = [...slides]
  
  // Ưu tiên gộp các slide có cùng tiêu đề hoặc cùng badge
  for (let i = 0; i < currentSlides.length - 1; i++) {
    const s1 = currentSlides[i]
    const s2 = currentSlides[i + 1]
    
    // Không gộp trang bìa hoặc trang kết thúc
    if (s1.type === 'cover' || s2.type === 'end' || s1.type === 'transition' || s2.type === 'transition') continue

    const isSameTitle = s1.title === s2.title
    const isSameBadge = s1.badge === s2.badge
    const s1Size = s1.content.length
    const s2Size = s2.content.length

    // Nếu cùng tiêu đề và tổng nội dung không quá lớn (2500 ký tự)
    if (isSameTitle && (s1Size + s2Size < 2500)) {
      s1.content += '\n' + s2.content
      if (s2.items) s1.items = [...(s1.items || []), ...s2.items]
      currentSlides.splice(i + 1, 1)
      i-- 
      if (currentSlides.length <= target) return currentSlides
    }
  }

  // Nếu vẫn còn quá nhiều, gộp các slide kế tiếp bất kể tiêu đề (trừ slide đặc biệt)
  while (currentSlides.length > target) {
    let bestIdx = -1
    let minCombinedSize = Infinity

    for (let i = 1; i < currentSlides.length - 1; i++) {
      const s1 = currentSlides[i]
      const s2 = currentSlides[i + 1]
      if (s1.type !== 'content' || s2.type !== 'content') continue

      // ⚡ KHÔNG gộp các slide có tiêu đề khác số thứ tự (ví dụ: "3. ..." và "4. ...")
      if (hasDifferentNumberedPrefix(s1.title, s2.title)) continue

      const combinedSize = s1.content.length + s2.content.length
      if (combinedSize < minCombinedSize) {
        minCombinedSize = combinedSize
        bestIdx = i
      }
    }

    if (bestIdx !== -1) {
      const s1 = currentSlides[bestIdx]
      const s2 = currentSlides[bestIdx + 1]
      s1.title = s1.title || s2.title
      s1.content += '\n' + s2.content
      currentSlides.splice(bestIdx + 1, 1)
    } else {
      break // Không còn gì để gộp an toàn
    }
  }

  return currentSlides
}

/**
 * ⚡ LÀM GIÀU NỘI DUNG SLIDE THIẾU (ENRICH SPARSE SLIDES)
 * Tự động bổ sung bullet point cho các slide type=content có nội dung quá cạn
 * Không gọi AI — hoạt động hoàn toàn ở client, dùng từ khóa từ tiêu đề
 */
function enrichSparseSlides(slides: SlideDraft[]): SlideDraft[] {
  // Bảng từ khóa → template gợi ý nội dung (Việt + Anh)
  const KEYWORD_TEMPLATES: Record<string, string[]> = {
    'mục tiêu|goal|objective|target': [
      'Xác định rõ ràng các mục tiêu cụ thể và đo lường được',
      'Phân công trách nhiệm và thời hạn hoàn thành cho từng mục tiêu',
      'Đánh giá và điều chỉnh mục tiêu theo định kỳ'
    ],
    'giải pháp|solution|approach|phương pháp': [
      'Phân tích các giải pháp khả thi và đánh giá ưu nhược điểm',
      'Lựa chọn giải pháp tối ưu dựa trên nguồn lực và thời gian',
      'Xây dựng kế hoạch triển khai chi tiết và lộ trình thực hiện'
    ],
    'kết quả|result|outcome|thành tựu': [
      'Tổng hợp các kết quả đã đạt được so với mục tiêu đề ra',
      'Phân tích nguyên nhân thành công và bài học kinh nghiệm',
      'Đề xuất hướng phát triển và cải tiến trong giai đoạn tiếp theo'
    ],
    'thực trạng|hiện trạng|situation|status': [
      'Đánh giá thực trạng hiện tại dựa trên số liệu và dữ liệu thực tế',
      'Nhận diện các điểm mạnh cần phát huy và điểm yếu cần khắc phục',
      'So sánh với chuẩn mực quốc tế và xu hướng phát triển chung'
    ],
    'nguyên nhân|cause|reason|vấn đề|problem': [
      'Xác định nguyên nhân gốc rễ thông qua phân tích hệ thống',
      'Phân loại nguyên nhân khách quan và chủ quan',
      'Đề xuất biện pháp xử lý có trọng tâm và hiệu quả'
    ],
    'kế hoạch|plan|roadmap|lộ trình': [
      'Xây dựng kế hoạch chi tiết với các mốc thời gian cụ thể',
      'Phân bổ nguồn lực phù hợp với từng giai đoạn thực hiện',
      'Xác định các rủi ro tiềm ẩn và phương án dự phòng'
    ],
    'an ninh|quốc phòng|security|defense|bảo vệ': [
      'Tăng cường năng lực và hiệu quả công tác bảo vệ an ninh',
      'Phối hợp chặt chẽ giữa các lực lượng và địa phương',
      'Nâng cao nhận thức và trách nhiệm của toàn hệ thống'
    ],
    'công nghệ|technology|digital|số hóa|ai': [
      'Ứng dụng công nghệ tiên tiến để nâng cao hiệu quả hoạt động',
      'Đào tạo và phát triển nguồn nhân lực kỹ năng số',
      'Xây dựng hạ tầng kỹ thuật số an toàn và bền vững'
    ],
    'kinh tế|economy|tài chính|finance|phát triển': [
      'Thúc đẩy tăng trưởng kinh tế bền vững và toàn diện',
      'Nâng cao năng lực cạnh tranh và hội nhập quốc tế',
      'Phân bổ nguồn lực hiệu quả và tối ưu hóa chi phí'
    ],
    'giáo dục|education|đào tạo|training|học tập': [
      'Nâng cao chất lượng giảng dạy và học tập theo chuẩn quốc tế',
      'Cải tiến chương trình đào tạo phù hợp với nhu cầu thực tiễn',
      'Tăng cường ứng dụng công nghệ trong giảng dạy và học tập'
    ],
  }

  // Gợi ý mặc định khi không khớp từ khóa nào
  const DEFAULT_BULLETS = [
    'Phân tích chi tiết các yếu tố ảnh hưởng đến nội dung này',
    'Đánh giá tổng quan và đưa ra nhận xét có căn cứ',
    'Đề xuất các hướng tiếp cận và giải pháp phù hợp'
  ]

  function generateBulletsFromTitle(title: string): string[] {
    const lowerTitle = title.toLowerCase()
    for (const [keywordGroup, templates] of Object.entries(KEYWORD_TEMPLATES)) {
      const keywords = keywordGroup.split('|')
      if (keywords.some(kw => lowerTitle.includes(kw))) {
        return templates
      }
    }
    return DEFAULT_BULLETS
  }

  return slides.map(slide => {
    // Chỉ xử lý slide content (không phải cover, end, transition, contents)
    if (slide.type !== 'content' && slide.type !== 'intro' && slide.type != null) return slide

    const contentLen = (slide.content || '').trim().length
    const itemCount = Array.isArray(slide.items) ? slide.items.length : 0

    // Slide đủ nội dung → bỏ qua
    if (contentLen >= 80 || itemCount >= 2) return slide

    // Slide thiếu nội dung → tự động bổ sung bullets từ title
    const generatedBullets = generateBulletsFromTitle(slide.title)
    const bulletContent = generatedBullets.map(b => `- ${b}`).join('\n')
    const generatedItems = generatedBullets.map(b => ({ title: '', text: b }))

    console.log(`[ENRICH] Bổ sung nội dung cho slide thiếu: "${slide.title}" (${contentLen} ký tự → thêm ${generatedBullets.length} bullet)`)

    return {
      ...slide,
      content: slide.content
        ? `${slide.content}\n${bulletContent}`
        : bulletContent,
      items: itemCount > 0
        ? slide.items  // Giữ nguyên items cũ nếu đã có
        : generatedItems as any
    }
  })
}
