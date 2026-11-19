# "Don't count the days. Make the days count."  Kịch bản v1 (2026-11-14)

Phim không lời: chữ trên màn hình + nhạc FUNK UNIVERSO (người dùng tự thêm). 7 cảnh nhỏ độc lập, 1008 frame = **33,6 s** @ 30 fps.
Viết theo công thức bùng của đối thủ (memory `competitor-breakout-formula`), skill `script-expert` + `shorts-craft`, tự review bằng `review-kich-ban` (mục 5).

---

## 1. Lõi và lý do chọn từng cảnh

**Lõi một câu:** ngày nào cũng trôi như nhau; người chỉ đếm ngày thì hết đời trong lúc đếm, người dùng từng ngày thì ra khỏi chỗ mình đang kẹt.
**Câu hỏi cả phim:** người đàn ông đếm ngày trên tường cảnh 1 rồi sẽ thế nào? Cảnh 7 trả lời (một người khác đếm suốt 50 năm), rồi phim vòng lại cảnh 1.

| # | Câu (2 vế) | Vì sao chọn |
|---|---|---|
| 1 | Don't count the days. / Make the days count. | Câu tiêu đề. Vạch đếm ngày trên tường phòng giam là hình "đếm ngày" ai cũng nhận ra trong 1 giây. Cú lật: **vẫn cái thìa đó**, thôi khắc vạch, quay sang cạy vữa quanh một viên đá → ánh nắng vàng tràn vào. Không cần phép màu nào. |
| 2 | The bad news is time flies. / The good news is you're the pilot. | Câu nổi tiếng có chơi chữ ("flies"). Ghế phi công **trống**, máy bay tự chúi xuống, đồng hồ độ cao đỏ tụt. Vế 2: YOU trèo lên ghế trước, kéo cần lái, máy bay ngóc lên. Hình mới, có căng thẳng thật. |
| 3 | Excellence is not an act, / but a habit. | DAY 1 vướng dây nhảy ngã hai lần; DAY 100 dây quay thành vệt mờ. Thất bại trước, giỏi sau, đúng nhịp drop của nhạc. |
| 4 | Discipline is choosing between what you want now / and what you want most. | Thí nghiệm "chiếc kẹo dẻo" Stanford, người Mỹ ai cũng biết. Hai đứa trẻ có nhãn NOW / MOST: bên trông khổ sở hơn lại thắng (2 bánh). |
| 5 | If not now, / when? | Câu 4 chữ, cực ngắn. Người lướt sóng để 4 con sóng trôi qua (bộ đếm), vế 2 "when?" đúng lúc anh quay ván, chèo, đứng lên con sóng lớn nhất. |
| 6 | Make hay / while the sun shines. | Thành ngữ Mỹ quen thuộc, vật lý thật (cỏ khô dính mưa trước khi đóng kiện là hỏng). Hai làn: NAPS ngủ trên đống cỏ / BALES đóng kiện; mây giông kéo tới đúng vế 2. Cỏ khô có sẵn màu vàng nên vàng ở đây vừa đúng vật thật vừa mang nghĩa thành quả. |
| 7 | How we spend our days / is how we spend our lives. | Cảnh "đòn chốt" và **vòng lặp**: cận một người khắc vạch (DAY 9,125), kéo máy ra thấy cả bức tường kín vạch, người đã còng lưng, chống gậy, DAY 18,250. Ông khắc thêm một vạch → cắt thẳng về khung 0 của cảnh 1 (người trẻ, DAY 16). |

Thiết bị so sánh mỗi cảnh một kiểu: cùng dụng cụ đổi cách dùng (1), ghế trống / cầm lái (2), bộ đếm nhảy ngày (3), hai nhân vật có nhãn, bên trông thua lại thắng (4), lặp lại + đếm rồi bứt (5), hai làn + thời tiết lật (6), kéo máy lộ sự thật (7). Chỉ 2 cảnh hai làn (4, 6).

---

## 2. Bảng cảnh

