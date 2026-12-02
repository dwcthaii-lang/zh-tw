// PHÁT ÂM NỀN TẢNG cho người mới: 注音 (bopomofo) ↔ pinyin · 4 thanh điệu · biến điệu · cặp âm dễ nhầm với người Việt
// Mỗi phần có bài luyện → điểm được đưa vào lịch ôn lặp lại ngắt quãng: scheduleReview('basics', tabId, grade)
import { useEffect, useMemo, useState } from 'react'
import { speak, stopSpeaking } from '../lib/speech'
import { scheduleReview, reviewOf, nextDueLabel } from '../lib/review'
import { logHistory, useStore } from '../lib/store'
import { similarity } from '../lib/text'
import { useHotkeys } from '../lib/hotkeys'
import { useMic, MicButton, LiveTranscript } from '../components/Mic'
import { PageHeader, Progress, KeyActions } from '../components/ui'
import { Zh } from '../components/Zh'
import { annotate } from '../lib/zh'

const TABS = [
  ['tones', '🎵 4 thanh điệu', 'Nghe & nhận biết thanh 1–4'],
  ['zhuyin', 'ㄅㄆㄇ 注音', '37 ký hiệu & pinyin tương ứng'],
  ['pairs', '👂 Âm dễ nhầm', 'zh/z · ü/u · -n/-ng…'],
  ['sandhi', '🔀 Biến điệu', '3+3 · 不 · 一 · thanh nhẹ'],
]
const TITLE = { tones: 'Phát âm · 4 thanh điệu', zhuyin: 'Phát âm · 注音', pairs: 'Phát âm · Âm dễ nhầm', sandhi: 'Phát âm · Biến điệu' }

// ───── Dữ liệu ─────
const TONE_INFO = [
  { n: 1, mark: 'ˉ (注音: không dấu)', shape: 'cao – bằng (55)', vi: 'Giữ giọng CAO và đều, giống thanh ngang nhưng cao hơn hẳn.', ex: ['媽', 'mā'] },
  { n: 2, mark: 'ˊ', shape: 'đi lên (35)', vi: 'Từ trung bình lên cao, gần thanh SẮC của tiếng Việt (như khi hỏi lại “Hả?”).', ex: ['麻', 'má'] },
  { n: 3, mark: 'ˇ', shape: 'xuống thấp rồi lên (214)', vi: 'Hạ giọng xuống thật THẤP. Đứng một mình thì cong lên lại (gần thanh HỎI); trong câu thường chỉ xuống thấp (gần thanh NẶNG kéo dài).', ex: ['馬', 'mǎ'] },
  { n: 4, mark: 'ˋ', shape: 'đi xuống mạnh (51)', vi: 'Bắt đầu CAO rồi rơi nhanh, dứt khoát như ra lệnh. Không phải thanh huyền (huyền bắt đầu thấp)!', ex: ['罵', 'mà'] },
  { n: 5, mark: '˙ (đặt trước trong 注音)', shape: 'thanh nhẹ', vi: 'Ngắn, nhẹ, không nhấn – thường ở chữ thứ hai: 媽媽 māma, 謝謝 xièxie.', ex: ['嗎', 'ma'] },
]
// Bộ 4 chữ cùng âm khác thanh (đọc từng chữ để luyện tai)
const TONE_SETS = [
  ['媽麻馬罵', 'ma'], ['八拔把爸', 'ba'], ['湯糖躺燙', 'tang'], ['衣姨椅意', 'yi'], ['通同統痛', 'tong'],
  ['灰回毀會', 'hui'], ['詩十使是', 'shi'], ['搭答打大', 'da'], ['呼湖虎戶', 'hu'], ['方房訪放', 'fang'],
  ['飛肥匪費', 'fei'], ['鍋國果過', 'guo'], ['夫服府父', 'fu'], ['煙鹽眼燕', 'yan'],
]

