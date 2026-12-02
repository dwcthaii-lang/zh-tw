// Web Speech API: đọc văn bản (TTS) và nhận diện giọng nói (STT)
import { setBusy } from './activity'
import { useCallback, useEffect, useRef, useState } from 'react'
import { plainLine } from './text'

export const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window
const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null
export const sttSupported = !!SR

let cachedVoices = []
export function getVoices() {
  if (!ttsSupported) return []
  const v = window.speechSynthesis.getVoices().filter((x) => /^(zh|cmn)/i.test(x.lang || ''))
  if (v.length) cachedVoices = v
  return cachedVoices
}

export function useVoices() {
  const [voices, setVoices] = useState(getVoices())
  useEffect(() => {
    if (!ttsSupported) return
    const h = () => setVoices(getVoices())
    window.speechSynthesis.addEventListener('voiceschanged', h)
    h()
    return () => window.speechSynthesis.removeEventListener('voiceschanged', h)
  }, [])
  return voices
}

// Ưu tiên giọng tự nhiên (Google / Microsoft Online Natural)
function pickVoice(name, fallbackIndex = 0) {
  const voices = getVoices()
  if (name) {
    const v = voices.find((x) => x.name === name)
    if (v) return v
  }
  // Ưu tiên giọng Đài Loan (zh-TW), sau đó giọng phổ thông khác; giọng tự nhiên (Online/Natural/Google) trước
  const tw = voices.filter((v) => /zh[-_]TW|Taiwan|臺灣|台灣/i.test(v.lang + ' ' + v.name))
  const base = tw.length ? tw : voices.filter((v) => !/HK|yue|Cantonese/i.test(v.lang + ' ' + v.name))
  const natural = base.filter((v) => /natural|google|online/i.test(v.name))
  const pool = natural.length ? natural : base.length ? base : voices
  return pool[fallbackIndex % Math.max(1, pool.length)] || null
}

export function stopSpeaking() {
  if (ttsSupported) window.speechSynthesis.cancel()
}

export function speak(text, { voiceName, rate = 1, voiceIndex = 0 } = {}) {
  return new Promise((resolve) => {
    if (!ttsSupported) return resolve()
    const u = new SpeechSynthesisUtterance(plainLine(text))
    const v = pickVoice(voiceName, voiceIndex)
    if (v) { u.voice = v; u.lang = v.lang } else u.lang = 'zh-TW'
    u.rate = rate
    u.onend = () => resolve()
    u.onerror = () => resolve()
    window.speechSynthesis.speak(u)
  })
}

// Đọc nhiều dòng hội thoại liên tiếp với 2 giọng A/B
export async function speakLines(lines, settings, { onLine, shouldStop } = {}) {
  for (let i = 0; i < lines.length; i++) {
    if (shouldStop?.()) break
    onLine?.(i)
    const isA = lines[i].s === 'A'
    await speak(lines[i].t, {
      voiceName: isA ? settings.voiceA : settings.voiceB,
      voiceIndex: isA ? 0 : 1,
      rate: settings.speechRate,
    })
    await new Promise((r) => setTimeout(r, 180))
  }
  onLine?.(-1)
}

// Hook nhận diện giọng nói. stop() trả về Promise với câu cuối cùng.
export function useSpeechRecognition({ lang = 'zh-TW' } = {}) {
  const recRef = useRef(null)
  const finalRef = useRef('')
  const resolveRef = useRef(null)
  const interimRef = useRef('')
  const consumedRef = useRef(true)
  const [listening, setListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [interim, setInterim] = useState('')
  const [error, setError] = useState('')

  const start = useCallback(() => {
    if (!SR || recRef.current) return
    const rec = new SR()
    rec.lang = lang
    rec.continuous = true
    rec.interimResults = true
    finalRef.current = ''
    interimRef.current = ''
    consumedRef.current = false
    setTranscript('')
    setInterim('')
    setError('')
    rec.onresult = (e) => {
      let fin = '', int = ''
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i]
        if (r.isFinal) fin += r[0].transcript + ' '
        else int += r[0].transcript
      }
      finalRef.current = fin.trim()
      interimRef.current = int
      setTranscript(fin.trim())
      setInterim(int)
    }
    rec.onerror = (e) => {
      if (e.error !== 'no-speech' && e.error !== 'aborted') setError(e.error === 'not-allowed' ? 'Trình duyệt chưa được cấp quyền micro.' : `Lỗi micro: ${e.error}`)
    }
    rec.onend = () => {
      recRef.current = null
      setBusy('mic', false)
      setListening(false)
      const text = (finalRef.current + ' ' + (interimRef.current || '')).trim()
      finalRef.current = text
      interimRef.current = ''
      setTranscript(text)
      setInterim('')
      resolveRef.current?.(text)
      resolveRef.current = null
    }
    try {
      rec.start()
      recRef.current = rec
      setBusy('mic', true)
      setListening(true)
    } catch (err) {
      setError(String(err))
    }
  }, [lang])

  const stop = useCallback(() => {
    return new Promise((resolve) => {
      if (!recRef.current) {
        // đã tự kết thúc trước khi thả phím: trả kết quả một lần duy nhất
        const out = consumedRef.current ? '' : finalRef.current
        consumedRef.current = true
        return resolve(out)
      }
      consumedRef.current = true
      resolveRef.current = resolve
      recRef.current.stop()
    })
  }, [])

  const reset = useCallback(() => {
    finalRef.current = ''
    setTranscript('')
    setInterim('')
  }, [])

  useEffect(() => () => recRef.current?.abort(), [])

  return { supported: sttSupported, listening, transcript, interim, error, start, stop, reset, setTranscript }
}

// Đọc theo giọng Đài Loan ('TW') hoặc Đại lục ('CN'). Trả về false nếu máy không có giọng phù hợp.
// accent: 'TW' (Đài Loan) | 'CN' (Đại lục)
export function accentVoice(accent) {
  const lang = accent === 'CN' ? 'zh-CN' : 'zh-TW'
  const voices = getVoices().filter((v) => v.lang.replace('_', '-').startsWith(lang))
  return voices.find((v) => /natural|google|online/i.test(v.name)) || voices[0] || null
}

export function speakAccent(text, accent = 'TW', { rate = 1 } = {}) {
  return new Promise((resolve) => {
    if (!ttsSupported) return resolve(false)
    stopSpeaking()
    const u = new SpeechSynthesisUtterance(text)
    const v = accentVoice(accent)
    u.lang = accent === 'CN' ? 'zh-CN' : 'zh-TW'
    if (v) u.voice = v
    u.rate = rate
    u.onend = () => resolve(!!v)
    u.onerror = () => resolve(!!v)
    window.speechSynthesis.speak(u)
  })
}

// Phát file âm thanh (giọng người thật từ từ điển); lỗi thì trả về false
export function playAudio(url, rate = 1) {
  return new Promise((resolve) => {
    try {
      stopSpeaking()
      const a = new Audio(url)
      a.playbackRate = rate
      setBusy('audio', true)
      a.onended = () => { setBusy('audio', false); resolve(true) }
      a.onerror = () => { setBusy('audio', false); resolve(false) }
      a.play().catch(() => { setBusy('audio', false); resolve(false) })
    } catch { resolve(false) }
  })
}
