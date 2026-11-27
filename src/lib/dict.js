// Tra từ tiếng Trung: pinyin + 注音 (tạo tại chỗ), nghĩa tiếng Việt (dữ liệu app → Google → MyMemory), AI tra theo ngữ cảnh nếu có key
import { getState } from './store'
import { getUnits } from '../data/course'
import { getEnrich } from '../data/enrich'
import { vocabId } from './srs'
import { aiEnabled, askJson } from './ai'
import { speakAccent } from './speech'
import { pinyinOf, zhuyinOf, toSimplified } from './zh'

const CACHE_KEY = 'zh-reflex:dict'
let cache = {}
try { cache = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}') } catch {}
function save(k, v) {
  cache[k] = v
  const keys = Object.keys(cache)
  if (keys.length > 400) keys.slice(0, keys.length - 400).forEach((x) => delete cache[x])
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(cache)) } catch {}
}

const POS_VI = { other: 'khác', 'phrasal verb': 'cụm động từ',  noun: 'danh từ', verb: 'động từ', adjective: 'tính từ', adverb: 'trạng từ', pronoun: 'đại từ', preposition: 'giới từ', conjunction: 'liên từ', interjection: 'thán từ', determiner: 'từ hạn định', exclamation: 'thán từ', phrase: 'cụm từ', idiom: 'thành ngữ', 'phrasal verb': 'cụm động từ' }
export const posVi = (p) => POS_VI[String(p || '').toLowerCase()] || p

