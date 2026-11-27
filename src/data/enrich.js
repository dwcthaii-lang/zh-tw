import { vocabId } from '../lib/srs'
// Từ vựng tiếng Trung theo CỤM: đồng nghĩa (syn), trái nghĩa (ant), từ liên quan (rel), ví dụ văn nói (ex)
// Các trường phân cách bằng dấu ';'. Cụm nào không có ở đây có thể bấm "Mở rộng bằng AI".
const E = (syn, ant, rel, ...ex) => ({
  syn: syn ? syn.split(';').map((x) => x.trim()) : [],
  ant: ant ? ant.split(';').map((x) => x.trim()) : [],
  rel: rel ? rel.split(';').map((x) => x.trim()) : [],
  ex,
})

export const enrichData = {
  // Chưa có dữ liệu sẵn cho tiếng Trung: bấm "✨ Mở rộng bằng AI" để tạo từ đồng nghĩa / trái nghĩa / ví dụ.
}

export function getEnrich(en, aiEnrich = {}) {
  const key = String(en).trim()
  return enrichData[key] || enrichData[key.toLowerCase()] || aiEnrich[vocabId(key)] || null
}
