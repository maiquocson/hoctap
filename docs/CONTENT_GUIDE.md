# Hướng dẫn soạn nội dung bài học (JSON)

Áp dụng cho mọi file trong `data/`. Người đọc là **học sinh tiểu học / lớp 6**: câu chữ ngắn, dễ hiểu, xưng "con".

## Cấu trúc 1 bài học

```json
{
  "id": "t1",
  "title": "Ôn tập các số đến 1000",
  "theory": {
    "intro": "Giới thiệu ngắn bài học này học gì (1–3 câu).",
    "sections": [
      {
        "heading": "1. Đọc, viết số có ba chữ số",
        "content": "Giải thích chi tiết, từng bước.\nMỗi ý xuống dòng bằng \\n.",
        "examples": ["Ví dụ có lời giải: 456 đọc là bốn trăm năm mươi sáu."]
      }
    ],
    "memorize": ["Câu ngắn, dễ thuộc lòng (quy tắc, công thức, mẹo)."]
  },
  "questions": [
    {
      "id": "t1-q1",
      "q": "Số gồm 4 trăm, 0 chục và 7 đơn vị là:",
      "options": ["407", "470", "47", "4007"],
      "answer": 0,
      "hint": "Dấu hiệu nhận biết: đề cho số trăm, số chục, số đơn vị -> ghép lại thành số có ba chữ số.\nCách làm: viết lần lượt từ trái sang phải: hàng trăm 4, hàng chục 0, hàng đơn vị 7 -> 407.\nChú ý: hàng chục là 0 vẫn phải viết số 0, nếu bỏ đi sẽ thành 47 là sai."
    }
  ]
}
```

## Quy tắc bắt buộc

1. **Lý thuyết** (`theory`)
   - `vocab` (chỉ Tiếng Anh, không bắt buộc): `[["pencil", "bút chì"]]`, từ bấm vào để nghe. Vế đầu **chỉ viết tiếng Anh** vì máy đọc nguyên văn; không đưa tên riêng tiếng Việt vào.
   - `sections`: 3–6 mục, giải thích **chi tiết như thầy cô giảng**, có ví dụ có lời giải.
   - `memorize`: 4–8 ý **cần học thuộc** (quy tắc, công thức, cấu trúc câu, từ vựng chính).
2. **Câu hỏi** (`questions`)
   - **Ít nhất 30 câu mỗi bài** (tối thiểu bắt buộc 25). App lấy ngẫu nhiên 20 câu cho mỗi đề, 3 đề mỗi bài, nên ngân hàng phải lớn hơn 20 để các đề khác nhau.
   - Đúng **4 đáp án**, không trùng nhau. `answer` là vị trí đáp án đúng (0–3). **Rải đều vị trí đáp án đúng** (không để toàn 0).
   - App **xáo trộn thứ tự đáp án** khi hiển thị, nên **cấm** đáp án kiểu "Cả A và B", "Tất cả các đáp án trên", "Đáp án trên".
   - Đáp án sai phải **hợp lý** (lỗi sai thường gặp của học sinh), không vô lý.
   - **Độ dài cân nhau**: đáp án đúng không được dài hơn hẳn (cũng không ngắn hẳn) so với các lựa chọn sai, nếu không bé sẽ đoán được. Đưa phần giải thích vào lý thuyết hoặc gợi ý, đừng nhét vào đáp án. `node tools/validate.mjs` báo `DỄ ĐOÁN` khi đáp án đúng lệch quá nhiều.
   - Mức độ: khoảng 40% nhận biết, 40% thông hiểu, 20% vận dụng.
   - Câu hỏi **phủ hết** các ý kiến thức trọng tâm của bài, không lặp lại nội dung.
   - Kiểm tra lại **đáp án đúng 100%** (tự tính lại phép toán, kiểm tra ngữ pháp).
3. **Gợi ý** (`hint`) — dưới mỗi câu, để bé đọc là biết làm. Viết 2–4 dòng (`\n`):
   - `Dấu hiệu nhận biết: ...` (đề hỏi gì, nhìn vào đâu để biết dạng bài)
   - `Cách làm: ...` (các bước, có thể làm mẫu một phần)
   - `Chú ý: ...` hoặc `Mẹo: ...` (lỗi hay gặp), nếu cần.
   - Gợi ý **chỉ dẫn cách làm, TUYỆT ĐỐI KHÔNG nêu đáp án**: không viết kết quả cuối cùng, không chép nguyên văn đáp án đúng, không nói "chọn B". Dừng ở bước ngay trước kết quả để bé tự tính / tự chọn (vd: "lấy 5 trừ đi số kẹo mẹ đã cho, con tính xem còn mấy viên").
   - Có thể làm mẫu bằng **một ví dụ khác** với số/từ khác đề bài.
   - `node tools/validate.mjs` báo `LỘ ĐÁP ÁN` nếu gợi ý chứa nguyên văn đáp án đúng -> phải viết lại.
