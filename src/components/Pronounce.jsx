// PHÁT ÂM & TRA TỪ NHANH (dùng ở mọi trang)
// 1) Nút 🔊 nổi: dán chữ Hán → xem pinyin/注音, nghe giọng Đài Loan / Đại lục, đọc chậm, thử đọc bằng mic
// 2) Bôi chọn một từ trên trang → cửa sổ nhỏ: pinyin, 注音, nghĩa tiếng Việt, Hán Việt, ví dụ, loa
// Từ lưu lại → vào kho từ (nguồn 'pron') → có lịch ôn lặp lại ngắt quãng như mọi từ khác.
import { useEffect, useRef, useState } from 'react'
import { lookupWord, lookupWordAI, pronounce, posVi, cleanWord, translateText, lookupViEn } from '../lib/dict'
import { aiEnabled, explainPhrase, lookupPhrase } from '../lib/ai'
import { Elapsed } from './Elapsed'
import { useStore, update } from '../lib/store'
import { today, addDays } from '../lib/date'
import { seedVocab, recordSpoken, vocabId, isDue } from '../lib/srs'
import { useSpeechRecognition, stopSpeaking } from '../lib/speech'
import { WordVi } from './SentenceVi'
import { useHotkeys } from '../lib/hotkeys'
import { normalize } from '../lib/text'
import { Zh } from './Zh'
import { hasHan } from '../lib/zh'

const SRC = 'pron'
const isWordish = (t) => /^\p{Script=Han}{1,8}$/u.test(String(t || '').trim())
// Cụm dài / cả câu tiếng Trung (≥ 2 chữ Hán, có thể kèm dấu câu, số) – tra bằng thẻ dịch cả câu
const VI_CHARS = /[ăâđêôơưàáạảãầấậẩẫằắặẳẵèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/i
const isPhrase = (t) => t.length <= 600 && (t.match(/\p{Script=Han}/gu) || []).length >= 2 && !isWordish(t)

// Lưu từ hay đọc sai: vào kho từ + hẹn ôn lần đầu ngày mai (rồi giãn dần 1 → 2 → 4 → 7 ngày)
function savePron(word, vi = '', example = '') {
  seedVocab([{ en: word, vi, source: SRC, example }])
  update((d) => {
    const it = d.vocab[vocabId(word)]
    if (!it) return
    if (vi && !it.vi) it.vi = vi
    if (example && !it.example) it.example = example
    if (!it.nextReview && it.stage !== 'mastered') { it.nextReview = addDays(today(), 1); if (it.stage === 'new') it.stage = 'heard' }
  })
}

// Nút loa giọng Đài Loan (+ chậm, + Đại lục để tham khảo)
function Speakers({ text, info, small = false }) {
  const [note, setNote] = useState('')
  const play = async (acc, slow) => {
    const r = await pronounce(text, acc, { slow, info })
    setNote(r === 'no-voice' ? `Máy chưa có giọng ${acc === 'CN' ? 'Đại lục (zh-CN)' : 'Đài Loan (zh-TW)'}, đang dùng giọng mặc định. Dùng Edge/Chrome hoặc cài thêm gói ngôn ngữ 中文(台灣).` : '')
  }
  const cls = small ? 'rounded-lg border border-slate-200 px-2 py-1 text-xs hover:bg-indigo-50' : 'rounded-lg border border-slate-200 px-3 py-1.5 text-sm hover:bg-indigo-50'
  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        <button className={cls} onClick={() => play('TW', false)} title="Giọng Đài Loan">🇹🇼 Đài Loan 🔈</button>
        <button className={cls} onClick={() => play('TW', true)} title="Đọc chậm">🐢 chậm</button>
        {!small && <button className={cls} onClick={() => play('CN', false)} title="Giọng Đại lục (tham khảo)">🇨🇳 Đại lục</button>}
      </div>
      {note && <div className="mt-1 text-[11px] text-amber-700">{note}</div>}
    </div>
  )
}

