# Bé Học Giỏi – Hướng dẫn cho phụ huynh

Tài liệu này hướng dẫn đưa ứng dụng lên mạng, cài đặt gửi kết quả về email phụ huynh, và thêm hoặc sửa bài học. Không cần biết lập trình: làm theo từng bước là được.

## 1. Giới thiệu

**Bé Học Giỏi** là ứng dụng web chạy trên trình duyệt (điện thoại hoặc máy tính) để ôn bài và làm bài tập:

- **Lớp 1** (bé Khánh Minh): Tiếng Việt, Toán, Tự nhiên và Xã hội, Đạo đức, Tiếng Anh.
- **Lớp 3** (bé Tuấn Minh): Tiếng Việt, Toán, Tiếng Anh, Tin học, Công nghệ.
- **Lớp 4** (bé Tuấn Minh): Tiếng Việt, Toán, Tiếng Anh, Tin học, Khoa học, Lịch sử và Địa lí, Công nghệ.
- **Lớp 6** (bé Nhật Minh): Ngữ văn, Toán, Tiếng Anh, Tin học, Khoa học tự nhiên, Lịch sử và Địa lí, Giáo dục công dân, Công nghệ.
- **Lớp 7** (bé Nhật Minh): Ngữ văn, Toán, Tiếng Anh, Tin học, Khoa học tự nhiên, Lịch sử và Địa lí, Giáo dục công dân, Công nghệ.
- **Tập làm văn** (Ngữ văn 6, trong trang Ôn tập): các dạng đề hay ra thi, dàn ý 3 phần và bài văn mẫu.
  Dữ liệu ở `data/lop6/tiengviet_hk1_tlv.json`, khai báo bằng khoá `"writing"` của học kỳ trong `data/catalog.json`.
- **Dịch văn** (Tiếng Anh mọi lớp): mỗi lớp 30 bài đọc (15 bài mỗi học kỳ) dùng từ vựng của từng Unit, bản dịch ẩn, bấm nút mới hiện.
  Dữ liệu ở `data/lop<số>/anh_hk1_dich.json`, `data/lop<số>/anh_hk2_dich.json`, khai báo bằng khoá `"translation"` của học kỳ trong `data/catalog.json`.
- **Nghe tiếng Anh**: bấm 🔊 để nghe từ vựng (lý thuyết lớp 3, lớp 6) và bài đọc, từ vựng trong Dịch văn (mọi lớp), có nút nghe chậm. App dùng giọng đọc tiếng Anh có sẵn trong máy, không có file âm thanh.
  Danh sách từ nằm ở khoá `"vocab"` trong `theory` của từng bài: `[["pencil", "bút chì"], ...]`.
- **Toán đố** (Toán lớp 1, 3, 6, 7): mỗi bài học 4 bài toán kể thành tình huống, không nói thẳng dạng toán, có hình minh hoạ; gợi ý và lời giải ẩn, bấm nút mới hiện.
  Dữ liệu ở `data/lop<N>/toan_hk1_do.json`, `data/lop<N>/toan_hk2_do.json`, khai báo bằng khoá `"puzzles"` của học kỳ trong `data/catalog.json`.
- Mọi lớp đều có đủ **Học kỳ 1** và **Học kỳ 2**, soạn theo sách **Kết nối tri thức với cuộc sống** (Tiếng Anh: Global Success). Đề cương: `docs/curriculum_hk1.md` (lớp 3, 6), `docs/curriculum_lop1.md` (lớp 1), `docs/curriculum_lop4.md` (lớp 4), `docs/curriculum_lop7.md` (lớp 7).

Mỗi bài có hai phần:

- **Lý thuyết**: bài giảng chi tiết và phần "ý cần học thuộc".
- **Bài tập**: mỗi lần mở là **1 đề mới 20 câu ngẫu nhiên**, có gợi ý dưới mỗi câu. App nhớ câu nào đã ra đề và không ra lại cho tới khi bé làm hết kho câu hỏi của bài; hết kho thì tự reset sang vòng mới. Danh sách này lưu dạng JSON trong trình duyệt (mỗi máy nhớ riêng).