const ZHUYIN = [
  // [ký hiệu, pinyin, chữ ví dụ, pinyin ví dụ, mẹo cho người Việt]
  ['ㄅ', 'b', '爸', 'bà', 'Như “p” nhẹ, KHÔNG bật hơi (không giống “b” tiếng Việt)'],
  ['ㄆ', 'p', '怕', 'pà', 'Như “p” nhưng BẬT HƠI mạnh (để tờ giấy trước miệng sẽ bay)'],
  ['ㄇ', 'm', '媽', 'mā', 'Như “m”'],
  ['ㄈ', 'f', '飯', 'fàn', 'Như “ph”'],
  ['ㄉ', 'd', '大', 'dà', 'Như “t” tiếng Việt (không bật hơi)'],
  ['ㄊ', 't', '他', 'tā', 'Như “th” tiếng Việt (bật hơi)'],
  ['ㄋ', 'n', '你', 'nǐ', 'Như “n”'],
  ['ㄌ', 'l', '來', 'lái', 'Như “l”'],
  ['ㄍ', 'g', '哥', 'gē', 'Như “c/k” tiếng Việt (không bật hơi)'],
  ['ㄎ', 'k', '渴', 'kě', '“k” BẬT HƠI mạnh'],
  ['ㄏ', 'h', '喝', 'hē', 'Gần “kh” / “h” tiếng Việt, cọ ở cuống họng'],
  ['ㄐ', 'j', '雞', 'jī', 'Gần “ch” tiếng Việt, lưỡi phẳng, môi bẹt'],
  ['ㄑ', 'q', '七', 'qī', 'Như ㄐ nhưng BẬT HƠI (không phải “q” tiếng Việt!)'],
  ['ㄒ', 'x', '西', 'xī', 'Gần “x” tiếng Việt, đầu lưỡi chạm răng dưới, môi bẹt'],
  ['ㄓ', 'zh', '知', 'zhī', 'UỐN LƯỠI, như “tr” (giọng miền Trung). Đứng một mình đọc “trư”'],
  ['ㄔ', 'ch', '吃', 'chī', 'Như ㄓ nhưng BẬT HƠI'],
  ['ㄕ', 'sh', '十', 'shí', 'UỐN LƯỠI, như “s” giọng miền Trung/Nam'],
  ['ㄖ', 'r', '日', 'rì', 'Uốn lưỡi, gần “r” nhẹ / “j” tiếng Pháp'],
  ['ㄗ', 'z', '字', 'zì', 'Như “ts” (pizza), KHÔNG uốn lưỡi; đứng một mình đọc “chư” lưỡi thẳng'],
  ['ㄘ', 'c', '次', 'cì', 'Như ㄗ nhưng BẬT HƠI (“tsh”) – không phải “c” tiếng Việt!'],
  ['ㄙ', 's', '四', 'sì', 'Như “x” tiếng Việt'],
  ['ㄧ', 'i / y', '一', 'yī', 'Như “i”'],
  ['ㄨ', 'u / w', '五', 'wǔ', 'Như “u”'],
  ['ㄩ', 'ü / yu', '魚', 'yú', 'Chu môi như “u” nhưng lưỡi đọc “i” (gần “uy” đọc dính)'],
  ['ㄚ', 'a', '啊', 'a', 'Như “a”'],
  ['ㄛ', 'o', '喔', 'ō', 'Như “ô” hơi tròn môi'],
  ['ㄜ', 'e', '餓', 'è', 'Gần “ơ” / “ưa”, miệng không tròn'],
  ['ㄝ', 'ê (ie, üe)', '謝', 'xiè', 'Như “ê” (thường đi với ㄧ, ㄩ)'],
  ['ㄞ', 'ai', '愛', 'ài', 'Như “ai”'],
  ['ㄟ', 'ei', '黑', 'hēi', 'Như “ây”'],
  ['ㄠ', 'ao', '好', 'hǎo', 'Như “ao”'],
  ['ㄡ', 'ou', '歐', 'ōu', 'Như “âu”'],
  ['ㄢ', 'an', '安', 'ān', 'Như “an”'],
  ['ㄣ', 'en', '恩', 'ēn', 'Như “ân”'],
  ['ㄤ', 'ang', '忙', 'máng', 'Như “ang”'],
  ['ㄥ', 'eng', '冷', 'lěng', 'Như “âng”'],
  ['ㄦ', 'er', '二', 'èr', '“ơ” rồi uốn lưỡi'],
]