Nhịp: 94.685 BPM → 1 phách = 19,0104 frame. Mọi mốc là `round(k × 19,0104)`. Vế 2 luôn hiện **đúng phách thứ 4 của cảnh** (2,53 s sau khung đầu cảnh). Chuyển cảnh trên phách, không dip đen.

| # | Frame (đầu–cuối) | Vế 1 (hiện ở khung đầu cảnh) | Vế 2 (frame) | Khung 0 của cảnh | Hành động + khoảnh khắc lật chính xác | Bộ đếm / nhãn | Máy quay | Màu / SFX |
|---|---|---|---|---|---|---|---|---|
| 1 | 0–151 (5,07 s) | Don't count the days. | Make the days count. (f76) | Tường phòng giam bằng đá khối, cửa sổ song sắt nhỏ trên cao. Người ngồi quỳ sát tường, tay cầm thìa đang **giữa nét khắc** vạch thứ 16 (đã có 3 nhóm 5 vạch) | f19/38/57: mỗi phách một vạch, bộ đếm +1. f70: tay giơ lên định gạch chéo nhóm 4 thì **dừng**. **f76**: nhìn cái thìa, xoay người sang viên đá ngay cạnh vai, cắm thìa vào khe vữa. f95/114/133: mỗi phách một nhát cạy, bụi vữa phụt ra, khe vữa sẫm và sâu dần, bộ đếm nhảy. **f133**: dồn vai đẩy, viên đá trượt ra ngoài rơi xuống, cột nắng vàng tràn vào chiếu lên người và các vạch; f140–151 anh quỳ trong nắng, một tay vươn ra lỗ | **DAY 16 → 19** (theo vạch), sau lật **120 → 260 → 365** | Đứng yên (sân khấu); 1 cú rung nhẹ (impact kick) ở f133 | Trắng đen; vàng chỉ cho cột nắng qua lỗ. SFX ①: tiếng thìa cào đá f0. SFX ②: tiếng đá rơi "thịch" f133 |
| 2 | 152–303 (5,07 s) | The bad news is time flies. | The good news is you're the pilot. (f228) | Máy bay nhỏ 2 ghế ngồi trước sau, mái kính dài, nhìn ngang, bay sang phải giữa mây. **Ghế trước trống**, cần lái tự lắc. Người nhãn **YOU** ngồi ghế sau, hai tay bám khung kính | f171/190/209: mỗi phách mũi máy bay chúi thêm một chút, mây trôi lên (đang tụt), độ cao đỏ giảm. **f228**: YOU bật đai, bước qua lưng ghế trước (đường cong người, chân to đặt xuống sàn). f247: ngồi xuống, **hai tay nắm cần lái**. f266: kéo cần về phía ngực, mũi máy bay ngóc lên 12°, mặt đất rơi xuống dưới khung, mặt trời vàng hiện góc trên phải. f266–303: bay lên | **ALT 3,000 ft → 2,100 ft** đỏ (tụt mỗi phách); từ f266 đổi vàng, tăng lên **3,500 ft**. Nhãn YOU đi theo người | Theo máy bay (máy bay giữ giữa khung, nền trôi); từ f266 nghiêng máy lên theo cú bay lên | Trắng đen; đỏ = độ cao tụt; vàng = mặt trời + độ cao tăng. Không SFX |
| 3 | 304–436 (4,43 s) | Excellence is not an act, | but a habit. (f380) | Người đang **bật lên giữa vòng dây**, dây vòng qua đầu, sàn phòng tập trống | f323: dây vướng mũi chân, người chúi về trước, khuỵu một gối, dây quấn cổ chân. f342: gỡ dây, đứng dậy, quay lại. f361: nhảy được 1 cái thì vấp lần nữa, ngồi bệt. **f380**: bộ đếm ngày cuộn 1 → 100 trong 10 frame (hòa tan nhanh 6 frame, người đứng thẳng, vai xuống thấp, gối nhún nhẹ), dây quay nhanh thành **vệt mờ hình bầu dục** có vạch tốc độ, chân chỉ rời đất vài cm. f418: một cú bắt chéo tay (crossover) | **DAY 1** + **JUMPS 2** (đỏ khi vấp), **JUMPS 1** (đỏ). Sau lật: **DAY 100**, JUMPS cuộn **0 → 300** vàng | Đứng yên; cú nhảy ngày là "mánh" duy nhất | Trắng đen; đỏ = vấp; vàng = số đếm + viền vệt dây. Không SFX (drop nhạc rơi đúng f380) |
| 4 | 437–588 (5,07 s) | Discipline is choosing between what you want now | and what you want most. (f513) | Hai bé ngồi ghế trẻ em ở hai bàn nhỏ cạnh nhau, mỗi đĩa **1 cái bánh quy to** (tròn, chấm sô-cô-la). Giữa hai bàn: đồng hồ hẹn giờ lớn. Bé trái **đã thò tay** về phía bánh | Trái (NOW): f456 chộp bánh, cắn; f475 vụn bánh rơi; f494 đĩa trống, ngả lưng xoa bụng. Phải (MOST): f437 ngồi đè lên hai tay; f456 **quay ngược ghế** ra sau; f475 hai tay ôm đầu; f494 lắc lư trên ghế (bọn trẻ thật đã làm đúng những việc này). **f513**: đồng hồ về 0:00, **ding**; cánh tay người lớn (tay áo xám) từ mép trên phải đặt **cái bánh thứ 2** lên đĩa bên phải, hai bánh lóe vàng. f532: bé MOST xoay ghế lại; f551: giơ hai bánh lên cao. f551–588: bé NOW chồm sang nhìn, rồi vai rũ xuống | Đồng hồ **15:00 → 0:00** (chạy nhanh f437–513). Nhãn **NOW** (xám) / **MOST** (xám, đổi vàng ở f513) | Đứng yên, khung đôi | Trắng đen; vàng = 2 cái bánh + nhãn MOST. SFX ③: ding f513 |
| 5 | 589–721 (4,43 s) | If not now, | when? (f665) | Mặt biển nhìn ngang, đường nước ở giữa khung. Người ngồi dạng chân trên ván, quay mặt ra khơi, **con sóng thứ 1 đang nâng anh lên** | f589/608/627/646: mỗi phách một con sóng nâng anh lên rồi trôi qua dưới ván, bộ đếm +1; anh vẫn ngồi. Từ f627 một bức sóng lớn sẫm màu dâng lên phía sau. **f665**: anh xoay ván về phía bờ, nằm sấp; f665–684: chèo 2 nhịp, sóng nhấc đuôi ván; f684: bật người (pop-up) ngồi xổm; f703: đứng thẳng lướt chéo xuống mặt sóng, bụi nước tung thành vòng cung viền vàng (mặt trời thấp phía sau) | **WAVES SKIPPED 1 → 4** (xám, mờ đi ở f665) | Đứng yên khi chờ; từ f684 lia theo người lướt sang phải | Trắng đen (nước xám đậm, bọt trắng); vàng = mặt trời thấp + viền bụi nước. Không SFX |
| 6 | 722–854 (4,43 s) | Make hay | while the sun shines. (f798) | Hai khung chồng nhau, nhãn nhỏ góc trên trái. Trên **NAPS**: người nằm ngửa trên đống cỏ khô rời, hai tay gối đầu, một chân vắt lên đung đưa. Dưới **BALES**: người đang **nhấc một kiện cỏ** (hộp chữ nhật, 2 dây buộc) đặt lên chồng kiện dưới mái lán. Mặt trời phải trên | f741/760/779: dưới mỗi phách thêm một kiện (5, 6, 7); từ f741 một đám mây giông xám kéo từ trái sang, bóng mây bò trên đồng. **f798**: mây che mặt trời, sét lóe xa, mưa xiên đổ xuống cả hai làn. Trên: người bật dậy, ôm đầu chạy; đống cỏ sẫm màu, xẹp xuống, nước chảy ròng (f798–836). Dưới: ném kiện cuối (8) vào chồng đúng f798, bước vào dưới mái, tay chống hông; chồng kiện khô, vẫn vàng | **BALES 4 → 8** (vàng). Nhãn **NAPS** / **BALES** | Đứng yên; bóng mây quét ngang (không phải máy quay) | Cỏ vàng (màu thật + nghĩa thành quả); cỏ ướt đổi xám nâu. SFX ④: sấm f798 |
| 7 | 855–1007 (5,1 s) | How we spend our days | is how we spend our lives. (f932) | **Cận trung** (zoom 1,6) một người đang khắc vạch lên tường đá, quanh tay đã dày vạch; người màu xám (không trắng như cảnh 1) | f874/893/912: mỗi phách một vạch, bộ đếm +1. **f932**: máy kéo ra 1,6 → 1,0 (f932–970): cả bức tường từ sàn tới trần kín vạch đếm, cửa sổ song sắt y như cảnh 1; lưng người cong dần, nét khắc chậm lại; một cây gậy chống dựa tường hiện ra khi khung mở rộng. f970–1007: ông run run giơ thìa, **bắt đầu thêm một vạch** ở f989 → cắt thẳng về f0 (người trẻ, đúng chỗ đó trên tường, DAY 16) | **DAY 9,125 → 9,128**, sau lật cuộn **→ 18,250** (đỏ) | Kéo máy lộ toàn cảnh (mánh duy nhất của cảnh) | Trắng đen xám; đỏ = bộ đếm 18,250. SFX ⑤: tiếng thìa cào đá f989, nối vào SFX ① khi phim lặp |

