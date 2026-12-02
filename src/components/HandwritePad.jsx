// Ô viết tay chữ Hán (田字格): vẽ bằng chuột / ngón tay / bút, nhận diện và chấm thứ tự nét
import { useEffect, useRef, useState } from 'react'
import HanziWriter from 'hanzi-writer'
import { gradeStrokes, loadChar, recognize } from '../lib/handwriting'
import { toSimplified } from '../lib/zh'
import { markActive } from '../lib/activity'

const isDark = () => typeof document !== 'undefined' && document.documentElement.classList.contains('dark')

export const STROKE_COLORS = { good: '#059669', order: '#ea580c', backwards: '#9333ea', poor: '#e11d48', extra: '#dc2626' }
export function strokeStatus(s) {
  if (s.target == null) return 'extra'
  if (s.order === 'wrong') return 'order'
  if (s.backwards) return 'backwards'
  if (s.shape === 'poor') return 'poor'
  return 'good'
}

// Ô vẽ có điều khiển: strokes = [[[x,y,t],...], ...]
export function DrawPad({ size = 300, strokes, onChange, grade = null, disabled = false, overlay = false }) {
  const canvas = useRef(null)
  const cur = useRef(null)
  const t0 = useRef(0)
  const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 3) : 1

  const draw = () => {
    const c = canvas.current
    if (!c) return
    const g = c.getContext('2d')
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    const dark = isDark()
    g.fillStyle = dark ? '#0f1729' : '#ffffff'
    g.fillRect(0, 0, size, size)
    g.strokeStyle = dark ? '#7f1d1d' : '#fca5a5'
    g.lineWidth = 2
    g.setLineDash([])
    g.strokeRect(1, 1, size - 2, size - 2)
    g.strokeStyle = dark ? '#5b2121' : '#fecaca'
    g.lineWidth = 1
    g.setLineDash([6, 6])
    ;[[0, 0, size, size], [size, 0, 0, size], [size / 2, 0, size / 2, size], [0, size / 2, size, size / 2]].forEach(([a, b, c2, d]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); g.stroke() })
    g.setLineDash([])
    // Chồng chữ mẫu (đã căn theo chữ bạn viết) để thấy nét nào dài/ngắn/lệch
    const al = grade?.beauty?.align
    if (overlay && al && grade.paths) {
      g.save()
      g.setTransform(dpr * al.K, 0, 0, -dpr * al.K, dpr * al.Bx, dpr * (900 * al.K + al.By))
      g.fillStyle = dark ? 'rgba(129,140,248,0.28)' : 'rgba(99,102,241,0.2)'
      grade.paths.forEach((d) => { try { g.fill(new Path2D(d)) } catch {} })
      g.restore()
    }
    const all = cur.current ? [...strokes, cur.current] : strokes
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.lineWidth = Math.max(overlay ? 4 : 6, size / (overlay ? 40 : 28))
    all.forEach((st, i) => {
      const info = grade?.strokes[i]
      g.strokeStyle = info ? STROKE_COLORS[strokeStatus(info)] : dark ? '#e2e8f0' : '#0f172a'
      g.beginPath()
      st.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)))
      if (st.length === 1) g.lineTo(st[0][0] + 0.1, st[0][1])
      g.stroke()
    })
    // Số thứ tự: nét thứ mấy theo mẫu (× = nét thừa)
    if (grade) {
      g.font = `bold ${Math.max(11, size / 22)}px ui-sans-serif, system-ui`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      strokes.forEach((st, i) => {
        const info = grade.strokes[i]
        if (!info || !st.length) return
        const [x, y] = st[0]
        const r = Math.max(9, size / 30)
        g.fillStyle = STROKE_COLORS[strokeStatus(info)]
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
        g.fillStyle = '#fff'
        g.fillText(info.target == null ? '×' : String(info.target + 1), x, y + 0.5)
      })
    }
  }

  useEffect(draw, [strokes, grade, size, overlay])

  const pos = (e) => {
    const r = canvas.current.getBoundingClientRect()
    return [((e.clientX - r.left) * size) / r.width, ((e.clientY - r.top) * size) / r.height, Math.round(performance.now() - t0.current)]
  }
  const down = (e) => {
    if (disabled) return
    e.preventDefault()
    canvas.current.setPointerCapture?.(e.pointerId)
    if (!strokes.length) t0.current = performance.now()
    cur.current = [pos(e)]
    draw()
  }
  const move = (e) => {
    if (!cur.current) return
    e.preventDefault()
    const p = pos(e)
    const last = cur.current[cur.current.length - 1]
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 1.5) return
    markActive() // đang viết một nét dài vẫn tính là đang học
    cur.current.push(p)
    draw()
  }
  const up = () => {
    if (!cur.current) return
    const st = cur.current
    cur.current = null
    onChange([...strokes, st])
  }

  return (
    <canvas
      ref={canvas}
      width={size * dpr}
      height={size * dpr}
      style={{ width: size, height: size, touchAction: 'none' }}
      className={`rounded-lg ${disabled ? '' : 'cursor-crosshair'}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerLeave={(e) => { if (e.buttons === 0) up() }}
    />
  )
}

// Hoạt hình thứ tự nét đúng (nhỏ) để so sánh sau khi chấm
export function StrokeOrderDemo({ ch, size = 140, highlight = [] }) {
  const box = useRef(null)
  const w = useRef(null)
  useEffect(() => {
    if (!box.current) return
    box.current.innerHTML = ''
    w.current = HanziWriter.create(box.current, ch, { width: size, height: size, padding: 6, showOutline: true, showCharacter: false, strokeAnimationSpeed: 1.3, delayBetweenStrokes: 300, strokeColor: '#4338ca', outlineColor: isDark() ? '#334263' : '#e2e8f0' })
    w.current.loopCharacterAnimation()
    return () => { if (box.current) box.current.innerHTML = '' }
  }, [ch, size])
  return <div ref={box} className="rounded-lg border border-slate-200" style={{ width: size, height: size }} title="Thứ tự nét đúng" />
}

// Lời nhận xét từng lỗi, theo thứ tự nét của mẫu
export function gradeNotes(grade) {
  if (!grade) return []
  const notes = []
  if (grade.drawn !== grade.expected) notes.push(`Chữ này có ${grade.expected} nét, bạn viết ${grade.drawn} nét.`)
  grade.missing.forEach((j) => notes.push(`Thiếu nét ${j + 1} (hoặc viết lệch quá xa).`))
  grade.strokes.forEach((s) => {
    if (s.target == null) notes.push(`Nét bạn viết thứ ${s.i + 1} không khớp nét nào của mẫu (nét thừa).`)
    else {
      if (s.order === 'wrong') notes.push(`Sai thứ tự: nét ${s.target + 1} của mẫu bạn lại viết ở lượt thứ ${s.i + 1}.`)
      if (s.backwards) notes.push(`Nét ${s.target + 1} viết ngược chiều.`)
      if (s.shape === 'poor') notes.push(`Nét ${s.target + 1} lệch hình dạng/vị trí khá nhiều.`)
    }
  })
  return notes
}

const PART_LABEL = [['length', 'Độ dài nét'], ['angle', 'Độ nghiêng nét'], ['position', 'Vị trí nét'], ['shape', 'Độ thẳng, gọn của nét'], ['layout', 'Bố cục cả chữ']]
const barColor = (v) => (v >= 85 ? 'bg-emerald-500' : v >= 70 ? 'bg-lime-500' : v >= 50 ? 'bg-amber-500' : 'bg-rose-500')

// Bảng chấm độ đẹp: điểm tổng, điểm từng tiêu chí, nhận xét bố cục và từng nét
export function BeautyPanel({ beauty }) {
  if (!beauty) return null
  return (
    <div className="space-y-2 rounded-xl border border-slate-200 p-3">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <b className="whitespace-nowrap">Độ đẹp</b>
        <span className={`text-2xl font-bold ${beauty.total >= 85 ? 'text-emerald-600' : beauty.total >= 70 ? 'text-lime-600' : beauty.total >= 50 ? 'text-amber-600' : 'text-rose-600'}`}>{beauty.total}</span>
        <span className="text-slate-400">/100</span>
        <span className="text-slate-600">· {beauty.verdict}</span>
      </div>
      <div className="grid gap-1">
        {PART_LABEL.map(([k, l]) => (
          <div key={k} className="grid grid-cols-[9.5rem_1fr_2rem] items-center gap-2 text-xs">
            <span className="text-slate-600">{l}</span>
            <div className="h-2 rounded-full bg-slate-100"><div className={`h-2 rounded-full ${barColor(beauty.parts[k])}`} style={{ width: `${beauty.parts[k]}%` }} /></div>
            <span className="text-right tabular-nums text-slate-500">{beauty.parts[k]}</span>
          </div>
        ))}
      </div>
      {beauty.layout.length > 0 && <div><div className="text-xs font-semibold text-slate-500">Bố cục</div><ul className="ml-4 list-disc">{beauty.layout.map((t, i) => <li key={i}>{t}</li>)}</ul></div>}
      {beauty.notes.length > 0 && <div><div className="text-xs font-semibold text-slate-500">Từng nét</div><ul className="ml-4 list-disc">{beauty.notes.slice(0, 8).map((t, i) => <li key={i}>{t}</li>)}{beauty.notes.length > 8 && <li>… và {beauty.notes.length - 8} chỗ khác</li>}</ul></div>}
      {!beauty.layout.length && !beauty.notes.length && <div className="text-emerald-700">Độ dài, độ nghiêng và vị trí các nét đều sát mẫu.</div>}
    </div>
  )
}

export function Legend() {
  const items = [['good', 'đúng'], ['order', 'sai thứ tự'], ['backwards', 'ngược chiều'], ['poor', 'lệch hình'], ['extra', 'thừa']]
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
      {items.map(([k, l]) => <span key={k} className="inline-flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: STROKE_COLORS[k] }} />{l}</span>)}
      <span>· số trên nét = nét thứ mấy theo mẫu</span>
    </div>
  )
}

// Bàn viết tay để NHẬP chữ vào các ô khác (bài nghe, thêm từ…): vẽ → chọn chữ → chèn
// Sau khi chọn chữ, chấm luôn thứ tự nét so với chữ đó.
export function HandwriteInput({ onPick, candidates = [], size = 220, onClose }) {
  const [strokes, setStrokes] = useState([])
  const [chars, setChars] = useState(null)
  const [source, setSource] = useState('')
  const [busy, setBusy] = useState(false)
  const [last, setLast] = useState(null) // { ch, grade }
  const timer = useRef(null)
  const req = useRef(0)

  // Tự nhận diện sau khi dừng vẽ một chút
  useEffect(() => {
    clearTimeout(timer.current)
    if (!strokes.length) { setChars(null); return }
    timer.current = setTimeout(async () => {
      const id = ++req.current
      setBusy(true)
      const r = await recognize(strokes, size, size, candidates)
      if (id !== req.current) return
      setChars(r.chars); setSource(r.source); setBusy(false)
    }, 450)
    return () => clearTimeout(timer.current)
  }, [strokes])

  const pick = async (ch) => {
    const drawn = strokes
    onPick(ch)
    setStrokes([]); setChars(null)
    const d = await loadChar(ch)
    setLast({ ch, grade: d ? gradeStrokes(drawn, d, { size }) : null })
  }

  return (
    <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3">
      <div className="mb-2 flex items-center gap-2 text-sm">
        <b>✍️ Viết tay</b>
        <span className="text-xs text-slate-500">vẽ một chữ rồi bấm chữ đúng bên phải để chèn</span>
        {onClose && <button className="ml-auto text-slate-400 hover:text-slate-700" onClick={onClose} title="Đóng">✕</button>}
      </div>
      <div className="flex flex-wrap items-start gap-3">
        <DrawPad size={size} strokes={strokes} onChange={setStrokes} />
        <div className="min-w-[150px] flex-1 space-y-2">
          <div className="flex gap-2">
            <button className="btn-ghost !px-2 !py-1 text-sm" disabled={!strokes.length} onClick={() => setStrokes(strokes.slice(0, -1))}>↶ Xoá nét</button>
            <button className="btn-ghost !px-2 !py-1 text-sm" disabled={!strokes.length} onClick={() => setStrokes([])}>🗑 Xoá hết</button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {busy && <span className="text-xs text-slate-400">Đang nhận diện…</span>}
            {!busy && chars?.map((c) => <button key={c} onClick={() => pick(c)} className="zh rounded-lg border border-slate-300 bg-white px-2 text-2xl hover:border-indigo-500 hover:bg-indigo-50">{c}</button>)}
            {!busy && chars && !chars.length && <span className="text-xs text-slate-500">Chưa đoán được chữ, viết rõ hơn nhé.</span>}
          </div>
          {!busy && source === 'local' && chars && <div className="text-[11px] text-amber-700">Không nối được máy nhận diện online, đang đoán trong các chữ bạn đã học.</div>}
          {last && (
            <div className="rounded-lg bg-white p-2 text-xs">
              <span className="zh text-lg">{last.ch}</span>{' '}
              {!last.grade ? <span className="text-slate-500">(không tải được nét mẫu để chấm)</span>
                : last.grade.mistakes === 0 ? <span className="text-emerald-700">✓ đúng số nét, đúng thứ tự và chiều nét</span>
                : <span className="text-amber-700">{gradeNotes(last.grade).slice(0, 3).join(' ')}</span>}
              {last.grade?.beauty && <div className="mt-1 text-slate-600">Độ đẹp <b>{last.grade.beauty.total}</b>/100 · {last.grade.beauty.verdict}{[...last.grade.beauty.layout, ...last.grade.beauty.notes].slice(0, 2).map((t) => ' · ' + t).join('')}</div>}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Chữ máy đọc được có phải chữ cần viết không (chấp nhận báo riêng trường hợp viết giản thể)
export function matchRecognized(target, chars) {
  if (!chars || !chars.length) return { status: 'unknown' }
  if (chars[0] === target) return { status: 'exact' }
  if (toSimplified(target) !== target && chars[0] === toSimplified(target)) return { status: 'simplified', got: chars[0] }
  if (chars.slice(0, 5).includes(target)) return { status: 'close', got: chars[0] }
  return { status: 'wrong', got: chars[0] }
}
