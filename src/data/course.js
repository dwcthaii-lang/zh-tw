import { zhCourse } from './zhCourse'
import { getState, useStore } from '../lib/store'

export const LEVELS = {
  1: { name: 'Cấp 1 · 入門 Nhập môn', cefr: 'A1', band: 'TOCFL Novice', desc: 'Từ & câu sống còn ở Đài Loan: chào hỏi, ăn uống, đi lại, ký túc xá, mua sắm, phòng lab.' },
  2: { name: 'Cấp 2 · 基礎 Cơ bản', cefr: 'A2', band: 'TOCFL Level 1', desc: 'Nói cảm xúc, ý kiến, hẹn bạn bè, thời tiết, việc trong lab hằng ngày.' },
  3: { name: 'Cấp 3 · 進階 Tiến bộ', cefr: 'B1', band: 'TOCFL Level 2', desc: 'Giao tiếp trôi chảy trong học tập và công việc. (Tạo chủ đề bằng AI)' },
  4: { name: 'Cấp 4 · 高階 Cao cấp', cefr: 'B2', band: 'TOCFL Level 3', desc: 'Thảo luận chuyên môn, họp nhóm, thuyết trình. (Tạo chủ đề bằng AI)' },
}

function parse(unit) {
  const items = unit.items
    .trim()
    .split('\n')
    .map((l) => l.split('|').map((x) => x.trim()))
    .filter((p) => p.length >= 3 && p[0])
    .map(([en, vi, ex]) => ({ en, vi, ex }))
  return { ...unit, items }
}

export const baseUnits = zhCourse.map(parse)

// Gồm cả từ AI thêm vào từng chủ đề (lưu trong trình duyệt)
export function getUnits(state = getState()) {
  const extra = state.courseExtra || {}
  return [...baseUnits, ...(state.customUnits || [])].map((u) => ({ ...u, items: [...u.items, ...(extra[u.id] || [])] }))
}

export function useUnits() {
  const extra = useStore((s) => s.courseExtra)
  const custom = useStore((s) => s.customUnits)
  return [...baseUnits, ...(custom || [])].map((u) => ({ ...u, items: [...u.items, ...((extra || {})[u.id] || [])] }))
}
