// VIẾT TAY CHỮ HÁN: nhận diện chữ + chấm thứ tự nét, chiều nét, hình dạng nét
// - Dữ liệu nét mẫu: hanzi-writer-data (makemeahanzi) trên jsDelivr, đã có sẵn cho Hanzi Writer.
// - Nhận diện: Google Input Tools (zh_TW) khi có mạng; nếu không gọi được thì so với nét mẫu của các chữ ứng viên.
// Toạ độ nét người viết: pixel trên ô vẽ (y hướng xuống). Nét mẫu: hệ 1024, y hướng lên, khung y ∈ [-124, 900].

const DATA_URL = (ch) => `https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/${ch}.json`
const dataCache = new Map()

export function loadChar(ch) {
  if (!dataCache.has(ch)) {
    const p = fetch(DATA_URL(ch))
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => (j && j.medians ? j : null))
      .catch(() => null)
    p.then((v) => { if (!v) dataCache.delete(ch) }) // lỗi mạng → lần sau thử lại
    dataCache.set(ch, p)
  }
  return dataCache.get(ch)
}

// ───── Hình học ─────
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

function resample(pts, n = 24) {
  if (pts.length === 1) return Array.from({ length: n }, () => pts[0])
  const seg = []
  let total = 0
  for (let i = 1; i < pts.length; i++) { const d = dist(pts[i - 1], pts[i]); seg.push(d); total += d }
  if (total === 0) return Array.from({ length: n }, () => pts[0])
  const out = [pts[0]]
  const step = total / (n - 1)
  let acc = 0, i = 1, target = step
  while (out.length < n - 1 && i < pts.length) {
    const d = seg[i - 1]
    if (acc + d >= target) {
      const t = (target - acc) / d
      out.push([pts[i - 1][0] + t * (pts[i][0] - pts[i - 1][0]), pts[i - 1][1] + t * (pts[i][1] - pts[i - 1][1])])
      target += step
    } else { acc += d; i++ }
  }
  while (out.length < n) out.push(pts[pts.length - 1])
  return out
}

// Đưa cả chữ về khung [0,1] theo cạnh dài nhất, căn giữa → không phụ thuộc viết to/nhỏ, lệch trái/phải
function normalize(strokes) {
  const all = strokes.flat()
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  all.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y) })
  const s = Math.max(x1 - x0, y1 - y0, 1e-6)
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
  return strokes.map((st) => st.map(([x, y]) => [(x - cx) / s + 0.5, (y - cy) / s + 0.5]))
}

// Nét mẫu → y hướng xuống như màn hình
const targetStrokes = (data) => data.medians.map((m) => m.map(([x, y]) => [x, 900 - y]))

const meanDist = (a, b) => a.reduce((s, p, i) => s + dist(p, b[i]), 0) / a.length

// Hungarian (bài toán ghép cặp chi phí nhỏ nhất) cho ma trận vuông
function hungarian(cost) {
  const n = cost.length
  const u = new Array(n + 1).fill(0), v = new Array(n + 1).fill(0), p = new Array(n + 1).fill(0), way = new Array(n + 1).fill(0)
  for (let i = 1; i <= n; i++) {
    p[0] = i
    let j0 = 0
    const minv = new Array(n + 1).fill(Infinity), used = new Array(n + 1).fill(false)
    do {
      used[j0] = true
      const i0 = p[j0]
      let delta = Infinity, j1 = 0
      for (let j = 1; j <= n; j++) {
        if (used[j]) continue
        const cur = cost[i0 - 1][j - 1] - u[i0] - v[j]
        if (cur < minv[j]) { minv[j] = cur; way[j] = j0 }
        if (minv[j] < delta) { delta = minv[j]; j1 = j }
      }
      for (let j = 0; j <= n; j++) {
        if (used[j]) { u[p[j]] += delta; v[j] -= delta } else minv[j] -= delta
      }
      j0 = j1
    } while (p[j0] !== 0)
    do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1 } while (j0)
  }
  const ans = new Array(n).fill(-1)
  for (let j = 1; j <= n; j++) if (p[j]) ans[p[j] - 1] = j - 1
  return ans
}

