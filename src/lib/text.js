// Xử lý văn bản: chuẩn hoá, so khớp cụm từ, chấm điểm cục bộ, đọc markup hội thoại

import { syllables } from './zh'

// Tiếng Trung không có dấu cách → "từ" ở đây là ÂM TIẾT pinyin (bỏ thanh).
// Nhờ vậy máy nghe ra chữ đồng âm (在/再, 他/她) vẫn được tính đúng, và người học có thể gõ pinyin thay chữ Hán.
export function normalize(str = '') {
  return syllables(str)
}

export function stem(w) {
  return w
}

// Chuỗi âm tiết a có nằm liên tiếp trong b không (cho phép khớp ≥ ratio với cụm dài)
function containsSeq(hay, needle) {
  const H = hay.join(' '), N = needle.join(' ')
  if ((' ' + H + ' ').includes(' ' + N + ' ')) return 1
  // khớp một phần: tỉ lệ âm tiết của cụm có trong câu theo đúng thứ tự (LCS)
  const x = needle, y = hay
  const dp = Array.from({ length: x.length + 1 }, () => new Array(y.length + 1).fill(0))
  for (let i = 1; i <= x.length; i++) for (let j = 1; j <= y.length; j++) dp[i][j] = x[i - 1] === y[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1])
  return dp[x.length][y.length] / x.length
}

// Cụm từ có xuất hiện trong câu nói không? Hỗ trợ nhiều phương án "A / B"
export function chunkUsed(chunk, transcript) {
  const alts = String(chunk).split('/').map((x) => x.trim()).filter(Boolean)
  const said = normalize(transcript)
  if (!said.length) return false
  return alts.some((alt) => {
    const words = normalize(alt.replace(/[（(].*?[)）]/g, '').replace(/…|\.\.\./g, ' '))
    if (!words.length) return false
    // cụm có "…" (vd 一…就…) → từng phần phải có mặt
    const parts = alt.split(/…|\.\.\./).map((p) => normalize(p)).filter((p) => p.length)
    if (parts.length > 1) return parts.every((p) => containsSeq(said, p) === 1)
    return containsSeq(said, words) >= (words.length >= 4 ? 0.75 : 1)
  })
}

// Độ tương đồng theo âm tiết (LCS) giữa 2 câu, 0..1
export function similarity(a, b) {
  const x = normalize(a), y = normalize(b)
  if (!x.length || !y.length) return 0
  const dp = Array.from({ length: x.length + 1 }, () => new Array(y.length + 1).fill(0))
  for (let i = 1; i <= x.length; i++)
    for (let j = 1; j <= y.length; j++)
      dp[i][j] = x[i - 1] === y[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1])
  return (2 * dp[x.length][y.length]) / (x.length + y.length)
}

// So đáp án: bỏ dấu cách để "nihao" = "ni hao" = 你好
export function sameAnswer(input, accepted) {
  const n = normalize(input).join('')
  return !!n && accepted.some((a) => normalize(a).join('') === n)
}

// Chấm cục bộ cho câu nói ở Module 1/3
export function localScore({ transcript, chunks = [], model = '' }) {
  const words = normalize(transcript)
  const used = chunks.filter((c) => chunkUsed(c, transcript))
  const chunkRatio = chunks.length ? used.length / chunks.length : 1
  const lengthOk = words.length >= 4
  const sim = model ? similarity(transcript, model) : 0
  const score = Math.round(Math.min(10, chunkRatio * 7 + (lengthOk ? 2 : 0) + sim * 2))
  return { score, used, missing: chunks.filter((c) => !used.includes(c)), words: words.length, sim }
}

// ---- Markup hội thoại ----
// [[nói|chấp nhận1,chấp nhận2|giải thích]]  -> chỗ trống nối âm/nuốt âm
// *từ*                                         -> trọng âm câu
export function parseLine(text) {
  const parts = []
  const re = /\[\[(.+?)\|(.*?)\|(.+?)\]\]/g
  let last = 0, m
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push({ type: 'text', text: text.slice(last, m.index) })
    parts.push({ type: 'gap', text: m[1], accept: [m[1], ...m[2].split(',').map((x) => x.trim()).filter(Boolean)], rule: m[3] })
    last = re.lastIndex
  }
  if (last < text.length) parts.push({ type: 'text', text: text.slice(last) })
  return parts
}

export function plainLine(text) {
  return text.replace(/\[\[(.+?)\|.*?\|.+?\]\]/g, '$1').replace(/\*/g, '')
}

// Ngữ điệu: câu hỏi với 嗎 thường hơi lên giọng ↗; câu hỏi có từ để hỏi / câu kể → bình thường ↘
export function intonation(text) {
  const t = plainLine(text).trim()
  if (!/[？?]$/.test(t)) return '↘'
  return /嗎[？?]$/.test(t) ? '↗' : '↘'
}