**Chuyển cảnh** (không dip đen, không lặp một kiểu hai lần liền):
f152 hòa tan 8 frame (cột nắng vàng → bầu trời sáng) · f304 cắt cứng trên phách · f437 hòa tan 8 frame · f589 cắt cứng (sóng) · f722 match cut: mặt trời thấp cảnh 5 → mặt trời cảnh 6 cùng vị trí trên khung · f855 hòa tan 10 frame (mưa tối dần → phòng giam tối) · f1008 cắt cứng về f0 (vòng lặp).

**Nhạc:** chọn điểm bắt đầu **0:07.60** trong trình chỉnh sửa Shorts. Khi đó phách 20 của phim trùng phách 32 của bài, nên **drop rơi đúng f380 (12,67 s), lúc DAY 1 → DAY 100**, ngay quãng giây 12 mà người xem tập trước bỏ đi (đoạn trượt của bài bắt đầu khoảng 0,23 s trước drop).

**Chữ:** vế 1 trắng, cỡ ~64 px, giữa khung, khoảng y 470–560 (khung 1080 × 1920); vế 2 ngay dưới, cùng màu, bật lên (scale pop 6 frame), không gõ từng chữ. Bộ đếm sát vật nó đếm. Không chữ nào trong 20% dưới khung. Vế 1 ở lại trên màn hình đến hết cảnh.
**Hình:** nền đen, một đường đất, người ~20% chiều cao khung (cảnh 4 là trẻ em nên nhỏ hơn), vật thật đúng tỉ lệ (máy bay dài ~4 lần người; kiện cỏ ~ngang hông; viên đá tường ~ ngang vai). Không vẽ mặt: cảm xúc bằng dáng (vai rũ, ôm đầu, quỳ trong nắng, giơ hai bánh).

