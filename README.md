# Hướng Dẫn Lắp Ráp 3D — Mô Hình Thủy Canh 3 Tầng Tưới Tự Động

Website tĩnh không cần build (HTML/CSS/ESM-JS) hướng dẫn lắp ráp từng bước mô hình thủy canh 3 tầng tưới tự động từ file Blender `mo_hinh_thuy_canh_3_tang_tuoi_tu_dong.blend`, tích hợp **trình xem 3D tương tác Three.js** (`OrbitControls` xoay, thu phóng, di chuyển tự do mọi lúc) thay thế hoàn toàn ảnh tĩnh 2D.

## Thông số tổng thể hệ thống
- **Kích thước tủ (phủ bì vách mica):** `50.5 × 30.9 × 79.8 cm` (`505 × 309 × 798 mm`)
- **Tổng không gian lắp đặt (kèm trạm tưới bên phải):** `66.9 × 30.9 × 79.8 cm` (`669 × 309 × 798 mm`)
- **Khoảng cách giữa các tầng (tâm–tâm):** `25.4 cm` (`254 mm`)
- **Quy mô:** `3 tầng` • `18 rọ trồng Ø 5.0 cm` • `6 thanh đèn LED` • `311 chi tiết 3D`

## Quy trình 17 bước lắp ráp (Tổng quan + 16 bước chi tiết)
0. **Tổng quan:** Kiểm tra mặt bằng, nguồn điện 12V và đối chiếu kích thước tổng thể.
1. **Bước 1 — Chân đế & trụ đứng:** Gắn 4 chân đế cao su chống trượt và dựng 4 trụ đứng `78.6 cm`.
2. **Bước 2 — Sàn đáy & tầng 1:** Lắp khớp góc, thanh giằng và tấm sàn ở cao độ đáy `1.8 cm` và tầng 1 `27.2 cm`.
3. **Bước 3 — Tầng 2, nóc & nẹp đỉnh:** Hoàn thiện tầng 2 (`52.6 cm`), tầng nóc (`78.0 cm`) và `Top_Cap_Trim`.
4. **Bước 4 — Ngàm kẹp đèn LED:** Cố định 12 ngàm kẹp tại 3 tầng chiếu sáng.
5. **Bước 5 — Máng LED, tản sáng & đầu chụp:** Lắp 6 bộ đèn LED `35.2 cm` (5000K, Grow, 6500K).
6. **Bước 6 — 3 Khay & thước mực nước:** Đặt 3 khay trồng `37.2 × 20.8 × 7.2 cm` và gắn thước đo mực nước.
7. **Bước 7 — Nắp khay, 18 rọ & mút xốp:** Đậy 3 nắp khay, đặt 18 rọ `Ø 5.0 × 3.95 cm` và 18 mút xốp ươm hạt.
8. **Bước 8 — Tấm phản quang & khung lưng:** Lắp tấm phản quang lưng `L1` và khung mica lưng `L2`.
9. **Bước 9 — Trụ Standoff & vách hông 3 lớp:** Lắp 16 trụ standoff và vách hông mica 3 lớp trái/phải.
10. **Bước 10 — Cửa mica trước, tay nắm & biển tầng:** Lắp 8 standoff trước, cửa mica trong suốt `L1`, viền `L2`, nẹp/vương miện `L3` và biển số tầng.
11. **Bước 11 — Bình chứa, tấm lót & bơm 12V:** Bố trí bình chứa `13.2 × 20.0 × 6.8 cm`, bơm chìm 12V và nắp châm nước.
12. **Bước 12 — Bộ hẹn giờ & công tắc 3 tầng:** Lắp giá đỡ, hộp điều khiển timer kỹ thuật số và 3 công tắc LED độc lập.
13. **Bước 13 — Bulkhead, van tiết lưu & ống cấp:** Gắn 4 đầu nối bulkhead, van tiết lưu và đường ống cấp lên tầng 3.
14. **Bước 14 — Ống tràn liên tầng & ống hồi:** Đi 2 ống tràn liên tầng `T3 → T2 → T1` và ống hồi về bình chứa.
15. **Bước 15 — Đi dây điện LED, bơm & nguồn 12V:** Đấu nối trục dây đèn LED, dây bơm và dây adapter 12V.
16. **Bước 16 — Dung dịch, 18 cây giống & vận hành:** Châm dung dịch dinh dưỡng, đặt 18 cây giống và chạy thử tuần hoàn.

## Tính năng trình xem 3D & giao diện
- **Khung 3D tương tác liên tục:** Tự do xoay 360°, thu phóng và di chuyển góc nhìn ở bất kỳ bước nào (`OrbitControls` có giảm chấn, tự động hủy chuyển động camera ngay khi người dùng chạm hoặc kéo).
- **3 chế độ hiển thị lắp ráp:** `Tích lũy` (hiển thị từ đầu tới bước hiện tại), `Chỉ bước này` (làm mờ các bước trước để tập trung chi tiết mới), và `Toàn bộ` (toàn hệ thống 311 chi tiết).
- **Góc nhìn nhanh & tự động hướng:** Hỗ trợ 6 góc nhìn (`Góc bước`, `Tổng thể`, `Trước`, `Sau`, `Hông`, `Trên`), nút bật/tắt `Tự động hướng góc nhìn` khi chuyển bước và `Đặt lại`.
- **Đối chiếu 3D ↔ BOM hai chiều:** Rê chuột hoặc chạm trực tiếp chi tiết trên mô hình 3D để xem tên linh kiện/kích thước, hoặc rê/chọn dòng trong bảng BOM để làm nổi bật đúng chi tiết trong mô hình 3D.
- **Đổi đơn vị `cm / mm` tức thì:** Quy đổi chính xác đến `0.1 mm` cho toàn bộ thẻ kích thước, bảng BOM từng bước và modal `Tổng hợp BOM`.
- **Chụp ảnh 3D & lưu tiến độ:** Xuất ảnh `PNG` góc nhìn 3D hiện tại và lưu trạng thái checklist/hoàn thành từng bước vào `localStorage` (`thuy_canh_3_tang_progress_v2`).

## Chạy cục bộ & triển khai GitHub Pages
Vì trình duyệt yêu cầu HTTP(S) để nạp ES Module, `data/steps.json` và tệp `.glb` (`assets/vendor/three/` đã được đóng gói sẵn trong repo, không cần cài đặt hay build), hãy chạy một máy chủ tĩnh bất kỳ:

```powershell
python -m http.server 8000
```

Sau đó mở `http://localhost:8000/`.

### Bật GitHub Pages
1. Vào **Settings → Pages** trong repository trên GitHub.
2. Ở mục **Build and deployment → Source**, chọn **Deploy from a branch**.
3. Chọn nhánh `main` và thư mục `/ (root)`, nhấn **Save**.

## Quy trình xuất lại mô hình 3D `.glb` từ Blender
Script mới `scripts/export_glb.py` thay thế cho quy trình render ảnh 2D cũ (`scripts/render_steps.py`) để xuất trực tiếp `assets/models/hydroponic_system.glb` giữ nguyên phân cấp collection/tên đối tượng và thông số độ trong suốt của các lớp mica:

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background "..\mo_hinh_thuy_canh_3_tang_tuoi_tu_dong.blend" --python ".\scripts\export_glb.py"
```
