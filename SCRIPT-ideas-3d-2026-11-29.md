# 3 ý tưởng cho kiểu 2,5D (đồ vật và bối cảnh 3D trong three.js, người que vẫn 2D) · 2026-11-29

Học từ video đối thủ "Stop Asking 'What If I Fail?'" (phân tích trong bộ nhớ, khung hình ở `out/_ref/new1129/`):
- Cái làm hình của họ "cuốn" là đồ vật 3D có khối và có sáng (tảng đá đa giác, khối vực, dốc chéo) cộng với máy quay di chuyển trong không gian. Người que vẫn phẳng.
- Vì vậy mỗi ý dưới đây được chọn sao cho **cú lật nằm ở chỗ chỉ 3D mới làm được**:
  - máy quay vòng quanh để thấy mặt bị khuất;
  - máy quay bay lên để thấy quy mô;
  - ánh sáng thật lan ra trong không gian.

Đã kiểm tra trùng với danh sách đồ vật kênh mình đã dùng và ý đối thủ đã dùng. Chỗ gần trùng được ghi ở từng ý.

---

## Ý 1 (đề xuất) · BÁNH ĐÁ ĐÀ: "The first push is the hardest."

**Câu chuyện:** Ba người, mỗi người một bánh đá khổng lồ, tất cả nối dây điện xuống một thị trấn tối om dưới thung lũng. Bánh nặng tới mức vòng đầu tiên gần như không nhúc nhích.
- Người thứ nhất bỏ sau vòng 1.
- Người thứ hai bỏ ở vòng 10. Vừa buông tay thì bánh của anh ta tự lăn thêm một vòng rồi mới dừng: anh ta bỏ đúng lúc nó bắt đầu giúp mình.
- YOU đẩy tiếp. Tới vòng 50 gần như chỉ cần đi bộ theo bánh.
- Đúng lúc nhạc drop, YOU buông tay, bánh tự quay, cả thị trấn sáng đèn lan dần từng con phố.

**Vì sao là vật lý thật:** đây là quán tính của bánh đà (người Mỹ quen với khái niệm "flywheel effect"). Cần nhiều sức nhất để khởi động, càng quay càng nhẹ, quay đủ nhanh thì tự quay.

**Đúng ý nào:** câu "cứ đi rồi sẽ đến, sẽ có kết quả" của bạn, cộng với lời giải thích vì sao người ta bỏ cuộc: lúc đầu là lúc khó nhất mà chưa thấy gì.

**Trùng cần biết:**
- Hình "đẩy vật nặng" đã có ở tập "Hard work pushes" (đẩy đá) và ở đối thủ (đẩy tảng đá lên dốc).
- Khác ở cơ chế: vật càng đẩy càng nhẹ đi và tự chạy, kết quả là ánh sáng lan ra cả thị trấn, không phải lên tới đỉnh.

### Bảng cảnh (28 s, drop FUNK UNIVERSO 20,28 s)

| Giây | Hình | Máy quay 3D | Cú lật | Chữ trên hình |
|---|---|---|---|---|
| 0-4 | **Khung 0:** góc cực thấp sát đất, một bánh đá cao gấp 8 lần người, mặt đá đa giác bắt sáng trăng. YOU dồn hết sức đẩy vào vành bánh, chân trượt trên sỏi, bánh không nhúc nhích. | Bắt đầu sát chân YOU, ngửa lên nhìn bánh. Đến giây 2 lùi xa và bay lên: ba bánh đứng thành hàng trên sườn núi, dây điện nối xuống thị trấn tối dưới thung lũng. | Quy mô: người tí hon, bánh khổng lồ, cả thị trấn đang chờ. | Trên cùng: **THE FIRST PUSH IS THE HARDEST.** · nhãn **YOU** · mỗi bánh một bộ đếm **TURN 0** |
| 4-9 | Cả ba người gồng hết sức. Bánh nhích dần, "cạch", được **TURN 1**. Dưới thị trấn đúng một bóng đèn lóe lên rồi tắt. Người 1 buông tay, ngồi phịch xuống. | Máy quay trượt ngang dọc theo hàng ba bánh (dolly). | Một vòng chỉ đổi được một tia sáng. | Người 1: **"One turn? That's it?"** · TURN 1 |
| 9-15 | **TURN 10.** Người 2 đẫm mồ hôi, nhìn xuống thị trấn vẫn tối, buông tay: **"Still dark."** Vừa quay lưng đi thì bánh của anh ta **tự lăn thêm một vòng** rồi mới dừng hẳn. Anh ta không thấy. | Máy quay vòng nửa vòng quanh bánh của người 2, để thấy cả bánh vẫn quay sau lưng anh ta. | Anh ta bỏ đúng lúc bánh bắt đầu tự giúp mình. | **"Still dark."** · bộ đếm của anh ta tự nhảy **10 → 11** |
| 15-20,28 | **TURN 25 → 49.** YOU đi bộ theo bánh, chỉ còn đặt tay đẩy nhẹ. Bánh quay nhanh dần, có tia lửa ở trục. Dưới thị trấn đèn sáng từng nhà một. | Máy quay bám sát tay YOU trên vành bánh đang quay. Nhịp đẩy khớp phách nhạc. | Từ đẩy không nổi thành gần như không cần đẩy. | **TURN 49** |
| **20,28 (drop)** | YOU buông tay, bước lùi lại. Bánh **tự quay** vù vù, vệt mờ, tia lửa. | Máy quay bay vọt lên cao, nhìn toàn thung lũng: đèn lan khắp thị trấn từng con phố, như domino ánh sáng. | Bùng nổ, đúng drop. | **TURN 50.** (vàng) |
| 23-28 | Hai người bỏ cuộc ngồi cạnh hai bánh đứng im trong bóng tối, nhìn xuống thị trấn sáng rực. Người 2 nhìn bánh của mình, thấy bộ đếm dừng ở 11. YOU đi về phía một bánh mới to hơn ở xa, đặt tay lên vành. | Máy quay hạ dần về phía hai người ngồi trong tối, rồi kéo theo YOU tới bánh mới (khớp khung 0, vòng lặp). | Cái giá của việc bỏ cuộc, rồi YOU bắt đầu lại từ vòng 1. | **IT GETS EASIER.** / **KEEP PUSHING.** |

