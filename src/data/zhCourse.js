// LỘ TRÌNH TỪ VỰNG tiếng Trung phồn thể (Đài Loan) – Cấp 1 (入門) & Cấp 2 (基礎)
// Mỗi dòng: từ/cụm (chữ phồn thể) | nghĩa tiếng Việt | câu ví dụ văn nói (chứa từ đó)
// Pinyin và 注音 được tạo tự động khi hiển thị – không cần gõ tay.
// Lưu ý: trường dữ liệu vẫn tên là `en` (giữ tương thích với bộ máy SRS gốc) nhưng chứa tiếng Trung.
export const zhCourse = [
  { id: 'z1-greet', level: 1, emoji: '👋', title: '打招呼', titleVi: 'Chào hỏi & làm quen', items: `
你好|xin chào|你好，我是阿明。
謝謝|cảm ơn|謝謝你的幫忙。
不客氣|không có gì (đáp lời cảm ơn)|不客氣，這是小事。
對不起|xin lỗi|對不起，我來晚了。
沒關係|không sao đâu|沒關係，我也剛到。
再見|tạm biệt|明天見，再見！
請問|xin hỏi|請問，廁所在哪裡？
我叫|tôi tên là|我叫阿明，是越南人。
很高興認識你|rất vui được làm quen|你好，很高興認識你！
早安|chào buổi sáng|早安！你吃早餐了嗎？
好久不見|lâu rồi không gặp|好久不見，你最近好嗎？
最近好嗎|dạo này khỏe không|最近好嗎？工作忙不忙？
還好|cũng ổn|還好，就是有點累。
哪國人|người nước nào|你是哪國人？我是越南人。` },
  { id: 'z1-time', level: 1, emoji: '🕒', title: '時間與數字', titleVi: 'Thời gian & con số', items: `
幾點|mấy giờ|現在幾點？
今天|hôm nay|今天天氣很好。
明天|ngày mai|明天早上有課。
昨天|hôm qua|我昨天很晚才睡。
星期一|thứ Hai|星期一我要去實驗室。
週末|cuối tuần|週末你有空嗎？
早上|buổi sáng|我早上八點起床。
晚上|buổi tối|晚上一起吃飯吧。
現在|bây giờ|我現在在宿舍。
多少錢|bao nhiêu tiền|這個多少錢？
塊|đồng (tiền Đài tệ, khẩu ngữ)|這杯飲料五十塊。
分鐘|phút|再等我五分鐘。
半|rưỡi, một nửa|我們七點半見。
一共|tổng cộng|一共一百二十塊。` },
  { id: 'z1-food', level: 1, emoji: '🧋', title: '吃吃喝喝', titleVi: 'Ăn uống', items: `
吃飯|ăn cơm, ăn bữa|你吃飯了沒？
喝什麼|uống gì|你要喝什麼？
珍珠奶茶|trà sữa trân châu|我想喝一杯珍珠奶茶。
便當|cơm hộp|中午買個便當吧。
好吃|ngon|這家的牛肉麵很好吃。
不太能吃辣|không ăn cay giỏi lắm|我不太能吃辣。
內用還是外帶|ăn ở đây hay mang về|內用還是外帶？
少冰|ít đá|一杯綠茶，少冰。
半糖|nửa đường|我的奶茶要半糖。
菜單|thực đơn|可以給我菜單嗎？
結帳|tính tiền|你好，我要結帳。
早餐店|tiệm ăn sáng|我常在早餐店吃早餐。
夜市|chợ đêm|晚上去夜市吃東西吧！
吃飽了|ăn no rồi|我吃飽了，謝謝。` },
  { id: 'z1-move', level: 1, emoji: '🚇', title: '交通', titleVi: 'Đi lại', items: `
捷運|tàu điện MRT|我坐捷運去學校。
公車|xe buýt|這班公車到台北車站嗎？
悠遊卡|thẻ EasyCard (thẻ đi tàu xe)|我的悠遊卡沒錢了。
計程車|taxi|太晚了，叫計程車吧。
騎機車|đi xe máy|在台灣很多人騎機車。
腳踏車|xe đạp|宿舍前面可以停腳踏車。
下一站|trạm tiếp theo|下一站是台北車站。
怎麼去|đi thế nào|請問，火車站怎麼去？
左轉|rẽ trái|在前面路口左轉。
右轉|rẽ phải|過了紅綠燈就右轉。
一直走|đi thẳng|一直走，大概五分鐘就到了。
附近|gần đây|附近有便利商店嗎？
遠不遠|có xa không|學校離這裡遠不遠？
高鐵|tàu cao tốc (THSR)|我們坐高鐵去台中。` },
  { id: 'z1-dorm', level: 1, emoji: '🏠', title: '宿舍生活', titleVi: 'Ký túc xá', items: `
室友|bạn cùng phòng|我的室友是台灣人。
洗衣機|máy giặt|洗衣機壞了。
冷氣|máy lạnh, điều hòa|冷氣可以開小一點嗎？
熱水|nước nóng|今天沒有熱水。
倒垃圾|đổ rác|垃圾車來了，快去倒垃圾！
回收|tái chế, phân loại rác|寶特瓶要拿去回收。
很吵|ồn quá|隔壁很吵，我睡不著。
睡覺|đi ngủ|我要睡覺了。
晚安|chúc ngủ ngon|晚安，明天見。
借我|cho tôi mượn|可以借我一下吹風機嗎？
鑰匙|chìa khóa|我忘了帶鑰匙。
壞了|hỏng rồi|我的檯燈壞了。
網路|mạng internet|宿舍的網路好慢。` },
  { id: 'z1-shop', level: 1, emoji: '🏪', title: '便利商店與購物', titleVi: 'Cửa hàng tiện lợi & mua sắm', items: `
便利商店|cửa hàng tiện lợi|樓下就有便利商店。
要不要袋子|có cần túi không|要不要袋子？
不用|không cần|不用袋子，謝謝。
發票|hóa đơn|請給我發票。
刷卡|quẹt thẻ|可以刷卡嗎？
現金|tiền mặt|我只有現金。
便宜|rẻ|這裡的東西比較便宜。
太貴了|đắt quá|這件衣服太貴了。
加熱|hâm nóng|這個便當要加熱嗎？
試穿|mặc thử|這件可以試穿嗎？
打折|giảm giá|現在打八折。
買|mua|我想買一支新手機。
賣完了|bán hết rồi|不好意思，賣完了。` },
  { id: 'z1-school', level: 1, emoji: '🎓', title: '學校與實驗室', titleVi: 'Trường học & phòng lab', items: `
老師|thầy cô|老師，我有一個問題。
教授|giáo sư|教授今天在辦公室嗎？
上課|lên lớp|我們九點上課。
下課|tan học|下課以後去吃飯吧。
實驗室|phòng thí nghiệm|我整天都在實驗室。
學長|đàn anh (khóa trên)|學長，這台機器怎麼用？
學姐|đàn chị (khóa trên)|學姐教我做實驗。
報告|báo cáo, thuyết trình|我明天要報告。
開會|họp|我們每個星期二開會。
作業|bài tập về nhà|這週的作業好多。
聽不懂|nghe không hiểu|不好意思，我聽不懂。
再說一次|nói lại lần nữa|可以請你再說一次嗎？
說慢一點|nói chậm một chút|請你說慢一點。
懂|hiểu|你懂我的意思嗎？` },
  { id: 'z1-health', level: 1, emoji: '🏥', title: '身體與求助', titleVi: 'Sức khỏe & nhờ giúp đỡ', items: `
不舒服|không khỏe, khó chịu|我今天有點不舒服。
頭痛|đau đầu|我頭痛，想休息一下。
感冒|bị cảm|我好像感冒了。
發燒|sốt|你發燒了，要去看醫生。
看醫生|đi khám bệnh|我下午要去看醫生。
藥局|nhà thuốc|附近有藥局嗎？
健保卡|thẻ bảo hiểm y tế|看病要帶健保卡。
幫我一個忙|giúp tôi một việc|可以幫我一個忙嗎？
小心|cẩn thận|小心，地很滑。
請假|xin nghỉ phép|我明天想請假。
休息|nghỉ ngơi|你好好休息吧。
好累|mệt quá|今天好累喔。` },
  { id: 'z2-feel', level: 2, emoji: '💬', title: '感受與意見', titleVi: 'Cảm xúc & ý kiến', items: `
我覺得|tôi thấy rằng|我覺得這個不錯。
喜歡|thích|我很喜歡台灣的小吃。
討厭|ghét|我討厭下雨天。
開心|vui|今天跟大家一起玩，很開心。
緊張|căng thẳng, hồi hộp|明天要報告，我好緊張。
別擔心|đừng lo|別擔心，沒問題的。
無聊|chán|週末在宿舍好無聊。
有趣|thú vị|這堂課很有趣。
還不錯|cũng khá được|這家店還不錯。
好像|hình như|他好像生氣了。
其實|thật ra|其實我不太會說中文。
當然|đương nhiên|當然可以！
沒問題|không thành vấn đề|沒問題，交給我。
都可以|sao cũng được|吃什麼都可以。` },
  { id: 'z2-plan', level: 2, emoji: '📅', title: '約朋友', titleVi: 'Rủ bạn & hẹn gặp', items: `
有空|rảnh|你今天晚上有空嗎？
一起去|cùng đi|我們一起去看電影吧。
約了|đã hẹn|我跟朋友約了七點。
見面|gặp mặt|我們在捷運站見面。
等一下|lát nữa, đợi chút|等一下我打給你。
遲到|đến muộn|不好意思，我會遲到十分鐘。
改天|hôm khác|今天不行，改天吧。
好啊|được thôi|好啊，幾點？
不好意思|ngại quá, xin lỗi (lịch sự)|不好意思，讓你久等了。
傳訊息|nhắn tin|到了再傳訊息給我。
請客|khao, mời (trả tiền)|今天我請客！
好玩|vui (chơi)|九份好好玩喔！` },
  { id: 'z2-weather', level: 2, emoji: '🌦️', title: '天氣', titleVi: 'Thời tiết ở Đài Loan', items: `
天氣|thời tiết|今天天氣怎麼樣？
下雨|mưa|外面在下雨，記得帶傘。
雨傘|cái ô|我忘了帶雨傘。
好熱|nóng quá|台灣的夏天好熱！
有點冷|hơi lạnh|今天有點冷，多穿一點。
颱風|bão|颱風要來了，明天可能停課。
地震|động đất|剛才是不是地震？
潮濕|ẩm ướt|台北的冬天又冷又潮濕。
出太陽|có nắng|今天終於出太陽了。
度|độ (nhiệt độ)|今天三十五度。
停課|nghỉ học (do thiên tai)|颱風天學校停課。` },
  { id: 'z2-lab', level: 2, emoji: '🔬', title: '實驗室日常', titleVi: 'Phòng lab hằng ngày', items: `
做實驗|làm thí nghiệm|我今天要做實驗。
預約|đặt lịch trước|我要預約明天的機台。
機台|máy, thiết bị (trong lab/fab)|這台機台壞了。
樣品|mẫu|樣品已經準備好了。
量測|đo đạc|下午要量測電性。
無塵室|phòng sạch|進無塵室要穿無塵衣。
數據|dữ liệu, số liệu|這組數據怪怪的。
結果|kết quả|實驗結果不太好。
進度|tiến độ|教授問我的進度。
晶圓|wafer, tấm bán dẫn|拿晶圓要很小心。
戴手套|đeo găng tay|做實驗一定要戴手套。
再試一次|thử lại lần nữa|失敗了，再試一次吧。` },
]
