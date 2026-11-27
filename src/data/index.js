import { zhSituations } from './zhSituations'
import { getState, useStore } from '../lib/store'

const withMeta = (s) => ({ ...s, freq: s.freq || 'sometimes', cat: s.cat || '' })
export const baseSituations = zhSituations.map(withMeta)

export const FREQS = [
  ['common', '🔥 Thường gặp', 'Gặp gần như mỗi tuần – học trước'],
  ['sometimes', '🌤️ Thỉnh thoảng', 'Vài lần mỗi tháng/học kỳ'],
  ['rare', '🌙 Hiếm khi', 'Ít gặp nhưng khi gặp thì rất cần'],
]
export const freqOf = (x) => (['common', 'sometimes', 'rare'].includes(x?.freq) ? x.freq : 'sometimes')

export const TIERS = {
  1: { label: 'Tầng 1 · KTX & đời sống Đài Loan', short: 'KTX & Đời sống', color: 'bg-teal-100 text-teal-800' },
  2: { label: 'Tầng 2 · Phòng lab & Học thuật', short: 'Lab & Học thuật', color: 'bg-violet-100 text-violet-800' },
  3: { label: 'Tầng 3 · Công việc & giao tiếp chuyên nghiệp', short: 'Công việc', color: 'bg-amber-100 text-amber-800' },
}
export const TIER_IDS = [1, 2, 3]
export const TIER_AI = {
  1: 'international dorm & daily life in Taiwan (Taipei/Hsinchu): food, drinks, transport, shopping, health, friends',
  2: 'semiconductor lab, cleanroom, advisor meetings, labmates, academic life at a Taiwanese university',
  3: 'work & professional communication at a Taiwanese semiconductor company: interviews, meetings, calls, fab shifts, coworkers',
}
// Gợi ý chủ đề để AI tạo bài mới khi bạn không nhập chủ đề (tránh trùng bài cũ)
export const TOPIC_IDEAS = {
  1: ['thuê phòng ngoài KTX', 'mua sim điện thoại', 'trả giá ở chợ đêm', 'gọi món ở quán ăn sáng', 'đặt đồ ăn Foodpanda', 'sửa xe máy', 'đi cắt tóc', 'gửi đồ ở bưu điện', 'mở tài khoản ngân hàng', 'làm thẻ cư trú ARC', 'đi siêu thị Carrefour/全聯', 'động đất ban đêm', 'ngày bão nghỉ học', 'đi leo núi Dương Minh Sơn', 'mua vé tàu cao tốc', 'đi chơi Cửu Phần', 'phân loại rác', 'mời bạn ăn Tết', 'giặt đồ ở tiệm giặt tự động'],
  2: ['máy ALD báo lỗi', 'xin dùng máy SEM', 'thảo luận kết quả XRD', 'chuẩn bị slide họp nhóm', 'đặt mua hoá chất', 'hướng dẫn đàn em đo I-V', 'mẫu bị nhiễm bẩn', 'xin giáo sư đi hội nghị', 'mất điện trong phòng sạch', 'mượn dụng cụ lab khác'],
  3: ['phỏng vấn thực tập ở công ty bán dẫn', 'họp đầu tuần', 'báo cáo yield giảm', 'bàn giao ca ở fab', 'xin nghỉ phép', 'ăn trưa với đồng nghiệp', 'gọi điện cho nhà cung cấp'],
}
export function randomTopic(tier, avoid = []) {
  const pool = (TOPIC_IDEAS[tier] || []).filter((t) => !avoid.some((a) => String(a).toLowerCase().includes(t.toLowerCase())))
  const list = pool.length ? pool : TOPIC_IDEAS[tier] || []
  return list[Math.floor(Math.random() * list.length)] || ''
}

// Gồm cả tình huống bạn tạo thêm bằng AI / nhập file (lưu trong trình duyệt)
export function getSituations(state = getState()) {
  return [...baseSituations, ...(state.customSituations || []).map(withMeta)]
}

export function useSituations() {
  const custom = useStore((s) => s.customSituations)
  return [...baseSituations, ...(custom || [])]
}

export function findSituation(id) {
  return getSituations().find((s) => s.id === id)
}

export function getRecallPrompts(state = getState()) {
  return getSituations(state).flatMap((s) => s.recall.map((r) => ({ ...r, situationId: s.id, tier: s.tier, freq: freqOf(s), emoji: s.emoji, titleVi: s.titleVi })))
}

export function findRecallPrompt(id) {
  return getRecallPrompts().find((p) => p.id === id)
}

// Tất cả cụm từ để khởi tạo kho từ vựng
export function getSeedVocabEntries(state = getState()) {
  return getSituations(state).flatMap((s) => [
    ...s.recall.flatMap((r) => r.chunks.map((c) => ({ en: c.en, vi: c.vi, source: s.id, example: r.model }))),
    ...(s.listening?.chunks || []).map((c) => ({ en: c.en, vi: c.vi, source: s.id })),
  ])
}