// Thử đọc: giữ nút mic, so với từ mẫu
function TryMic({ word, onResult }) {
  const rec = useSpeechRecognition()
  const [res, setRes] = useState(null)
  const begin = () => { stopSpeaking(); setRes(null); rec.start() }
  const end = async () => {
    const said = await rec.stop()
    if (!said) return
    const target = normalize(word).join(' ')
    const ok = (' ' + normalize(said).join(' ') + ' ').includes(' ' + target + ' ')
    setRes({ said, ok })
    onResult?.(ok)
  }
  if (!rec.supported) return null
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <button
        onMouseDown={begin} onMouseUp={end} onMouseLeave={() => rec.listening && end()}
        onTouchStart={(e) => { e.preventDefault(); begin() }} onTouchEnd={(e) => { e.preventDefault(); end() }}
        onContextMenu={(e) => e.preventDefault()} style={{ touchAction: 'none' }}
        className={`rounded-lg px-3 py-1.5 text-white ${rec.listening ? 'bg-rose-500' : 'bg-indigo-600 hover:bg-indigo-700'}`}
      >🎙️ {rec.listening ? 'Đang nghe… thả ra' : 'Giữ để thử đọc'}</button>
      {rec.listening && <span className="text-slate-500">{rec.transcript} {rec.interim}</span>}
      {res && <span className={res.ok ? 'text-emerald-700' : 'text-rose-700'}>{res.ok ? '✅ Máy nghe đúng!' : `❌ Máy nghe thành “${res.said}” – nghe mẫu rồi thử lại`}</span>}
      {rec.error && <span className="text-rose-600">{rec.error}</span>}
    </div>
  )
}

