import { useRef, useState } from 'react'
import { useStore, update, getState, replaceState, resetAll } from '../lib/store'
import { useVoices, speak, sttSupported, ttsSupported } from '../lib/speech'
import { testConnection, lastUsedModel, listGeminiModels, benchmarkModels, quotaStatus, clearQuotaBlocks, checkGeminiKeys } from '../lib/ai'
import { Zh } from '../components/Zh'
import { PageHeader } from '../components/ui'

function Field({ label, hint, children }) {
  return (
    <label className="block space-y-1">
      <div className="text-sm font-medium">{label}</div>
      {children}
      {hint && <div className="text-xs text-slate-500">{hint}</div>}
    </label>
  )
}

export default function Settings() {
  const s = useStore((x) => x.settings)
  const voices = useVoices()
  const [test, setTest] = useState('')
  const [models, setModels] = useState([])
  const [bench, setBench] = useState('')
  const [benchRows, setBenchRows] = useState([])
  const [modelMsg, setModelMsg] = useState('')
  const fileRef = useRef()
  const set = (patch) => update((d) => Object.assign(d.settings, patch))

  const [notif, setNotif] = useState(typeof Notification === 'undefined' ? 'unsupported' : Notification.permission)
  const enableReminder = async (on) => {
    if (on && typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
      const p = await Notification.requestPermission()
      setNotif(p)
    }
    set({ reminderOn: on })
  }
  // File lịch (.ics) nhắc ôn mỗi ngày – thêm vào Google Calendar / điện thoại
  const downloadIcs = () => {
    const [h, m] = s.reminderTime.split(':')
    const d = new Date()
    const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
    const url = window.location.origin + window.location.pathname + '#/review'
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Zh Reflex//VI', 'BEGIN:VEVENT',
      `UID:zh-reflex-daily-${ymd}`, `DTSTAMP:${ymd}T000000`, `DTSTART:${ymd}T${h}${m}00`, 'DURATION:PT30M', 'RRULE:FREQ=DAILY',
      'SUMMARY:📅 Ôn tập 華語 Reflex', `DESCRIPTION:Mở ${url} để ôn các bài đến hạn hôm nay.`, `URL:${url}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Đến giờ ôn tiếng Trung', 'TRIGGER:PT0M', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR',
    ].join('\r\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
    a.download = 'zh-reflex-nhac-on.ics'
    a.click()
  }

  const runTest = async () => {
    setTest('Đang kiểm tra…')
    try {
      setTest((await testConnection()) ? `✅ Kết nối thành công${lastUsedModel && getState().settings.aiProvider === 'gemini' ? ` · model đã trả lời: ${lastUsedModel}` : ''}` : '⚠️ Phản hồi lạ')
    } catch (e) {
      setTest('❌ ' + (e.message || e))
    }
  }

  const exportData = () => {
    const data = { ...getState(), settings: { ...getState().settings, geminiKey: '', geminiKeysExtra: '', openaiKey: '' } }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `zh-reflex-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
  }
  const importData = async (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    try {
      const data = JSON.parse(await f.text())
      const keep = getState().settings
      replaceState({ ...data, settings: { ...data.settings, geminiKey: keep.geminiKey, geminiKeysExtra: keep.geminiKeysExtra || '', openaiKey: keep.openaiKey } })
      alert('Đã nhập dữ liệu!')
    } catch {
      alert('File không hợp lệ')
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader title="⚙️ Cài đặt" />

      <div className="card space-y-2 text-sm">
        <div className="label">Kiểm tra trình duyệt</div>
        <div>{sttSupported ? '✅' : '❌'} Nhận diện giọng nói (SpeechRecognition) {sttSupported ? '' : '– hãy dùng Google Chrome hoặc Microsoft Edge'}</div>
        <div>{ttsSupported ? '✅' : '❌'} Đọc văn bản (SpeechSynthesis) · {voices.length} giọng tiếng Trung {voices.some((v) => /TW|Taiwan/i.test(v.lang + v.name)) ? '(có giọng Đài Loan ✅)' : '– chưa có giọng zh-TW: Windows → Cài đặt → Thời gian & ngôn ngữ → thêm 中文(台灣); Edge có sẵn giọng “HsiaoChen/YunJhe Online (Natural)”'}</div>
      </div>

      <div className="card space-y-3">
        <div className="label">Phiên âm trên chữ Hán</div>
        <div className="flex flex-wrap gap-2">
          {[['both', '注音 + pinyin'], ['zhuyin', 'Chỉ 注音'], ['pinyin', 'Chỉ pinyin'], ['none', 'Ẩn (đọc chữ trơn)']].map(([k, l]) => (
            <button key={k} onClick={() => set({ phonetic: k })} className={(s.phonetic || 'both') === k ? 'btn-primary' : 'btn-ghost'}>{l}</button>
          ))}
        </div>
        <div className="rounded-xl bg-slate-50 p-3 text-2xl"><Zh text="我想喝珍珠奶茶。" /></div>
        <p className="text-xs text-slate-500">Mẹo: mới học thì để cả hai. Khi đã quen chữ, chuyển sang “Chỉ 注音” rồi “Ẩn” để luyện đọc chữ trơn như người Đài Loan. Bấm vào câu tiếng Trung bất kỳ để xem bản giản thể.</p>
      </div>

      <div className="card space-y-3">
        <div className="label">Giao diện & cách nhập</div>
        <div className="flex flex-wrap gap-2">
          {[['light', '☀️ Sáng'], ['dark', '🌙 Tối'], ['system', '🖥️ Theo máy']].map(([k, l]) => (
            <button key={k} onClick={() => set({ theme: k })} className={s.theme === k ? 'btn-primary' : 'btn-ghost'}>{l}</button>
          ))}
        </div>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={s.autoFocusType} onChange={(e) => set({ autoFocusType: e.target.checked })} />
          <span>Tự đặt con trỏ vào ô gõ khi sang câu mới (trên máy tính). <span className="text-slate-500">Khi ô gõ đang trống, vẫn giữ <span className="kbd">Space</span> để nói và <span className="kbd">Enter</span> để sang câu.</span></span>
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={s.showSentenceVi} onChange={(e) => set({ showSentenceVi: e.target.checked })} />
          <span>Hiện nghĩa tiếng Việt của câu ví dụ và câu mẫu.</span>
        </label>
      </div>

      <div className="card space-y-4">
        <div className="label">AI nâng cao (tuỳ chọn) – chấm ngữ nghĩa & sinh hội thoại động</div>
        <div className="flex flex-wrap gap-2">
          {[['none', 'Không dùng (miễn phí, offline)'], ['gemini', 'Google Gemini'], ['openai', 'OpenAI']].map(([k, l]) => (
            <button key={k} onClick={() => set({ aiProvider: k })} className={s.aiProvider === k ? 'btn-primary' : 'btn-ghost'}>{l}</button>
          ))}
        </div>
        {s.aiProvider === 'gemini' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Gemini API key" hint="Lấy miễn phí tại aistudio.google.com → Get API key">
              <input className="input" type="password" value={s.geminiKey} onChange={(e) => set({ geminiKey: e.target.value.trim() })} placeholder="AIza…" />
            </Field>
            <Field label="Model" hint="Khuyên dùng “⚡ Tự động”: app đo tốc độ thật trên máy bạn và luôn dùng model đang nhanh nhất; model chậm/quá tải sẽ được thay bằng model khác ngay.">
              <div className="flex gap-2">
                <select className="input" value={s.geminiModel || 'auto'} onChange={(e) => set({ geminiModel: e.target.value })}>
                  <option value="auto">⚡ Tự động – nhanh nhất (khuyên dùng)</option>
                  {[...new Set([...(s.geminiModel && s.geminiModel !== 'auto' ? [s.geminiModel] : []), ...models])].map((m) => <option key={m} value={m}>{m}{/pro/.test(m) ? ' (thông minh hơn, chậm, ít lượt miễn phí)' : /lite/.test(m) ? ' (nhanh nhất, nhẹ)' : /preview/.test(m) ? ' (thử nghiệm)' : ''}</option>)}
                </select>
                <button className="btn-ghost shrink-0" disabled={!s.geminiKey} onClick={async () => { const l = await listGeminiModels(s.geminiKey, { all: true }); setModels(l); setModelMsg(l.length ? '' : 'Không lấy được danh sách model – kiểm tra lại key.') }}>📋 Thêm model</button>
              </div>
              {modelMsg && <div className="text-xs text-rose-600">{modelMsg}</div>}
            </Field>
            <div className="sm:col-span-2 space-y-2">
              <button className="btn-ghost" disabled={!s.geminiKey || bench === 'run'} onClick={async () => { setBench('run'); setBenchRows([]); await benchmarkModels(setBenchRows); setBench('done') }}>{bench === 'run' ? '⏳ Đang đo…' : '⚡ Đo tốc độ AI trên máy này'}</button>
              {benchRows.length > 0 && (
                <div className="rounded-xl bg-slate-50 p-3 text-sm space-y-1">
                  {[...benchRows].sort((x, y) => (x.ms ?? 1e9) - (y.ms ?? 1e9)).map((r, i) => (
                    <div key={r.model} className="flex justify-between gap-3">
                      <span>{i === 0 && r.ms ? '🏆 ' : ''}{r.model}</span>
                      <span className={r.ms ? (r.ms < 2500 ? 'text-emerald-700' : r.ms < 6000 ? 'text-amber-700' : 'text-rose-700') : 'text-rose-700'}>{r.ms ? `${(r.ms / 1000).toFixed(1)} giây` : `❌ ${r.error}`}</span>
                    </div>
                  ))}
                  {bench === 'done' && <div className="pt-1 text-xs text-slate-500">Chế độ ⚡ Tự động sẽ dùng model nhanh nhất ở trên. Kết quả được nhớ lại cho các lần sau.</div>}
                </div>
              )}
            </div>
            <QuotaPanel s={s} set={set} />
          </div>
        )}
        {s.aiProvider === 'openai' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="OpenAI API key" hint="platform.openai.com → API keys">
              <input className="input" type="password" value={s.openaiKey} onChange={(e) => set({ openaiKey: e.target.value.trim() })} placeholder="sk-…" />
            </Field>
            <Field label="Model" hint="vd: gpt-4o-mini">
              <input className="input" value={s.openaiModel} onChange={(e) => set({ openaiModel: e.target.value.trim() })} />
            </Field>
          </div>
        )}
        {s.aiProvider !== 'none' && (
          <div className="flex items-center gap-3">
            <button className="btn-ghost" onClick={runTest}>Kiểm tra kết nối</button>
            <span className="text-sm">{test}</span>
          </div>
        )}
        <p className="text-xs text-slate-500">API key chỉ lưu trong LocalStorage của trình duyệt trên máy bạn và được gửi thẳng tới Google/OpenAI khi dùng tính năng AI. Không có máy chủ trung gian. Khi xuất dữ liệu sao lưu, key sẽ được loại bỏ.</p>
      </div>

      <div className="card space-y-4">
        <div className="label">Giọng đọc & tốc độ</div>
        <div className="grid gap-3 sm:grid-cols-2">
          {[['voiceA', 'Giọng nhân vật A / AI'], ['voiceB', 'Giọng nhân vật B']].map(([k, l]) => (
            <Field key={k} label={l}>
              <div className="flex gap-2">
                <select className="input" value={s[k]} onChange={(e) => set({ [k]: e.target.value })}>
                  <option value="">Tự động (ưu tiên giọng Natural/Google)</option>
                  {voices.map((v) => <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>)}
                </select>
                <button className="btn-ghost" onClick={() => speak("你好，我是阿明。今天天氣很好！", { voiceName: s[k], voiceIndex: k === 'voiceA' ? 0 : 1, rate: s.speechRate })}>🔈</button>
              </div>
            </Field>
          ))}
        </div>
        <Field label={`Tốc độ nói: ${s.speechRate}×`} hint="Người mới nên để 0.8–0.9. Edge có giọng Đài Loan “HsiaoChen / HsiaoYu / YunJhe Online (Natural)” nghe rất thật.">
          <input type="range" min="0.7" max="1.3" step="0.05" value={s.speechRate} onChange={(e) => set({ speechRate: Number(e.target.value) })} className="w-full" />
        </Field>
      </div>

      <div className="card space-y-4">
        <div className="label">📅 Nhắc ôn hằng ngày</div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.reminderOn} onChange={(e) => enableReminder(e.target.checked)} /> Thông báo trên trình duyệt lúc</label>
          <input type="time" className="input !w-32" value={s.reminderTime} onChange={(e) => set({ reminderTime: e.target.value })} />
          {notif === 'denied' && <span className="text-xs text-rose-600">Trình duyệt đang chặn thông báo – bật lại trong cài đặt trang web.</span>}
          {notif === 'unsupported' && <span className="text-xs text-rose-600">Trình duyệt này không hỗ trợ thông báo.</span>}
        </div>
        <p className="text-xs text-slate-500">Thông báo hiện khi web/app đang mở (kể cả ở tab nền). Để chắc chắn được nhắc mỗi ngày kể cả khi không mở web, hãy thêm lịch nhắc vào Google Calendar / lịch điện thoại:</p>
        <button className="btn-ghost" onClick={downloadIcs}>⬇ Tải lịch nhắc hằng ngày (.ics)</button>
      </div>

      <div className="card space-y-4">
        <div className="label">Luyện tập</div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={`Đếm ngược phản xạ: ${s.countdownSec} giây`} hint="Người mới: 10–12 giây, quen dần giảm xuống 6 giây">
            <input type="range" min="5" max="15" step="1" value={s.countdownSec} onChange={(e) => set({ countdownSec: Number(e.target.value) })} className="w-full" />
          </Field>
          <Field label={`Gõ thay vì nói: cộng thêm ${s.typeExtraSec ?? 15} giây`} hint="Khi gõ hoặc viết tay câu trả lời trong hội thoại, đồng hồ được cộng thêm; bắt đầu gõ là dừng đồng hồ (thời gian gõ không tính)">
            <input type="range" min="0" max="30" step="1" value={s.typeExtraSec ?? 15} onChange={(e) => set({ typeExtraSec: Number(e.target.value) })} className="w-full" />
          </Field>
          <Field label={`Mục tiêu mỗi ngày: ${s.dailyGoalMin} phút`}>
            <input type="range" min="60" max="120" step="10" value={s.dailyGoalMin} onChange={(e) => set({ dailyGoalMin: Number(e.target.value) })} className="w-full" />
          </Field>
          <Field label={`Số thẻ mỗi phiên Module 1: ${s.recallSessionSize}`}>
            <input type="range" min="5" max="20" step="1" value={s.recallSessionSize} onChange={(e) => set({ recallSessionSize: Number(e.target.value) })} className="w-full" />
          </Field>
          <Field label={`Từ MỚI/ngày (Lộ trình từ vựng): ${s.newWordsPerDay}`} hint="15 từ/ngày ≈ 3000 từ trong ~7 tháng">
            <input type="range" min="5" max="40" step="5" value={s.newWordsPerDay} onChange={(e) => set({ newWordsPerDay: Number(e.target.value) })} className="w-full" />
          </Field>
          <Field label={`Thẻ nói MỚI tối đa/ngày: ${s.newRecallPerDay}`} hint="Giới hạn học mới để luôn còn sức ôn bài cũ">
            <input type="range" min="2" max="20" step="1" value={s.newRecallPerDay} onChange={(e) => set({ newRecallPerDay: Number(e.target.value) })} className="w-full" />
          </Field>
        </div>
        <Field label={`Chữ Hán MỚI/ngày (Luyện viết): ${s.newHanziPerDay ?? 10}`}>
          <input type="range" min="3" max="30" step="1" value={s.newHanziPerDay ?? 10} onChange={(e) => set({ newHanziPerDay: Number(e.target.value) })} className="w-full sm:w-1/3" />
        </Field>
      </div>

      <div className="card space-y-3">
        <div className="label">Dữ liệu (lưu cục bộ trong trình duyệt)</div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={exportData}>⬇ Xuất file sao lưu</button>
          <button className="btn-ghost" onClick={() => fileRef.current.click()}>⬆ Nhập file sao lưu</button>
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={importData} />
          <button className="btn-danger" onClick={() => confirm('Xoá toàn bộ tiến độ học? Không thể hoàn tác.') && (resetAll(), location.reload())}>Xoá toàn bộ dữ liệu</button>
        </div>
        <p className="text-xs text-slate-500">Dữ liệu gắn với trình duyệt + địa chỉ http://localhost:5173. Nên xuất sao lưu mỗi tuần.</p>
      </div>

      <div className="card text-sm space-y-1">
        <div className="label mb-1">Phím tắt</div>
        <div><span className="kbd">Space</span> (giữ) nói · <span className="kbd">Ctrl</span> nghe lại (nhấn rồi thả riêng phím Ctrl – dùng được cả khi đang gõ) · <span className="kbd">H</span> gợi ý · <span className="kbd">Enter</span> tiếp tục · <span className="kbd">T</span> hiện/ẩn chữ (nhập vai) · <span className="kbd">S</span> shadow câu đang chọn</div>
      </div>
    </div>
  )
}

