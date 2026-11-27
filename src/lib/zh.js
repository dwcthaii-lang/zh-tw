// Lõi xử lý tiếng Trung (phồn thể, Đài Loan): pinyin, 注音, chuyển giản thể, tách âm tiết để chấm điểm
import { pinyin, customPinyin } from 'pinyin-pro'
import { Converter } from 'opencc-js/t2cn'

const toCn = Converter({ from: 'tw', to: 'cn' })

// Cách đọc chuẩn Đài Loan khác Đại lục (khoá là chữ giản thể vì pinyin-pro tra trên giản thể)
customPinyin({
  垃圾: 'lè sè', 星期: 'xīng qí', 学期: 'xué qí', 日期: 'rì qí', 期末: 'qí mò', 期中: 'qí zhōng', 期待: 'qí dài', 假期: 'jià qí',
  头发: 'tóu fǎ', 干嘛: 'gàn má', 危险: 'wéi xiǎn', 企业: 'qì yè', 微笑: 'wéi xiào', 微波炉: 'wéi bō lú', 谢谢: 'xiè xie',
  东西: 'dōng xi', 认识: 'rèn shì', 时候: 'shí hòu', 意思: 'yì si', 衣服: 'yī fú', 休息: 'xiū xí', 客气: 'kè qì', 漂亮: 'piào liàng',
})

const HAN = /\p{Script=Han}/u
export const isHan = (ch) => HAN.test(ch)
export const hasHan = (s) => HAN.test(String(s || ''))

// Phồn thể → giản thể (để tham khảo khi bấm vào chữ)
export function toSimplified(s) {
  try { return toCn(String(s || '')) } catch { return String(s || '') }
}

const cache = new Map()
// Trả về mảng [{ ch, py, num }] theo từng ký tự (num: pinyin số thanh, vd 'ni3'; ký tự không phải chữ Hán: py = '')
export function annotate(text) {
  const s = String(text || '')
  if (cache.has(s)) return cache.get(s)
  const chars = [...s]
  let cn = toSimplified(s)
  if ([...cn].length !== chars.length) cn = s // hiếm khi độ dài khác nhau → dùng nguyên bản
  const marks = pinyin(cn, { type: 'array', nonZh: 'spaced' })
  const nums = pinyin(cn, { type: 'array', toneType: 'num', v: true, nonZh: 'spaced' })
  const out = chars.map((ch, i) => (isHan(ch) ? { ch, py: marks[i] || '', num: nums[i] || '' } : { ch, py: '', num: '' }))
  if (cache.size > 3000) cache.clear()
  cache.set(s, out)
  return out
}

// Pinyin có dấu thanh cho cả câu, gom theo từ đơn giản (cách nhau bởi dấu cách)
export function pinyinOf(text) {
  return annotate(text).map((x) => x.py || x.ch).join(' ').replace(/\s+([，。？！、,.?!；：])/g, '$1').replace(/\s+/g, ' ').trim()
}