// Dãy con tăng dài nhất → các nét nằm ngoài dãy là nét viết sai thứ tự
function lisMask(seq) {
  const n = seq.length
  const len = new Array(n).fill(1), prev = new Array(n).fill(-1)
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (seq[j] < seq[i] && len[j] + 1 > len[i]) { len[i] = len[j] + 1; prev[i] = j }
  let best = 0
  for (let i = 1; i < n; i++) if (len[i] >= len[best]) best = i
  const keep = new Array(n).fill(false)
  for (let i = n ? best : -1; i >= 0; i = prev[i]) keep[i] = true
  return keep
}

const UNMATCHED = 0.3 // chi phí bỏ trống: nét lệch hơn mức này coi như thừa/thiếu
const GOOD = 0.1
const OK = 0.17

// So nét người viết với chữ mẫu. userStrokes: [[[x,y],...], ...] (pixel, y xuống)
export function gradeStrokes(userStrokes, data, { size = 0 } = {}) {
  const T = targetStrokes(data)
  const U = userStrokes.filter((s) => s.length > 0)
  const m = T.length, n = U.length
  if (!n) return null
  // Hai cách đặt chữ: (1) theo khung bao của chính nét viết (viết nhỏ/lệch vẫn chấm được),
  // (2) theo vị trí tuyệt đối trong ô 田字格 (đúng hơn khi thiếu/thừa nét làm khung bao lệch). Lấy cách khớp tốt hơn.
  const variants = [[normalize(U), normalize(T)]]
  if (size) variants.push([U.map((s) => s.map(([x, y]) => [x / size, y / size])), T.map((s) => s.map(([x, y]) => [x / 1024, y / 1024]))])
  let best = null
  for (const [a, b] of variants) {
    const nu = a.map((s) => resample(s)), nt = b.map((s) => resample(s))
    const fwd = nu.map((p) => nt.map((q) => meanDist(p, q)))
    const rev = nu.map((p) => nt.map((q) => meanDist(p, [...q].reverse())))
    const k = Math.max(n, m)
    const cost = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => (i < n && j < m ? Math.min(fwd[i][j], rev[i][j]) : UNMATCHED)))
    const assign = hungarian(cost)
    const total = assign.reduce((t, j, i) => t + cost[i][j], 0)
    if (!best || total < best.total) best = { nt, fwd, rev, cost, assign, total }
  }
  const { nt, fwd, rev, cost, assign } = best

  const strokes = U.map((_, i) => {
    const j = assign[i]
    if (j < 0 || j >= m || cost[i][j] >= UNMATCHED) return { i, target: null, status: 'extra' }
    const c = cost[i][j]
    // Ngược chiều: khớp chiều ngược tốt hơn hẳn chiều xuôi (nét chấm rất ngắn thì bỏ qua)
    const short = dist(nt[j][0], nt[j][nt[j].length - 1]) < 0.08
    const backwards = !short && rev[i][j] < fwd[i][j] * 0.75
    return { i, target: j, cost: c, backwards, shape: c <= GOOD ? 'good' : c <= OK ? 'ok' : 'poor' }
  })
  const matched = strokes.filter((s) => s.target != null)
  const keep = lisMask(matched.map((s) => s.target))
  matched.forEach((s, x) => { s.order = keep[x] ? 'ok' : 'wrong' })
  const used = new Set(matched.map((s) => s.target))
  const missing = T.map((_, j) => j).filter((j) => !used.has(j))

  const wrongOrder = matched.filter((s) => s.order === 'wrong')
  const backwards = matched.filter((s) => s.backwards)
  const poor = matched.filter((s) => s.shape === 'poor')
  const extra = strokes.filter((s) => s.target == null)
  const shapeScore = matched.reduce((t, s) => t + Math.max(0, Math.min(1, 1 - (s.cost - GOOD) / (UNMATCHED - GOOD))), 0) / m
  const score = Math.max(0, Math.round(100 * shapeScore - 8 * extra.length - 5 * wrongOrder.length - 4 * backwards.length))
  return {
    strokes, missing, expected: m, drawn: n, score,
    wrongOrder: wrongOrder.length, backwards: backwards.length, poor: poor.length, extra: extra.length,
    mistakes: missing.length + extra.length + wrongOrder.length + backwards.length + poor.length,
    // Chữ coi là "giống" khi đủ nét gần đúng và điểm hình dạng tạm ổn
    looksRight: missing.length <= Math.max(0, Math.floor(m / 8)) && extra.length <= 1 && score >= 55,
  }
}

