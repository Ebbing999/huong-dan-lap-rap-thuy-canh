# Hướng Dẫn Lắp Ráp Mô Hình Thủy Canh 3 Tầng Tưới Tự Động

Website tĩnh hướng dẫn lắp ráp từng bước từ file Blender `mo_hinh_thuy_canh_3_tang_tuoi_tu_dong.blend`, hiển thị **số đo kỹ thuật trực tiếp trên hình render** thông qua lớp SVG chiếu chuẩn tọa độ 3D → 2D từ camera Blender.

## Kích thước tổng thể hệ thống
- **Khung tủ 3 tầng (phủ bì vách mica):** `50.5 × 30.9 × 79.8 cm`
- **Tổng diện tích lắp đặt (kèm trạm tưới bên phải):** `66.9 × 30.9 × 79.8 cm`
- **Khoảng cách giữa các tầng:** `25.4 cm` (tâm–tâm)
- **Số hốc trồng:** `18 rọ Ø 5.0 cm` (3 tầng × 6 hốc/tầng)

## Quy trình 6 bước lắp ráp (+ Tổng quan)
1. **Tổng quan:** Kiểm tra mặt bằng và đối chiếu kích thước tổng thể.
2. **Bước 1 — Khung 3 tầng:** Dựng 4 trụ đứng `78.6 cm`, 16 khớp góc, thanh giằng và 4 tấm sàn.
3. **Bước 2 — Đèn LED quang hợp:** Gắn 12 ngàm kẹp và 6 thanh đèn LED tản sáng `34.0 cm`.
4. **Bước 3 — Khay & rọ trồng:** Lắp thước mực nước, đặt 3 khay `37.2 × 20.8 × 7.2 cm` và 18 rọ `Ø 5.0 cm`.
5. **Bước 4 — Vách Mica đa lớp:** Lắp tấm phản quang lưng, vách hông 3 lớp, cửa trước và 24 trụ Standoff `3.4 cm`.
6. **Bước 5 — Hệ thống tưới tự động:** Lắp bình chứa `13.2 × 20.0 × 6.8 cm`, bơm 12V, bộ hẹn giờ và ống tràn/hồi.
7. **Bước 6 — Cây giống & vận hành:** Đặt 18 cây giống, giữ mực nước `4.6 cm` và chạy thử chu kỳ tuần hoàn.

## Tính năng website
- Hình render `1280×960` trực tiếp từ Blender ở cùng góc nhìn `Hero_Camera` cho từng bước.
- Lớp SVG số đo kỹ thuật trực tiếp trên hình (đường gióng, mũi tên, callout), hỗ trợ bật/tắt và chuyển đổi tức thì giữa `cm` và `mm`.
- Rê chuột hoặc nhấn vào từng số đo / linh kiện trong bảng BOM để đối chiếu vị trí trên hình.
- Xuất và tải xuống ảnh `PNG` đã gắn sẵn toàn bộ số đo của bước hiện tại.
- Lưu tiến độ checklist từng bước trên trình duyệt (`localStorage`).

## Bật GitHub Pages
1. Vào **Settings → Pages** trong repository trên GitHub.
2. Ở mục **Build and deployment → Source**, chọn **Deploy from a branch**.
3. Chọn nhánh `main` và thư mục `/ (root)`, nhấn **Save**.

## Render lại ảnh từ Blender (khi chỉnh sửa file `.blend`)
```powershell
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background "..\mo_hinh_thuy_canh_3_tang_tuoi_tu_dong.blend" --python ".\scripts\render_steps.py"
```