Chữ trên màn hình: 63 chữ trong câu nói + ~10 chữ nhãn/bộ đếm. Vượt ngân sách ~25 chữ của script-expert; đây là ngoại lệ có chủ ý vì công thức bùng của đối thủ dùng nguyên câu nói nổi tiếng (người xem đã thuộc nửa câu nên đọc rất nhanh). Mỗi dòng ≤ 9 chữ; mỗi vế đứng trên màn hình ≥ 0,6 s + 0,25 s/chữ (vế dài nhất, 8 chữ của cảnh 4, đứng 5,07 s).

---

## 3. Khung 0 của video và kiểm tra người xem lạnh

**Khung 0 (f0):** nền đen, tường đá khối xám chiếm giữa khung, cửa sổ song sắt nhỏ góc trên phải hắt một vệt sáng nhạt. Người que trắng to (~20% chiều cao) quỳ sát tường bên trái giữa khung, cánh tay đang kéo thìa **giữa một nét khắc**, bụi đá nhỏ rơi. Trên tường 3 nhóm vạch đếm 卌 trắng, dày, đọc được ở cỡ thumbnail. Bộ đếm **DAY 16** cạnh các vạch. Phía trên: **"Don't count the days."** Có chuyển động ngay từ f0 (tay đang khắc), tiếng cào đá ở f0, và tiến triển thấy được trước 2 s (DAY 16 → 17 → 18 → 19 ở f19, f38, f57). Câu trên màn hình nói ngược với việc anh đang làm, nên người xem chờ vế 2 (họ đã thuộc nửa câu).