Cuối mỗi học kỳ có **Ôn tập**: mỗi lần mở là 1 đề 20 câu lấy đều từ mọi bài, cũng không lặp câu cho tới khi hết kho. Khi bé nộp bài, kết quả được gửi qua email cho phụ huynh. Cách tính điểm: 20 câu, mỗi câu đúng được 0,5 điểm (ví dụ 16/20 câu đúng là 8/10 điểm).

**Cấu trúc thư mục**

| Thư mục / file | Nội dung |
|---|---|
| `index.html`, `css/`, `js/`, `icons/`, `manifest.webmanifest`, `sw.js` | Giao diện và mã chạy ứng dụng |
| `data/catalog.json` | Danh sách lớp, môn, học kỳ, tên học sinh |
| `data/lop1/`, `data/lop3/`, `data/lop4/`, `data/lop6/`, `data/lop7/` | Nội dung bài học (mỗi file là một môn của một học kỳ) |
| `data/_parts/` | Bản nháp từng bài khi soạn; ứng dụng không dùng, không cần đưa lên mạng |
| `config.json` | Cài đặt gửi mail (kênh gửi, địa chỉ Apps Script, mã key) |
| `mail-script/Code.gs` | Mã Google Apps Script dùng để gửi mail |
| `config/mail.example.php` | Mẫu cấu hình gửi mail bằng PHP (tuỳ chọn) |
| `api/`, `router.php` | Máy chủ PHP (tuỳ chọn, chỉ khi tự chạy trên máy) |
| `tools/`, `docs/CONTENT_GUIDE.md`, `package.json` | Kiểm tra dữ liệu, gộp bài, hướng dẫn soạn bài |

## 2. Chạy thử trên máy

**Lưu ý:** không nhấp đúp mở `index.html`. Ứng dụng cần chạy qua máy chủ (địa chỉ bắt đầu bằng `http://`), không chạy được khi mở trực tiếp từ file.

**Cách A (khuyến nghị, cần PHP 8.1 trở lên):**

1. Tải PHP (bản Thread Safe, dạng zip) tại https://windows.php.net/download, giải nén vào `C:\php` và thêm `C:\php` vào biến môi trường PATH. Kiểm tra bằng cách mở cửa sổ lệnh và gõ `php -v`.
2. Mở thư mục `hoc_tap` trong File Explorer, bấm vào thanh địa chỉ, gõ `cmd` rồi Enter để mở cửa sổ lệnh đúng thư mục.
3. Gõ lệnh sau rồi Enter:
   `php -S localhost:8080 router.php`
4. Mở trình duyệt, vào địa chỉ `http://localhost:8080`.
5. Muốn dừng: quay lại cửa sổ lệnh và bấm `Ctrl + C`.

**Cách B (cần Node.js tải tại nodejs.org):**

1. Trong thư mục `hoc_tap`, gõ `npx serve .` rồi Enter.
2. Mở địa chỉ hiện ra (thường là `http://localhost:3000`).

Cách B không có bộ lọc bảo vệ như `router.php`, nên chỉ dùng trên máy của mình, không chia sẻ mạng.

## 3. Đưa lên GitHub Pages (cách chính, miễn phí)

**Bước 1: Đăng ký tài khoản**

1. Vào `github.com/signup`, nhập email, mật khẩu và tên đăng nhập (username).
2. Mở email GitHub gửi về và xác nhận.

**Bước 2: Tạo kho (repository) công khai**

1. Đăng nhập GitHub, bấm dấu **+** góc trên bên phải, chọn **New repository**.
2. Ô **Repository name**: đặt tên, ví dụ `be-hoc-gioi`.
3. Chọn **Public**. Gói miễn phí chỉ bật GitHub Pages cho kho công khai.
4. Không tick "Add a README", rồi bấm **Create repository**.

