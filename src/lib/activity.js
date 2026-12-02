// Theo dõi "đang học thật": chỉ tính giờ khi
//  - tab đang mở VÀ cửa sổ đang được chọn (chuyển tab/app khác → dừng ngay)
//  - có thao tác học trong IDLE_MS gần nhất: gõ phím, bấm/chạm, viết tay, nói (mic), hoặc app đang phát âm thanh
//  - chỉ cuộn/lướt hay rê chuột KHÔNG tính; treo máy quá 15 giây → dừng
export const IDLE_MS = 15000
let last = Date.now()
const busy = new Set()
const subs = new Set()

export function markActive() { last = Date.now() }
export function setBusy(key, on) { if (on) busy.add(key); else { busy.delete(key); last = Date.now() } }

export function isActive(now = Date.now()) {
  if (typeof document === 'undefined') return false
  if (document.visibilityState !== 'visible' || !document.hasFocus()) return false
  const speaking = typeof speechSynthesis !== 'undefined' && speechSynthesis.speaking
  if (busy.size || speaking) { last = now; return true }
  return now - last < IDLE_MS
}

// Nhịp 1 giây dùng chung: báo cho đồng hồ phiên & bộ cộng phút học trong ngày
let timer = null
let wasActive = false
function tick() {
  const a = isActive()
  wasActive = a
  subs.forEach((fn) => fn(a))
}
export function onActivityTick(fn) {
  subs.add(fn)
  if (!timer) {
    timer = setInterval(tick, 1000)
    ;['keydown', 'mousedown', 'pointerdown', 'touchstart', 'input'].forEach((e) => window.addEventListener(e, markActive, { passive: true, capture: true }))
    // quay lại tab/cửa sổ: tính như vừa thao tác (không cộng khoảng thời gian đã rời đi)
    window.addEventListener('focus', markActive)
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') markActive() })
  }
  return () => subs.delete(fn)
}
export const lastActiveState = () => wasActive