**Người xem lạnh hiểu gì (tắt tiếng, xem 1 lần):**

| # | Người xem lạnh hiểu… | Ước % | Rủi ro và cách đã chặn |
|---|---|---|---|
| 1 | "Anh ta bị giam và đếm ngày. Rồi anh thôi đếm, dùng chính cái thìa cạy tường suốt một năm, và ra được ánh sáng." | 90% | Song sắt + vạch đếm làm rõ "phòng giam"; bộ đếm vẫn chạy sau lật để thấy thời gian trôi trong lúc anh cạy (không phải phép màu trong 2 s) |
| 2 | "Máy bay không người lái đang rơi; anh ngồi ghế sau như khách. Anh lên ghế lái, kéo cần, máy bay bay lên." | 85% | Ghế trước trống + cần lái tự lắc + độ cao đỏ tụt; nhãn YOU nối với "you're the pilot" |
| 3 | "Ngày 1 vấp dây liên tục, ngày 100 nhảy như dân chuyên." | 95% | Hai lần vấp trước cú nhảy ngày; DAY 1 / DAY 100 to, sát người |
| 4 | "Đứa ăn ngay còn đĩa trống; đứa chịu đựng được thêm một cái bánh." | 90% | Đồng hồ hẹn giờ + tiếng ding + tay người lớn đặt bánh thứ 2: nguyên nhân thấy được trước kết quả |
| 5 | "Anh để mấy con sóng trôi qua, rồi chọn con sóng lớn và lướt." | 85% | Bộ đếm WAVES SKIPPED làm rõ là anh *chủ động* bỏ qua; con sóng lớn xuất hiện trước khi anh quay ván |
| 6 | "Người ngủ trên đống cỏ bị mưa làm hỏng cỏ; người đóng kiện xong kịp cất dưới mái." | 85% | Mây kéo tới từ f741 (trước vế 2) nên mưa có báo trước; cỏ ướt đổi xám rõ |
| 7 | "Ông này đếm ngày cả đời: kín một bức tường, 50 năm." Vòng lặp: "người trẻ cảnh đầu đang ở đúng chỗ đó, và lần này anh ấy thôi đếm." | 85% (vế vòng lặp khoảng 60% ở lượt xem đầu, rõ ở lượt xem lại) | Cùng bức tường, cùng cửa sổ; người xám, gậy, 18,250 đỏ; cận cảnh lúc đầu để không bị tưởng là chiếu lại cảnh 1 |

---

## 4. Đóng gói

**Tiêu đề:** `Don't count the days. Make the days count.` (42 ký tự, viết hoa đầu câu, không emoji)

**Thumbnail:** khung f140 của cảnh 1: người quỳ trong cột nắng vàng tràn qua lỗ tường, bên trái là bức tường vạch đếm, viên đá nằm bên ngoài lỗ. Chữ to trắng **STOP COUNTING.** (khác tiêu đề), đặt ở y 280–520 trên khung 1080 × 1920, tức ngoài 150 px trên và dưới mà lưới kênh cắt mất; không có chữ nào khác ngoài bộ đếm DAY 365 nhỏ trên tường.

