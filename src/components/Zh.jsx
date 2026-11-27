// Hiển thị chữ Hán phồn thể kèm phiên âm (注音 / pinyin / cả hai / ẩn) theo Cài đặt.
// Bấm vào câu → hiện thêm bản giản thể để tham khảo.
import { useState } from 'react'
import { useStore } from '../lib/store'
import { annotate, numToZhuyin, toSimplified, hasHan } from '../lib/zh'

export function usePhonetic() {
  return useStore((s) => s.settings.phonetic || 'both')
}

// mode: 'zhuyin' | 'pinyin' | 'both' | 'none'
export function Zh({ text, mode, className = '', simp = true, size = '' }) {
  const pref = usePhonetic()
  const m = mode || pref
  const [showSimp, setShowSimp] = useState(false)
  const s = String(text ?? '')
  if (!hasHan(s)) return <span className={className}>{s}</span>
  const ann = annotate(s)
  const simplified = simp ? toSimplified(s) : s
  return (
    <span className={`zh ${size} ${className}`}>
      <span
        onClick={simp && simplified !== s ? (e) => { e.stopPropagation(); setShowSimp((x) => !x) } : undefined}
        className={simp && simplified !== s ? 'cursor-pointer' : ''}
        title={simp && simplified !== s ? 'Bấm để xem chữ giản thể' : undefined}
      >
        {m === 'none'
          ? s
          : ann.map((a, i) =>
              a.num ? (
                <span key={i} className="zh-c">
                  {(m === 'pinyin' || m === 'both') && <span className="zh-py" aria-hidden>{a.py}</span>}
                  {(m === 'zhuyin' || m === 'both') && <span className="zh-zy" aria-hidden>{numToZhuyin(a.num)}</span>}
                  <span className="zh-ch">{a.ch}</span>
                </span>
              ) : (
                <span key={i}>{a.ch}</span>
              )
            )}
      </span>
      {showSimp && <span className="ml-2 rounded bg-amber-50 px-1.5 text-[0.7em] text-amber-800" title="Giản thể">简 {simplified}</span>}
    </span>
  )
}