const PAIRS = [
  ['知', 'zhī', '資', 'zī', 'zh (uốn lưỡi) / z (lưỡi thẳng)'],
  ['出', 'chū', '粗', 'cū', 'ch / c'],
  ['是', 'shì', '四', 'sì', 'sh / s'],
  ['書', 'shū', '需', 'xū', 'sh / x'],
  ['雞', 'jī', '知', 'zhī', 'j / zh'],
  ['七', 'qī', '吃', 'chī', 'q / ch'],
  ['路', 'lù', '綠', 'lǜ', 'u / ü'],
  ['努', 'nǔ', '女', 'nǚ', 'u / ü'],
  ['三', 'sān', '桑', 'sāng', '-n / -ng'],
  ['金', 'jīn', '經', 'jīng', '-in / -ing'],
  ['心', 'xīn', '星', 'xīng', '-in / -ing'],
  ['分', 'fēn', '風', 'fēng', '-en / -eng'],
  ['八', 'bā', '趴', 'pā', 'b (không bật hơi) / p (bật hơi)'],
  ['大', 'dà', '踏', 'tà', 'd / t'],
  ['哥', 'gē', '科', 'kē', 'g / k'],
  ['熱', 'rè', '樂', 'lè', 'r / l'],
]

const SANDHI = [
  {
    rule: 'Hai thanh 3 liền nhau → chữ đầu đọc thành thanh 2', note: 'Pinyin vẫn VIẾT thanh 3, nhưng NÓI thanh 2.',
    ex: [['你好', 'nǐ hǎo', 'ní hǎo', 'xin chào'], ['很好', 'hěn hǎo', 'hén hǎo', 'rất tốt'], ['可以', 'kě yǐ', 'ké yǐ', 'có thể'], ['水果', 'shuǐ guǒ', 'shuí guǒ', 'trái cây'], ['雨傘', 'yǔ sǎn', 'yú sǎn', 'cái ô']],
  },
  {
    rule: '不 bù + thanh 4 → bú', note: 'Trước thanh 1, 2, 3 vẫn đọc bù.',
    ex: [['不要', 'bù yào', 'bú yào', 'không muốn'], ['不是', 'bù shì', 'bú shì', 'không phải'], ['不客氣', 'bù kèqi', 'bú kèqi', 'không có gì'], ['不好', 'bù hǎo', 'bù hǎo', 'không tốt'], ['不吃', 'bù chī', 'bù chī', 'không ăn']],
  },
  {
    rule: '一 yī: + thanh 4 → yí · + thanh 1/2/3 → yì', note: 'Đứng một mình, đếm số, số thứ tự: vẫn yī (第一 dì yī).',
    ex: [['一個', 'yī ge', 'yí ge', 'một cái'], ['一共', 'yī gòng', 'yí gòng', 'tổng cộng'], ['一起', 'yī qǐ', 'yì qǐ', 'cùng nhau'], ['一天', 'yī tiān', 'yì tiān', 'một ngày'], ['一年', 'yī nián', 'yì nián', 'một năm']],
  },
  {
    rule: 'Thanh 3 trước thanh 1, 2, 4 → chỉ xuống thấp (“nửa thanh 3”)', note: 'Không cong lên lại – nghe gần thanh nặng kéo dài.',
    ex: [['好吃', 'hǎo chī', 'hǎo chī (nửa)', 'ngon'], ['老師', 'lǎo shī', 'lǎo shī (nửa)', 'thầy cô'], ['很忙', 'hěn máng', 'hěn máng (nửa)', 'rất bận'], ['買菜', 'mǎi cài', 'mǎi cài (nửa)', 'mua rau']],
  },
  {
    rule: 'Thanh nhẹ: chữ sau đọc ngắn và nhẹ', note: 'Hay gặp ở từ lặp, hậu tố 們/麼/子, trợ từ 嗎/呢/吧/了.',
    ex: [['媽媽', 'mā ma', 'mā ma', 'mẹ'], ['謝謝', 'xiè xie', 'xiè xie', 'cảm ơn'], ['我們', 'wǒ men', 'wǒ men', 'chúng tôi'], ['什麼', 'shén me', 'shén me', 'cái gì'], ['東西', 'dōng xi', 'dōng xi', 'đồ vật']],
  },
]