**Mô tả:**
```
A man scratches day 16 into a cell wall, then turns the same spoon on the mortar. A plane with nobody in the pilot seat. Day 1 and day 100 on a jump rope. The cookie test: eat it now, or wait 15 minutes for two. Four waves skipped, then the big one. Hay before the rain. And a wall with 18,250 marks on it.

Quotes in order: "Don't count the days" (usually credited to Muhammad Ali; printed as early as 1950 by Indiana coach Clyde Smith), Michael Altshuler, Will Durant, a line usually credited to A. F. Kantra, Hillel the Elder, an English proverb from 1546, Annie Dillard.

#shorts #motivation #discipline #selfimprovement #muhammadali #quotes #stickfigure #timemanagement
```

**Bình luận ghim:**
```
What are you counting down to right now? Write it below, and one thing you'll do with today.
```

**Kiểm tra anti-AI cho đóng gói:** không "not X but Y" ngoài câu trích; không bộ ba khuôn (mô tả là danh sách cảnh theo thứ tự, độ dài mỗi mục khác nhau); không gạch ngang; không từ sáo (journey, unlock, level up, "your future self"); không "I hope this inspires you"; nguồn trích có tên, có rào "usually credited" ở hai câu nguồn chưa chắc; 8 hashtag; 0 emoji; bình luận ghim là một câu hỏi cụ thể + một việc làm cụ thể.

---

## 5. Review (review-kich-ban, chế độ Review; nhóm B bỏ qua vì không có lời đọc)

### Bảng điểm

| Nhóm | Tiêu chí | Điểm | Ghi chú |
|---|---|---|---|
| A | A1 Lời hứa, một ý | 2 | Tiêu đề = cảnh 1; cả 7 cảnh cùng một ý: dùng ngày, đừng đếm ngày |
| A | A2 Câu hỏi / trả lời | 2 | Mỗi cảnh mở bằng nửa câu quen, đóng bằng cú lật vật lý; câu hỏi cả phim (người đếm ngày sẽ ra sao) đóng ở cảnh 7 |
| A | A3 Ý nghĩa qua hệ quả | 2 | Ý nằm trong hệ quả vật lý: nắng qua lỗ tường, cỏ ướt, bánh thứ 2, độ cao |
| A | A4 Ai muốn gì, rủi ro gì | 1 | Mỗi cảnh một nhân vật khác (đúng công thức). Bù: nhãn YOU ở cảnh 2, cảnh 1 và 7 cùng một bức tường |
| A | A5 Leo thang | 2 | Cược tăng dần: một năm trong tù → một chuyến bay → 100 ngày tập → phần thưởng → con sóng → vụ mùa → cả đời người |
| A | A6 Cụ thể | 2 | DAY 16, 15:00, ALT 2,100 ft, 4 sóng, 8 kiện, 18,250 = 50 năm |
| A | A7 Cho xem, không giải thích | 2 | Không có thẻ chữ nào giảng lại điều hình đã cho thấy; chữ chỉ là câu nói + nhãn + bộ đếm |
| A | A8 Kết | 2 | Kết bằng sự việc cụ thể (vạch thứ 18,250), vòng về hook, không đúc kết |
| A | A9 Người xem lạnh | 1 | Cảnh 2 (ghế trống) và cảnh 6 (thành ngữ cỏ khô) khoảng 85%; đã thêm báo trước (cần lái tự lắc, mây đến trước vế 2) |
| C | C1 "not X but Y" | (miễn) | Có 1 lần nhưng nằm trong câu trích thật của Durant ("not an act, but a habit"); mục "Khi KHÔNG sửa" cho phép |
| C | C10 Câu nghe như châm ngôn | (miễn) | Cả 7 câu là câu nói có thật, có nguồn (bảng dưới); không thêm câu tự chế nào. Các mục C khác: không lỗi |
| D | D1 Hook | 2 | Khung 0 nghĩa đen, người to, đang chuyển động, bộ đếm chạy trước 2 s |
| D | D2 Giữ chân | 2 | Cảnh 4–5 s, cú lật ở 2,53 s mỗi cảnh, drop ở 12,67 s, vòng lặp ở cuối |
| D | D3 Khớp hình | 2 | Vế 2 hiện cùng frame với biến đổi của vật |
| D | D4 TTS | — | Không có lời đọc |
| D | D5 Sự thật | 2 | Nguồn từng câu ghi dưới đây; hai câu nguồn chưa chắc có rào trong mô tả; 15 phút và bánh quy đúng với thí nghiệm Stanford |
| D | D6 Đáng kể lại | 2 | "Câu của Ali được in từ 1950", thí nghiệm bánh, cảnh vượt ngục: mỗi thứ là một điều người xem muốn kể lại |

