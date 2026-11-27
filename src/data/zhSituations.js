// TÌNH HUỐNG tiếng Trung Đài Loan cho 3 module: Thẻ nói (recall) · Nghe (listening) · Nhập vai (roleplay)
// Markup hội thoại: [[chữ cần nghe|đáp án chấp nhận thêm (có thể để trống)|ghi chú phát âm / cách dùng]]
// Người học có thể gõ chữ Hán HOẶC pinyin (không cần dấu thanh) vào ô trống.
// Trường `en` = câu/cụm tiếng Trung (giữ tên trường của bộ máy gốc).

export const zhSituations = [
  // ───────── TẦNG 1 · KTX & đời sống ─────────
  {
    id: 'zt-intro', tier: 1, freq: 'common', cat: 'Bạn bè & xã giao', emoji: '👋', title: '自我介紹', titleVi: 'Giới thiệu bản thân',
    recall: [
      {
        id: 'zt-intro-1',
        vi: 'Chào bạn cùng phòng mới: nói tên bạn là Minh, bạn là người Việt Nam, rất vui được làm quen.',
        context: 'Ngày đầu dọn vào ký túc xá, bạn cùng phòng người Đài Loan vừa mở cửa.',
        chunks: [{ en: '我叫', vi: 'tôi tên là' }, { en: '越南人', vi: 'người Việt Nam' }, { en: '很高興認識你', vi: 'rất vui được làm quen' }],
        model: '你好，我叫阿明，我是越南人。很高興認識你！',
      },
      {
        id: 'zt-intro-2',
        vi: 'Nói bạn là nghiên cứu sinh thạc sĩ năm nhất, học ngành bán dẫn.',
        context: 'Bạn cùng phòng hỏi: 「你是學生嗎？念什麼？」',
        chunks: [{ en: '碩士', vi: 'thạc sĩ' }, { en: '一年級', vi: 'năm nhất' }, { en: '半導體', vi: 'bán dẫn' }],
        model: '我是碩士一年級的學生，念半導體。',
      },
    ],
    listening: {
      speakers: { A: '小婷 (室友)', B: '阿明' },
      gistVi: 'Tiểu Đình (người Đài Loan) làm quen với Minh: Minh là người Việt, học thạc sĩ bán dẫn; Tiểu Đình học năm 3 ngành tiếng Anh, rủ tối đi ăn chợ đêm.',
      keyPoints: ['Minh là người Việt, học thạc sĩ ngành bán dẫn', 'Tiểu Đình học năm 3 khoa tiếng Anh', 'Tối nay cùng đi chợ đêm ăn tối'],
      chunks: [{ en: '你是哪國人', vi: 'bạn là người nước nào' }, { en: '念什麼', vi: 'học ngành gì' }, { en: '一起去', vi: 'cùng đi' }],
      lines: [
        { s: 'A', t: '嗨，[[你好||nǐ hǎo → ní hǎo: hai thanh 3 đứng liền nhau thì chữ đầu đọc thành thanh 2]]！我是小婷。你是新來的嗎？' },
        { s: 'B', t: '對，我叫阿明。很高興認識你。' },
        { s: 'A', t: '我也是！你是[[哪國人||哪 nǎ: thanh 3 – hỏi "nước nào"]]？' },
        { s: 'B', t: '我是越南人，在這裡念碩士。' },
        { s: 'A', t: '哇，好厲害！你[[念什麼||念 niàn: khẩu ngữ Đài Loan = học (ngành gì)]]？' },
        { s: 'B', t: '我念半導體。你呢？' },
        { s: 'A', t: '我是英文系三年級。晚上要不要[[一起去||一 yī + thanh 3 (起 qǐ) → yì: 一起 yìqǐ]]夜市？' },
        { s: 'B', t: '好啊！[[謝謝||謝謝 xièxie: chữ sau đọc nhẹ (thanh nhẹ)]]你！' },
      ],
    },
    roleplay: {
      aiName: '小婷', aiRoleEn: 'a friendly Taiwanese university student, the new roommate of the learner; speaks simple, slow Taiwanese Mandarin to a beginner', roleVi: 'Bạn cùng phòng người Đài Loan',
      setupEn: 'First day in the dorm. 小婷 meets the learner (a Vietnamese master student, beginner in Chinese).',
      goalVi: 'Giới thiệu tên, quốc tịch, ngành học và nhận lời đi ăn.',
      turns: [
        { ai: '你好！我是小婷。你叫什麼名字？', hint: ['我叫', '很高興認識你'], model: '你好，我叫阿明。很高興認識你！' },
        { ai: '你是哪國人？', hint: ['我是', '越南人'], model: '我是越南人。' },
        { ai: '你來台灣念書嗎？念什麼？', hint: ['碩士', '半導體'], model: '對，我來念碩士，念半導體。' },
        { ai: '好厲害！晚上要不要一起去夜市吃東西？', hint: ['好啊', '幾點'], model: '好啊！我們幾點去？' },
      ],
    },
  },
  {
    id: 'zt-bubbletea', tier: 1, freq: 'common', cat: 'Mua sắm & ăn uống', emoji: '🧋', title: '買飲料', titleVi: 'Gọi trà sữa',
    recall: [
      {
        id: 'zt-bubbletea-1',
        vi: 'Gọi một ly trà sữa trân châu cỡ lớn, nửa đường, ít đá.',
        context: 'Bạn đứng trước quầy tiệm trà sữa, nhân viên hỏi: 「你好，要點什麼？」',
        chunks: [{ en: '珍珠奶茶', vi: 'trà sữa trân châu' }, { en: '半糖', vi: 'nửa đường' }, { en: '少冰', vi: 'ít đá' }],
        model: '我要一杯大杯珍珠奶茶，半糖少冰。',
      },
      {
        id: 'zt-bubbletea-2',
        vi: 'Nói bạn mang về, không cần túi, và hỏi có trả bằng thẻ EasyCard được không.',
        context: 'Nhân viên hỏi: 「內用還是外帶？要袋子嗎？」',
        chunks: [{ en: '外帶', vi: 'mang về' }, { en: '不用袋子', vi: 'không cần túi' }, { en: '悠遊卡', vi: 'thẻ EasyCard' }],
        model: '外帶，不用袋子，謝謝。可以用悠遊卡付嗎？',
      },
    ],
    listening: {
      speakers: { A: '店員', B: '阿明' },
      gistVi: 'Minh gọi trà sữa: cỡ lớn, nửa đường ít đá, mang về; tổng 65 đồng, trả bằng EasyCard.',
      keyPoints: ['Một ly trà sữa trân châu cỡ lớn', 'Nửa đường, ít đá, mang về', 'Giá 65 đồng, trả bằng thẻ EasyCard'],
      chunks: [{ en: '要點什麼', vi: 'muốn gọi gì' }, { en: '甜度冰塊', vi: 'độ ngọt & lượng đá' }, { en: '一共', vi: 'tổng cộng' }],
      lines: [
        { s: 'A', t: '你好，[[要點什麼||點 diǎn: gọi món – 點餐]]？' },
        { s: 'B', t: '我要一杯珍珠奶茶，大杯。' },
        { s: 'A', t: '好的。[[甜度冰塊||甜度 tiándù = độ ngọt, 冰塊 bīngkuài = đá viên]]呢？' },
        { s: 'B', t: '[[半糖少冰||tiệm trà ở Đài Loan: 全糖 · 少糖 · 半糖 · 微糖 · 無糖]]，謝謝。' },
        { s: 'A', t: '內用還是外帶？' },
        { s: 'B', t: '外帶。' },
        { s: 'A', t: '[[一共||一 yī + thanh 4 (共 gòng) → yí: 一共 yígòng]]六十五塊。' },
        { s: 'B', t: '我用悠遊卡，[[可以嗎||câu hỏi với 嗎 – cuối câu hơi lên giọng]]？' },
      ],
    },
    roleplay: {
      aiName: '店員', aiRoleEn: 'a cashier at a bubble tea shop in Taipei; speaks short, simple Taiwanese Mandarin', roleVi: 'Nhân viên tiệm trà sữa',
      setupEn: 'The learner orders a drink at the counter.',
      goalVi: 'Gọi đồ uống đúng ý (cỡ, độ ngọt, đá), chọn mang về và thanh toán.',
      turns: [
        { ai: '你好，要點什麼？', hint: ['我要一杯', '珍珠奶茶'], model: '我要一杯珍珠奶茶。' },
        { ai: '要大杯還是中杯？', hint: ['大杯', '中杯'], model: '大杯，謝謝。' },
        { ai: '甜度冰塊呢？', hint: ['半糖', '少冰'], model: '半糖少冰。' },
        { ai: '內用還是外帶？一共六十五塊。', hint: ['外帶', '悠遊卡'], model: '外帶。我用悠遊卡付，可以嗎？' },
      ],
    },
  },
  {
    id: 'zt-711', tier: 1, freq: 'common', cat: 'Mua sắm & ăn uống', emoji: '🏪', title: '便利商店', titleVi: 'Ở cửa hàng tiện lợi',
    recall: [
      {
        id: 'zt-711-1',
        vi: 'Nhờ nhân viên hâm nóng hộp cơm và nói bạn không cần túi.',
        context: 'Quầy thu ngân 7-11, bạn đặt hộp cơm lên quầy.',
        chunks: [{ en: '加熱', vi: 'hâm nóng' }, { en: '不用', vi: 'không cần' }, { en: '袋子', vi: 'túi' }],
        model: '這個便當請幫我加熱，不用袋子，謝謝。',
      },
      {
        id: 'zt-711-2',
        vi: 'Hỏi nhân viên ở đây có bán sạc điện thoại không, nếu có thì ở đâu.',
        context: 'Điện thoại bạn sắp hết pin, bạn bước vào cửa hàng tiện lợi.',
        chunks: [{ en: '請問', vi: 'xin hỏi' }, { en: '有沒有', vi: 'có … không' }, { en: '在哪裡', vi: 'ở đâu' }],
        model: '請問，這裡有沒有賣手機充電器？在哪裡？',
      },
    ],
    listening: {
      speakers: { A: '店員', B: '阿明' },
      gistVi: 'Minh mua hộp cơm và chai nước, nhờ hâm nóng, không lấy túi; nhân viên hỏi có lấy hóa đơn (lưu vào app) không.',
      keyPoints: ['Hộp cơm được hâm nóng', 'Không cần túi', 'Nhân viên hỏi về hóa đơn điện tử'],
      chunks: [{ en: '要不要', vi: 'có cần … không' }, { en: '加熱', vi: 'hâm nóng' }, { en: '載具', vi: 'mã lưu hóa đơn điện tử' }],
      lines: [
        { s: 'A', t: '歡迎光臨！' },
        { s: 'B', t: '你好，這個便當可以[[加熱||加熱 jiārè: hâm nóng (cũng hay nghe 微波 wéibō)]]嗎？' },
        { s: 'A', t: '可以，請等一下。[[要不要||cấu trúc A不A: 要不要 = có cần không; 不 ở giữa đọc nhẹ]]袋子？' },
        { s: 'B', t: '[[不用||不 bù + thanh 4 (用 yòng) → bú: 不用 búyòng]]，謝謝。' },
        { s: 'A', t: '一共八十九塊。有[[載具||載具 zàijù: mã vạch lưu hóa đơn điện tử trên điện thoại]]嗎？' },
        { s: 'B', t: '沒有，給我紙本發票就好。' },
      ],
    },
    roleplay: {
      aiName: '店員', aiRoleEn: 'a convenience store (7-11) clerk in Taiwan; short polite phrases', roleVi: 'Nhân viên 7-11',
      setupEn: 'The learner buys a lunch box and a drink.',
      goalVi: 'Nhờ hâm nóng, từ chối túi, trả tiền và nhận hóa đơn.',
      turns: [
        { ai: '歡迎光臨！便當要加熱嗎？', hint: ['要', '加熱'], model: '要，請幫我加熱，謝謝。' },
        { ai: '好的。要不要袋子？', hint: ['不用', '謝謝'], model: '不用，謝謝。' },
        { ai: '一共八十九塊。刷卡還是現金？', hint: ['現金', '刷卡'], model: '現金，給你一百塊。' },
        { ai: '找你十一塊。發票要嗎？', hint: ['要', '發票'], model: '要，請給我發票。' },
      ],
    },
  },
  {
    id: 'zt-mrt', tier: 1, freq: 'common', cat: 'Đường phố & đi lại', emoji: '🚇', title: '問路', titleVi: 'Hỏi đường đi MRT',
    recall: [
      {
        id: 'zt-mrt-1',
        vi: 'Hỏi một người qua đường: xin hỏi, ga MRT gần nhất đi thế nào?',
        context: 'Bạn đang ở ngã tư gần trường, cần đi ga MRT.',
        chunks: [{ en: '請問', vi: 'xin hỏi' }, { en: '捷運站', vi: 'ga tàu điện MRT' }, { en: '怎麼去', vi: 'đi thế nào' }],
        model: '請問，最近的捷運站怎麼去？',
      },
      {
        id: 'zt-mrt-2',
        vi: 'Nhắc lại chỉ dẫn để kiểm tra: đi thẳng, đến đèn đỏ thì rẽ trái, đúng không?',
        context: 'Người kia vừa chỉ đường, bạn muốn chắc là mình hiểu đúng.',
        chunks: [{ en: '一直走', vi: 'đi thẳng' }, { en: '紅綠燈', vi: 'đèn giao thông' }, { en: '左轉', vi: 'rẽ trái' }],
        model: '一直走，到紅綠燈左轉，對嗎？',
      },
    ],
    listening: {
      speakers: { A: '阿明', B: '路人' },
      gistVi: 'Minh hỏi đường ra ga MRT: đi thẳng, đến đèn giao thông rẽ phải, đi bộ khoảng 5 phút; ga ở bên trái.',
      keyPoints: ['Đi thẳng đến đèn giao thông', 'Rẽ phải, đi bộ khoảng 5 phút', 'Ga MRT nằm bên tay trái'],
      chunks: [{ en: '怎麼走', vi: 'đi đường nào' }, { en: '大概', vi: 'khoảng chừng' }, { en: '左手邊', vi: 'bên tay trái' }],
      lines: [
        { s: 'A', t: '不好意思，請問捷運站[[怎麼走||怎麼 zěnme: thế nào; 走 zǒu: đi bộ (thanh 3 + thanh 3 → zénme zǒu)]]？' },
        { s: 'B', t: '你一直走，到[[紅綠燈||紅綠燈 hónglǜdēng: đèn xanh đỏ; 綠 lǜ dùng âm ü]]右轉。' },
        { s: 'A', t: '右轉以後呢？' },
        { s: 'B', t: '再走[[大概||大概 dàgài: khoảng, chừng]]五分鐘，捷運站就在你的[[左手邊||左手邊 zuǒshǒubiān: bên tay trái (3+3 → zuóshǒu)]]。' },
        { s: 'A', t: '好，[[謝謝||xièxie – chữ sau nhẹ]]你！' },
        { s: 'B', t: '[[不客氣||不 + thanh 4 (客 kè) → bú: búkèqi]]！' },
      ],
    },
    roleplay: {
      aiName: '路人', aiRoleEn: 'a kind passer-by on a Taipei street giving simple directions', roleVi: 'Người qua đường',
      setupEn: 'The learner is lost and asks how to get to the MRT station.',
      goalVi: 'Hỏi đường, xác nhận lại chỉ dẫn và cảm ơn.',
      turns: [
        { ai: '你好，需要幫忙嗎？', hint: ['請問', '捷運站', '怎麼去'], model: '你好，請問捷運站怎麼去？' },
        { ai: '你先一直走，到紅綠燈右轉。', hint: ['一直走', '右轉', '對嗎'], model: '一直走，到紅綠燈右轉，對嗎？' },
        { ai: '對！再走五分鐘就到了。', hint: ['遠不遠', '五分鐘'], model: '五分鐘，那不遠。' },
        { ai: '不遠。你是來旅行的嗎？', hint: ['留學生', '念書'], model: '不是，我是留學生，在這裡念書。' },
      ],
    },
  },
  {
    id: 'zt-dorm-ac', tier: 1, freq: 'sometimes', cat: 'Ký túc xá', emoji: '🥵', title: '冷氣壞了', titleVi: 'Máy lạnh ký túc xá bị hỏng',
    recall: [
      {
        id: 'zt-dorm-ac-1',
        vi: 'Báo với văn phòng KTX: máy lạnh phòng 305 bị hỏng, nhờ họ cho người đến sửa.',
        context: 'Bạn đến quầy văn phòng ký túc xá, trời đang 35 độ.',
        chunks: [{ en: '冷氣', vi: 'máy lạnh' }, { en: '壞了', vi: 'hỏng rồi' }, { en: '來修', vi: 'đến sửa' }],
        model: '你好，305房的冷氣壞了，可以請人來修嗎？',
      },
      {
        id: 'zt-dorm-ac-2',
        vi: 'Hỏi khi nào thợ có thể đến, nói bạn ở phòng cả buổi chiều.',
        context: 'Nhân viên nói đã ghi lại và sẽ gọi thợ.',
        chunks: [{ en: '什麼時候', vi: 'khi nào' }, { en: '下午', vi: 'buổi chiều' }, { en: '都在', vi: 'đều ở (đó)' }],
        model: '師傅什麼時候可以來？我下午都在房間。',
      },
    ],
    listening: {
      speakers: { A: '宿舍阿姨', B: '阿明' },
      gistVi: 'Máy lạnh phòng Minh không ra hơi lạnh; cô quản lý ghi tên, số phòng, thợ sẽ đến sửa chiều mai lúc 2 giờ.',
      keyPoints: ['Máy lạnh không ra hơi lạnh', 'Cô quản lý ghi số phòng và tên', 'Thợ đến sửa 2 giờ chiều mai'],
      chunks: [{ en: '不冷', vi: 'không lạnh' }, { en: '登記', vi: 'đăng ký, ghi lại' }, { en: '師傅', vi: 'thợ (sửa chữa)' }],
      lines: [
        { s: 'B', t: '阿姨好，我房間的冷氣[[不冷||不 bù + thanh 3 (冷 lěng) → giữ nguyên bù]]了。' },
        { s: 'A', t: '你住幾號房？' },
        { s: 'B', t: '305。' },
        { s: 'A', t: '好，我[[登記||登記 dēngjì: đăng ký, ghi tên vào sổ]]一下。你叫什麼名字？' },
        { s: 'B', t: '我叫阿明。今天會有人來修嗎？' },
        { s: 'A', t: '今天沒辦法，[[師傅||師傅 shīfu: thợ, bác thợ (chữ sau nhẹ)]]明天下午兩點會去。' },
        { s: 'B', t: '好，[[麻煩你了||麻煩你了 máfan nǐ le: làm phiền chị rồi – cảm ơn lịch sự]]。' },
      ],
    },
    roleplay: {
      aiName: '宿舍阿姨', aiRoleEn: 'the friendly middle-aged dorm manager ("阿姨") at a Taiwanese university dorm', roleVi: 'Cô quản lý KTX',
      setupEn: "The learner's air conditioner is broken during a hot summer.",
      goalVi: 'Báo hỏng, cung cấp số phòng và tên, hẹn giờ sửa.',
      turns: [
        { ai: '同學，有什麼事嗎？', hint: ['冷氣', '壞了'], model: '阿姨好，我房間的冷氣壞了。' },
        { ai: '你住幾號房？叫什麼名字？', hint: ['我住', '我叫'], model: '我住305，我叫阿明。' },
        { ai: '好，師傅明天下午會去，可以嗎？', hint: ['可以', '幾點'], model: '可以。大概幾點？' },
        { ai: '兩點左右。那時候你在房間嗎？', hint: ['在', '麻煩你了'], model: '在，我下午都在。麻煩你了！' },
      ],
    },
  },
  {
    id: 'zt-clinic', tier: 1, freq: 'sometimes', cat: 'Sức khỏe & khẩn cấp', emoji: '🤒', title: '看醫生', titleVi: 'Đi khám bệnh',
    recall: [
      {
        id: 'zt-clinic-1',
        vi: 'Nói với bác sĩ: bạn đau đầu và hơi sốt từ hôm qua.',
        context: 'Phòng khám gần trường, bác sĩ hỏi: 「哪裡不舒服？」',
        chunks: [{ en: '頭痛', vi: 'đau đầu' }, { en: '有點發燒', vi: 'hơi sốt' }, { en: '從昨天開始', vi: 'từ hôm qua' }],
        model: '我頭痛，也有點發燒，從昨天開始的。',
      },
      {
        id: 'zt-clinic-2',
        vi: 'Ở quầy đăng ký: nói đây là lần đầu bạn đến, và đưa thẻ bảo hiểm y tế.',
        context: 'Quầy tiếp tân phòng khám hỏi: 「第一次來嗎？」',
        chunks: [{ en: '第一次', vi: 'lần đầu' }, { en: '健保卡', vi: 'thẻ bảo hiểm y tế' }, { en: '給你', vi: 'gửi bạn' }],
        model: '對，我第一次來。這是我的健保卡，給你。',
      },
    ],
    listening: {
      speakers: { A: '醫生', B: '阿明' },
      gistVi: 'Minh bị đau họng và sốt nhẹ; bác sĩ nói là cảm, kê thuốc 3 ngày, uống sau bữa ăn, uống nhiều nước.',
      keyPoints: ['Đau họng, sốt nhẹ', 'Bị cảm, kê thuốc 3 ngày', 'Uống thuốc sau ăn, uống nhiều nước, nghỉ ngơi'],
      chunks: [{ en: '喉嚨痛', vi: 'đau họng' }, { en: '飯後吃', vi: 'uống sau ăn' }, { en: '多喝水', vi: 'uống nhiều nước' }],
      lines: [
        { s: 'A', t: '你好，[[哪裡不舒服||哪裡 nǎlǐ → nálǐ (3+3); 不舒服 bù shūfu]]？' },
        { s: 'B', t: '我[[喉嚨痛||喉嚨 hóulóng: cổ họng]]，好像也有一點發燒。' },
        { s: 'A', t: '我看一下……嗯，是[[感冒||感冒 gǎnmào: bị cảm]]。' },
        { s: 'B', t: '要吃藥嗎？' },
        { s: 'A', t: '我開三天的藥給你，[[飯後吃||飯後 fànhòu: sau bữa ăn]]。' },
        { s: 'A', t: '記得[[多喝水||多 duō + V: làm nhiều hơn – 多喝水, 多休息]]，好好休息。' },
        { s: 'B', t: '好的，謝謝醫生。' },
      ],
    },
    roleplay: {
      aiName: '醫生', aiRoleEn: 'a patient, kind family doctor at a small clinic in Taiwan, using simple words for a foreign student', roleVi: 'Bác sĩ',
      setupEn: 'The learner feels sick and visits a clinic.',
      goalVi: 'Mô tả triệu chứng, thời gian bị bệnh, hỏi cách uống thuốc.',
      turns: [
        { ai: '你好，哪裡不舒服？', hint: ['頭痛', '發燒'], model: '我頭痛，也有點發燒。' },
        { ai: '多久了？', hint: ['從昨天開始', '兩天'], model: '從昨天開始的。' },
        { ai: '是感冒。我開藥給你，一天吃三次。', hint: ['飯前', '飯後', '吃'], model: '好。飯前吃還是飯後吃？' },
        { ai: '飯後吃。要多喝水、多休息喔。', hint: ['謝謝醫生', '知道了'], model: '知道了，謝謝醫生！' },
      ],
    },
  },

  // ───────── TẦNG 2 · Phòng lab & học thuật ─────────
  {
    id: 'zt-lab-first', tier: 2, freq: 'common', cat: 'Phòng lab', emoji: '🔬', title: '第一天進實驗室', titleVi: 'Ngày đầu vào lab',
    recall: [
      {
        id: 'zt-lab-first-1',
        vi: 'Chào đàn anh trong lab, nói bạn là sinh viên mới, nhờ anh chỉ giáo thêm.',
        context: 'Giáo sư vừa giới thiệu bạn với các thành viên lab.',
        chunks: [{ en: '學長好', vi: 'chào đàn anh' }, { en: '新來的', vi: 'người mới đến' }, { en: '請多指教', vi: 'mong được chỉ bảo' }],
        model: '學長好，我是新來的阿明，請多指教！',
      },
      {
        id: 'zt-lab-first-2',
        vi: 'Hỏi đàn chị: cái máy này dùng thế nào, có cần đặt lịch trước không?',
        context: 'Bạn đứng trước một thiết bị đo trong lab.',
        chunks: [{ en: '怎麼用', vi: 'dùng thế nào' }, { en: '需要', vi: 'cần' }, { en: '預約', vi: 'đặt lịch trước' }],
        model: '學姐，這台機器怎麼用？需要先預約嗎？',
      },
    ],
    listening: {
      speakers: { A: '學長 (Wei)', B: '阿明' },
      gistVi: 'Đàn anh dẫn Minh làm quen lab: máy đo phải đặt lịch trên hệ thống; vào phòng sạch phải mặc đồ chuyên dụng và đeo găng; có gì không hiểu cứ hỏi.',
      keyPoints: ['Muốn dùng máy phải đặt lịch trên hệ thống trước', 'Vào phòng sạch phải mặc đồ phòng sạch, đeo găng tay', 'Không hiểu thì cứ hỏi đàn anh'],
      chunks: [{ en: '系統', vi: 'hệ thống (đặt lịch)' }, { en: '無塵衣', vi: 'quần áo phòng sạch' }, { en: '隨時', vi: 'bất cứ lúc nào' }],
      lines: [
        { s: 'A', t: '歡迎！我帶你[[看一下||V + 一下: làm thử/làm một chút; 一 + thanh 4 → yí]]實驗室。' },
        { s: 'B', t: '謝謝學長！這台機台要怎麼用？' },
        { s: 'A', t: '要先在[[系統||系統 xìtǒng: hệ thống]]上預約，不能直接用。' },
        { s: 'B', t: '了解。那[[無塵室||無塵室 wúchénshì: phòng sạch (cleanroom)]]呢？' },
        { s: 'A', t: '進去要穿[[無塵衣||無塵衣 wúchényī: đồ phòng sạch]]，一定要戴手套。' },
        { s: 'B', t: '好，我會小心。' },
        { s: 'A', t: '有問題[[隨時||隨時 suíshí: bất cứ lúc nào]]問我，不用客氣。' },
      ],
    },
    roleplay: {
      aiName: 'Wei 學長', aiRoleEn: 'a kind senior labmate (PhD student) in a Taiwanese semiconductor lab, explaining lab rules slowly and simply', roleVi: 'Đàn anh trong lab',
      setupEn: 'First day of the learner in the lab.',
      goalVi: 'Chào hỏi, hỏi cách dùng máy, đặt lịch và quy tắc phòng sạch.',
      turns: [
        { ai: '你就是新來的學弟吧？我是Wei。', hint: ['學長好', '請多指教'], model: '對，學長好！我是阿明，請多指教。' },
        { ai: '你以前用過這台機台嗎？', hint: ['沒用過', '怎麼用'], model: '沒用過。請問要怎麼用？' },
        { ai: '要先上系統預約，然後我教你。', hint: ['預約', '明天'], model: '好，我今天先預約明天的時間。' },
        { ai: '進無塵室記得穿無塵衣、戴手套。', hint: ['知道了', '謝謝學長'], model: '知道了，謝謝學長！' },
      ],
    },
  },
  {
    id: 'zt-lab-meeting', tier: 2, freq: 'common', cat: 'Học thuật', emoji: '📊', title: '跟教授報告進度', titleVi: 'Báo cáo tiến độ với giáo sư',
    recall: [
      {
        id: 'zt-lab-meeting-1',
        vi: 'Báo cáo: tuần này bạn đã làm xong 3 mẫu, đang đo điện.',
        context: 'Họp nhóm, giáo sư hỏi: 「這週進度怎麼樣？」',
        chunks: [{ en: '這週', vi: 'tuần này' }, { en: '做完了', vi: 'đã làm xong' }, { en: '正在', vi: 'đang' }],
        model: '這週我做完了三個樣品，現在正在量測電性。',
      },
      {
        id: 'zt-lab-meeting-2',
        vi: 'Nói kết quả không tốt lắm, dòng rò hơi cao, tuần sau bạn sẽ thử lại.',
        context: 'Giáo sư hỏi tiếp về kết quả.',
        chunks: [{ en: '結果', vi: 'kết quả' }, { en: '有點高', vi: 'hơi cao' }, { en: '下週', vi: 'tuần sau' }],
        model: '結果不太好，漏電流有點高，我下週會再試一次。',
      },
    ],
    listening: {
      speakers: { A: '陳教授', B: '阿明' },
      gistVi: 'Giáo sư Trần hỏi tiến độ; Minh đo xong 2/3 mẫu, mẫu 3 dòng rò cao; giáo sư bảo kiểm tra độ dày lớp oxide và gửi dữ liệu trước thứ Năm.',
      keyPoints: ['Đo xong 2 trên 3 mẫu', 'Mẫu thứ 3 dòng rò cao', 'Kiểm tra độ dày oxide, gửi dữ liệu trước thứ Năm'],
      chunks: [{ en: '進度', vi: 'tiến độ' }, { en: '漏電流', vi: 'dòng rò' }, { en: '寄給我', vi: 'gửi cho tôi (email)' }],
      lines: [
        { s: 'A', t: '阿明，你這週的[[進度||進度 jìndù: tiến độ]]怎麼樣？' },
        { s: 'B', t: '三個樣品我量完兩個了。' },
        { s: 'A', t: '第三個呢？' },
        { s: 'B', t: '第三個的[[漏電流||漏電流 lòudiànliú: dòng rò (leakage current)]]有點高。' },
        { s: 'A', t: '你有[[檢查||檢查 jiǎnchá: kiểm tra]]氧化層的厚度嗎？' },
        { s: 'B', t: '還沒，我明天會量。' },
        { s: 'A', t: '好，量完把數據[[寄給我||寄 jì: gửi (thư/email); 寄給我 = gửi cho tôi]]，星期四以前。' },
      ],
    },
    roleplay: {
      aiName: '陳教授', aiRoleEn: 'a Taiwanese professor leading a semiconductor device lab, asking a foreign master student about weekly progress; uses simple Chinese', roleVi: 'Giáo sư hướng dẫn',
      setupEn: 'Weekly group meeting. The professor asks the learner about progress.',
      goalVi: 'Báo cáo việc đã làm, kết quả, khó khăn và kế hoạch tuần sau.',
      turns: [
        { ai: '阿明，這週進度怎麼樣？', hint: ['做完了', '樣品', '正在'], model: '這週我做完了三個樣品，正在量測。' },
        { ai: '結果呢？', hint: ['不太好', '有點高'], model: '結果不太好，漏電流有點高。' },
        { ai: '你覺得是什麼原因？', hint: ['可能是', '氧化層'], model: '我覺得可能是氧化層太薄。' },
        { ai: '好，那下週打算怎麼做？', hint: ['下週', '再試一次'], model: '下週我會量厚度，然後再試一次。' },
      ],
    },
  },

  // ───────── TẦNG 3 · Công việc ─────────
  {
    id: 'zt-phone', tier: 3, freq: 'sometimes', cat: 'Sự nghiệp', emoji: '📞', title: '打電話請假', titleVi: 'Gọi điện xin nghỉ',
    recall: [
      {
        id: 'zt-phone-1',
        vi: 'Gọi cho quản lý: xin lỗi, hôm nay bạn không khỏe, muốn xin nghỉ một ngày.',
        context: 'Sáng sớm, bạn sốt và gọi cho quản lý ở chỗ thực tập.',
        chunks: [{ en: '不好意思', vi: 'xin lỗi, ngại quá' }, { en: '不舒服', vi: 'không khỏe' }, { en: '請一天假', vi: 'xin nghỉ một ngày' }],
        model: '經理，不好意思，我今天身體不舒服，想請一天假。',
      },
      {
        id: 'zt-phone-2',
        vi: 'Nói bạn sẽ gửi tài liệu cho đồng nghiệp và ngày mai sẽ đi làm bình thường.',
        context: 'Quản lý hỏi: 「那今天的工作怎麼辦？」',
        chunks: [{ en: '寄給', vi: 'gửi cho' }, { en: '同事', vi: 'đồng nghiệp' }, { en: '明天', vi: 'ngày mai' }],
        model: '我會把資料寄給同事，明天會正常上班。',
      },
    ],
    listening: {
      speakers: { A: '經理', B: '阿明' },
      gistVi: 'Minh gọi xin nghỉ vì sốt; quản lý đồng ý, dặn đi khám và xin giấy chứng nhận của bác sĩ, nhờ gửi báo cáo cho đồng nghiệp Tiểu Lâm.',
      keyPoints: ['Minh sốt, xin nghỉ hôm nay', 'Quản lý dặn đi khám, lấy giấy chứng nhận', 'Gửi báo cáo cho Tiểu Lâm'],
      chunks: [{ en: '請假', vi: 'xin nghỉ' }, { en: '診斷證明', vi: 'giấy chứng nhận của bác sĩ' }, { en: '交給', vi: 'giao cho' }],
      lines: [
        { s: 'A', t: '喂，你好。' },
        { s: 'B', t: '經理早安，我是阿明。我發燒了，今天想[[請假||請假 qǐngjià: xin nghỉ phép]]。' },
        { s: 'A', t: '好，你先去看醫生，記得拿[[診斷證明||診斷證明 zhěnduàn zhèngmíng: giấy chứng nhận chẩn đoán]]。' },
        { s: 'B', t: '好的。今天的報告怎麼辦？' },
        { s: 'A', t: '你把檔案[[交給||交給 jiāogěi: giao cho]]小林就好。' },
        { s: 'B', t: '沒問題，[[不好意思||不 + thanh 3 (好 hǎo) → giữ bù: bù hǎoyìsi]]。' },
        { s: 'A', t: '沒關係，好好休息。' },
      ],
    },
    roleplay: {
      aiName: '王經理', aiRoleEn: 'a Taiwanese manager at a semiconductor company where the learner is an intern; polite but direct', roleVi: 'Quản lý ở công ty',
      setupEn: 'The learner calls in sick in the morning.',
      goalVi: 'Xin nghỉ lịch sự, giải thích lý do, sắp xếp công việc thay thế.',
      turns: [
        { ai: '喂，我是王經理。', hint: ['經理早安', '我是'], model: '經理早安，我是阿明。' },
        { ai: '怎麼了？', hint: ['不舒服', '請假'], model: '我今天身體不舒服，想請一天假。' },
        { ai: '好，那今天的工作怎麼辦？', hint: ['寄給', '同事'], model: '我會把資料寄給同事。' },
        { ai: '好的，記得去看醫生。明天能來嗎？', hint: ['可以', '正常上班'], model: '可以，明天會正常上班。謝謝經理！' },
      ],
    },
  },
]