**Bước 3: Tải file lên**

Cách 1, trên web (dễ nhất):

1. Trong kho vừa tạo, bấm **uploading an existing file** (hoặc **Add file → Upload files**).
2. Mở thư mục `hoc_tap` trong File Explorer, chọn các mục cần đưa lên rồi kéo thả vào trang.
3. **Không đưa lên** các mục sau:

| Mục | Lý do |
|---|---|
| `config/mail.php` | Chứa mật khẩu Gmail. GitHub Pages không chặn được file này, ai biết đường dẫn đều đọc được |
| `.claude/` | Cài đặt công cụ trên máy, không cần thiết |
| `data/_parts/` | Bản nháp khi soạn bài, ứng dụng không dùng |
| `node_modules/` (nếu có) | Thư viện tải về trên máy, không cần thiết |

4. Có thể bỏ qua hẳn thư mục `config/` (chỉ cần `config.json` ở thư mục gốc).
5. Nếu trình duyệt không nhận hết một lần, tải thành nhiều lần.
6. Kéo xong, cuộn xuống, bấm **Commit changes**.

Cách 2, dùng Git (nếu đã cài Git):

1. Mở cửa sổ lệnh trong thư mục `hoc_tap`, gõ lần lượt:
   `git init`, `git branch -M main`, `git add .`, `git commit -m "Bé Học Giỏi"`,
   `git remote add origin https://github.com/<tên-đăng-nhập>/be-hoc-gioi.git`,
   `git push -u origin main`
2. Thư mục `.gitignore` đã loại trừ `config/mail.php`, `.claude/` và `data/_parts/`, nên lệnh `git add .` không đưa chúng lên.

**Bước 4: Bật GitHub Pages**

1. Trong kho, bấm tab **Settings**.
2. Ở menu bên trái, bấm **Pages**.
3. Mục **Build and deployment → Source**: chọn **Deploy from a branch**.
4. Mục **Branch**: chọn **main**, thư mục chọn **/ (root)**, bấm **Save**.
5. Chờ 1–3 phút rồi tải lại trang. Khi có dòng "Your site is live", địa chỉ app là:
   `https://<tên-đăng-nhập>.github.io/be-hoc-gioi/`

**Bước 5: Thêm vào màn hình chính điện thoại**

- **Android (Chrome):** mở địa chỉ app, bấm dấu **⋮** góc trên bên phải, chọn **Thêm vào màn hình chính** (hoặc **Cài đặt ứng dụng**).
- **iPhone (phải dùng Safari):** mở địa chỉ app, bấm nút **Chia sẻ** (hình hộp có mũi tên), kéo xuống chọn **Thêm vào Màn hình chính**.

**Cập nhật sau này:** mở file trên GitHub, bấm biểu tượng bút chì (Edit), sửa xong bấm **Commit changes**. Hoặc tải lại đúng file đó bằng **Add file → Upload files** (file cùng tên sẽ bị ghi đè). Sau vài phút, ứng dụng tự cập nhật.

## 4. Cài gửi kết quả qua email (Google Apps Script)

Dùng một tài khoản Gmail **để gửi** (ví dụ Gmail riêng của gia đình). Email **nhận** là địa chỉ đặt trong mục `TO` của script.

**Bước 1: Tạo dự án**

1. Mở `script.google.com` và đăng nhập bằng Gmail dùng để gửi.
2. Bấm **New project** (Dự án mới).
3. Mở file `mail-script/Code.gs` trên máy bằng Notepad. Chọn tất cả, sao chép.
4. Trong trình soạn của Apps Script, xoá nội dung cũ trong `Code.gs`, dán vào.

**Bước 2: Sửa phần CONFIG (đầu file)**