// ───── 注音 (Bopomofo) ─────
const INIT = { b: 'ㄅ', p: 'ㄆ', m: 'ㄇ', f: 'ㄈ', d: 'ㄉ', t: 'ㄊ', n: 'ㄋ', l: 'ㄌ', g: 'ㄍ', k: 'ㄎ', h: 'ㄏ', j: 'ㄐ', q: 'ㄑ', x: 'ㄒ', zh: 'ㄓ', ch: 'ㄔ', sh: 'ㄕ', r: 'ㄖ', z: 'ㄗ', c: 'ㄘ', s: 'ㄙ' }
const FIN = {
  a: 'ㄚ', o: 'ㄛ', e: 'ㄜ', ai: 'ㄞ', ei: 'ㄟ', ao: 'ㄠ', ou: 'ㄡ', an: 'ㄢ', en: 'ㄣ', ang: 'ㄤ', eng: 'ㄥ', er: 'ㄦ', ong: 'ㄨㄥ',
  i: 'ㄧ', ia: 'ㄧㄚ', ie: 'ㄧㄝ', iao: 'ㄧㄠ', iu: 'ㄧㄡ', iou: 'ㄧㄡ', ian: 'ㄧㄢ', in: 'ㄧㄣ', iang: 'ㄧㄤ', ing: 'ㄧㄥ', iong: 'ㄩㄥ',
  u: 'ㄨ', ua: 'ㄨㄚ', uo: 'ㄨㄛ', uai: 'ㄨㄞ', ui: 'ㄨㄟ', uei: 'ㄨㄟ', uan: 'ㄨㄢ', un: 'ㄨㄣ', uen: 'ㄨㄣ', uang: 'ㄨㄤ', ueng: 'ㄨㄥ',
  v: 'ㄩ', ve: 'ㄩㄝ', van: 'ㄩㄢ', vn: 'ㄩㄣ', ê: 'ㄝ',
}
const ZERO = { yi: 'i', ya: 'ia', ye: 'ie', yao: 'iao', you: 'iu', yan: 'ian', yin: 'in', yang: 'iang', ying: 'ing', yong: 'iong', yu: 'v', yue: 've', yuan: 'van', yun: 'vn', wu: 'u', wa: 'ua', wo: 'uo', wai: 'uai', wei: 'ui', wan: 'uan', wen: 'un', wang: 'uang', weng: 'ueng' }
const TONE = { 1: '', 2: 'ˊ', 3: 'ˇ', 4: 'ˋ' }

export function numToZhuyin(num) {
  const m = String(num || '').toLowerCase().replace('ü', 'v').match(/^([a-zv]+)([0-5])?$/)
  if (!m) return ''
  let syl = m[1]
  const tone = m[2] || '5'
  let ini = ''
  let fin = syl
  if (ZERO[syl]) fin = ZERO[syl]
  else {
    const i2 = syl.slice(0, 2)
    if (INIT[i2]) { ini = i2; fin = syl.slice(2) } else if (INIT[syl[0]]) { ini = syl[0]; fin = syl.slice(1) }
    if (['j', 'q', 'x'].includes(ini) && fin.startsWith('u')) fin = 'v' + fin.slice(1)
    if (['zh', 'ch', 'sh', 'r', 'z', 'c', 's'].includes(ini) && fin === 'i') fin = ''
  }
  const body = (INIT[ini] || '') + (fin ? FIN[fin] || '' : '')
  if (!body) return ''
  if (tone === '5' || tone === '0') return '˙' + body
  return body + (TONE[tone] || '')
}

export function zhuyinOf(text) {
  return annotate(text).map((x) => (x.num ? numToZhuyin(x.num) : x.ch)).join(' ').replace(/\s+/g, ' ').trim()
}

// ───── Chấm điểm: so sánh theo âm tiết pinyin (bỏ thanh) để không bắt lỗi chữ đồng âm của máy nhận diện ─────
const stripTone = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ü/g, 'v').replace(/[0-5]/g, '')

// Tách câu thành các âm tiết: chữ Hán → pinyin không thanh; chữ La-tinh (người học gõ pinyin) → giữ nguyên, bỏ dấu
export function syllables(text) {
  const s = String(text || '')
  const out = []
  let latin = ''
  const flush = () => {
    if (latin) stripTone(latin.toLowerCase()).split(/[^a-z0-9v]+/).filter(Boolean).forEach((w) => out.push(w))
    latin = ''
  }
  const ann = annotate(s)
  for (const a of ann) {
    if (a.num) { flush(); out.push(stripTone(a.num)) } else if (/[A-Za-z0-9À-ɏ'’]/.test(a.ch)) latin += a.ch
    else { latin += ' '; }
  }
  flush()
  return out
}

// Âm tiết kèm thanh (để chấm thanh điệu khi máy nghe ra đúng chữ)
export function tonedSyllables(text) {
  return annotate(text).filter((a) => a.num).map((a) => a.num.replace(/0$/, '5'))
}