export function cleanWord(s) {
  return String(s || '').replace(/[“”"()[\]{}.,!?;:…，。？！、；：「」『』（）《》〈〉～—]+/g, ' ').replace(/\s+/g, ' ').trim()
}

// Nghĩa tiếng Việt có sẵn trong app (kho từ, lộ trình, cụm từ mở rộng)
function localVi(word) {
  const s = getState()
  const w = word.toLowerCase()
  const v = s.vocab[vocabId(word)]
  if (v?.vi) return { vi: v.vi, ex: v.example }
  for (const u of getUnits(s)) {
    const it = u.items.find((i) => i.en.toLowerCase() === w)
    if (it) return { vi: it.vi, ex: it.ex }
  }
  const e = getEnrich(word, s.enrich)
  if (e?.vi) return { vi: e.vi }
  return null
}

// "Từ điển" cục bộ: phiên âm luôn có, không cần mạng
function localDictionary(word) {
  return { lemma: word, py: pinyinOf(word), zy: zhuyinOf(word), simp: toSimplified(word), meanings: [] }
}

// AI tra nghĩa theo ngữ cảnh (chạy SAU, không bắt cửa sổ tra từ phải chờ)
const aiWordCache = {}
export async function lookupWordAI(word, context = '') {
  const k = word + '|' + context.slice(0, 80)
  if (aiWordCache[k]) return aiWordCache[k]
  const r = await askJson(
    'You are a Taiwan Mandarin – Vietnamese learner dictionary (Traditional characters, Taiwan usage). Return JSON only.',
    `Word/phrase: "${word}"\nContext sentence: "${context.slice(0, 300)}"\nReturn JSON:
{"vi": "nghĩa tiếng Việt đúng trong NGỮ CẢNH trên (nếu không có ngữ cảnh: nghĩa phổ biến nhất)",
 "pos": "part of speech in that context (English: noun, verb, adjective, adverb, measure word, particle, phrase…)",
 "note_vi": "1 câu: dùng khi nào / sắc thái / khác gì cách nói ở Đại lục (nếu có)",
 "hanviet": "âm Hán Việt của từng chữ (vd: 學生 → học sinh)",
 "example": "a short natural everyday example sentence (Traditional)", "exampleVi": "dịch tự nhiên",
 "senses": [common meanings grouped by part of speech; 2-6 items; each: {"pos": "noun|verb|adjective|adverb|measure word|particle|phrase|…", "vi": "nghĩa tiếng Việt ngắn gọn", "def": "", "example": "short example sentence (Traditional)", "exampleVi": "dịch tự nhiên", "inContext": true if this is the meaning used in the context sentence}],
 "forms": "từ hay đi kèm / lượng từ đi kèm, vd: 一杯珍奶 · 一台機器"}`,
    { maxMs: 30000 }
  )
  if (r?.vi) aiWordCache[k] = { ...r, by: 'AI' }
  return aiWordCache[k] || null
}

async function fetchVi(word) {
  try {
    const t = await translateText(word)
    if (t?.vi && t.vi.toLowerCase() !== word.toLowerCase()) return { vi: t.vi, by: t.by }
  } catch {}
  try {
    const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=zh-TW|vi`, { signal: AbortSignal.timeout?.(8000) })
    const d = await r.json()
    const t = d?.responseData?.translatedText
    if (t && t.toLowerCase() !== word.toLowerCase()) return { vi: t, by: 'MyMemory' }
  } catch {}
  return null
}

export async function lookupWord(raw, context = '') {
  const word = cleanWord(raw)
  if (!word) return null
  const key = word
  if (cache[key] && !context) return { ...cache[key], dict: localDictionary(word), local: localVi(word) }
  const dict = localDictionary(word)
  const vi = localVi(word) ? null : await fetchVi(word)
  const res = { word, dict, vi, at: Date.now() }
  if (vi) save(key, res)
  return { ...res, local: localVi(word) }
}

// Phát âm: giọng máy Đài Loan ('TW') hoặc Đại lục ('CN')
export async function pronounce(text, accent = 'TW', { slow = false } = {}) {
  const ok = await speakAccent(text, accent, { rate: slow ? 0.6 : 0.9 })
  return ok ? 'tts' : 'no-voice'
}

// Dịch câu Trung → Việt (lưu bộ nhớ đệm để lần sau hiện ngay, dùng được cả khi offline)
const TR_KEY = 'zh-reflex:tr'
let tr = {}
try { tr = JSON.parse(localStorage.getItem(TR_KEY) || '{}') } catch {}
export function cachedTranslation(en) {
  return tr[en.trim()] || null
}
export async function translateText(en) {
  const key = en.trim()
  if (!key) return null
  if (tr[key]) return tr[key]
  let out = null
  try {
    const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=zh-TW&tl=vi&dt=t&q=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout?.(8000) })
    const d = await r.json()
    const t = (d?.[0] || []).map((x) => x?.[0] || '').join('').trim()
    if (t) out = { vi: t, by: 'Google' }
  } catch {}
  if (!out && aiEnabled()) {
    try {
      const r = await askJson('Translate Taiwan Mandarin Chinese to natural, everyday Vietnamese. Return JSON only.', `Sentence: "${key}"\nReturn JSON: {"vi": "..."}`, { maxMs: 20000, bg: true })
      if (r?.vi) out = { vi: String(r.vi), by: 'AI' }
    } catch {}
  }
  if (!out) {
    try {
      const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(key)}&langpair=zh-TW|vi`, { signal: AbortSignal.timeout?.(8000) })
      const d = await r.json()
      const t = d?.responseData?.translatedText
      if (t && t.toLowerCase() !== key.toLowerCase()) out = { vi: t, by: 'MyMemory' }
    } catch {}
  }
  if (out) {
    tr[key] = out
    const ks = Object.keys(tr)
    if (ks.length > 3000) ks.slice(0, ks.length - 3000).forEach((k) => delete tr[k])
    try { localStorage.setItem(TR_KEY, JSON.stringify(tr)) } catch {}
  }
  return out
}

// Dịch TỰ NHIÊN bằng AI theo ngữ cảnh: gom các câu cùng ngữ cảnh (cả đoạn hội thoại) vào 1 lần gọi
const natQ = new Map() // ctx -> { list: [en], waiters: Map(en -> [resolve]), timer }
export function translateNatural(en, ctx = '') {
  const key = en.trim()
  if (!key) return Promise.resolve(null)
  if (tr[key]?.by === 'AI') return Promise.resolve(tr[key])
  if (!aiEnabled()) return Promise.resolve(null)
  return new Promise((resolve) => {
    let g = natQ.get(ctx)
    if (!g) natQ.set(ctx, (g = { list: [], waiters: new Map(), timer: null }))
    if (!g.waiters.has(key)) { g.waiters.set(key, []); g.list.push(key) }
    g.waiters.get(key).push(resolve)
    clearTimeout(g.timer)
    g.timer = setTimeout(() => flushNatural(ctx), 80)
  })
}