// Thẻ tra từ (dùng chung cho cửa sổ chọn từ và thanh phát âm)
export function LookupCard({ word, context = '' }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [aiInfo, setAiInfo] = useState(null)
  const vocab = useStore((s) => s.vocab)
  const saved = vocab[vocabId(word)]
  const isPron = saved?.sources.includes(SRC)

  useEffect(() => {
    let alive = true
    setLoading(true)
    setAiInfo(null)
    lookupWord(word, context).then((d) => { if (alive) { setData(d); setLoading(false) } }).catch(() => alive && setLoading(false))
    if (aiEnabled()) {
      setAiInfo({ loading: true })
      lookupWordAI(word, context).then((r) => alive && setAiInfo(r || null), () => alive && setAiInfo(null))
    }
    return () => { alive = false }
  }, [word, context])

  const info = data?.dict
  const vi = data?.local?.vi || (aiInfo?.vi) || data?.vi?.vi
  const posList = info?.meanings?.map((m) => m.pos) || (aiInfo?.pos ? [aiInfo.pos] : [])
  const aiEx = aiInfo?.example
  const exLocal = data?.local?.ex

  return (
    <div className="space-y-2 text-sm">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <Zh text={word} className="text-2xl font-bold" mode="none" simp={false} />
        {info?.py && <span className="text-indigo-700">{info.py}</span>}
        {info?.zy && <span className="text-teal-700">{info.zy}</span>}
        {info?.simp && info.simp !== word && <span className="text-xs text-amber-700">简 {info.simp}</span>}
        {aiInfo?.hanviet && <span className="text-xs text-slate-500">Hán Việt: {aiInfo.hanviet}</span>}
      </div>
      <Speakers text={word} info={info} />
      {loading && <div className="text-slate-400">⏳ Đang tra từ điển…</div>}
      {!loading && (
        <>
          {vi && <div><span className="text-slate-500">Nghĩa:</span> <b>{vi}</b>{!data?.local?.vi && !aiInfo?.vi && <span className="ml-1 text-[10px] text-slate-400">(dịch máy{aiInfo?.loading ? ' · AI đang tra theo ngữ cảnh…' : ''})</span>}</div>}
          {aiInfo?.note_vi && <div className="text-slate-600">💡 {aiInfo.note_vi}</div>}
          {posList.length > 0 && <div className="flex flex-wrap gap-1">{[...new Set(posList)].map((p) => <span key={p} className="chip bg-indigo-50 text-indigo-700">{posVi(p)}</span>)}</div>}
          {exLocal && <Example en={exLocal} />}
          {aiEx && <Example en={aiEx} vi={aiInfo.exampleVi} />}
          {aiInfo?.forms && <div className="text-xs text-slate-500">🔤 Dạng từ: {aiInfo.forms}</div>}
          <div className="label pt-1">📚 Các nghĩa của từ (theo loại từ)</div>
          {aiInfo?.senses?.length ? (
            groupBy(aiInfo.senses, (x) => String(x.pos || '').toLowerCase()).map(([pos, list]) => (
              <div key={pos} className="rounded-lg bg-slate-50 p-2">
                <div className="text-[11px] font-semibold uppercase text-slate-500">{posVi(pos)} · {pos}</div>
                {list.map((d, i) => (
                  <div key={i} className={`mt-1 ${d.inContext ? 'rounded-md bg-amber-50 p-1' : ''}`}>
                    <div><b className="text-slate-800">{i + 1}. {d.vi}</b>{d.inContext && <span className="ml-1 chip bg-amber-100 text-amber-800">nghĩa trong câu này</span>}</div>
                    {d.def && <div className="text-xs text-slate-500">{d.def}</div>}
                    {d.example && <Example en={d.example} vi={d.exampleVi} />}
                  </div>
                ))}
              </div>
            ))
          ) : (
            <>
              {aiInfo?.loading && <div className="text-xs text-indigo-500 animate-pulse">🤖 AI đang soạn đủ các nghĩa bằng tiếng Việt…</div>}
              {info?.meanings?.map((m) => (
                <div key={m.pos} className="rounded-lg bg-slate-50 p-2">
                  <div className="text-[11px] font-semibold uppercase text-slate-500">{posVi(m.pos)} · {m.pos}</div>
                  {m.defs.slice(0, 3).map((d, i) => (
                    <div key={i} className="mt-1">
                      <div className="text-slate-700">{i + 1}. {d.def}</div>
                      <DefVi en={d.def} />
                      {d.ex && <Example en={d.ex} />}
                    </div>
                  ))}
                  {m.synonyms.length > 0 && <div className="mt-1 flex flex-wrap gap-x-2 text-xs text-slate-500">≈ {m.synonyms.map((x) => <span key={x}>{x} <WordVi en={x} /></span>)}</div>}
                </div>
              ))}
            </>
          )}
          {!vi && <div className="text-slate-500">Chưa tra được nghĩa (có thể do mất mạng). Bạn vẫn xem được phiên âm và nghe phát âm ở trên.</div>}
        </>
      )}
      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2">
        {isPron ? (
          <span className="text-xs text-emerald-700">⭐ Đã lưu để ôn{saved.nextReview ? ` · ôn lại ${saved.nextReview.slice(8, 10)}/${saved.nextReview.slice(5, 7)}` : ''}</span>
        ) : (
          <button className="rounded-lg bg-amber-100 px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-200" onClick={() => savePron(word, vi || '', exLocal || aiEx || info?.meanings?.[0]?.defs.find((d) => d.ex)?.ex || '')}>⭐ Lưu để ôn (lặp lại ngắt quãng)</button>
        )}
        <TryMic word={word} onResult={(ok) => { if (!isPron) savePron(word, vi || ''); recordSpoken(word, { correct: ok, aided: false }) }} />
      </div>
    </div>
  )
}

function groupBy(arr, key) {
  const m = new Map()
  arr.forEach((x) => { const k = key(x) || 'other'; if (!m.has(k)) m.set(k, []); m.get(k).push(x) })
  return [...m.entries()]
}

// Nghĩa tiếng Việt của một định nghĩa (dịch nhanh)
function DefVi({ en }) {
  const [vi, setVi] = useState(null)
  useEffect(() => { let a = true; translateText(en).then((r) => a && r && setVi(r.vi)); return () => { a = false } }, [en])
  return vi ? <div className="text-xs text-slate-500">→ {vi}</div> : null
}

