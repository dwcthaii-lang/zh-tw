// LUYỆN VIẾT CHỮ HÁN (筆順 thứ tự nét) – dùng Hanzi Writer
// Chữ lấy từ các từ bạn ĐÃ học (lộ trình, thẻ nói, bài nghe). Mỗi chữ có lịch ôn riêng (Leitner):
// viết đúng không cần gợi ý → giãn 1 → 2 → 4 → 7 → 15 → 30 ngày; sai nhiều → ôn lại ngày mai.
import { useEffect, useMemo, useRef, useState } from 'react'
import HanziWriter from 'hanzi-writer'
import { getState, update, useStore, logHistory } from '../lib/store'
import { today, addDays } from '../lib/date'
import { speak } from '../lib/speech'
import { annotate, numToZhuyin, isHan, toSimplified } from '../lib/zh'
import { useHotkeys } from '../lib/hotkeys'
import { PageHeader, Progress } from '../components/ui'
import { Zh } from '../components/Zh'

const INTERVALS = [1, 2, 4, 7, 15, 30]
const BATCH = 5

// Danh sách chữ ứng viên: lấy từ kho từ (đã nghe/nói ít nhất một lần), giữ thứ tự học
export function hanziCandidates(state = getState()) {
  const out = new Map()
  Object.values(state.vocab)
    .filter((v) => v.stage !== 'new' || v.learnedAt)
    .forEach((v) => [...String(v.en)].forEach((ch) => { if (isHan(ch) && !out.has(ch)) out.set(ch, { ch, word: v.en, vi: v.vi }) }))
  return [...out.values()]
}

export function hanziDue(state = getState(), t = today()) {
  return Object.values(state.hanzi || {}).filter((h) => h.due && h.due <= t)
}

function record(ch, info, mistakes, assisted) {
  update((s) => {
    const h = (s.hanzi ||= {})[ch] || (s.hanzi[ch] = { ch, word: info.word, vi: info.vi, box: 0, n: 0, ok: 0, addedAt: today() })
    const t = today()
    h.n += 1
    h.last = t
    const good = !assisted && mistakes <= 1
    const okish = mistakes <= 4
    if (good) { h.ok += 1; h.box = Math.min(h.box + 1, INTERVALS.length - 1) } else if (!okish) h.box = 0
    h.due = addDays(t, good ? INTERVALS[h.box] : okish ? 1 : 1)
    h.lastMistakes = mistakes
  })
}