// ───── Khung trang ─────
export default function Basics({ tab = 'tones' }) {
  const reviews = useStore((s) => s.reviews)
  const t = TABS.some((x) => x[0] === tab) ? tab : 'tones'
  return (
    <div>
      <PageHeader title="🔤 Phát âm nền tảng" subtitle="Bước đầu tiên cho người mới: nghe được thanh điệu và đọc được 注音/pinyin. Mỗi phần có bài luyện ngắn và sẽ được nhắc ôn tự động." />
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {TABS.map(([k, label, hint]) => {
          const rv = reviews[`basics:${k}`]
          return (
            <a key={k} href={`#/basics/${k}`} className={`card !p-3 transition ${t === k ? 'border-indigo-400 bg-indigo-50' : 'hover:border-indigo-200'}`}>
              <div className="font-semibold">{label}</div>
              <div className="text-xs text-slate-500">{hint}</div>
              <div className="mt-1 text-[11px] text-slate-500">{rv ? nextDueLabel(rv) : 'Chưa luyện'}</div>
            </a>
          )
        })}
      </div>
      {t === 'tones' && <Tones />}
      {t === 'zhuyin' && <Zhuyin />}
      {t === 'pairs' && <Pairs />}
      {t === 'sandhi' && <Sandhi />}
    </div>
  )
}

const say = (txt, rate = 0.8) => speak(txt, { rate })

function finishDrill(tab, ok, total) {
  const grade = (ok / Math.max(1, total)) * 5
  scheduleReview('basics', tab, grade, TITLE[tab])
  logHistory('basics', `${TITLE[tab]}: ${ok}/${total} đúng`)
}