function Example({ en, vi }) {
  return (
    <div className="flex gap-1 text-slate-600">
      <button onClick={() => pronounce(en, 'TW')} className="text-slate-400 hover:text-indigo-600">🔈</button>
      <span><i>“{en}”</i>{vi ? <span className="text-slate-500"> – {vi}</span> : null}</span>
    </div>
  )
}

// ───── Cửa sổ nhỏ khi bôi chọn từ ─────
// ───── Thẻ dịch cụm dài / cả câu ─────
export function PhraseCard({ text, context = '' }) {
  const [ai, setAi] = useState(null)
  const vocab = useStore((s) => s.vocab)
  useEffect(() => {
    if (!aiEnabled()) return
    let alive = true
    setAi({ loading: true })
    explainPhrase({ text, context }).then((r) => alive && setAi(r || null), (e) => alive && setAi({ error: String(e.message || e) }))
    return () => { alive = false }
  }, [text, context])
  return (
    <div className="space-y-2 text-sm">
      <div className="pr-5 text-lg"><Zh text={text} /></div>
      <div className="flex flex-wrap gap-2">
        <button className="btn-ghost !py-1 text-xs" onClick={() => pronounce(text, 'TW')}>🔈 Nghe</button>
        <button className="btn-ghost !py-1 text-xs" onClick={() => pronounce(text, 'TW', { slow: true })}>🐢 Chậm</button>
      </div>
      {ai?.vi ? <div><span className="text-slate-500">🇻🇳 </span><b>{ai.vi}</b></div> : <ForcedVi zh={text} pending={ai?.loading} />}
      {ai?.loading && <div className="text-xs text-indigo-500 animate-pulse">🤖 AI đang dịch theo ngữ cảnh và tách cụm đáng học…</div>}
      {ai?.error && <div className="text-xs text-rose-600">AI lỗi: {ai.error}</div>}
      {ai?.chunks?.length > 0 && (
        <div className="space-y-1.5">
          <div className="label">🧩 Cụm đáng học</div>
          {ai.chunks.filter((c) => c?.en).map((c) => {
            const saved = vocab[vocabId(c.en)]
            return (
              <div key={c.en} className="rounded-lg bg-slate-50 p-2">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <button onClick={() => pronounce(c.en, 'TW')} className="font-semibold text-indigo-700">🔈 <Zh text={c.en} simp={false} /></button>
                  <span className="text-slate-600">· {c.vi}</span>
                  <button className="ml-auto text-xs text-indigo-600 hover:underline disabled:text-emerald-600" disabled={!!saved} onClick={() => savePron(c.en, c.vi, text)}>{saved ? '✓ Đã có trong kho' : '+ Lưu & ôn'}</button>
                </div>
                {c.note && <div className="text-xs text-slate-500">💡 {c.note}</div>}
              </div>
            )
          })}
        </div>
      )}
      {ai?.grammar_vi && <div className="text-xs text-slate-600">📐 {ai.grammar_vi}</div>}
    </div>
  )
}

// Bản dịch nhanh (luôn hiện, không phụ thuộc cài đặt "hiện nghĩa câu")
function ForcedVi({ zh, pending }) {
  const [vi, setVi] = useState(null)
  const [fail, setFail] = useState(false)
  useEffect(() => { let a = true; translateText(zh).then((r) => { if (!a) return; if (r) setVi(r.vi); else setFail(true) }); return () => { a = false } }, [zh])
  if (vi) return <div><span className="text-slate-500">🇻🇳 </span><b>{vi}</b> <span className="text-[10px] text-slate-400">(dịch máy{pending ? ' · AI đang dịch lại…' : ''})</span></div>
  return <div className="text-xs text-slate-400">{fail ? 'Chưa dịch được – kiểm tra mạng hoặc nhập API key AI trong Cài đặt.' : '⏳ Đang dịch…'}</div>
}

