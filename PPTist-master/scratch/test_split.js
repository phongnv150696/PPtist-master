
const text = `4. Trách nhiệm của quân đội và mỗi quân nhân trong thực hiện Chiến lược phát triển bền vững kinh tế biển Việt Nam đến năm 2030, tầm nhìn đến năm 2045. Kế thừa và phát huy truyền thống vẻ vang của Quân đội nhân dân Việt Nam anh hùng, mỗi quân nhân phải xây dựng, rèn luyện bản lĩnh chính trị kiên định, vững vàng, trung thành tuyệt đối với Tổ quốc, với Đảng, Nhà nước và nhân dân; thường xuyên rèn luyện, tu dưỡng phẩm chất đạo đức, lối sống lành mạnh, giản dị, không ngừng nâng cao trình độ văn hóa, chuyên môn nghiệp vụ, năng lực công tác, tinh thần khắc phục khó khăn, chịu đựng gian khổ, ý chí quyết tâm chiến đấu, sẵn sàng chấp nhận hy sinh... Nêu cao tinh thần cảnh giác cách mạng và trình độ sẵn sàng chiến đấu, bám trụ kiên cường, sử dụng thành thạo và có hiệu quả trang bị kỹ thuật ngày càng hiện đại; sẵn sàng đánh bại âm mưu, thủ đoạn xâm lược của các thế lực thù địch. - Định hướng tư tưởng: Qua phần II chúng ta nắm được trách nhiệm của quân đội và quân nhân...`

function testSplit(line) {
  console.log("Original Length:", line.length);
  const sentences = line.match(/[^.!?]+[.!?]+/g) || [line];
  console.log("Sentences found:", sentences.length);
  
  if (sentences.length <= 1 && line.length > 500) {
    console.log("FALLBACK SPLIT TRIGGERED");
    const parts = [];
    let start = 0;
    while (start < line.length) {
      parts.push(line.substring(start, start + 400));
      start += 400;
    }
    return parts;
  }
  return sentences;
}

const result = testSplit(text);
console.log("Result parts:", result.length);
result.forEach((p, i) => console.log(`Part ${i+1} (${p.length} chars): ${p.substring(0, 50)}...`));
