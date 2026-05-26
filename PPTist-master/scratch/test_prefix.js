function hasDifferentNumberedPrefix(t1, t2) {
  if (!t1 || !t2) return false
  
  // Clean titles by removing HTML tags
  const clean1 = t1.replace(/<[^>]+>/g, '').trim()
  const clean2 = t2.replace(/<[^>]+>/g, '').trim()
  
  // Regex to match leading number patterns, e.g., "3.", "Mục 3", "Phần 3", "Bài 3", "Chương 3"
  const prefixRegex = /^((?:mục|phần|bài|chương|lesson|section|part)?\s*(?:[ivxlcdm\d]+))\b/i
  
  const m1 = clean1.match(prefixRegex)
  const m2 = clean2.match(prefixRegex)
  
  console.log(`t1: "${t1}" -> m1:`, m1 ? m1[1] : null)
  console.log(`t2: "${t2}" -> m2:`, m2 ? m2[1] : null)
  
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
  if (n1 && n2 && n1[1] !== n2[1]) {
    return true
  }
  
  return false
}

const t1 = "3. Các giải pháp chủ yếu thực hiện Chiến lược phát triển bền vững kinh tế biển Việt Nam đến năm 2030, tầm nhìn đến năm 2045."
const t2 = "4. Trách nhiệm của quân đội và mỗi quân nhân trong thực hiện Chiến lược phát triển bền vững kinh tế biển Việt Nam đến năm 2030, tầm nhìn đến năm 2045."

console.log("Result:", hasDifferentNumberedPrefix(t1, t2))