Không có điểm 0, có hai điểm 1 (A4, A9) → trong ngưỡng.
Thêm theo script-expert: SUCCESs 50/60 (Simple 9, Unexpected 8, Concrete 9, Credible 8, Emotional 8, Stories 8). STEPPS 9/12 (Emotion 2: căng ở ghế trống, nhẹ nhõm ở nắng và bánh, giật mình ở 18,250; Social currency 2; Triggers 2: ai cũng đang đếm ngày tới một thứ gì đó; Practical 1; Public 1; Stories 1). Anti-AI 44/50. Luật kênh: đạt (khung 0 nghĩa đen, vật lý thật, không mặt, trắng đen + vàng/đỏ, không trùng ý tưởng đối thủ). Ngân sách chữ: ngoại lệ có chủ ý (đã nói ở mục 2).

**Kết luận: PASS**, với 2 việc cần làm khi dựng: (1) render dải ảnh cảnh 2 để chắc ghế trước trống đọc được ở cỡ điện thoại (cần lái phải to, lắc rõ); (2) cảnh 7 phải bắt đầu ở cận cảnh để không bị tưởng là cảnh 1 chiếu lại.

### Nguồn từng câu (chỉ ghi ở đây và trong mô tả, không lên hình)

| # | Câu | Nguồn |
|---|---|---|
| 1 | Don't count the days, make the days count. | Thường gán cho Muhammad Ali (từ khoảng 1998), không thấy nguồn gốc gốc của Ali. Bản in sớm nhất tìm được: khẩu hiệu của HLV bóng bầu dục Indiana University Clyde B. Smith, báo *Daily Herald* (Jasper, IN) năm 1950 (Barry Popik, barrypopik.com) |
| 2 | The bad news is time flies. The good news is you're the pilot. | Michael Altshuler, diễn giả truyền động lực người Mỹ; được trích rộng rãi, chưa tìm thấy bài nói gốc |
| 3 | Excellence, then, is not an act, but a habit. | Will Durant, *The Story of Philosophy* (1926), câu tóm ý Aristotle (*Nicomachean Ethics*); hay bị gán nhầm cho Aristotle. Trên hình bỏ chữ "then" (bản rút gọn phổ biến) |
| 4 | Discipline is choosing between what you want now and what you want most. | Thường gán cho Augusta F. Kantra (bài "What Do You Want Most?", 2010); bản gần giống có từ 2006; gán cho Lincoln là sai (Barry Popik) |
| 5 | If not now, when? | Hillel the Elder, *Pirkei Avot* 1:14 |
| 6 | Make hay while the sun shines. | Tục ngữ Anh, đã có trong tuyển tập tục ngữ của John Heywood (1546): "Whan the sunne shinth, make hay" |
| 7 | How we spend our days is, of course, how we spend our lives. | Annie Dillard, *The Writing Life* (1989). Trên hình bỏ "of course" (bản rút gọn phổ biến) |
| (4) | Thí nghiệm | Walter Mischel, Bing Nursery School, Stanford (cuối thập niên 1960 – 1970): một món ngay, hoặc hai món nếu chờ khoảng 15 phút; món là kẹo dẻo, bánh quy hoặc bánh quy que, tùy đợt |

