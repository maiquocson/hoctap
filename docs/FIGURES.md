# Hình minh hoạ (`figure`) cho câu hỏi và lý thuyết

Thêm trường `"figure"` vào **câu hỏi** (cạnh `q`) hoặc vào **mục lý thuyết** (cạnh `content`). App tự vẽ bằng emoji + SVG, không cần file ảnh.

**Quy tắc vàng:** hình **không được lộ đáp án**. Đại lượng cần tìm luôn để `"?"`.
**Phong cách theo lớp:**
- **Lớp 3** (và nhỏ hơn): vẽ **hình người, đồ vật đầy đủ** như sách tranh, dùng `story` và `groups`; **không dùng `bar`** (sơ đồ đoạn thẳng).
- **Chỉ bài toán có lời văn** (và câu hình học, đồng hồ, phân số, tia số) mới cần hình. **Phép tính thông thường, đọc/viết/so sánh số, số lớn: không cần hình.**
- **Lớp 6** (và lớn hơn): ưu tiên **sơ đồ**: `bar`, `numberline`, `shape`, `fraction`; chỉ thỉnh thoảng dùng `story`/`groups`.

Chỉ thêm hình khi hình giúp bé **hiểu đề nhanh hơn** (bài toán có lời văn, nhóm đồ vật, hình học, đồng hồ, phân số, tia số). Câu tính thuần tuý như `45 × 3 = ?` thì không cần hình.

## 1. `story` — câu chuyện nhiều cảnh (1–5 cảnh)

"Mẹ có 5 viên kẹo, mẹ cho bé 2 viên. Hỏi mẹ còn mấy viên?"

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
- `who`: người/vật (emoji). `to`: người nhận (vẽ mũi tên who ➜ to). `items`: đồ vật, `count` là số (0–100) hoặc `"?"`. Trên 30 cái tự vẽ thành `🍬 × 45`.
- Emoji gợi ý: người 👩 👨 👧 👦 👵 👴 🧑‍🏫; đồ vật 🍬 🍎 🍊 🍌 🥚 🌸 ⭐ ✏️ 📘 📕 🎈 ⚽ 🐔 🐟 🐶 🐱 🚗 🚌 🪙 💵 🍪 🧁 🥛 🧃 🌳 🐄 🦆; hộp/đĩa 📦 🍽️ 🧺.

## 2. `groups` — chia nhóm đều (phép nhân / chia)

"Có 4 đĩa, mỗi đĩa 3 quả táo. Hỏi có tất cả bao nhiêu quả?"
```json
"figure": { "type": "groups", "count": 4, "each": 3, "icon": "🍎", "caption": "4 đĩa, mỗi đĩa 3 quả" }
```
Chia: "12 quả chia đều 4 đĩa, mỗi đĩa mấy quả?" → `"count": 4, "each": "?"`.

## 3. `bar` — sơ đồ đoạn thẳng (nhiều hơn / ít hơn / gấp / tổng – hiệu)

"Lan có 12 quyển vở, Hoa có nhiều hơn Lan 5 quyển. Hỏi Hoa có bao nhiêu quyển?"
```json
"figure": {
  "type": "bar",
  "rows": [
    { "label": "Lan", "segments": [{ "size": 12, "text": "12 quyển" }] },
    { "label": "Hoa", "segments": [{ "size": 12 }, { "size": 5, "text": "5 quyển" }], "total": "? quyển" }
  ]
}
```
- `size` là độ dài tương đối (số > 0), `text` ghi phía trên đoạn, `total` ghi ở cuối hàng, `"dashed": true` cho đoạn nét đứt.
- Gấp lên: hàng 2 có 3 đoạn bằng nhau `[{size:4},{size:4},{size:4}]`.

## 4. `shape` — hình học

```json
"figure": { "type": "shape", "shape": "rect", "labels": ["7 cm", "4 cm"], "caption": "Hình chữ nhật ABCD" }
```
| shape | thứ tự `labels` |
|---|---|
| `rect` | cạnh dưới (dài), cạnh phải (rộng), cạnh trên, cạnh trái |
| `square` | dưới, phải, trên, trái |
| `triangle` | đáy, cạnh phải, cạnh trái |
| `rhombus`, `parallelogram`, `trapezoid` | trên–phải, phải, trên, trái (thử và xem) |
| `hexagon` | 6 cạnh theo chiều kim đồng hồ |
| `circle` | `labels[0]` = bán kính (vẽ kèm đoạn bán kính) |

Cạnh cần tìm ghi `"?"`.

## 5. `clock` — đồng hồ
```json
"figure": { "type": "clock", "hour": 3, "minute": 15 }
```

## 6. `fraction` — phân số (tô màu phần được lấy)
```json
"figure": { "type": "fraction", "parts": 4, "shaded": 1, "style": "circle" }
```
`style`: `"circle"` (bánh tròn) hoặc `"bar"` (thanh chia ô).

## 7. `numberline` — tia số / trục số
```json
"figure": { "type": "numberline", "from": -3, "to": 5, "step": 1, "marks": [{ "at": -2, "text": "A" }, { "at": 3, "text": "?" }] }
```
Tối đa 40 khoảng (41 vạch). `"labels": false` để ẩn số dưới các vạch (khi đề hỏi chính số đó).

## 8. `scene` — tranh vẽ tự do
Dùng khi bảy loại trên không diễn tả được câu chuyện. Khung vẽ `w` × `h` (nên để `w: 360`), `items` vẽ lần lượt từ dưới lên trên.
```json
"figure": { "type": "scene", "w": 360, "h": 80, "items": [
  { "k": "rect", "x": 20, "y": 20, "w": 100, "h": 40, "c": "water" },
  { "k": "text", "x": 70, "y": 40, "t": "🐟", "z": 24 }
] }
```
| `k` | trường |
|---|---|
| `rect` | `x, y, w, h`, `r` bo góc |
| `circle` | `x, y, r`, `o` độ mờ |
| `poly` | `p`: danh sách điểm `[x, y]` |
| `line` | `x1, y1, x2, y2`, `start`/`end` có mũi tên, `dash` nét đứt |
| `pie` | `x, y, r, parts, shaded` |
| `text` | `x, y, t` (chữ hoặc emoji), `z` cỡ chữ, `a` căn lề, `rot` góc quay |

`c` là màu tô, `s` là màu viền; tên màu xem `COLORS` trong `js/views/scene.js`.

Bài toán đố có hai hình: `figure` ngay dưới đề (không lộ đáp án) và `solutionFigure` nằm trong lời giải.

Kiểm tra sau khi thêm: `node tools/validate.mjs`.
