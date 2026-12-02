// Kho dữ liệu tối giản lưu trong LocalStorage, dùng với useSyncExternalStore
import { useSyncExternalStore } from 'react'

const KEY = 'zh-reflex:v1'

export const defaultSettings = {
  aiProvider: 'none', // 'none' | 'gemini' | 'openai'
  geminiKey: '',
  geminiModel: 'auto',
  openaiKey: '',
  geminiKeysExtra: '',
  openaiModel: 'gpt-4o-mini',
  voiceA: '', // tên giọng đọc nhân vật A
  voiceB: '', // tên giọng đọc nhân vật B
  speechRate: 0.9, // người mới: chậm hơn một chút
  countdownSec: 10, // giây ép phản xạ (người mới: 10–12, quen dần giảm xuống 6)
  typeExtraSec: 15, // gõ/viết tay thay vì nói: cộng thêm giây (chữ Hán gõ chậm hơn)
  dailyGoalMin: 90,
  recallSessionSize: 10,
  newRecallPerDay: 6, // số thẻ nói MỚI tối đa mỗi ngày (ưu tiên ôn bài cũ)
  newLessonsPerDay: 2, // số bài nghe/nhập vai MỚI gợi ý mỗi ngày
  reminderOn: false,
  reminderTime: '20:00',
  theme: 'system', // 'light' | 'dark' | 'system'
  autoFocusType: true, // tự đặt con trỏ vào ô gõ (máy tính)
  showSentenceVi: true, // hiện nghĩa tiếng Việt của câu ví dụ
  reviewCap: 15, // số bài ôn tối đa/ngày (chế độ trả nợ)
  vocabCap: 40, // số cụm từ ôn tối đa/ngày
  newWordsPerDay: 15, // số từ MỚI tối đa/ngày trong Lộ trình từ vựng
  courseUnlocked: 1, // cấp độ cao nhất đã mở khoá thủ công
  phonetic: 'both', // phiên âm trên chữ Hán: 'zhuyin' | 'pinyin' | 'both' | 'none'
  newHanziPerDay: 10, // số chữ Hán MỚI tối đa/ngày (luyện viết)
}

const initial = {
  settings: defaultSettings,
  vocab: {}, // id -> VocabItem
  recall: {}, // promptId -> { attempts, lastScore, lastAt }
  listening: {}, // dialogueId -> { step, done, completedAt, summary }
  roleplay: {}, // scenarioId -> { count, lastAt }
  time: {}, // 'YYYY-MM-DD' -> { total, recall, listening, roleplay, writing }
  writing: [], // { date, promptId, text, feedback }
  history: [], // nhật ký phiên: { at, module, detail }
  reviews: {}, // lịch ôn từng bài: 'type:id' -> {...}
  customSituations: [], // tình huống do AI tạo / bạn nhập
  customUnits: [], // chủ đề từ vựng AI tạo thêm
  daysOff: [], // ngày nghỉ (chưa kịp học) – lịch ôn đã lùi theo
  enrich: {}, // vocabId -> dữ liệu mở rộng do AI tạo
  lastNotified: '',
  courseExtra: {}, // unitId -> [{en, vi, ex}] do AI thêm
  hanzi: {}, // luyện viết chữ Hán: chữ -> { box, due, n, ok, word, vi }
}

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return structuredClone(initial)
    const data = JSON.parse(raw)
    const settings = { ...defaultSettings, ...(data.settings || {}) }
    // Một lần: chuyển sang chọn model AI tự động (nhanh nhất)
    if (!settings.aiAutoModel) { settings.geminiModel = 'auto'; settings.aiAutoModel = true }
    return { ...structuredClone(initial), ...data, settings }
  } catch {
    return structuredClone(initial)
  }
}

let state = load()
const listeners = new Set()
let saveTimer = null

function persist() {
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => localStorage.setItem(KEY, JSON.stringify(state)), 150)
}

export function getState() {
  return state
}

// updater: (draft) => void  (được phép sửa trực tiếp bản sao)
export function update(updater) {
  const next = structuredClone(state)
  updater(next)
  state = next
  persist()
  listeners.forEach((l) => l())
}

export function replaceState(data) {
  state = { ...structuredClone(initial), ...data, settings: { ...defaultSettings, ...(data.settings || {}) } }
  persist()
  listeners.forEach((l) => l())
}

export function resetAll() {
  state = structuredClone(initial)
  localStorage.removeItem(KEY)
  listeners.forEach((l) => l())
}

function subscribe(l) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useStore(selector = (s) => s) {
  return useSyncExternalStore(subscribe, () => selector(state))
}

export function logHistory(module, detail) {
  update((s) => {
    s.history.unshift({ at: Date.now(), module, detail })
    s.history = s.history.slice(0, 3000)
  })
}
