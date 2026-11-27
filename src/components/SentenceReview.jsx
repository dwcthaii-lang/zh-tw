// CHẤM & SỬA CẢ CÂU người học nói/gõ
// - Có API key: AI chấm như giáo viên (ngữ pháp, từ vựng, tự nhiên, đúng yêu cầu), nhận xét cách dùng từng cụm từ, hiện dần (stream)
// - Không có key: luật lỗi hay gặp của người Việt khi nói tiếng Trung + so với câu mẫu (theo âm tiết)
import { useEffect, useState } from 'react'
import { aiEnabled, reviewSentence } from '../lib/ai'
import { chunkUsed, similarity, normalize } from '../lib/text'
import { speak } from '../lib/speech'
import { Elapsed } from './Elapsed'

// Lỗi người Việt hay mắc khi nói tiếng Trung (luôn chạy, không cần mạng)
const RULES = [
  { re: /是(很|非常|太|好)/g, fix: (m) => m[1], why: 'Tính từ làm vị ngữ KHÔNG cần 是: 我很忙 (không nói 我是很忙).', type: 'grammar' },
  { re: /(很非常|非常很|很很)/g, fix: () => '非常', why: 'Không dùng hai phó từ mức độ liền nhau: chọn 很 hoặc 非常.', type: 'grammar' },
  { re: /([一兩两三四五六七八九十幾几])(人|書|书|杯|天)(?!氣|气)/g, fix: (m) => m[1] + ({ 人: '個人', 書: '本書', 书: '本书', 杯: '杯', 天: '天' }[m[2]]), why: 'Số + LƯỢNG TỪ + danh từ: 一個人, 一本書 (không nói 一人, 一書 trong văn nói).', type: 'grammar', skip: (m) => m[2] === '杯' || m[2] === '天' },
  { re: /(了了|的的|嗎嗎|吗吗)/g, fix: (m) => m[0][0], why: 'Lặp trợ từ – có thể do máy nghe nhầm hoặc nói vấp.', type: 'misspelling' },
]

// Sửa nhanh không cần mạng (luật lỗi người Việt): trả về lỗi + câu đã sửa
export function quickFix(text) {
  const errors = localErrors(text).sort((a, b) => a.offset - b.offset)
  let corrected = text
  ;[...errors].sort((a, b) => b.offset - a.offset).forEach((e) => { corrected = corrected.slice(0, e.offset) + e.fix + corrected.slice(e.offset + e.length) })
  return { errors, corrected }
}

function localErrors(text) {
  const out = []
  RULES.forEach((r) => {
    for (const m of text.matchAll(r.re)) if (!r.skip?.(m)) out.push({ offset: m.index, length: m[0].length, wrong: m[0], fix: r.fix(m), why: r.why, type: r.type, src: 'rule' })
  })
  return out
}

function overlaps(a, b) { return a.offset < b.offset + b.length && b.offset < a.offset + a.length }

const TYPE = {
  grammar: ['Ngữ pháp', 'bg-rose-100 text-rose-700'],
  word: ['Chọn từ', 'bg-amber-100 text-amber-800'],
  usage: ['Cách dùng', 'bg-amber-100 text-amber-800'],
  unnatural: ['Chưa tự nhiên', 'bg-sky-100 text-sky-800'],
  missing: ['Thiếu ý', 'bg-slate-200 text-slate-700'],
  avoid: ['Nên tránh', 'bg-slate-200 text-slate-700'],
  misspelling: ['Chính tả / nhận dạng', 'bg-slate-100 text-slate-600'],
}
const CHUNK_ST = { ok: ['✅', 'text-emerald-700'], wrong: ['❌', 'text-rose-700'], unnatural: ['⚠️', 'text-amber-700'], missing: ['➖', 'text-slate-500'] }
const QUICK_CAP = 8 // chấm nhanh không hiểu ý nghĩa → không cho điểm tuyệt đối