- `TO`: email của phụ huynh nhận kết quả, ví dụ `['ten@gmail.com']`. Nhiều email thì cách nhau bằng dấu phẩy.
- `SENDER_NAME`: tên hiển thị của người gửi, có thể giữ nguyên.
- `SHARED_KEY`: **bắt buộc đổi** sang một chuỗi riêng, khoảng 20 ký tự chữ và số, không có dấu cách. Ghi lại chuỗi này để điền vào `config.json` ở bước 6. Không dùng mật khẩu Gmail.
- Các mục khác để nguyên.
- Bấm **Save** (biểu tượng đĩa mềm hoặc Ctrl + S).

**Bước 3: Cấp quyền lần đầu**

1. Trên thanh công cụ, chọn hàm **testSend** trong ô danh sách hàm (cạnh nút Run).
2. Bấm **Run** (Chạy). Lần đầu sẽ hiện "Authorization required": bấm **Review permissions**, chọn tài khoản Gmail.
3. Sẽ hiện màn hình **"Google hasn't verified this app"** (Google chưa xác minh ứng dụng). **Đây là bình thường**, vì script do chính bạn viết. Bấm **Advanced** (Nâng cao), rồi **Go to … (unsafe)** (Đi tới … không an toàn), rồi **Allow** (Cho phép).
4. Xem phần **Execution log** ở dưới. Nếu có dòng `{"ok":true,...}` và email thử đã về hộp thư phụ huynh (kiểm tra cả thư mục Spam) là thành công. Nếu là `"ok":false`, xem bảng sự cố bên dưới.

**Bước 4: Triển khai thành web app**

1. Bấm **Deploy** (Triển khai), chọn **New deployment** (Triển khai mới).
2. Cạnh mục "Select type", bấm biểu tượng bánh răng, chọn **Web app**.
3. Mục **Execute as**: chọn **Me**. Mục **Who has access**: chọn **Anyone**.
4. Bấm **Deploy**, rồi **Done**.
5. Sao chép **Web app URL** (dạng `https://script.google.com/macros/s/.../exec`).
6. Kiểm tra: dán URL vào thanh địa chỉ trình duyệt. Thấy dòng "Script gửi mail đang hoạt động." là đúng.

**Bước 5: Lưu ý về bảo mật**

- `Anyone` là bắt buộc vì ứng dụng gọi script mà không đăng nhập Google.
- Email người nhận và `SHARED_KEY` chỉ nằm trong Apps Script, **không** nằm trên GitHub.
- `key` trong `config.json` là công khai. Nó chỉ chặn người lạ gửi bừa, không phải mật khẩu thật.

**Bước 6: Điền config.json**

Mở `config.json` (trên máy, hoặc trên GitHub bấm file rồi bấm bút chì), sửa thành:

```json
{
  "mail": {
    "provider": "apps-script",
    "endpoint": "DÁN_WEB_APP_URL_VÀO_ĐÂY",
    "key": "GIỐNG_SHARED_KEY_TRONG_CODE_GS"
  }
}
```

Giữ nguyên dấu ngoặc kép và dấu phẩy. Hiện tại `"provider": "none"` nghĩa là ứng dụng không gửi mail. Sau khi sửa, tải `config.json` lên GitHub như mục 3.

**Bước 7: Thử thật**

Vào app, làm một đề bất kỳ, nộp bài. Trong vài chục giây, email kết quả sẽ về hộp thư phụ huynh.

**Cập nhật script sau này**

1. Sửa `Code.gs` trên script.google.com, bấm **Save**.
2. Bấm **Deploy → Manage deployments** (Quản lý triển khai), bấm biểu tượng bút chì **Edit**.
3. Mục **Version**: chọn **New version**, bấm **Deploy**.

URL không đổi, không cần sửa `config.json`. Nếu quên bước 3, script vẫn chạy bản cũ.

**Giới hạn:** Gmail thường gửi khoảng 100 email mỗi ngày. Script tự giới hạn 20 email mỗi giờ và 60 email mỗi ngày. Mỗi lần nộp bài là một email. Tài khoản Google Workspace (của cơ quan, trường học) có hạn mức cao hơn.

**Xử lý sự cố**