export function SelectionLookup() {
  const [pop, setPop] = useState(null) // { word, context, x, y }
  const ref = useRef(null)

  useEffect(() => {
    let timer = null
    const check = () => {
      const sel = window.getSelection?.()
      if (!sel || sel.isCollapsed || !sel.rangeCount) return
      const node = sel.anchorNode
      const el = node?.nodeType === 1 ? node : node?.parentElement
      if (!el || ref.current?.contains(el) || el.closest('input,textarea,[contenteditable],[data-no-lookup]')) return
      // bỏ phần phiên âm (ruby) lẫn vào vùng chọn: chỉ giữ chữ Hán, số và dấu câu
      const raw = sel.toString().replace(/[A-Za-zÀ-ɏ\u02c7\u02ca\u02cb\u02d9\u3105-\u312f]+/g, '').replace(/\s+/g, '')
      const word = raw.replace(/[^\p{Script=Han}]/gu, '')
      const phrase = !isWordish(word)
      const text = phrase ? raw : word
      if (!text || (phrase ? !isPhrase(text) : !isWordish(text))) return
      const rect = sel.getRangeAt(0).getBoundingClientRect()
      const context = (el.closest('p,li,td,div')?.textContent || '').slice(0, 300)
      const w = Math.min(360, window.innerWidth - 16)
      const x = Math.max(8, Math.min(rect.left + window.scrollX, window.scrollX + window.innerWidth - w - 8))
      setPop({ word: text, phrase, context, x, y: rect.bottom + window.scrollY + 10, w })
    }
    const onUp = (e) => { if (ref.current?.contains(e.target)) return; clearTimeout(timer); timer = setTimeout(check, 30) }
    const coarse = window.matchMedia?.('(pointer: coarse)').matches
    const onSelChange = () => { if (!coarse) return; clearTimeout(timer); timer = setTimeout(check, 700) }
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setPop(null) }
    const onKey = (e) => { if (e.key === 'Escape') setPop(null) }
    document.addEventListener('mouseup', onUp)
    document.addEventListener('selectionchange', onSelChange)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown, { passive: true })
    document.addEventListener('keydown', onKey)
    const onHash = () => setPop(null)
    window.addEventListener('hashchange', onHash)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('mouseup', onUp)
      document.removeEventListener('selectionchange', onSelChange)
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('hashchange', onHash)
    }
  }, [])

  if (!pop) return null
  return (
    <div ref={ref} data-no-lookup className="absolute z-[60] max-h-[60vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl" style={{ left: pop.x, top: pop.y, width: pop.w }}>
      <button className="absolute right-2 top-1 text-slate-400 hover:text-slate-700" onClick={() => setPop(null)} aria-label="Đóng">✕</button>
      {pop.phrase ? <PhraseCard key={pop.word} text={pop.word} context={pop.context} /> : <LookupCard key={pop.word} word={pop.word} context={pop.context} />}
    </div>
  )
}

// ───── Dịch ngược Việt → Trung (gõ tiếng Việt vào ô phát âm) ─────
function ZhLine({ zh, vi, note, big = false }) {
  const saved = useStore((s) => s.vocab[vocabId(zh)])
  return (
    <div className={`rounded-lg ${big ? 'bg-white p-2' : 'bg-slate-50 px-2 py-1'}`}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className={big ? 'text-lg font-bold text-indigo-700' : 'font-semibold text-indigo-700'}><Zh text={zh} simp={false} /></span>
        {!vi && <WordVi en={zh} />}
        <span className="ml-auto flex items-center gap-1.5 text-sm">
          <button title="Nghe" onClick={() => pronounce(zh, 'TW')}>🇹🇼🔈</button>
          <button title="Chậm" onClick={() => pronounce(zh, 'TW', { slow: true })}>🐢</button>
          <button className="text-xs text-indigo-600 hover:underline disabled:text-emerald-600" disabled={!!saved} onClick={() => savePron(zh, vi || '')}>{saved ? '✓ đã lưu' : '⭐ Lưu'}</button>
        </span>
      </div>
      {note && <div className="text-xs text-slate-500">💡 {note}</div>}
    </div>
  )
}