4. **Tiếng Anh**: câu hỏi và đáp án bằng tiếng Anh; phần `hint` và `theory` giải thích bằng **tiếng Việt**, kèm nghĩa tiếng Việt của từ/câu chính. Dạng câu: chọn từ đúng, chọn nghĩa, hoàn thành câu, chọn câu trả lời phù hợp, tìm từ khác loại, sắp xếp từ (đưa câu đã sắp xếp làm đáp án)...
5. **Tiếng Việt / Ngữ văn**: dạng câu: nhận biết từ loại (từ chỉ sự vật, hoạt động, đặc điểm...), kiểu câu, dấu câu, biện pháp tu từ (so sánh, nhân hoá...), chính tả (s/x, ch/tr, dấu hỏi/ngã...), từ đồng nghĩa/trái nghĩa, nghĩa của từ, đọc hiểu văn bản **trong sách** (nhân vật, sự việc, chi tiết, ý nghĩa, câu/từ trích từ bài đọc).
   Ngữ liệu lấy từ bài đọc và phần Luyện từ và câu / Thực hành tiếng Việt của bài đó; chỉ trích **câu, khổ thơ ngắn** (1–3 câu hoặc 2–4 dòng thơ), không chép lại cả bài đọc.
6. **Toán**: số cụ thể, tính toán chính xác, có bài toán có lời văn ngắn. Ở bài toán có lời văn, **dạng bài mới là điều quan trọng, số không cần lớn**: lớp 3 nên dùng số nhỏ (≤ 20 đồ vật) để vẽ được hình minh hoạ (xem `docs/FIGURES.md`). Ký hiệu: dùng `×` và `:` (chia) theo cách viết ở Việt Nam, số thập phân dùng dấu phẩy (`2,5`).
7. Văn bản thuần (không HTML, không markdown). Xuống dòng bằng `\n`.
8. `id` bài: `t1`, `t2`... theo đề cương. `id` câu: `<id bài>-q<số>`, duy nhất trong cả file.

## Ưu tiên nội dung sách giáo khoa

Câu hỏi, đáp án và lý thuyết **ưu tiên lấy từ SGK** của bộ sách đang theo (Kết nối tri thức với cuộc sống, bộ dùng chung toàn quốc từ năm học 2026–2027 theo Quyết định 3588/QĐ-BGDĐT; Tiếng Anh Global Success):
- Dùng đúng **văn bản, nhân vật, ví dụ, định nghĩa, thuật ngữ, số liệu và bài tập** trong bài học tương ứng của sách.
- Chỉ **tự viết** câu ví dụ khi sách không có ngữ liệu phù hợp cho ý kiến thức đó; khoảng **2/3 số câu** mỗi bài nên gắn với nội dung sách.
- Không có bản sách gốc thì đối chiếu qua trang giải SGK uy tín (loigiaihay.com, vietjack.com, hoc247.net...). Khi hai nguồn khác nhau, theo nguồn trích nguyên văn sách.
- Video trong `videos` phải đúng bộ sách và đúng bài (bộ sách khác thường đánh số bài khác).

## Quy trình cho mỗi bộ (lớp × môn)

1. Đọc phần tương ứng trong `docs/curriculum_hk1.md`.
2. Với **mỗi chủ đề**, ghi 1 file `data/_parts/<lop>_<mon>/t<N>.json` (một bài học/file). Viết từng file một, không gộp, để tránh file quá lớn.
3. Gộp và kiểm tra:
   `node tools/merge-parts.mjs data/_parts/<lop>_<mon> data/<lop>/<mon>_hk1.json "<Tên môn> lớp N – Học kỳ 1"`
4. Sửa đến khi lệnh báo `✓`. Không sửa các file ngoài phạm vi của mình.

## Câu học thuộc (`"recall": true`) — không hiện gợi ý

Câu mà đáp án chỉ có thể nhớ, không suy ra được (định nghĩa, tên gọi, mốc năm, con số cần thuộc, danh sách)
thì thêm `"recall": true` ngay sau `"answer"`. App ẩn ô gợi ý của câu đó; `hint` có thể giữ lại hoặc bỏ.
Câu phải suy nghĩ (tính toán, đổi đơn vị, tình huống, áp dụng quy tắc, phân loại ví dụ, "vì sao") thì KHÔNG đánh dấu.
Toán, Tiếng Việt / Ngữ văn, Tiếng Anh: giữ gợi ý cho mọi câu.

## Cách viết gợi ý (`hint`) — dẫn dắt để bé TỰ suy nghĩ ra đáp án

Gợi ý là "cô giáo ngồi cạnh": hỏi gợi mở, chỉ từng bước, **không bao giờ nói ra đáp án**.
Viết 3–5 dòng, theo khung:

