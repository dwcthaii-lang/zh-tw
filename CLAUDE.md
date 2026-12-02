# 華語 Reflex – quy tắc dự án

App luyện tiếng Trung phồn thể (Đài Loan) cho người Việt mới bắt đầu (React + Vite + Tailwind + PWA). Dữ liệu lưu ở LocalStorage (khoá `zh-reflex:*`). Push nhánh `main` thì app tự đăng lên GitHub Pages.
Dự án được tách từ app tiếng Anh `eng-`, nên phần máy (SRS, ôn tập, mic, lưu trữ, AI router) giữ nguyên, còn lớp ngôn ngữ đã đổi sang tiếng Trung.

## QUY TẮC BẮT BUỘC (yêu cầu của người dùng)
**Mọi bài học hoặc loại bài học mới đều phải có ôn tập lặp lại ngắt quãng (SRS).** Không thêm nội dung học mà không có lịch ôn.
1. Từ/cụm từ trong bài → `seedVocab()` + `recordSpoken()` (`src/lib/srs.js`).
2. Bài học → `scheduleReview(type, id, grade0to5, title)` (`src/lib/review.js`), thêm `type` vào `REVIEW_TYPES`.
3. Bài đến hạn phải hiện ở **Ôn tập hôm nay** (`src/modules/Review.jsx`) và trong số đếm nhắc ôn (`countDue` trong `App.jsx`).
4. Ưu tiên ôn trước, giới hạn số bài mới mỗi ngày.
Riêng chữ Hán (luyện viết) có lịch Leitner riêng trong `state.hanzi` (`src/modules/Hanzi.jsx`), đã gộp vào trang Ôn tập và số đếm.

## Viết tay chữ Hán
- `src/lib/handwriting.js`: tải nét mẫu (hanzi-writer-data), chấm nét tự do (ghép nét bằng Hungarian → sai thứ tự, ngược chiều, thiếu, thừa, lệch hình), nhận diện qua Google Input Tools (zh_TW) và tự lùi về so nét mẫu với các chữ đã học khi không có mạng.
- `src/components/HandwritePad.jsx`: `DrawPad` (ô 田字格 trống), `HandwriteInput` (bàn viết tay chèn chữ vào ô nhập, có ở `TypeFallback` nên dùng được trong thẻ nói, lộ trình, nghe chép, nhập vai; thêm ở bài nghe điền chỗ trống và Kho từ vựng).
- Luyện viết: xem nét → tô → **ô trống tự viết cả chữ rồi Chấm** (kèm ô pinyin tuỳ chọn). Ôn tập chỉ có ô trống.
- Chấm độ đẹp (`assessBeauty`): căn chữ viết lên mẫu bằng bình phương tối thiểu, rồi so độ dài, độ nghiêng, vị trí, độ thẳng từng nét và bố cục (tỉ lệ ngang/dọc, cỡ chữ, căn giữa ô, khoảng cách giữa các nét). Có lớp chồng chữ mẫu (phím O).

## Lớp tiếng Trung
- `src/lib/zh.js`: pinyin (pinyin-pro, tra trên bản giản thể do opencc chuyển sang để đọc đa âm chính xác hơn), 注音, chuyển giản thể, tách âm tiết. Cách đọc riêng của Đài Loan sửa trong `customPinyin`.
- `src/lib/text.js`: chấm điểm theo **âm tiết pinyin bỏ thanh**, nên chữ đồng âm do mic nghe nhầm vẫn được tính đúng, và người học gõ pinyin cũng được.
- `src/components/Zh.jsx`: hiển thị chữ Hán kèm phiên âm theo Cài đặt (注音 / pinyin / cả hai / ẩn), bấm vào để xem giản thể.
- Dữ liệu: `src/data/zhCourse.js` (lộ trình từ vựng), `src/data/zhSituations.js` (thẻ nói, bài nghe, nhập vai). Trường tên `en` chứa **tiếng Trung**, giữ tên cũ để tương thích với bộ máy gốc.
- Markup bài nghe: `[[chữ|đáp án thêm (có thể trống)|ghi chú pinyin/biến điệu]]`.

## Quy ước khác
- Giao diện và phần giải thích viết bằng tiếng Việt. Nội dung học dùng chữ phồn thể và từ ngữ Đài Loan (捷運, 計程車, 便利商店…), tuyệt đối không dùng giản thể.
- Trọng tâm là nghe và nói phản xạ. Giữ nguyên phần đã có khi thêm tính năng. Giao diện responsive, có phím tắt.
- **Mọi chỗ có nói (mic) đều phải có ô GÕ thay thế** — không phải lúc nào cũng nói được. `LiveTranscript` đã tự kèm ô gõ (gọi cùng hàm chấm `onFinal` của `useMic`, có nút ✍️ viết tay); chỉ đặt `type={false}` khi màn hình đã có ô gõ riêng.
- **Mọi từ/cụm/câu tiếng Trung hiển thị (gần nghĩa, liên quan, ví dụ, gợi ý…) phải kèm nghĩa tiếng Việt ngay bên cạnh**: dùng `WordVi` (từ/cụm) hoặc `SentenceVi` (câu) trong `src/components/SentenceVi.jsx`; khi AI tạo nội dung, yêu cầu trả kèm nghĩa Việt.
- **Dùng được hoàn toàn bằng bàn phím**: nhóm nút cuối bài bọc trong `KeyActions` (`src/components/ui.jsx`) — nút chính được chọn sẵn, Enter đi tiếp, ← → chuyển nút; ô gõ giữ con trỏ sau khi nộp (gõ sai gõ lại ngay); Enter ở ô điền → sang ô trống kế tiếp; nút "Làm lại/Sửa lại" đặt con trỏ về ô.