| Hiện tượng | Nguyên nhân thường gặp | Cách sửa |
|---|---|---|
| Nộp bài xong không có email, không báo lỗi | `config.json` còn `"provider": "none"`, hoặc `endpoint` sai định dạng (ứng dụng im lặng bỏ qua) | Kiểm tra URL phải bắt đầu `https://script.google.com/macros/s/` và kết thúc `/exec`, không có khoảng trắng |
| Thông báo "Chưa đổi SHARED_KEY" | Chưa đổi `SHARED_KEY` trong `Code.gs` | Đổi chuỗi, Save, tạo New version |
| Thông báo "Sai key." | `key` trong `config.json` khác `SHARED_KEY` (phân biệt hoa thường) | Sửa cho giống hệt nhau, tải `config.json` lên |
| "Gửi quá nhiều email trong 1 giờ" | Vượt 20 email/giờ (thường do thử nhiều lần) | Chờ một lúc rồi thử lại |
| Email rơi vào thư mục Spam | Gmail chưa quen địa chỉ gửi | Mở email, bấm "Không phải thư rác" |
| Mở URL trên trình duyệt báo lỗi hoặc yêu cầu đăng nhập | Chưa chọn `Anyone` ở "Who has access" | Deploy lại, chọn `Anyone` |
| Sửa code nhưng email vẫn theo bản cũ | Chưa tạo New version | Làm theo mục "Cập nhật script" |
| App báo "không kết nối được máy chủ gửi mail" | Mất mạng, hoặc URL sai | Kiểm tra mạng và URL; xem **Executions** (Lịch sử thực thi) trong Apps Script để biết lỗi chi tiết |
| Script báo đã vượt hạn mức | Gmail hết lượt gửi trong ngày | Chờ sang ngày mới |

## 5. Thêm và sửa bài học

Nội dung nằm trong các file JSON ở thư mục `data/`. Quy định chi tiết có trong `docs/CONTENT_GUIDE.md`. Soạn bằng VS Code hoặc Notepad, **không** dùng Word.

Cấu trúc tóm tắt một file môn học:

```json
{
  "title": "Toán lớp 3 – Học kỳ 1",
  "lessons": [
    {
      "id": "t1",
      "title": "Tên bài",
      "theory": {
        "intro": "Giới thiệu 1–3 câu.",
        "sections": [ { "heading": "1. Tiêu đề", "content": "Giải thích.", "examples": ["Ví dụ có lời giải."] } ],
        "memorize": ["Ý cần học thuộc 1", "Ý 2", "Ý 3"]
      },
      "questions": [
        {
          "id": "t1-q1",
          "q": "12 + 7 = ?",
          "options": ["19", "18", "20", "17"],
          "answer": 0,
          "hint": "Dấu hiệu nhận biết: đề là phép cộng hai số.\nCách làm: lấy 12 cộng 10 được 22, rồi trừ 3 được 19.\nChú ý: đừng nhầm 18 với 19."
        }
      ]
    }
  ]
}
```

**Thêm câu hỏi vào bài có sẵn:** mở file, tìm đúng bài theo `"title"`, thêm một khối `{ ... }` vào cuối danh sách `questions`. Nhớ dấu phẩy giữa các câu, và `id` câu không được trùng.

**Thêm bài mới:** thêm một khối bài vào danh sách `lessons`, với `id` chưa dùng (ví dụ `t4`) và ít nhất 25 câu hỏi.

**Thêm học kỳ 2 cho một môn** (ví dụ Toán lớp 3):

1. Tạo file `data/lop3/toan_hk2.json` theo cấu trúc trên.
2. Mở `data/catalog.json`, tìm môn Toán của lớp 3 (`grades` → `subjects` → `"id": "toan"`).
3. Trong `"semesters"` của môn đó, thêm một mục sau mục hk1 (nhớ dấu phẩy):

```json
{
  "id": "hk2",
  "name": "Học kỳ 2",
  "file": "lop3/toan_hk2.json"
}
```

Môn nào chưa có mục hk2 sẽ hiện "Chưa có bài" và không bấm được.