### Những gì đã sửa so với bản nháp "Kịch bản 3" và trong lúc tự review

| Bản cũ / lỗi | Vấn đề | Sửa |
|---|---|---|
| Cảnh 1: vạch đếm bong khỏi tường thành thang dây | Biến hình phép màu (luật `action-with-object`, `realistic-objects`) | Cùng cái thìa: thôi khắc vạch, cạy vữa quanh viên đá; bộ đếm chạy 19 → 365 để thấy là một năm; viên đá rơi, nắng vào |
| Cảnh "Don't watch the clock. Do what it does." | Phải giải mã (đi theo nhịp kim giây là gì?), vế 3 "Keep going." thêm chữ | Thay bằng máy bay ghế trống (câu nổi tiếng hơn, căng thẳng thật, có bộ đếm) |
| Cảnh máy chạy bộ / đường thật "Don't be busy. Be productive." | Câu không có nguồn rõ; giống "cuộc đua" đối thủ đã dùng và tập WORK SMART của kênh | Bỏ; thay bằng dây nhảy DAY 1 / DAY 100 (câu của Durant) |
| Cảnh chậu cây PHONE / GOAL | Ẩn dụ dán nhãn, người dùng đã từ chối kiểu này | Bỏ |
| Cảnh kính lúp đốt giấy | Không nói về thời gian; người không phải gắng sức | Bỏ |
| Cảnh trồng cây "20 years ago / now" | Câu quá dài (10 chữ), người già đi trùng ý với cảnh 7, cùng nghĩa "now" với cảnh lướt sóng | Thay bằng cỏ khô trước mưa (thời hạn thật, vật lý thật, hai làn) |
| Kẹo dẻo | Ở cỡ nhỏ trông như cái cốc / cây nến | Bánh quy tròn có chấm (thí nghiệm thật có dùng bánh quy); thêm đồng hồ 15:00 và tiếng ding làm nguyên nhân thấy được |
| Bộ đếm "WAVES LET GO" | Mơ hồ | "WAVES SKIPPED" |
| Cảnh 2 dài 7 phách | Vế 2 (7 chữ) chỉ đứng 1,9 s, dưới mức 2,35 s cần để đọc | Cảnh 2 thành 8 phách (5,07 s); tổng phim 33,6 s |
| Cảnh 7 mở bằng toàn cảnh như cảnh 1 | Dễ tưởng là chiếu lại, người xem lướt đi | Mở bằng cận cảnh + DAY 9,125, người màu xám; toàn cảnh chỉ lộ ra ở vế 2 |
| Cảnh 6: mây đến cùng lúc vế 2 | Mưa như từ trên trời rơi xuống, không có nguyên nhân | Mây kéo vào từ f741, bóng mây bò trên đồng trước khi mưa |
| Thứ tự nhạc | Drop rơi lung tung | Điểm bắt đầu 0:07.60 → drop đúng f380 (DAY 100), quãng 12 s người xem hay bỏ |
| Mô tả ghi "Muhammad Ali" chắc chắn | Câu đã được in từ 1950, trước khi gắn với Ali | "usually credited to Muhammad Ali; printed as early as 1950 by Indiana coach Clyde Smith" |

**Đã cân nhắc và loại:** "Time and tide wait for no man" (trùng nước với cảnh lướt sóng), "Someday is not a day of the week" (ẩn dụ tấm lịch tuần, gần tập TOMORROW), "The man who moves a mountain…" (gần ý "Dream big / act small" của đối thủ), cái hũ đá to / cát của Covey (câu dài, cần dán nhãn), "Rome wasn't built in a day…" (gạch, đối thủ đã dùng), "The days are long, but the years are short" (về nuôi con, lạc chủ đề kỷ luật).