function quickCheck({ transcript, chunks, model, errors }) {
  const used = chunks.filter((c) => chunkUsed(c, transcript))
  const chunkScore = chunks.length ? (used.length / chunks.length) * 10 : 10
  const real = errors.filter((e) => e.type !== 'misspelling').length
  const grammarScore = Math.max(0, 10 - real * 2)
  const sim = model ? similarity(transcript, model) : 0.5
  const naturalScore = Math.max(0, Math.round(Math.min(10, sim * 14) - errors.filter((e) => e.type === 'word' || e.type === 'unnatural').length * 2))
  const short = normalize(transcript).length < 4 ? 2 : 0
  const score = Math.min(QUICK_CAP, Math.max(0, Math.round(chunkScore * 0.35 + grammarScore * 0.25 + naturalScore * 0.4 - short)))
  return { score, scores: [['Dùng cụm từ', Math.round(chunkScore)], ['Ngữ pháp (máy)', Math.round(grammarScore)], ['Giống câu mẫu', naturalScore]] }
}

// onScore(score | null): null = AI đang chấm (chưa có điểm cuối)
export function SentenceReview({ transcript, chunks = [], model = '', situationVi = '', context = '', onScore }) {
  const [quick, setQuick] = useState(null)
  const [ai, setAi] = useState(null) // { ...parseReview, done }
  const [aiState, setAiState] = useState(aiEnabled() ? 'pending' : 'off') // off | pending | done | error
  const [aiError, setAiError] = useState('')

  useEffect(() => {
    let alive = true
    const aiOn = !!aiEnabled()
    if (aiOn) {
      onScore?.(null)
      reviewSentence({ situationVi, context, chunks, transcript, model }, (part) => alive && setAi({ ...part, done: false }))
        .then((final) => {
          if (!alive) return
          if (final.score == null) throw new Error('AI trả lời sai định dạng')
          setAi({ ...final, done: true })
          setAiState('done')
          onScore?.(final.score)
        })
        .catch((e) => {
          if (!alive) return
          setAiError(String(e.message || e))
          setAiState('error')
          setQuick((q) => { if (q) onScore?.(q.score); return q })
        })
    }
    ;(async () => {
      let errors = localErrors(transcript)
      errors.sort((a, b) => a.offset - b.offset)
      let corrected = transcript
      ;[...errors].sort((a, b) => b.offset - a.offset).forEach((e) => { if (e.offset >= 0 && e.fix != null) corrected = corrected.slice(0, e.offset) + e.fix + corrected.slice(e.offset + e.length) })
      const q = { ...quickCheck({ transcript, chunks, model, errors }), errors, corrected: errors.length ? corrected : '' }
      if (!alive) return
      setQuick(q)
      if (!aiOn) onScore?.(q.score)
      setAiState((st) => { if (st === 'error') onScore?.(q.score); return st })
    })()
    return () => { alive = false }
  }, [transcript])

  const hasAi = ai && (ai.score != null || ai.verdict)
  if (!hasAi && !quick) return <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-500">🔎 Đang chấm cả câu…</div>
  if (hasAi) return <AiView ai={ai} transcript={transcript} />

  return (
    <div className="space-y-3 rounded-xl border border-indigo-100 bg-indigo-50/40 p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-semibold">📝 Chấm cả câu <span className="chip bg-slate-100 text-slate-600">chấm nhanh · điểm sơ bộ</span>{aiState === 'pending' && <span className="ml-2 text-xs font-normal text-indigo-600 animate-pulse">🤖 AI đang chấm ngữ nghĩa & cách dùng từ…<Elapsed /></span>}</div>
        <Chips scores={quick.scores} />
      </div>
      <div className="leading-relaxed"><span className="text-slate-500">Câu của bạn: </span><Marked text={transcript} errors={quick.errors} /></div>
      {quick.errors.length === 0 ? (
        <div className="text-slate-600">Máy không bắt được lỗi phổ biến nào. <b>Chấm nhanh chưa đánh giá được ý nghĩa và cách dùng từ</b>, nên điểm tối đa là {QUICK_CAP}/10.</div>
      ) : <ErrorList errors={quick.errors} />}
      {quick.corrected && quick.corrected !== transcript && <div><span className="text-slate-500">✏️ Câu đã sửa (máy): </span><b>{quick.corrected}</b> <button onClick={() => speak(quick.corrected)}>🔈</button></div>}
      {aiState === 'error' && <div className="text-xs text-rose-600">AI chưa chấm được: {aiError.slice(0, 160)}</div>}
      {aiState === 'off' && <div className="text-[11px] text-slate-400">Muốn chấm ý nghĩa, cách dùng từ và độ tự nhiên như giáo viên? Nhập API key Gemini miễn phí trong Cài đặt.</div>}
    </div>
  )
}