// Khi AI hết lượt / quá tải: key dự phòng + tình trạng hạn mức
function QuotaPanel({ s, set }) {
  const [, force] = useState(0)
  const [keyRows, setKeyRows] = useState(null)
  const q = quotaStatus()
  const fmt = (t) => new Date(t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  return (
    <div className="sm:col-span-2 space-y-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3">
      <div className="text-sm font-semibold">🛟 Khi AI hết lượt / quá tải</div>
      <ul className="list-disc pl-5 text-xs text-slate-600 space-y-1">
        <li>App tự đọc thông báo của Google: hết lượt <b>theo phút</b> → tự đợi vài giây rồi gửi lại; hết lượt <b>theo ngày</b> → tạm bỏ model đó tới khi Google làm mới (khoảng 15–16 giờ chiều giờ VN/Đài Loan) và chuyển sang model khác (mỗi model, kể cả bản “lite”, có hạn mức riêng).</li>
        <li>Dịch mượt tự động chạy nền từng yêu cầu một và luôn chừa lượt cho phần bạn đang làm (chấm bài, tra từ).</li>
        <li>Muốn gần như không bao giờ bị hết lượt: tạo thêm key ở <b>một project Google khác</b> (aistudio.google.com → Get API key → Create API key in new project) và dán vào ô dưới – mỗi project có hạn mức riêng. Hoặc bật thanh toán (billing) cho project để có hạn mức cao hơn nhiều.</li>
        <li>Tra từ và dịch nhanh vẫn chạy bằng Google Dịch/từ điển miễn phí, không cần AI.</li>
      </ul>
      <Field label="Key Gemini dự phòng (mỗi dòng 1 key, từ project khác)" hint="App tự xoay vòng giữa các key khi một key hết lượt.">
        <textarea className="input min-h-[60px] font-mono text-xs" value={s.geminiKeysExtra || ''} onChange={(e) => set({ geminiKeysExtra: e.target.value })} placeholder="AIza… (key thứ 2)&#10;AIza… (key thứ 3)" />
      </Field>
      <Field label="Key OpenAI dự phòng (tuỳ chọn, trả phí theo dùng)" hint="Chỉ dùng khi mọi key/model Gemini đều hết lượt hoặc quá tải.">
        <input className="input" type="password" value={s.openaiKey || ''} onChange={(e) => set({ openaiKey: e.target.value.trim() })} placeholder="sk-…" />
      </Field>
      <div className="space-y-1">
        <button className="btn-ghost !py-1" onClick={async () => { setKeyRows('run'); setKeyRows(await checkGeminiKeys()) }}>{keyRows === 'run' ? '⏳ Đang kiểm tra…' : '🔑 Kiểm tra từng key'}</button>
        {Array.isArray(keyRows) && keyRows.map((k, i) => (
          <div key={i} className={`text-xs ${k.ok ? 'text-emerald-700' : 'text-rose-700'}`}>{i === 0 ? 'Key chính' : `Key dự phòng ${i}`} ({k.key}): {k.ok ? `✅ dùng được (${k.n} model)` : `❌ ${k.why}`}</div>
        ))}
      </div>
      <div className="text-xs">
        {q.length === 0 ? <span className="text-emerald-700">✓ Hiện không có model nào bị tạm khoá.</span> : (
          <div className="space-y-0.5">
            <div className="font-medium">Đang tạm khoá:</div>
            {q.map((x) => <div key={x.model + x.key}>• {x.model} (key {x.key}) – {x.why === 'day' ? 'hết lượt hôm nay' : x.why === 'minute' ? 'hết lượt/phút' : 'Google quá tải'} · mở lại lúc {fmt(x.until)}</div>)}
            <button className="btn-ghost !py-0.5 !text-xs mt-1" onClick={() => { clearQuotaBlocks(); force((n) => n + 1) }}>Thử lại ngay (bỏ khoá)</button>
          </div>
        )}
      </div>
    </div>
  )
}