export function ViZhCard({ text, aiTick = 0 }) {
  const [quick, setQuick] = useState(null)
  const [ai, setAi] = useState(null)
  const q = text.trim()
  useEffect(() => {
    let alive = true
    setQuick(null); setAi(null)
    const t = setTimeout(() => lookupViEn(q).then((r) => alive && setQuick(r || { none: true })), 450)
    return () => { alive = false; clearTimeout(t) }
  }, [q])
  const askAi = () => {
    setAi({ loading: true })
    lookupPhrase({ phrase: q, context: '' }).then((r) => setAi(r || null), (e) => setAi({ error: String(e.message || e) }))
  }
  useEffect(() => { if (aiTick && aiEnabled()) askAi() }, [aiTick])
  return (
    <div className="space-y-2 rounded-xl border border-indigo-100 bg-indigo-50/40 p-3 text-sm">
      <div className="text-xs font-semibold text-slate-500">🇻🇳 → 🇹🇼 Dịch sang tiếng Trung</div>
      {!quick && <div className="text-xs text-slate-400">⏳ Đang dịch…</div>}
      {quick?.none && <div className="text-xs text-slate-500">Chưa dịch nhanh được (kiểm tra mạng){aiEnabled() ? ' – thử nút AI bên dưới.' : '.'}</div>}
      {quick?.main && <ZhLine zh={quick.main} vi={q} big />}
      {quick?.alts?.length > 0 && (
        <div className="space-y-1">
          <div className="text-xs text-slate-500">Cách nói khác</div>
          {quick.alts.map((a) => <ZhLine key={a.en} zh={a.en} note={a.pos ? `(${a.pos})` : ''} />)}
        </div>
      )}
      {aiEnabled() && !ai && <button className="btn-ghost !py-1 text-xs" onClick={askAi}>✨ AI: cách nói tự nhiên & khi nào dùng <span className="kbd">Enter</span></button>}
      {ai?.loading && <div className="text-xs text-indigo-500 animate-pulse">🤖 AI đang chọn cách nói tự nhiên…<Elapsed /></div>}
      {ai?.error && <div className="text-xs text-rose-600">AI lỗi: {ai.error}</div>}
      {ai?.options?.length > 0 && (
        <div className="space-y-1">
          <div className="text-xs font-semibold text-indigo-600">✨ AI gợi ý (tốt nhất trước)</div>
          {ai.options.filter((o) => o?.en).map((o) => <ZhLine key={o.en} zh={o.en} note={o.note_vi} />)}
          {ai.example && (
            <div className="text-slate-600"><button onClick={() => pronounce(ai.example, 'TW')} className="mr-1 text-slate-400 hover:text-indigo-600">🔈</button><Zh text={ai.example} />{ai.example_vi && <div className="text-xs text-slate-500">🇻🇳 {ai.example_vi}</div>}</div>
          )}
        </div>
      )}
    </div>
  )
}