function Chips({ scores }) {
  return (
    <div className="flex flex-wrap gap-1">
      {scores.filter(([, v]) => v != null).map(([k, v]) => (
        <span key={k} className={`chip ${v >= 8 ? 'bg-emerald-100 text-emerald-800' : v >= 5 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-700'}`}>{k} {v}/10</span>
      ))}
    </div>
  )
}

function ErrorList({ errors }) {
  return (
    <div className="space-y-1.5">
      {errors.map((e, i) => (
        <div key={i} className="rounded-lg bg-white p-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`chip ${(TYPE[e.type] || TYPE.grammar)[1]}`}>{(TYPE[e.type] || TYPE.grammar)[0]}</span>
            <span className="text-rose-700 line-through decoration-rose-300">{e.wrong}</span>
            {e.fix ? <>→ <b className="text-emerald-700">{e.fix}</b></> : null}
          </div>
          <div className="mt-0.5 text-slate-700">💡 {e.why_vi || e.whyVi || e.why}{e.whyEn && e.whyVi && <span className="block text-[11px] text-slate-400">{e.why}</span>}</div>
        </div>
      ))}
    </div>
  )
}

function AiView({ ai, transcript }) {
  const errors = ai.errors.map((e) => {
    const i = transcript.indexOf(String(e.wrong))
    return { ...e, offset: i, length: i >= 0 ? e.wrong.length : 0 }
  })
  const sub = ai.sub || {}
  return (
    <div className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-semibold">📝 Chấm cả câu <span className="chip bg-indigo-100 text-indigo-700">AI · giáo viên</span>{!ai.done && <span className="ml-2 text-xs font-normal text-indigo-600 animate-pulse">đang viết…<Elapsed /></span>}</div>
        <Chips scores={[['Ngữ pháp', sub.grammar], ['Từ vựng', sub.vocab], ['Tự nhiên', sub.natural], ['Đúng yêu cầu', sub.task]]} />
      </div>
      {ai.verdict && <div className="rounded-lg bg-white p-2 text-slate-800">🧑‍🏫 {ai.verdict}</div>}
      <div className="leading-relaxed"><span className="text-slate-500">Câu của bạn: </span><Marked text={transcript} errors={errors} /></div>
      {errors.length > 0 && <ErrorList errors={errors} />}
      {ai.chunks.length > 0 && (
        <div className="space-y-1">
          <div className="label">Cách bạn dùng các cụm từ</div>
          {ai.chunks.map((c, i) => {
            const [icon, cls] = CHUNK_ST[c.status] || CHUNK_ST.unnatural
            return <div key={i} className="rounded-lg bg-white p-2"><span className={`font-semibold ${cls}`}>{icon} {c.chunk}</span> <span className="text-slate-700">– {c.note}</span></div>
          })}
        </div>
      )}
      {ai.corrected && ai.corrected !== transcript && <div><span className="text-slate-500">✏️ Câu của bạn, đã sửa: </span><b>{ai.corrected}</b> <button onClick={() => speak(ai.corrected)}>🔈</button></div>}
      {ai.natural && (
        <div>
          <span className="text-slate-500">🗣️ Người bản xứ sẽ nói: </span><b className="text-indigo-700">{ai.natural}</b> <button onClick={() => speak(ai.natural)}>🔈</button>
          {ai.naturalVi && <div className="text-slate-500">🇻🇳 {ai.naturalVi}</div>}
        </div>
      )}
      {ai.avoid && <div><span className="text-slate-500">🚫 Nên tránh: </span>{ai.avoid}</div>}
      {ai.tip && <div className="text-slate-700">🎯 {ai.tip}</div>}
    </div>
  )
}

function Marked({ text, errors }) {
  const spans = errors.filter((e) => e.offset >= 0 && e.length > 0).sort((a, b) => a.offset - b.offset)
  const out = []
  let pos = 0
  spans.forEach((e, i) => {
    if (e.offset < pos) return
    out.push(<span key={'t' + i}>{text.slice(pos, e.offset)}</span>)
    out.push(<span key={'e' + i} className="rounded bg-rose-100 px-0.5 text-rose-700 underline decoration-wavy decoration-rose-400" title={e.fix ? `→ ${e.fix}` : ''}>{text.slice(e.offset, e.offset + e.length)}</span>)
    pos = e.offset + e.length
  })
  out.push(<span key="end">{text.slice(pos)}</span>)
  return <span>“{out}”</span>
}