export default function Hanzi({ mode }) {
  const hanzi = useStore((s) => s.hanzi || {})
  const vocab = useStore((s) => s.vocab)
  const perDay = useStore((s) => s.settings.newHanziPerDay ?? 10)
  const [session, setSession] = useState(() => (mode === 'review' ? { review: true, items: hanziDue().map((h) => ({ ch: h.ch, word: h.word, vi: h.vi })) } : null))
  const cands = useMemo(() => hanziCandidates(), [vocab])
  const fresh = cands.filter((c) => !hanzi[c.ch])
  const due = hanziDue()
  const newToday = Object.values(hanzi).filter((h) => h.addedAt === today()).length

  if (session) return <Session {...session} onExit={() => { setSession(null); if (mode) location.hash = '#/hanzi' }} />

  return (
    <div>
      <PageHeader title="✍️ Luyện viết chữ Hán" subtitle="Viết từng nét theo đúng thứ tự (筆順) bằng chuột hoặc ngón tay. Chữ lấy từ những từ bạn đã học, nên viết tới đâu chắc tới đó." />
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <button disabled={!due.length} onClick={() => setSession({ review: true, items: due.map((h) => ({ ch: h.ch, word: h.word, vi: h.vi })) })} className={`card !p-4 text-left ${due.length ? 'border-rose-300 bg-rose-50 hover:bg-rose-100' : ''}`}>
          <div className="text-sm text-slate-500">Cần ôn hôm nay</div>
          <div className={`text-3xl font-bold ${due.length ? 'text-rose-600' : 'text-emerald-600'}`}>{due.length} chữ</div>
          {due.length > 0 && <div className="text-sm text-rose-700">Viết lại không nhìn mẫu →</div>}
        </button>
        <div className="card !p-4">
          <div className="text-sm text-slate-500">Chữ mới hôm nay</div>
          <div className="text-3xl font-bold">{newToday}<span className="text-base text-slate-400">/{perDay}</span></div>
          <Progress value={newToday} max={perDay} />
        </div>
        <div className="card !p-4">
          <div className="text-sm text-slate-500">Đã luyện / sẵn sàng học</div>
          <div className="text-3xl font-bold">{Object.keys(hanzi).length}<span className="text-base text-slate-400"> / {cands.length} chữ</span></div>
          <div className="text-xs text-slate-500">{Object.values(hanzi).filter((h) => h.box >= 3).length} chữ đã nhớ chắc (≥ 7 ngày)</div>
        </div>
      </div>

      <div className="card mb-4 space-y-3">
        {cands.length === 0 ? (
          <div className="text-sm text-slate-600">Chưa có chữ nào. Hãy học vài từ ở <a className="text-indigo-600 underline" href="#/course">🧭 Lộ trình từ vựng</a> trước – chữ của các từ đã học sẽ xuất hiện ở đây.</div>
        ) : (
          <>
            <div className="text-sm text-slate-600">Mỗi lượt {BATCH} chữ: <b>xem nét chạy</b> → <b>tô theo mẫu</b> → <b>tự viết không mẫu</b>. Lần ôn sau chỉ cần tự viết.</div>
            {newToday >= perDay && <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Hôm nay bạn đã học đủ {perDay} chữ mới. Ôn lại sẽ nhớ lâu hơn học dồn (vẫn có thể học tiếp nếu muốn).</div>}
            <div className="flex flex-wrap gap-2">
              <button className="btn-primary" disabled={!fresh.length} onClick={() => setSession({ review: false, items: fresh.slice(0, BATCH) })}>▶ Học {Math.min(BATCH, fresh.length)} chữ mới</button>
              {fresh.length === 0 && <span className="text-sm text-emerald-700">🎉 Đã luyện hết chữ của các từ đã học. Học thêm từ mới để mở thêm chữ.</span>}
            </div>
            {fresh.length > 0 && <div className="flex flex-wrap gap-1 text-2xl">{fresh.slice(0, 30).map((c) => <span key={c.ch} title={`${c.word} – ${c.vi}`} className="rounded-lg bg-slate-50 px-1.5 zh">{c.ch}</span>)}{fresh.length > 30 && <span className="text-sm text-slate-400 self-center">+{fresh.length - 30}</span>}</div>}
          </>
        )}
      </div>

      {Object.keys(hanzi).length > 0 && (
        <div className="card">
          <div className="label mb-2">Chữ đã luyện</div>
          <div className="flex flex-wrap gap-1.5">
            {Object.values(hanzi).sort((a, b) => (a.due || '').localeCompare(b.due || '')).map((h) => (
              <button key={h.ch} onClick={() => setSession({ review: true, items: [{ ch: h.ch, word: h.word, vi: h.vi }] })} title={`${h.word} – ${h.vi} · ôn ${h.due}`} className={`zh rounded-lg border px-2 text-2xl ${h.due <= today() ? 'border-rose-300 bg-rose-50' : h.box >= 3 ? 'border-emerald-300 bg-emerald-50' : 'border-slate-200'}`}>{h.ch}</button>
            ))}
          </div>
          <div className="mt-2 text-xs text-slate-500">🟥 đến hạn ôn · 🟩 nhớ chắc · bấm một chữ để viết lại</div>
        </div>
      )}
    </div>
  )
}