// Bài trắc nghiệm nghe chung: questions = [{ play: string, options: [label], answer: idx, reveal }]
function ListenQuiz({ tab, make, intro }) {
  const [qs, setQs] = useState(null)
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState(null)
  const [ok, setOk] = useState(0)
  const start = () => { setQs(make()); setI(0); setPicked(null); setOk(0) }
  const q = qs?.[i]
  useEffect(() => { if (q && picked === null) { const t = setTimeout(() => say(q.play), 250); return () => { clearTimeout(t); stopSpeaking() } } }, [q])
  const choose = (k) => {
    if (picked !== null) return
    setPicked(k)
    if (k === q.answer) setOk((x) => x + 1)
  }
  const next = () => {
    if (picked === null) return
    if (i + 1 < qs.length) { setI(i + 1); setPicked(null) } else { finishDrill(tab, ok, qs.length); setI(qs.length) }
  }
  useHotkeys({ r: () => q && say(q.play), Enter: next, 1: () => q && choose(0), 2: () => q && choose(1), 3: () => q && choose(2), 4: () => q && choose(3) })

  if (!qs) return (
    <div className="card space-y-3">
      <div className="font-semibold">🎯 Bài luyện nghe</div>
      <p className="text-sm text-slate-600">{intro}</p>
      <button className="btn-primary" onClick={start}>▶ Bắt đầu (10 câu)</button>
    </div>
  )
  if (i >= qs.length) return (
    <div className="card space-y-3">
      <div className="text-lg font-semibold">🎉 Xong! {ok}/{qs.length} câu đúng</div>
      <p className="text-sm text-slate-600">{ok / qs.length >= 0.8 ? 'Tai bạn đã quen rồi. Phần này sẽ được nhắc ôn sau vài ngày.' : 'Chưa chắc lắm, nên ôn lại ngày mai. Nghe lại bảng mẫu ở trên vài lần nhé.'}</p>
      <KeyActions className="flex gap-2"><button className="btn-primary" data-primary onClick={start}>🔁 Làm lại</button><a className="btn-ghost" href="#/review">📅 Ôn tập hôm nay</a></KeyActions>
    </div>
  )
  return (
    <div className="card space-y-4">
      <div className="flex items-center gap-3 text-sm text-slate-500"><span>Câu {i + 1}/{qs.length}</span><div className="flex-1"><Progress value={i} max={qs.length} /></div><span>✅ {ok}</span></div>
      <div className="flex items-center gap-3">
        <button className="btn-primary text-lg" onClick={() => say(q.play)}>🔊 Nghe lại <span className="kbd !bg-indigo-500 !text-white !border-indigo-400">R</span></button>
        <button className="btn-ghost" onClick={() => say(q.play, 0.55)}>🐢 Chậm</button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {q.options.map((o, k) => (
          <button key={k} onClick={() => choose(k)} className={`rounded-xl border-2 p-3 text-left text-lg transition ${picked === null ? 'border-slate-200 hover:border-indigo-300' : k === q.answer ? 'border-emerald-400 bg-emerald-50' : k === picked ? 'border-rose-400 bg-rose-50' : 'border-slate-100 opacity-60'}`}>
            <span className="kbd mr-2">{k + 1}</span>{o}
          </button>
        ))}
      </div>
      {picked !== null && (
        <div className="space-y-2">
          <div className={picked === q.answer ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>{picked === q.answer ? '✅ Chính xác!' : '❌ Chưa đúng'} · {q.reveal}</div>
          <button className="btn-primary" onClick={next}>Tiếp <span className="kbd !bg-indigo-500 !text-white !border-indigo-400">Enter</span></button>
        </div>
      )}
    </div>
  )
}

const shuffle = (a) => [...a].sort(() => Math.random() - 0.5)
const SHAPE = { 1: 'ˉ cao bằng', 2: 'ˊ đi lên', 3: 'ˇ xuống thấp', 4: 'ˋ rơi xuống' }

function Tones() {
  return (
    <div className="space-y-4">
      <div className="card space-y-3">
        <div className="font-semibold">Tiếng Trung phổ thông có 4 thanh + 1 thanh nhẹ</div>
        <p className="text-sm text-slate-600">Cùng một âm “ma” nhưng đổi thanh là đổi nghĩa: 媽 mẹ · 麻 cây gai · 馬 ngựa · 罵 mắng. Bấm từng dòng để nghe.</p>
        <div className="grid gap-2">
          {TONE_INFO.map((x) => (
            <button key={x.n} onClick={() => say(x.ex[0])} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-left hover:bg-slate-50">
              <span className="w-24 shrink-0 text-center"><Zh text={x.ex[0]} size="text-3xl" simp={false} /></span>
              <span className="flex-1 text-sm">
                <b>{x.n === 5 ? 'Thanh nhẹ' : `Thanh ${x.n}`}</b> · <span className="text-indigo-700">{x.ex[1]}</span> · {x.shape} · dấu 注音 {x.mark}
                <span className="block text-slate-600">{x.vi}</span>
              </span>
              <span className="text-slate-400">🔈</span>
            </button>
          ))}
        </div>
      </div>
      <div className="card space-y-2">
        <div className="font-semibold">Bộ 4 thanh để luyện tai</div>
        <div className="flex flex-wrap gap-2">
          {TONE_SETS.map(([chars, base]) => (
            <div key={chars} className="flex items-center gap-1 rounded-xl border border-slate-200 px-2 py-1">
              {[...chars].map((c, k) => <button key={c} onClick={() => say(c)} className="rounded-lg px-1.5 hover:bg-indigo-50" title={`${base} thanh ${k + 1}`}><Zh text={c} size="text-xl" simp={false} /></button>)}
            </div>
          ))}
        </div>
      </div>
      <ListenQuiz
        tab="tones"
        intro="Máy đọc một chữ, bạn chọn đó là thanh mấy. Mục tiêu: đúng ≥ 8/10. Phím 1–4 để chọn, R nghe lại."
        make={() => shuffle(TONE_SETS.flatMap(([chars, base]) => [...chars].map((c, k) => ({ c, base, tone: k + 1 })))).slice(0, 10).map((x) => ({
          play: x.c,
          options: [1, 2, 3, 4].map((n) => `Thanh ${n} · ${SHAPE[n]}`),
          answer: x.tone - 1,
          reveal: `${x.c} ${annotate(x.c)[0]?.py || ''} – thanh ${x.tone}`,
        }))}
      />
    </div>
  )
}

function Zhuyin() {
  const groups = [['Phụ âm đầu (21)', ZHUYIN.slice(0, 21)], ['Âm giữa (3)', ZHUYIN.slice(21, 24)], ['Vần (13)', ZHUYIN.slice(24)]]
  return (
    <div className="space-y-4">
      <div className="card space-y-2">
        <div className="font-semibold">注音符號 – bảng chữ phiên âm người Đài Loan dùng</div>
        <p className="text-sm text-slate-600">Trẻ em Đài Loan học 注音 trước khi học chữ, bàn phím điện thoại ở Đài Loan cũng gõ bằng 注音. Pinyin để bên cạnh cho dễ nhớ. Bấm vào ô để nghe chữ ví dụ. Dấu thanh 注音 đặt sau: ˊ (2) ˇ (3) ˋ (4), thanh 1 không có dấu, thanh nhẹ là ˙ đặt trước.</p>
        {groups.map(([g, list]) => (
          <div key={g}>
            <div className="label mb-1 mt-2">{g}</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {list.map(([zy, py, c, cpy, tip]) => (
                <button key={zy} onClick={() => say(c)} className="flex items-start gap-2 rounded-xl border border-slate-200 p-2 text-left hover:bg-slate-50">
                  <span className="w-10 text-center text-3xl font-semibold text-teal-700">{zy}</span>
                  <span className="flex-1 text-xs">
                    <b className="text-sm text-indigo-700">{py}</b> · {c} <span className="text-slate-500">{cpy}</span>
                    <span className="block text-slate-500">{tip}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <ListenQuiz
        tab="zhuyin"
        intro="Nghe chữ ví dụ rồi chọn ký hiệu 注音 đúng của âm được nhấn. Giúp bạn nối âm thanh ↔ ký hiệu ↔ pinyin."
        make={() => shuffle(ZHUYIN).slice(0, 10).map((x) => {
          const others = shuffle(ZHUYIN.filter((y) => y[0] !== x[0])).slice(0, 3)
          const opts = shuffle([x, ...others])
          return { play: x[2], options: opts.map((o) => `${o[0]}  (${o[1]})`), answer: opts.indexOf(x), reveal: `${x[2]} ${x[3]} – âm ${x[0]} = ${x[1]}` }
        })}
      />
    </div>
  )
}

function Pairs() {
  return (
    <div className="space-y-4">
      <div className="card space-y-2">
        <div className="font-semibold">Cặp âm người Việt hay nhầm</div>
        <p className="text-sm text-slate-600">Bấm từng chữ để nghe và so sánh. Chú ý: uốn lưỡi (zh/ch/sh/r) vs lưỡi thẳng (z/c/s); bật hơi (p/t/k/q/c/ch) vs không bật hơi; ü chu môi; -n (lưỡi chạm lợi trên) vs -ng (cuống lưỡi).</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {PAIRS.map(([a, pa, b, pb, label]) => (
            <div key={a + b} className="flex items-center gap-3 rounded-xl border border-slate-200 p-2">
              <button onClick={() => say(a)} className="rounded-lg px-2 py-1 hover:bg-indigo-50"><span className="text-2xl">{a}</span> <span className="text-sm text-indigo-700">{pa}</span></button>
              <span className="text-slate-400">vs</span>
              <button onClick={() => say(b)} className="rounded-lg px-2 py-1 hover:bg-indigo-50"><span className="text-2xl">{b}</span> <span className="text-sm text-indigo-700">{pb}</span></button>
              <span className="ml-auto text-xs text-slate-500">{label}</span>
            </div>
          ))}
        </div>
      </div>
      <ListenQuiz
        tab="pairs"
        intro="Máy đọc một trong hai chữ của cặp, bạn chọn chữ đã nghe."
        make={() => shuffle(PAIRS).slice(0, 10).map(([a, pa, b, pb, label]) => {
          const pickA = Math.random() < 0.5
          return { play: pickA ? a : b, options: [`${a}  ${pa}`, `${b}  ${pb}`], answer: pickA ? 0 : 1, reveal: `Máy đọc ${pickA ? `${a} ${pa}` : `${b} ${pb}`} (${label})` }
        })}
      />
    </div>
  )
}

// Biến điệu: nghe → nhại lại bằng mic (máy nhận diện chữ; thanh điệu bạn tự so với mẫu)
function Sandhi() {
  const all = useMemo(() => SANDHI.flatMap((r, ri) => r.ex.map((e) => ({ ri, w: e[0], written: e[1], spoken: e[2], vi: e[3] }))), [])
  const [practice, setPractice] = useState(false)
  if (practice) return <SandhiPractice items={shuffle(all).slice(0, 10)} onExit={() => setPractice(false)} />
  return (
    <div className="space-y-4">
      {SANDHI.map((r) => (
        <div key={r.rule} className="card space-y-2">
          <div className="font-semibold">{r.rule}</div>
          <div className="text-sm text-slate-500">{r.note}</div>
          <div className="grid gap-2 sm:grid-cols-2">
            {r.ex.map(([w, written, spoken, vi]) => (
              <button key={w} onClick={() => say(w)} className="flex items-center gap-3 rounded-xl border border-slate-200 p-2 text-left hover:bg-slate-50">
                <span className="text-2xl">{w}</span>
                <span className="text-sm">
                  <span className="text-slate-400 line-through decoration-1">{written !== spoken ? written : ''}</span>{written !== spoken ? ' → ' : ''}<b className="text-indigo-700">{spoken}</b>
                  <span className="block text-xs text-slate-500">{vi}</span>
                </span>
                <span className="ml-auto text-slate-400">🔈</span>
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="card space-y-2">
        <div className="font-semibold">🎙️ Luyện nói biến điệu</div>
        <p className="text-sm text-slate-600">Nghe mẫu → giữ mic nhại lại. Máy kiểm tra bạn nói đúng chữ; còn thanh điệu thì bạn tự nghe lại và so với mẫu (máy nhận diện giọng nói không chấm được thanh).</p>
        <button className="btn-primary" onClick={() => setPractice(true)}>▶ Luyện 10 từ</button>
      </div>
    </div>
  )
}

function SandhiPractice({ items, onExit }) {
  const [i, setI] = useState(0)
  const [res, setRes] = useState([])
  const [said, setSaid] = useState(null)
  const it = items[i]
  const mic = useMic({ onFinal: (t) => setSaid({ t, ok: similarity(t, it.w) >= 0.99 }) })
  useEffect(() => { if (it) { const t = setTimeout(() => say(it.w, 0.75), 300); return () => clearTimeout(t) } }, [i])
  const next = (selfOk) => {
    const ok = selfOk ?? said?.ok ?? false
    const r = [...res, ok]
    setRes(r)
    setSaid(null)
    if (i + 1 < items.length) setI(i + 1)
    else { finishDrill('sandhi', r.filter(Boolean).length, r.length); setI(items.length) }
  }
  useHotkeys({ r: () => it && say(it.w, 0.75), Enter: () => said && next() })
  if (i >= items.length) {
    const ok = res.filter(Boolean).length
    return (
      <div className="card space-y-3">
        <div className="text-lg font-semibold">🎉 Xong! {ok}/{res.length}</div>
        <KeyActions className="flex gap-2"><button className="btn-primary" data-primary onClick={onExit}>← Về bảng biến điệu</button><a className="btn-ghost" href="#/review">📅 Ôn tập hôm nay</a></KeyActions>
      </div>
    )
  }
  return (
    <div className="space-y-4">
      <div className="card space-y-3">
        <div className="flex items-center gap-3 text-sm text-slate-500"><span>{i + 1}/{items.length}</span><div className="flex-1"><Progress value={i} max={items.length} /></div><button className="btn-ghost !py-1" onClick={onExit}>Thoát</button></div>
        <div className="flex items-center gap-4">
          <Zh text={it.w} size="text-5xl" simp={false} />
          <div>
            <div className="text-lg">Nói: <b className="text-indigo-700">{it.spoken}</b></div>
            {it.written !== it.spoken && <div className="text-sm text-slate-500">(pinyin viết: {it.written})</div>}
            <div className="text-sm text-slate-500">{it.vi}</div>
          </div>
          <button className="btn-ghost ml-auto" onClick={() => say(it.w, 0.75)}>🔊 <span className="kbd">R</span></button>
        </div>
      </div>
      <div className="card flex flex-col items-center gap-3">
        <MicButton mic={mic} label="Giữ để nhại lại" />
        <div className="w-full"><LiveTranscript mic={mic} /></div>
        {said && <div className={said.ok ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>{said.ok ? '✅ Máy nghe đúng chữ!' : `Máy nghe thành “${said.t}” – thử lại hoặc bỏ qua`}</div>}
        <div className="flex flex-wrap justify-center gap-2">
          {said && <button className="btn-primary" onClick={() => next()}>Tiếp <span className="kbd !bg-indigo-500 !text-white !border-indigo-400">Enter</span></button>}
          {!mic.supported && <><button className="btn-primary" onClick={() => next(true)}>👍 Tôi đọc đúng</button><button className="btn-ghost" onClick={() => next(false)}>👎 Chưa chuẩn</button></>}
        </div>
      </div>
    </div>
  )
}
