import { useCallback, useEffect, useRef, useState } from 'react'
import { getState } from '../lib/store'
import { useSpeechRecognition } from '../lib/speech'
import { useHoldToTalk } from '../lib/hotkeys'
import { stopSpeaking } from '../lib/speech'
import { HandwriteInput } from './HandwritePad'
import { isHan } from '../lib/zh'

// Hook dùng micro: giữ Space hoặc giữ nút để nói; thả ra -> onFinal(text)
export function useMic({ onFinal, enabled = true, onStart } = {}) {
  const rec = useSpeechRecognition()
  const finalRef = useRef(onFinal)
  finalRef.current = onFinal
  // gõ thay cho nói: đi cùng đường chấm điểm với giọng nói
  const submit = useCallback((t) => { if (t && t.trim()) finalRef.current?.(t.trim()) }, [])
  const begin = useCallback(() => {
    if (!enabled) return
    stopSpeaking()
    onStart?.()
    rec.start()
  }, [enabled, rec, onStart])
  const end = useCallback(async () => {
    if (!rec.listening && !enabled) return
    const text = await rec.stop()
    if (text && text.trim()) onFinal?.(text.trim())
  }, [rec, onFinal, enabled])
  useHoldToTalk({ onStart: begin, onStop: end, enabled })
  return { ...rec, begin, end, enabled, submit }
}

export function MicButton({ mic, label = 'Giữ để nói', size = 'lg' }) {
  const big = size === 'lg'
  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        disabled={!mic.enabled}
        onMouseDown={mic.begin}
        onMouseUp={mic.end}
        onMouseLeave={() => mic.listening && mic.end()}
        onTouchStart={(e) => { e.preventDefault(); mic.begin() }}
        onTouchEnd={(e) => { e.preventDefault(); mic.end() }}
        style={{ touchAction: 'none', WebkitUserSelect: 'none' }}
        onContextMenu={(e) => e.preventDefault()}
        className={`relative rounded-full flex items-center justify-center select-none transition disabled:opacity-40 ${
          big ? 'h-20 w-20 text-3xl' : 'h-12 w-12 text-xl'
        } ${mic.listening ? 'bg-rose-500 text-white scale-110 shadow-lg shadow-rose-300' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
        title="Nhấn giữ (hoặc giữ phím Space) để nói"
      >
        {mic.listening && <span className="absolute inset-0 rounded-full animate-ping bg-rose-400 opacity-40" />}
        <span className="relative">🎙️</span>
      </button>
      <div className="text-xs text-slate-500">
        {mic.listening ? 'Đang nghe… thả ra để dừng' : <>{label}<span className="hidden md:inline"> · giữ <span className="kbd">Space</span></span></>}
      </div>
      {!mic.supported && <div className="text-xs text-rose-600">Trình duyệt không hỗ trợ nhận diện giọng nói – hãy dùng Chrome/Edge, hoặc gõ câu trả lời.</div>}
      {mic.error && <div className="text-xs text-rose-600">{mic.error}</div>}
    </div>
  )
}

// Luôn kèm ô gõ (không phải lúc nào cũng nói được). type={false} chỉ dùng khi màn hình đã có ô gõ riêng.
export function LiveTranscript({ mic, placeholder = 'Câu bạn nói sẽ hiện ở đây…', type = true, typePlaceholder }) {
  const text = [mic.transcript, mic.interim].filter(Boolean).join(' ')
  const box = (
    <div className={`min-h-[3rem] rounded-xl border px-4 py-3 text-base ${mic.listening ? 'border-rose-300 bg-rose-50' : 'border-slate-200 bg-slate-50'}`}>
      {text ? (
        <span>
          {mic.transcript} <span className="text-slate-400">{mic.interim}</span>
        </span>
      ) : (
        <span className="text-slate-400">{placeholder}</span>
      )}
    </div>
  )
  if (!type || !mic.submit) return box
  return (
    <div className="space-y-2">
      {box}
      <TypeFallback onSubmit={mic.submit} placeholder={typePlaceholder || '⌨️ Không nói được? Gõ vào đây rồi Enter…'} />
    </div>
  )
}

// Ô gõ thay thế khi không dùng mic
// Tự đặt con trỏ vào ô gõ (máy tính) để gõ ngay khi sang câu mới
export function TypeFallback({ onSubmit, onStartTyping, placeholder = 'Hoặc gõ câu trả lời rồi Enter…' }) {
  const [v, setV] = useState('')
  const ref = useRef(null)
  useEffect(() => {
    const fine = !window.matchMedia || window.matchMedia('(pointer: fine)').matches
    // vừa gõ xong ở ô trước (gõ sai muốn gõ lại / sang câu mới) → luôn đặt lại con trỏ vào ô
    const justTyped = Date.now() - (window.__erTypedAt || 0) < 5000
    if (!justTyped && (!fine || !getState().settings.autoFocusType)) return
    const t = setTimeout(() => {
      const a = document.activeElement
      if (a && a !== document.body && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA')) return
      ref.current?.focus({ preventScroll: true })
    }, 60)
    return () => clearTimeout(t)
  }, [])
  const [pad, setPad] = useState(false)
  return (
    <div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          // giữ con trỏ trong ô: gõ sai thì gõ lại ngay; ô trống + Enter = sang câu tiếp, giữ Space = nói
          if (v.trim()) { window.__erTypedAt = Date.now(); onSubmit(v.trim()); setV(''); if (!pad) ref.current?.focus({ preventScroll: true }) }
        }}
      >
        <input ref={ref} data-talk className="input" value={v} onChange={(e) => { if (!v && e.target.value.trim()) onStartTyping?.(); setV(e.target.value) }} placeholder={placeholder} />
        <button type="button" className="btn-ghost !px-2.5" title="Viết tay chữ Hán" onClick={() => { if (!pad && !v) onStartTyping?.(); setPad(!pad) }}>✍️</button>
        {pad && v.trim() && <button className="btn-primary !px-3">Gửi</button>}
      </form>
      {pad && (
        <div className="mt-2">
          <HandwriteInput
            candidates={Object.values(getState().vocab || {}).flatMap((x) => [...String(x.en)]).filter(isHan)}
            onClose={() => setPad(false)}
            onPick={(ch) => setV((s) => s + ch)}
          />
        </div>
      )}
    </div>
  )
}