function Session({ items, review, onExit }) {
  const [i, setI] = useState(0)
  const [results, setResults] = useState([])
  if (!items.length) return (
    <div>
      <PageHeader title="✍️ Luyện viết chữ Hán" />
      <div className="card">✅ Không có chữ nào cần ôn. <button className="text-indigo-600 underline" onClick={onExit}>Quay lại</button></div>
    </div>
  )
  if (i >= items.length) {
    const ok = results.filter((r) => r.mistakes <= 1 && !r.assisted).length
    return (
      <div>
        <PageHeader title="🎉 Xong lượt viết!" subtitle={`${ok}/${results.length} chữ viết đúng không cần gợi ý`} />
        <div className="card space-y-2">
          <div className="flex flex-wrap gap-2">
            {results.map((r) => <span key={r.ch} className={`zh rounded-lg px-2 text-3xl ${r.mistakes <= 1 && !r.assisted ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`} title={`${r.mistakes} lỗi`}>{r.ch}</span>)}
          </div>
          <p className="text-xs text-slate-500">Chữ viết sai nhiều sẽ quay lại ngày mai; chữ viết đúng giãn dần 1 → 2 → 4 → 7 → 15 → 30 ngày.</p>
          <div className="flex gap-2"><button className="btn-primary" onClick={onExit}>Xong</button><a className="btn-ghost" href="#/review">📅 Ôn tập hôm nay</a></div>
        </div>
      </div>
    )
  }
  return (
    <div>
      <PageHeader title={review ? '🔁 Ôn viết chữ Hán' : '✍️ Học viết chữ mới'} right={<button className="btn-ghost" onClick={onExit}>Thoát</button>} />
      <div className="mb-4 flex items-center gap-3 text-sm text-slate-500"><span>{i + 1}/{items.length}</span><div className="flex-1"><Progress value={i} max={items.length} /></div></div>
      <WriteCard
        key={items[i].ch + i}
        item={items[i]}
        review={review}
        onDone={(r) => {
          record(items[i].ch, items[i], r.mistakes, r.assisted)
          const res = [...results, { ch: items[i].ch, ...r }]
          setResults(res)
          if (i + 1 >= items.length) logHistory('hanzi', `${review ? 'Ôn' : 'Học'} viết ${res.length} chữ: ${res.map((x) => x.ch).join('')}`)
          setI(i + 1)
        }}
      />
    </div>
  )
}

