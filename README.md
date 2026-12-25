# Hướng Dẫn Lắp Ráp & Nguyên Lý 3D — Mô Hình Thủy Canh 3 Tầng Tưới Tự Động

Website tĩnh tương tác (HTML/CSS/ESM-JS + Three.js, không cần build) hướng dẫn chi tiết **20 bước lắp ráp (364 chi tiết 3D)**, giải thích & mô phỏng trực quan **cơ chế tràn trọng lực zíc-zắc giữ mực nước `4.6 cm`** và vai trò bắt buộc của **18 miếng đệm/bấc thấm hút mao dẫn**, cùng bảng dự toán **Phương án 1A siêu tiết kiệm (`640,818 ₫`)**.

## Những nâng cấp chính ở phiên bản mới
1. **Bổ sung 53 chi tiết 3D thực tế còn thiếu (`js/scene-extras.js`)** — giữ nguyên file gốc `assets/models/hydroponic_system.glb` (311 khối Blender) và nâng tổng số chi tiết quản lý lên **`364 chi tiết`**:
   - **18 Miếng đệm nỉ & dải bấc thấm hút mao dẫn** (`WickPad_T1..3_P1..6`): bắc cầu qua **khoảng hở `2.0 cm`** giữa mặt nước `4.6 cm` và đáy viên mút xốp `FoamPlug` để hạt mới ươm và cây con không bị khô chết.
   - **18 Vòng hạt đất nung LECA chắn sáng** (`ClayPebble_T1..3_P1..6`): bịt khe sáng quanh mút xốp trong rọ `Ø 5.0 cm` chống rêu xanh.
   - **4 cặp (8 chiếc) Gioăng cao su đen EPDM trong–ngoài** (`GasketPair_*`) chống rò tại 4 khớp xuyên thành `Bulkhead`.
   - **3 Chụp lưới lọc chắn rễ** (`OverflowStrainer_*`) gắn bên trong miệng tràn `4.6 cm` ngăn rễ cây/vụn xốp làm nghẹt ống tràn `Ø8–10 mm`.
   - **8 Đai siết cổ dê inox** (`HoseClamp_*`) khóa chặt các đầu ống cấp, tràn và hồi.
   - **Giắc nối DC `5.5×2.1 mm` chống ẩm & Bộ đổi nguồn Adapter 12V DC** (`DC_Jack_Connector`, `PowerAdapter_12V_Brick`).

2. **Giải đáp & Mô phỏng Nguyên Lý Hoạt Động (3D + Mặt cắt SVG tương tác)**:
   - Chế độ **X-Ray xuyên thấu khay nhựa/nắp/mica** kết hợp **mô phỏng dòng chảy 3D thời gian thực** (7 tuyến đường nước + 18 vòng xung mao dẫn đi lên trên bấc thấm hút).
   - Công tắc **Bơm 12V BẬT / TẮT (Nghỉ / Cúp điện)** & thanh trượt **Van tiết lưu (30%–100%)**.
   - **Sơ đồ mặt cắt zíc-zắc 3 tầng**: chuyển đổi giữa *Bulkhead thành bên cao `4.6 cm`* (chuẩn 3D) và *Ống đứng đáy Standpipe cao `4.6 cm`* (tiện cho hộp nhựa DIY).
   - **Sơ đồ mặt cắt rọ 1:1 & miếng đệm thấm hút**: chuyển đổi giữa *Giai đoạn cây con (ngày 1–10)* và *Giai đoạn cây lớn (ngày 11–30)*.
   - Bảng bắt bệnh 5 lỗi thực tế thường gặp & lịch hẹn giờ chuẩn (`Bơm 15p/90–120p`, `LED 12–14h/ngày`).

3. **Tab Vật tư thực tế & Chi phí DIY**:
   - Checklist 10 phụ kiện/dụng cụ thực tế dễ bị sót nhất (lưu trên `localStorage`).
   - So sánh trực tiếp **Bản chuẩn trưng bày 3D (`2.05 – 2.97 triệu ₫`)** và **Phương án 1A (`640,818 ₫`)** kèm link đặt mua Shopee/Lazada.
   - Bảng tổng hợp BOM 364 chi tiết có ô tìm kiếm, lọc theo nhóm và nút **Xem trên 3D** nhảy thẳng tới linh kiện.

## Chạy cục bộ
```powershell
python -m http.server 8000
```
Sau đó mở `http://localhost:8000/`.