// ───── Nhận diện ─────
// Google Input Tools (miễn phí, không cần khoá). Trả về mảng chữ ứng viên hoặc null nếu không gọi được.
export async function recognizeOnline(userStrokes, width, height, { timeout = 6000 } = {}) {
  const ink = userStrokes.filter((s) => s.length).map((s) => [s.map((p) => Math.round(p[0])), s.map((p) => Math.round(p[1])), s.map((p) => Math.round(p[2] || 0))])
  if (!ink.length) return null
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeout)
  try {
    const r = await fetch('https://inputtools.google.com/request?ime=handwriting&app=mobilesearch&cs=1&oe=UTF-8', {
      method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ options: 'enable_pre_space', requests: [{ writing_guide: { writing_area_width: width, writing_area_height: height }, ink, language: 'zh_TW' }] }),
    })
    const j = await r.json()
    if (j?.[0] !== 'SUCCESS') return null
    return (j[1]?.[0]?.[1] || []).filter((c) => [...c].length === 1).slice(0, 10)
  } catch { return null } finally { clearTimeout(t) }
}

// Không có mạng tới Google: xếp hạng các chữ ứng viên theo độ giống nét mẫu
export async function recognizeLocal(userStrokes, candidates, opts = {}) {
  const uniq = [...new Set(candidates)].slice(0, 300)
  const n = userStrokes.length
  const rows = await Promise.all(uniq.map(async (ch) => {
    const d = await loadChar(ch)
    if (!d || Math.abs(d.medians.length - n) > Math.max(2, n * 0.3)) return null
    const g = gradeStrokes(userStrokes, d, { size: opts.size })
    return g && { ch, s: g.score - 6 * g.missing.length }
  }))
  return rows.filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 8).map((r) => r.ch)
}

export async function recognize(userStrokes, width, height, candidates = []) {
  const online = await recognizeOnline(userStrokes, width, height)
  if (online && online.length) return { chars: online, source: 'online' }
  return { chars: await recognizeLocal(userStrokes, candidates, { size: width }), source: 'local' }
}

// ───── Pinyin người học gõ → dạng số thanh (wo3) ─────
const MARK_TONE = { '\u0304': 1, '\u0301': 2, '\u030c': 3, '\u0300': 4 }
export function toNumPinyin(s) {
  let t = String(s || '').trim().toLowerCase().replace(/u:/g, 'v').replace(/ü/g, 'v')
  let tone = ''
  t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, (c) => { if (MARK_TONE[c]) tone = MARK_TONE[c]; return '' })
  const m = t.match(/^([a-zv]+)\s*([0-5])?$/)
  if (!m) return null
  return { syl: m[1], tone: Number(m[2] || tone || 5) }
}

// So pinyin gõ vào với đáp án (num dạng 'wo3'): { syl: đúng âm?, tone: đúng thanh? }
export function checkPinyin(input, num) {
  const a = toNumPinyin(input), b = toNumPinyin(num)
  if (!a || !b) return { syl: false, tone: false }
  const tb = b.tone === 0 ? 5 : b.tone
  return { syl: a.syl === b.syl, tone: a.syl === b.syl && a.tone === tb }
}