1. `Đề hỏi gì?` — nhắc lại yêu cầu bằng lời đơn giản.
2. `Dấu hiệu nhận biết:` — từ khoá / chi tiết trong đề cho biết dạng bài.
3. `Cách nghĩ:` — các bước, đặt câu hỏi cho bé tự trả lời ("Mẹ cho đi thì số kẹo nhiều lên hay ít đi?"). Có thể **làm mẫu bằng ví dụ khác** (số khác, từ khác).
4. `Tự kiểm tra:` — cách bé thử lại / loại đáp án sai mà không chỉ ra đáp án đúng.

**Cấm:** viết kết quả cuối cùng, chép nguyên văn đáp án đúng, viết "chọn A/B/C/D", viết "đáp án là...".
**Cũng tránh (bé sẽ không phải nghĩ):**
- `Tự kiểm tra` liệt kê và loại **hết** các đáp án sai, chỉ còn lại đáp án đúng. Hãy đưa cách tự kiểm tra chung (thử lại, tính ngược, đọc lại câu đã chọn), loại tối đa **một** kiểu sai hiển nhiên.
- `Dấu hiệu nhận biết` chỉ vào một từ/đơn vị **chỉ có trong đáp án đúng** (vd "câu nêu lí do có chữ 'vì'" khi chỉ một lựa chọn có "vì"). Hãy chỉ vào **khái niệm** để bé phải hiểu, không dò chữ.
Tự kiểm tra bằng `node tools/merge-parts.mjs ...` hoặc `node tools/validate.mjs`: số dòng `LỘ ĐÁP ÁN` phải bằng 0.

**Ví dụ Toán** — "Mẹ có 5 viên kẹo, mẹ cho bé 2 viên. Hỏi mẹ còn mấy viên?" (đáp án 3)
- ❌ Sai: "Lấy 5 − 2 = 3. Mẹ còn 3 viên."
- ✅ Đúng:
  `Đề hỏi gì? Sau khi cho bé, trong tay mẹ còn lại bao nhiêu viên kẹo.`
  `Dấu hiệu nhận biết: chữ "cho" và "còn" -> số kẹo của mẹ bị bớt đi.`
  `Cách nghĩ: lúc đầu mẹ có mấy viên? Mẹ đã cho đi mấy viên? Bớt đi thì con làm phép cộng hay phép trừ?`
  `Tự kiểm tra: lấy số kẹo mẹ còn cộng với số kẹo đã cho, phải bằng đúng số kẹo lúc đầu.`

**Ví dụ Tiếng Anh** — "She ___ to school every day." (đáp án "goes")
- ❌ Sai: "Chủ ngữ She là ngôi thứ 3 số ít nên dùng goes."
- ✅ Đúng:
  `Đề hỏi gì? Chọn dạng đúng của động từ "go" trong câu.`
  `Dấu hiệu nhận biết: "every day" -> thì hiện tại đơn; chủ ngữ là "She".`
  `Cách nghĩ: với He / She / It ở hiện tại đơn, động từ phải thêm gì ở cuối? Động từ tận cùng bằng -o thì thêm -s hay -es? (Ví dụ: do -> does)`
  `Tự kiểm tra: loại các dạng có -ing hoặc dạng quá khứ vì câu nói về thói quen hằng ngày.`

**Tiếng Anh: thêm dòng `Từ vựng:` ở cuối mỗi gợi ý** — giải nghĩa 2–6 từ/cụm quan trọng trong ĐỀ BÀI (từ dấu hiệu, động từ, tính từ, trạng từ, danh từ chính), kèm loại từ:
  `Từ vựng: every day (adv) = mỗi ngày; school (n) = trường học; go (v) = đi.`
- Ký hiệu: (n) danh từ, (v) động từ, (adj) tính từ, (adv) trạng từ, (prep) giới từ, (pron) đại từ, (phr) cụm từ.
- **Không** dịch đáp án đúng, và với câu hỏi về nghĩa của từ thì **không** dịch các lựa chọn (sẽ lộ đáp án). Chỉ dịch từ trong đề và từ dấu hiệu.

**Ví dụ Tiếng Việt** — "Từ nào là từ chỉ hoạt động?" (đáp án "chạy")
- ❌ Sai: "'Chạy' là từ chỉ hoạt động."
- ✅ Đúng:
  `Đề hỏi gì? Tìm từ chỉ việc làm, hành động.`
  `Dấu hiệu nhận biết: từ chỉ hoạt động trả lời câu hỏi "làm gì?".`
  `Cách nghĩ: con thử ghép từng từ vào câu "Bạn nhỏ đang ... ". Từ nào ghép vào nghe hợp lý, cho thấy bạn nhỏ đang làm một việc?`
  `Tự kiểm tra: từ chỉ sự vật trả lời "cái gì/con gì?", từ chỉ đặc điểm trả lời "thế nào?" – loại các từ đó.`