**Thêm lớp mới:** thêm một khối vào `"grades"` trong `catalog.json`, gồm `id` (chữ thường, không dấu, không khoảng trắng, ví dụ `lop4`), `name`, `student` và `subjects`. Sau đó tạo các file bài học tương ứng trong `data/`.

**Quy tắc bắt buộc cho mỗi bài:**

- **Ít nhất 25 câu** (kiểm tra bắt buộc). Hướng dẫn soạn khuyến nghị 30 câu. Mỗi đề lấy 20 câu.
- **Đúng 4 đáp án**, không được trùng nhau.
- **`answer` là số từ 0 đến 3** (0 là A, 1 là B, 2 là C, 3 là D). Rải đều vị trí đáp án đúng, đừng để toàn số 0.
- **Cấm** các đáp án kiểu "Cả A và B", "Tất cả đáp án trên", vì app xáo trộn thứ tự đáp án.
- **`hint` ít nhất 40 ký tự**, 2–4 dòng, gợi ý cách làm chứ không chỉ đưa đáp án.
- **Ít nhất 3 ý** trong `memorize`.
- `id` bài và `id` câu chỉ dùng chữ thường, số, gạch dưới hoặc gạch ngang. `id` câu không trùng trong cả file.
- JSON không được có dấu phẩy thừa ở cuối danh sách. Các khóa và giá trị chữ phải nằm trong dấu ngoặc kép.

**Soạn nhiều bài:** có thể viết từng bài thành `data/_parts/lop3_toan/t1.json`, `t2.json`, … rồi gộp lại:

```
node tools/merge-parts.mjs data/_parts/lop3_toan data/lop3/toan_hk2.json "Toán lớp 3 – Học kỳ 2"
```

Sau mỗi lần sửa, chạy kiểm tra ở mục 7.

### Hình minh hoạ cho câu hỏi

Câu hỏi (hoặc mục lý thuyết) có thể có thêm trường `"figure"` để app tự vẽ hình minh hoạ bằng emoji/SVG, không cần file ảnh. Ví dụ bài "Mẹ có 5 viên kẹo, mẹ cho bé 2 viên. Hỏi mẹ còn mấy viên?":

```json
"figure": {
  "type": "story",
  "scenes": [
    { "who": "👩", "items": [{ "icon": "🍬", "count": 5 }], "caption": "Mẹ có 5 viên kẹo" },
    { "who": "👩", "to": "👧", "items": [{ "icon": "🍬", "count": 2 }], "caption": "Mẹ cho bé 2 viên" },
    { "who": "👩", "items": [{ "icon": "🍬", "count": "?" }], "caption": "Mẹ còn mấy viên?" }
  ]
}
```

Các loại khác: chia nhóm (`groups`), sơ đồ đoạn thẳng (`bar`), hình học (`shape`), đồng hồ (`clock`), phân số (`fraction`), tia số (`numberline`). Chi tiết và ví dụ trong `docs/FIGURES.md`. Đại lượng cần tìm luôn ghi `"?"` để hình không lộ đáp án.

### Video YouTube cho bài học

Trong file bài học, thêm khoá `videos` (không bắt buộc) vào bài:

```json
"videos": [
  { "id": "jCmC90pZ1Rw", "title": "Tên video", "channel": "Tên kênh", "note": "Ghi chú (tuỳ chọn)" }
]
```

- `id` là 11 ký tự sau `watch?v=` trong link YouTube.
- Video hiện trong tab Lý thuyết, chỉ tải khi bé bấm **▶ Xem** (phát bằng youtube-nocookie).
- Nên mở thử trước: phim dựng bằng AI có thể sai chi tiết, hãy ghi rõ trong `note`.
- Gắn hàng loạt từ file ứng viên: `node tools/attach-videos.mjs data/_parts/<môn> data/_videos/candidates.json <khoá môn> "t1=0,t2=1+2"` rồi chạy lại `merge-parts`.