// Các bước: watch (xem nét) → trace (tô theo mẫu) → free (tự viết). Ôn tập: chỉ free.
function WriteCard({ item, review, onDone }) {
  const box = useRef(null)
  const writer = useRef(null)
  const [step, setStep] = useState(review ? 'free' : 'watch')
  const [mistakes, setMistakes] = useState(0)
  const [assisted, setAssisted] = useState(false)
  const [done, setDone] = useState(null)
  const [noData, setNoData] = useState(false)
  const [round, setRound] = useState(0)
  const ann = annotate(item.word).find((a) => a.ch === item.ch) || annotate(item.ch)[0]
  const simp = toSimplified(item.ch)
  const size = Math.min(300, typeof window !== 'undefined' ? window.innerWidth - 64 : 300)

  useEffect(() => {
    if (!box.current) return
    box.current.innerHTML = ''
    const w = HanziWriter.create(box.current, item.ch, {
      width: size, height: size, padding: 12, showCharacter: false, showOutline: step !== 'free',
      strokeColor: '#4338ca', outlineColor: '#e2e8f0', drawingColor: '#0f172a', highlightColor: '#f59e0b',
      strokeAnimationSpeed: 1.2, delayBetweenStrokes: 250, showHintAfterMisses: step === 'free' ? 3 : 1, drawingWidth: 22,
      onLoadCharDataError: () => setNoData(true),
    })
    writer.current = w
    if (step === 'watch') w.loopCharacterAnimation?.() ?? w.animateCharacter()
    else {
      w.quiz({
        onMistake: (d) => { if (step === 'free') { setMistakes((m) => m + 1); if (d.mistakesOnStroke >= 3) setAssisted(true) } },
        onComplete: (sum) => {
          if (step === 'trace') setTimeout(() => setStep('free'), 600)
          else setDone({ mistakes: sum.totalMistakes })
        },
      })
    }
    return () => { try { w.cancelQuiz?.() } catch {} ; if (box.current) box.current.innerHTML = '' }
  }, [step, item.ch, round])

  useEffect(() => { speak(item.word, { rate: 0.8 }) }, [item.word])
  const finish = () => onDone({ mistakes: done ? done.mistakes : mistakes, assisted })
  useHotkeys({ r: () => speak(item.word, { rate: 0.8 }), Enter: () => { if (done) finish(); else if (step === 'watch') setStep('trace') } })

  return (
    <div className="grid gap-4 md:grid-cols-[1fr_auto]">
      <div className="card space-y-3">
        <div className="flex items-center gap-3">
          <span className="zh text-5xl font-semibold">{review && !done ? '？' : item.ch}</span>
          <div>
            <div className="text-lg"><b className="text-indigo-700">{ann?.py}</b> <span className="text-teal-700">{ann?.num && numToZhuyin(ann.num)}</span></div>
            {simp !== item.ch && <div className="text-xs text-amber-700">Giản thể: {simp}</div>}
          </div>
          <button className="btn-ghost ml-auto" onClick={() => speak(item.word, { rate: 0.8 })}>🔊 <span className="kbd">R</span></button>
        </div>
        <div className="rounded-xl bg-slate-50 p-3">
          <div className="text-sm text-slate-500">Trong từ:</div>
          <div className="text-2xl">{review && !done ? <span className="zh">{[...item.word].map((c, k) => <span key={k} className={c === item.ch ? 'text-rose-500' : ''}>{c === item.ch ? '＿' : c}</span>)}</span> : <Zh text={item.word} />}</div>
          <div className="text-slate-600">{item.vi}</div>
        </div>
        <div className="text-sm">
          {step === 'watch' && <>① <b>Xem thứ tự nét</b> chạy vài lần, viết nhẩm theo bằng ngón tay.</>}
          {step === 'trace' && <>② <b>Tô theo nét mờ</b> – vẽ từng nét theo đúng thứ tự. Sai nét sẽ không được tính.</>}
          {step === 'free' && !done && <>③ <b>Tự viết không nhìn mẫu.</b> Sai 3 lần một nét thì máy gợi ý (tính là có trợ giúp).</>}
          {done && <span className={done.mistakes <= 1 && !assisted ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>{done.mistakes <= 1 && !assisted ? '✅ Viết chuẩn!' : `Xong · ${done.mistakes} lỗi${assisted ? ' (có gợi ý)' : ''} – chữ này sẽ quay lại sớm`}</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          {step === 'watch' && <button className="btn-primary" onClick={() => setStep('trace')}>Tôi đã xem → Tô theo <span className="kbd !bg-indigo-500 !text-white !border-indigo-400">Enter</span></button>}
          {step !== 'watch' && !done && <button className="btn-ghost" onClick={() => { setAssisted(true); writer.current?.animateCharacter() }}>💡 Xem lại nét (tính là gợi ý)</button>}
          {done && <button className="btn-primary" onClick={finish}>Tiếp <span className="kbd !bg-indigo-500 !text-white !border-indigo-400">Enter</span></button>}
          {done && <button className="btn-ghost" onClick={() => { setDone(null); setMistakes(0); setStep('free'); setRound((r) => r + 1) }}>✍️ Viết lại</button>}
        </div>
      </div>
      <div className="card flex flex-col items-center justify-center !p-3">
        {noData ? (
          <div className="flex flex-col items-center gap-3 p-4 text-center" style={{ width: size }}>
            <div className="zh text-8xl">{item.ch}</div>
            <div className="text-sm text-slate-500">Không tải được dữ liệu nét (kiểm tra mạng). Hãy viết ra giấy rồi tự chấm:</div>
            <div className="flex gap-2">
              <button className="btn-primary" onClick={() => onDone({ mistakes: 0, assisted: false })}>👍 Viết đúng</button>
              <button className="btn-ghost" onClick={() => onDone({ mistakes: 5, assisted: true })}>👎 Chưa đúng</button>
            </div>
          </div>
        ) : (
          <div className="relative" style={{ width: size, height: size }}>
            <svg className="pointer-events-none absolute inset-0" width={size} height={size}>
              <rect x="1" y="1" width={size - 2} height={size - 2} fill="none" stroke="#fca5a5" strokeWidth="2" />
              <line x1="0" y1="0" x2={size} y2={size} stroke="#fecaca" strokeDasharray="6 6" />
              <line x1={size} y1="0" x2="0" y2={size} stroke="#fecaca" strokeDasharray="6 6" />
              <line x1={size / 2} y1="0" x2={size / 2} y2={size} stroke="#fecaca" strokeDasharray="6 6" />
              <line x1="0" y1={size / 2} x2={size} y2={size / 2} stroke="#fecaca" strokeDasharray="6 6" />
            </svg>
            <div ref={box} className="relative touch-none" style={{ width: size, height: size }} />
          </div>
        )}
      </div>
    </div>
  )
}