async function flushNatural(ctx) {
  const g = natQ.get(ctx)
  natQ.delete(ctx)
  if (!g) return
  for (let i = 0; i < g.list.length; i += 30) {
    const batch = g.list.slice(i, i + 30)
    let out = []
    try {
      const r = await askJson(
        `You are a professional Chinese (Taiwan Mandarin)→Vietnamese subtitle translator. Translate into natural, idiomatic SPOKEN Vietnamese — exactly how a Vietnamese person would say it in that situation, NOT word-for-word.
- Keep the tone (casual between friends/roommates, polite with professors/staff/shop clerks). Between peers use "mình/cậu" or "mình/bạn" consistently; use natural particles (nhé, à, nhỉ, đấy, thôi, mà) where a Vietnamese speaker would.
- Translate set phrases by meaning: 不客氣 → "Không có gì", 不好意思 → "Ngại quá / Xin lỗi", 麻煩你了 → "Làm phiền bạn rồi", 辛苦了 → "Vất vả rồi", 好啊 → "Ok / Được đó".
- Keep technical terms Vietnamese engineers say in English (wafer, SEM, cleanroom…) when natural.
- Short, smooth sentences; no explanations. Return JSON only: {"vi": ["…", …]} with exactly the same number and order as the input lines.`,
        `Context / full conversation (for meaning and tone):\n${ctx || '(none)'}\n\nLines to translate (JSON array):\n${JSON.stringify(batch)}`,
        { maxMs: 25000, bg: true }
      )
      out = Array.isArray(r?.vi) ? r.vi : []
    } catch {}
    batch.forEach((en, j) => {
      const vi = out[j] && String(out[j]).trim()
      const res = vi ? { vi, by: 'AI' } : null
      if (res) tr[en] = res
      ;(g.waiters.get(en) || []).forEach((fn) => fn(res))
    })
    try { localStorage.setItem(TR_KEY, JSON.stringify(tr)) } catch {}
  }
}

// Tra nhanh Việt → Trung KHÔNG cần AI (Google + MyMemory): có ngay trong ~1 giây, kể cả khi AI hết lượt
const viEnCache = {}
export async function lookupViEn(phrase) {
  const q = phrase.trim()
  if (!q) return null
  const k = q.toLowerCase()
  if (viEnCache[k]) return viEnCache[k]
  const out = { main: '', alts: [], by: [] }
  const google = (async () => {
    try {
      const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=vi&tl=zh-TW&dt=t&dt=bd&q=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout?.(6000) })
      const d = await r.json()
      const t = (d?.[0] || []).map((x) => x?.[0] || '').join('').trim()
      if (t) { out.main = t; out.by.push('Google') }
      ;(d?.[1] || []).forEach((g) => (g?.[1] || []).slice(0, 5).forEach((w) => out.alts.push({ en: w, pos: posVi(g?.[0] || '') })))
    } catch {}
  })()
  const mm = (async () => {
    try {
      const r = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(q)}&langpair=vi|zh-TW`, { signal: AbortSignal.timeout?.(6000) })
      const d = await r.json()
      const seen = new Set()
      ;[d?.responseData?.translatedText, ...(d?.matches || []).filter((m) => m.quality >= 70 || m.match >= 0.9).map((m) => m.translation)]
        .forEach((t) => { t = String(t || '').trim(); if (t && t.length < 80 && t.toLowerCase() !== k && !seen.has(t.toLowerCase())) { seen.add(t.toLowerCase()); out.alts.push({ en: t, pos: '', by: 'MyMemory' }) } })
    } catch {}
  })()
  await Promise.all([google, mm])
  const uniq = new Map()
  out.alts.forEach((a) => { const kk = a.en.toLowerCase(); if (kk !== out.main.toLowerCase() && !uniq.has(kk)) uniq.set(kk, a) })
  out.alts = [...uniq.values()].slice(0, 8)
  if (!out.main && out.alts[0]) out.main = out.alts.shift().en
  if (!out.main) return null
  viEnCache[k] = out
  return out
}