## 6. Đổi tên học sinh

Mở `data/catalog.json`, tìm dòng `"student"`:

- Lớp 1: `"student": "Khánh Minh"`
- Lớp 3: `"student": "Tuấn Minh"`
- Lớp 4: `"student": "Tuấn Minh"`
- Lớp 6: `"student": "Nhật Minh"`
- Lớp 7: `"student": "Nhật Minh"`

Sửa thành tên mới, rồi bấm Save. Tên này hiện trên màn hình và trong tiêu đề email. Có thể sửa `"name"` để đổi tên lớp hiển thị.

Chỉ sửa phần chữ hiển thị. **Không đổi** các mục `"id"` (như `lop3`, `toan`), vì đường dẫn trên trình duyệt phụ thuộc vào chúng. Sau khi đổi, tải `catalog.json` lên GitHub, rồi mở app và tải lại trang.

## 7. Kiểm thử

Các lệnh dưới đây cần Node.js. Chạy trong thư mục `hoc_tap`:

| Lệnh | Tác dụng |
|---|---|
| `node tools/validate.mjs` | Kiểm tra toàn bộ bài học trong `catalog.json` |
| `node tools/validate.mjs data/lop3/toan_hk2.json` | Kiểm tra một file |
| `npm test` | Chạy bộ kiểm thử tự động trong `tools/test/` |
| `npm run validate` | Giống lệnh `validate` ở trên |

Ý nghĩa kết quả của `validate`:

- **✓**: file đạt yêu cầu.
- **✗**: có lỗi, đọc dòng đi kèm để sửa. Phải sửa xong mới dùng được.
- **!**: cảnh báo, không chặn việc dùng. Ví dụ: câu hỏi bị trùng nội dung.

Tại thời điểm viết tài liệu, các file hiện có đều đạt ✓. Riêng Tiếng Anh lớp 3 có 1 cảnh báo câu trùng nội dung.

Sau khi kiểm tra xong, chạy app theo mục 2 và thử làm một đề để xem bài hiển thị đúng.

## 8. (Tùy chọn) Tự chạy máy chủ PHP để gửi mail bằng Gmail

Cách này dùng khi muốn gửi mail từ máy của mình thay vì Google Apps Script. Lưu ý: GitHub Pages **không chạy được PHP**, nên cách này chỉ hoạt động khi app được mở từ máy chạy PHP (ví dụ `http://localhost:8080` hoặc `http://<IP máy>:8080` trong cùng Wi-Fi), và máy đó phải đang bật.

1. Bật **Xác minh 2 bước** cho Gmail tại `myaccount.google.com/security`.
2. Tạo **Mật khẩu ứng dụng** tại `myaccount.google.com/apppasswords`. Google sẽ cấp mã 16 ký tự. **Không** dùng mật khẩu Gmail thường.
3. Trong thư mục `config/`, copy `mail.example.php` thành `mail.php`.
4. Sửa `mail.php`:
   - `enabled` = `true`.
   - `username`: Gmail dùng để gửi.
   - `to`: email phụ huynh nhận.
   - `app_password`: dán mã 16 ký tự, hoặc để trống và đặt biến môi trường `GMAIL_APP_PASSWORD` (ưu tiên hơn, an toàn hơn).
   - `shared_key`: để trống, hoặc đặt một chuỗi và ghi đúng chuỗi đó vào `key` trong `config.json`.
5. Sửa `config.json`: `"provider": "php"`.
6. Chạy máy chủ trong thư mục `hoc_tap`:
   `php -S 0.0.0.0:8080 router.php`
7. Trên máy: mở `http://localhost:8080`. Trên điện thoại cùng Wi-Fi: mở `http://<IP máy>:8080` (xem IP bằng lệnh `ipconfig`). Nếu Windows hỏi quyền tường lửa, chọn cho phép.

**Lưu ý:** PHP cần bật extension `openssl` (trong `php.ini`) để gửi qua Gmail. **Không** đưa `config/mail.php` lên GitHub.