// ───── Thanh phát âm nổi ─────
export function PronounceBar() {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [look, setLook] = useState('')
  const vocab = useStore((s) => s.vocab)
  const list = Object.values(vocab).filter((v) => v.sources.includes(SRC)).sort((a, b) => (isDue(b) - isDue(a)) || (b.addedAt || '').localeCompare(a.addedAt || ''))
  const due = list.filter((v) => isDue(v)).length
  useHotkeys({ p: () => setOpen((x) => !x) })

  // gõ tiếng Việt (không có chữ Hán) → dịch sang tiếng Trung, các nút nghe đọc BẢN TIẾNG TRUNG
  const isVi = VI_CHARS.test(text) && !hasHan(text)
  const [aiTick, setAiTick] = useState(0)
  const [zhMain, setZhMain] = useState('')
  useEffect(() => { setZhMain(''); if (!isVi) return; let a = true; const t = setTimeout(() => lookupViEn(text.trim()).then((r) => a && r?.main && setZhMain(r.main)), 450); return () => { a = false; clearTimeout(t) } }, [text, isVi])
  const words = isVi ? [] : text.split(/[\n,;，、；。？！\s]+/).map(cleanWord).filter(Boolean)
  const single = words.length === 1 && isWordish(words[0])
  const play = (acc, slow) => { const t = isVi ? zhMain : text.replace(/\n+/g, '. '); if (t) pronounce(t, acc, { slow }) }
  const saveAll = () => words.filter(isWordish).forEach((w) => savePron(w))

  return (
    <>
      <button
        onClick={() => setOpen((x) => !x)}
        data-no-lookup
        className="fixed right-3 bottom-20 md:bottom-6 md:right-6 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-600 text-xl text-white shadow-lg hover:bg-indigo-700"
        title="Phát âm & tra từ (phím P)"
      >
        {open ? '✕' : '🔊'}
        {!open && due > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-rose-500 px-1.5 text-[10px]">{due}</span>}
      </button>
      {open && (
        <div data-no-lookup className="fixed right-3 bottom-36 md:bottom-20 md:right-6 z-50 w-[min(26rem,calc(100vw-1.5rem))] max-h-[70vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="font-semibold">🔊 Phát âm & tra từ</div>
            <span className="hidden md:inline text-[11px] text-slate-400"><span className="kbd">P</span> mở/đóng</span>
          </div>
          <textarea
            className="input min-h-[3.5rem]"
            rows={2}
            value={text}
            onChange={(e) => { setText(e.target.value); setLook(''); setAiTick(0) }}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (isVi) setAiTick((n) => n + 1); else play('TW') } }}
            placeholder="Dán chữ Hán chưa biết đọc (Enter để nghe)… hoặc gõ tiếng Việt để dịch sang tiếng Trung"
          />
          {text.trim() && (
            <div className="space-y-2">
              {hasHan(text) && <div className="rounded-xl bg-slate-50 p-2 text-xl"><Zh text={text} /></div>}
              <div className="flex flex-wrap gap-1.5">
                <button className="btn-primary !px-3 !py-1.5 text-sm" onClick={() => play('TW')}>🇹🇼 Nghe 🔈</button>
                <button className="btn-ghost !px-3 !py-1.5 text-sm" onClick={() => play('TW', true)}>🐢 Chậm</button>
                {(single || isPhrase(text.trim().replace(/\s+/g, ''))) && <button className="btn-ghost !px-3 !py-1.5 text-sm" onClick={() => setLook(single ? words[0] : text.trim())}>📖 {single ? 'Tra nghĩa' : 'Dịch & giải thích'}</button>}
                {words.filter(isWordish).length > 0 && <button className="btn-ghost !px-3 !py-1.5 text-sm" onClick={saveAll}>⭐ Lưu để ôn</button>}
              </div>
              {words.length > 1 && words.length <= 12 && (
                <div className="flex flex-wrap gap-1">
                  {words.map((w, i) => <button key={i} className="chip bg-slate-100 hover:bg-indigo-100" onClick={() => setLook(w)} title="Tra từ này">{w}</button>)}
                </div>
              )}
            </div>
          )}
          {isVi && text.trim() && <ViZhCard key={text.trim()} text={text} aiTick={aiTick} />}
          {look && <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3">{isWordish(look) ? <LookupCard key={look} word={look} /> : <PhraseCard key={look} text={look} />}</div>}

          <div className="border-t border-slate-100 pt-2">
            <div className="mb-1 flex items-center justify-between text-sm">
              <span className="font-semibold">⭐ Từ hay đọc sai ({list.length})</span>
              {due > 0 && <a href="#/pron" onClick={() => setOpen(false)} className="chip bg-rose-100 text-rose-700 hover:bg-rose-200">{due} cần ôn → Ôn ngay</a>}
            </div>
            {list.length === 0 ? (
              <p className="text-xs text-slate-500">Chưa có từ nào. Bấm “⭐ Lưu để ôn” hoặc thử đọc một từ, app sẽ nhắc bạn ôn lại theo lịch lặp lại ngắt quãng.</p>
            ) : (
              <div className="space-y-1">
                {list.slice(0, 30).map((v) => (
                  <div key={v.id} className={`flex items-center gap-2 rounded-lg px-2 py-1 text-sm ${isDue(v) ? 'bg-rose-50' : ''}`}>
                    <button className="flex-1 text-left hover:underline" onClick={() => setLook(v.en)}>{v.en}{v.vi && <span className="text-xs text-slate-500"> – {v.vi}</span>}</button>
                    <button title="Nghe" onClick={() => pronounce(v.en, 'TW')}>🔈</button>
                  </div>
                ))}
                <p className="pt-1 text-[11px] text-slate-500">Bấm vào từ để nghe, xem nghĩa và <b>giữ mic thử đọc</b>. Từ cần ôn cũng hiện trong 📅 Ôn tập hôm nay.</p>
              </div>
            )}
          </div>
          <p className="text-[11px] text-slate-400">Mẹo: bôi đen (hoặc nhấn giữ trên điện thoại) một từ bất kỳ trên trang để xem nghĩa và nghe phát âm.</p>
        </div>
      )}
    </>
  )
}