Chữ phải đọc khoảng 22 từ.

**Đóng gói:**
- Tiêu đề: *The first push is the hardest.*
- A/B: *Push + Time = Momentum* · *He quit at turn 10.*
- Thumbnail: trên là YOU tí hon dưới bánh khổng lồ, chữ "TURN 1"; dưới là thị trấn sáng rực, chữ "TURN 50".

**Phần 3D cần dựng:**
- bánh đá đa giác có trục và khung gỗ;
- sườn núi và thung lũng;
- thị trấn với cửa sổ tự phát sáng;
- dây điện;
- tia lửa ở trục;
- vệt mờ khi bánh quay;
- ánh trăng và đèn đường.

---

## Ý 2 · DÂY THĂNG BẰNG: "Where you look is where you go."

**Câu chuyện:** Hai người đi dây giữa hai tòa nhà chọc trời ban đêm.
- **LOOKS DOWN** nhìn xuống: máy quay dùng cú "vertigo" (vừa lùi máy vừa phóng to), con phố tụt sâu thăm thẳm. Anh ta đông cứng, lắc lư, bò ngược về.
- **YOU** nhìn thẳng vào một ô cửa sáng ở tòa nhà bên kia. Gió giật hai lần, dây võng, YOU vẫn bước. Đúng drop, YOU đặt chân lên mái tòa bên kia, cả thành phố sáng đèn bên dưới.

**Vì sao thật:** người đi dây và người lái mô tô đều được dạy nhìn vào điểm đến, vì nhìn đâu thì người sẽ đi về hướng đó.

**3D làm được gì:** cú vertigo, máy quay vòng quanh người trên dây giữa không trung, chiều sâu con phố.

**Trùng cần biết:** chủ đề sợ hãi và tập trung đối thủ đã dùng (vượt rào trước đám đông, mindframe "Fear vs Focus"), nhưng hình dây thăng bằng thì chưa ai dùng.

---

## Ý 3 · NGỌN HẢI ĐĂNG: "Keep the light on."

**Câu chuyện:** Ba hải đăng trên ba mỏm đá. Đêm nào YOU cũng leo 200 bậc lên thắp đèn (bộ đếm NIGHT 1 → 400). Hai hải đăng kia tắt dần vì "Không có con thuyền nào tới." Đêm 400 có bão, một con thuyền lạc trong sương nhìn thấy đúng một luồng sáng. Đúng drop, con thuyền vào bờ an toàn, rồi cả đoàn thuyền nối đuôi theo luồng sáng.

**Đúng ý nào:** làm đều khi chưa ai thấy. Đây là chủ đề "Work hard in silence" đã đạt 99K view trên kênh.

**3D làm được gì:** luồng đèn xoay thật quét qua sương và mưa, máy quay bay quanh tháp đèn, con thuyền hiện ra từ trong sương.

**Trùng cần biết:** kênh mình chưa dùng hải đăng (chỉ có "con đường đuốc", "đèn pin").

---

## Cách dựng (cho cả 3 ý)
- **Lớp 3D (three.js, `@remotion/three`, đã cài sẵn):**
  - bối cảnh, đồ vật đa giác bắt sáng, ánh sáng thật, sương;
  - máy quay đi theo đường cong trong không gian.
- **Lớp 2D (bộ người que SVG hiện có):** vị trí người được chiếu từ tọa độ 3D ra màn hình, nên người que luôn đứng đúng chỗ trên đồ vật khi máy quay di chuyển. Nhãn trên đầu vẽ ở lớp 2D.
- **Thứ tự làm:**
  1. Dựng 1 cảnh thử (khung 0 của ý được chọn), xuất ảnh tĩnh nửa độ phân giải để bạn duyệt kiểu hình.
  2. Dựng cả phim.
  
  Ước tính 1–2 ngày cho bộ dựng 2,5D lần đầu; các tập sau dùng lại được.
- **Lưu ý kỹ thuật** (đã ghi trong CLAUDE.md): giữ nguyên `three@0.186.1`, render với `--gl=angle`, nếu không ảnh sẽ ra một màu trơn.