// ───── Trang ôn phát âm (#/pron): từ đã lưu đến hạn → nghe → tự đọc → máy chấm → xếp lịch ôn ─────
export function PronReview() {
  const vocab = useStore((s) => s.vocab)
  const [queue] = useState(() => Object.values(vocab).filter((v) => v.sources.includes(SRC) && isDue(v)).map((v) => v.en))
  const [idx, setIdx] = useState(0)
  const [heard, setHeard] = useState(false)
  const [result, setResult] = useState(null)
  const [score, setScore] = useState(0)
  const word = queue[idx]
  const v = word ? vocab[vocabId(word)] : null
  const next = () => { setIdx(idx + 1); setHeard(false); setResult(null) }
  useHotkeys({ Enter: () => result != null && next(), r: () => { if (word) { setHeard(true); pronounce(word, 'TW') } } })

  if (!queue.length || idx >= queue.length) {
    return (
      <div>
        <h1 className="mb-2 text-xl md:text-2xl font-bold">🔊 Ôn phát âm</h1>
        <div className="card">{queue.length ? `🎉 Xong! Đọc đúng ${score}/${queue.length} từ. Từ sai sẽ quay lại ngày mai.` : '✅ Không có từ phát âm nào cần ôn hôm nay.'} <a className="text-indigo-600 underline" href="#/review">📅 Ôn tập hôm nay</a></div>
      </div>
    )
  }
  return (
    <div>
      <h1 className="mb-1 text-xl md:text-2xl font-bold">🔊 Ôn phát âm</h1>
      <p className="mb-4 text-sm text-slate-500">Tự đọc trước (không nghe mẫu) để biết mình nhớ thật chưa. Từ {idx + 1}/{queue.length}.</p>
      <div className="card space-y-3 text-center">
        <div className="text-4xl font-bold">{word}</div>
        {v?.vi && <div className="text-slate-500">{v.vi}</div>}
        <div className="flex justify-center"><TryMic key={word} word={word} onResult={(ok) => { if (result == null) { recordSpoken(word, { correct: ok, aided: heard }); if (ok && !heard) setScore((x) => x + 1) } setResult(ok) }} /></div>
        <div className="flex justify-center" onClickCapture={() => setHeard(true)}><Speakers text={word} /></div>
        <div className="text-xs text-slate-500">{heard ? 'Đã nghe mẫu → lần này tính là “có gợi ý”.' : 'Mẹo: thử đọc trước, sau đó mới bấm loa để so sánh.'}</div>
        <div className="flex justify-center gap-2">
          {result == null && <button className="btn-ghost" onClick={() => { recordSpoken(word, { correct: false, aided: true }); setResult(false) }}>Bỏ qua (chưa đọc được)</button>}
          {result != null && <button className="btn-primary" onClick={next}>Tiếp →</button>}
        </div>
      </div>
    </div>
  )
}
