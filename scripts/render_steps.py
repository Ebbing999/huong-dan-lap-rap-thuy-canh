import json
import os
import bpy
import mathutils
from bpy_extras.object_utils import world_to_camera_view

RES_X = 1280
RES_Y = 960

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(SCRIPT_DIR)
IMAGES_DIR = os.path.join(PROJECT_DIR, "assets", "images")
DATA_PATH = os.path.join(PROJECT_DIR, "data", "steps.json")

os.makedirs(IMAGES_DIR, exist_ok=True)
os.makedirs(os.path.dirname(DATA_PATH), exist_ok=True)

scene = bpy.context.scene
cam = scene.camera

# Configure fast, crisp JPEG renders using existing EEVEE lighting
scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_x = RES_X
scene.render.resolution_y = RES_Y
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 90

ALL_MODEL_COLS = [
    "01_Frame_Structure",
    "02_Hydroponic_Trays",
    "03_Plants_and_Roots",
    "04_LED_Lighting",
    "05_MultiLayer_Mica",
    "06_Auto_Irrigation_System",
]


def set_collections_visibility(active_cols):
    active_set = set(active_cols) | {"07_Studio_Env"}
    for col in bpy.data.collections:
        if col.name in ALL_MODEL_COLS or col.name == "07_Studio_Env":
            col.hide_render = col.name not in active_set


def project_pt(pt):
    co = world_to_camera_view(scene, cam, mathutils.Vector(pt))
    px = round(co.x * RES_X, 1)
    py = round((1.0 - co.y) * RES_Y, 1)
    return [px, py]


def make_linear(dim_id, label, value_cm, p3d_1, p3d_2, offset, color="#fbbf24", part_ref=""):
    return {
        "id": dim_id,
        "type": "linear",
        "label": label,
        "valueCm": value_cm,
        "p1": project_pt(p3d_1),
        "p2": project_pt(p3d_2),
        "offset": offset,
        "color": color,
        "partRef": part_ref,
    }


def make_callout(dim_id, label, value_cm, anchor3d, elbow_offset, color="#38bdf8", part_ref="", custom_text=None):
    item = {
        "id": dim_id,
        "type": "callout",
        "label": label,
        "valueCm": value_cm,
        "p1": project_pt(anchor3d),
        "offset": elbow_offset,
        "color": color,
        "partRef": part_ref,
    }
    if custom_text:
        item["customText"] = custom_text
    return item


STEPS_CONFIG = [
    {
        "id": "step-00",
        "stepNumber": 0,
        "shortTitle": "Tổng quan",
        "title": "Tổng quan mô hình thủy canh 3 tầng tưới tự động",
        "subtitle": "Kiểm tra tổng thể kích thước lắp đặt và bố trí không gian trước khi bắt đầu",
        "duration": "5 phút",
        "difficulty": "Chuẩn bị",
        "collections": ALL_MODEL_COLS,
        "instructions": [
            "Đặt mô hình trên mặt bàn hoặc kệ phẳng chịu lực tối thiểu 25 kg, gần nguồn điện 220V (cấp cho adapter 12V) và tránh ánh nắng gắt trực tiếp.",
            "Chừa khoảng trống phía bên phải ít nhất 20 cm để bố trí bình chứa dung dịch dinh dưỡng, bơm chìm 12V và bộ hẹn giờ tưới tự động.",
            "Kiểm tra đủ 6 nhóm linh kiện chính: khung nhôm định hình 3 tầng, hệ đèn LED quang hợp, 3 khay thủy canh + 18 rọ, bộ vách mica đa lớp, hệ tưới tuần hoàn và 18 cây giống.",
        ],
        "tips": [
            "Tổng bề ngang cả kệ và trạm tưới là 66.9 cm (riêng phần tủ rộng 44.4 cm chưa tính vách mica hoặc 50.5 cm tính cả mica).",
            "Nên dùng cân điện tử hoặc ca đong để pha dung dịch dinh dưỡng EC/pH chuẩn trước khi đổ vào bình chứa.",
        ],
        "bom": [
            {"partId": "overall-frame", "name": "Khung tủ thủy canh 3 tầng (phủ bì mica)", "qty": "1 bộ", "sizeCm": "50.5 × 30.9 × 79.8"},
            {"partId": "overall-total", "name": "Tổng không gian lắp đặt (kèm trạm tưới)", "qty": "1 hệ", "sizeCm": "66.9 × 30.9 × 79.8"},
            {"partId": "overall-trays", "name": "Khay trồng thủy canh 6 hốc", "qty": "3 bộ (18 hốc)", "sizeCm": "37.2 × 20.8 × 7.2"},
            {"partId": "overall-reservoir", "name": "Bình chứa & bộ hẹn giờ tưới 12V", "qty": "1 trạm", "sizeCm": "14.4 × 21.2 × 18.2"},
        ],
        "checklist": [
            "Đã kiểm tra mặt bằng lắp đặt tối thiểu 70 × 35 cm",
            "Đã đối chiếu đầy đủ các nhóm linh kiện trước khi lắp",
            "Đã chuẩn bị tua-vít lục giác, băng tan và nguồn điện 12V",
        ],
        "dimensions": [
            make_linear("d0-height", "Cao tổng thể", 79.8, [-0.220, -0.130, 0.000], [-0.220, -0.130, 0.798], [-90, 0], "#fbbf24", "overall-frame"),
            make_linear("d0-frame-w", "Rộng khung tủ", 44.4, [-0.222, -0.130, 0.798], [0.222, -0.130, 0.798], [0, -52], "#38bdf8", "overall-frame"),
            make_linear("d0-total-w", "Tổng ngang cả trạm tưới", 66.9, [-0.252, -0.130, 0.000], [0.417, -0.130, 0.000], [0, 56], "#34d399", "overall-total"),
            make_linear("d0-depth", "Sâu phủ bì", 30.9, [0.252, -0.163, 0.788], [0.252, 0.146, 0.788], [55, -24], "#f472b6", "overall-frame"),
        ],
    },
    {
        "id": "step-01",
        "stepNumber": 1,
        "shortTitle": "Bước 1: Khung 3 tầng",
        "title": "Bước 1: Lắp khung sườn 3 tầng và các tấm sàn",
        "subtitle": "Dựng 4 trụ đứng, bắt 16 khớp góc, 16 thanh giằng và 4 tấm sàn đỡ tầng",
        "duration": "20 phút",
        "difficulty": "Cơ bản",
        "collections": ["01_Frame_Structure"],
        "instructions": [
            "Gắn 4 chân đế chống trượt (2.8 × 2.8 × 1.2 cm) vào đáy 4 trụ đứng cao 78.6 cm.",
            "Lắp cụm sàn đáy (cao độ z = 1.8 cm): nối 2 thanh giằng ngang 40.6 cm và 2 thanh giằng sâu 22.6 cm qua 4 khớp góc, sau đó đặt tấm Deck_Board_0 (43.6 × 25.6 × 1.2 cm) lên trên.",
            "Tiếp tục lắp các tầng sàn 1 (z = 27.2 cm), tầng 2 (z = 52.6 cm) và tầng nóc (z = 78.0 cm) giữ khoảng cách đều 25.4 cm giữa mỗi tầng.",
            "Cố định tấm Top_Cap_Trim (40.0 × 22.0 × 0.8 cm) lên mặt trên cùng và siết chặt toàn bộ khớp góc bằng lục giác.",
        ],
        "tips": [
            "Đặt khung trên mặt phẳng trước khi siết cứng ốc để 4 chân tiếp xúc đều, không bị bập bênh.",
            "Khoảng cách thông thủy giữa 2 mặt sàn liên tiếp là 24.2 cm (tâm sàn cách nhau 25.4 cm).",
        ],
        "bom": [
            {"partId": "post", "name": "Trụ đứng hợp kim (1.8 × 1.8 cm)", "qty": "4 thanh", "sizeCm": "78.6"},
            {"partId": "rail-fb", "name": "Thanh giằng ngang trước/sau (1.4 × 1.4 cm)", "qty": "8 thanh", "sizeCm": "40.6"},
            {"partId": "rail-lr", "name": "Thanh giằng cạnh trái/phải (1.4 × 1.4 cm)", "qty": "8 thanh", "sizeCm": "22.6"},
            {"partId": "deck", "name": "Tấm sàn đỡ tầng Deck_Board (dày 1.2 cm)", "qty": "4 tấm", "sizeCm": "43.6 × 25.6"},
            {"partId": "corner", "name": "Khớp nối góc 3 chiều", "qty": "16 cái", "sizeCm": "2.2 × 2.2 × 1.8"},
            {"partId": "foot", "name": "Chân đế cao su", "qty": "4 cái", "sizeCm": "2.8 × 2.8 × 1.2"},
        ],
        "checklist": [
            "4 chân đế lắp chắc chắn và đứng cân bằng",
            "Khoảng cách giữa các tầng đo đúng 25.4 cm (tâm-tâm)",
            "Các khớp góc đã siết chặt, khung vuông góc",
        ],
        "dimensions": [
            make_linear("d1-post-h", "Chiều cao phủ bì khung", 79.8, [-0.220, -0.130, 0.000], [-0.220, -0.130, 0.798], [-85, 0], "#fbbf24", "post"),
            make_linear("d1-tier-gap", "Khoảng cách giữa các tầng", 25.4, [-0.220, -0.130, 0.272], [-0.220, -0.130, 0.526], [62, 0], "#34d399", "deck"),
            make_linear("d1-width", "Rộng khung (phủ bì)", 44.4, [-0.222, -0.130, 0.786], [0.222, -0.130, 0.786], [0, -52], "#38bdf8", "rail-fb"),
            make_linear("d1-depth", "Sâu khung (phủ bì)", 26.4, [0.222, -0.132, 0.780], [0.222, 0.132, 0.780], [52, -20], "#f472b6", "rail-lr"),
            make_linear("d1-deck-w", "Chiều dài tấm sàn", 43.6, [-0.218, -0.128, 0.018], [0.218, -0.128, 0.018], [0, 52], "#fbbf24", "deck"),
        ],
    },
    {
        "id": "step-02",
        "stepNumber": 2,
        "shortTitle": "Bước 2: Đèn LED",
        "title": "Bước 2: Lắp hệ thống 6 thanh đèn LED quang hợp",
        "subtitle": "Gắn 12 ngàm kẹp dưới mặt trần mỗi tầng và lắp 2 thanh LED song song/tầng",
        "duration": "15 phút",
        "difficulty": "Cơ bản",
        "collections": ["01_Frame_Structure", "04_LED_Lighting"],
        "instructions": [
            "Ở mặt dưới của mỗi tấm sàn tầng trên (Deck_Board_1, 2, 3), gắn 4 ngàm kẹp LED_Clip thành 2 hàng song song (2 ngàm/thanh đèn).",
            "Bấm 6 thanh đèn LED (dài 34.0 cm tính phần tản sáng; cả máng nhôm + đầu chụp là 35.2 cm) vào các ngàm kẹp: tầng 1 (5000K), tầng 2 (Grow full-spectrum), tầng 3 (6500K).",
            "Luồn dây nối tiếp các thanh LED về phía mép phải phía sau để chuẩn bị đấu về bộ điều khiển trung tâm.",
        ],
        "tips": [
            "Đặt thanh LED cân giữa theo chiều ngang (cách mép khung mỗi bên ~3.4 cm) để ánh sáng phủ đều cả 6 rọ cây.",
            "Kiểm tra nắp chụp đầu đèn (LED_Cap) kín khít để chống hơi ẩm từ dung dịch thủy canh.",
        ],
        "bom": [
            {"partId": "led-bar", "name": "Thanh đèn LED quang hợp (cả máng)", "qty": "6 thanh", "sizeCm": "35.2 × 1.8 × 0.9"},
            {"partId": "led-diffuser", "name": "Mặt tản sáng LED_Diffuser", "qty": "6 thanh", "sizeCm": "34.0 × 1.3 × 0.4"},
            {"partId": "led-clip", "name": "Ngàm kẹp cố định đèn LED", "qty": "12 cái", "sizeCm": "1.0 × 2.2 × 0.6"},
            {"partId": "led-cap", "name": "Đầu chụp bảo vệ chống ẩm", "qty": "12 cái", "sizeCm": "0.8 × 2.0 × 1.1"},
        ],
        "checklist": [
            "Đã gắn đủ 2 thanh LED song song cho mỗi tầng (tổng 6 thanh)",
            "Thanh LED được kẹp chắc vào ngàm, không xê dịch",
            "Đầu dây nguồn LED dẫn gọn về góc phải sau",
        ],
        "dimensions": [
            make_linear("d2-led-len", "Dài thanh tản sáng LED", 34.0, [-0.170, -0.046, 0.755], [0.170, -0.046, 0.755], [0, -48], "#38bdf8", "led-diffuser"),
            make_linear("d2-t1-h", "Cao độ đèn tầng 1", 25.5, [-0.176, -0.046, 0.000], [-0.176, -0.046, 0.255], [-64, 0], "#fbbf24", "led-bar"),
            make_linear("d2-t2-h", "Cao độ đèn tầng 2", 50.9, [-0.220, -0.130, 0.000], [-0.220, -0.130, 0.509], [-96, 0], "#34d399", "led-bar"),
            make_callout("d2-led-cap", "Đầu chụp & ngàm kẹp", 35.2, [0.176, -0.046, 0.515], [105, -24], "#f472b6", "led-bar", "Máng LED dài 35.2 cm"),
        ],
    },
    {
        "id": "step-03",
        "stepNumber": 3,
        "shortTitle": "Bước 3: Khay & rọ",
        "title": "Bước 3: Đặt 3 khay thủy canh, nắp khay và 18 rọ trồng",
        "subtitle": "Lắp thước thăm mực nước, đặt khay chính giữa các tầng và gắn rọ + mút xốp",
        "duration": "15 phút",
        "difficulty": "Dễ",
        "collections": ["01_Frame_Structure", "04_LED_Lighting", "02_Hydroponic_Trays"],
        "instructions": [
            "Gắn thanh đo mực nước (WaterGauge, 2.2 × 5.0 cm) ở mặt trước bên trái mỗi khay thủy canh.",
            "Đặt lần lượt 3 khay trồng (37.2 × 20.8 × 7.2 cm) vào chính giữa các tấm sàn tầng 1, tầng 2 và tầng 3.",
            "Đậy nắp khay (36.8 × 20.4 × 0.5 cm), đặt 6 rọ trồng Ø 5.0 cm (cao 3.9 cm) kèm mút xốp 2.4 × 2.4 cm vào từng lỗ trên mỗi nắp.",
        ],
        "tips": [
            "Khoảng cách từ mặt nắp khay lên tới đèn LED tầng đó là ~15.5 cm, vừa tối ưu cường độ sáng cho rau ăn lá.",
            "Khi châm nước ban đầu, giữ mực dung dịch cao khoảng 4.6 cm để đáy rọ vừa chạm nhẹ mặt nước.",
        ],
        "bom": [
            {"partId": "tray", "name": "Khay thủy canh chính (Tray_Tier)", "qty": "3 khay", "sizeCm": "37.2 × 20.8 × 7.2"},
            {"partId": "tray-lid", "name": "Nắp khay đục 6 lỗ (TrayLid)", "qty": "3 nắp", "sizeCm": "36.8 × 20.4 × 0.5"},
            {"partId": "netcup", "name": "Rọ trồng thủy canh NetCup", "qty": "18 rọ", "sizeCm": "Ø 5.0 × cao 3.9"},
            {"partId": "foam", "name": "Mút xốp ươm hạt FoamPlug", "qty": "18 viên", "sizeCm": "2.4 × 2.4 × 1.4"},
            {"partId": "gauge", "name": "Thước báo mực nước", "qty": "3 thanh", "sizeCm": "2.2 × 0.3 × 5.0"},
        ],
        "checklist": [
            "3 khay đặt cân giữa 3 tầng, không cấn vào trụ khung",
            "Đã lắp đủ 18 rọ trồng và 18 viên mút xốp",
            "Thước báo mực nước hướng ra mặt trước để dễ quan sát",
        ],
        "dimensions": [
            make_linear("d3-tray-w", "Chiều dài khay", 37.2, [-0.186, -0.104, 0.532], [0.186, -0.104, 0.532], [0, 38], "#38bdf8", "tray"),
            make_linear("d3-tray-h", "Chiều cao khay", 7.2, [-0.186, -0.104, 0.278], [-0.186, -0.104, 0.350], [-65, 0], "#fbbf24", "tray"),
            make_linear("d3-tray-d", "Chiều rộng khay", 20.8, [0.186, -0.104, 0.604], [0.186, 0.104, 0.604], [52, -20], "#f472b6", "tray"),
            make_callout("d3-netcup", "Rọ trồng Ø 5.0 cm", 5.0, [-0.112, -0.046, 0.610], [-95, -45], "#34d399", "netcup", "Rọ Ø 5.0 × 3.9 cm"),
            make_callout("d3-gauge", "Thước mực nước", 5.0, [-0.132, -0.097, 0.060], [-100, 20], "#fbbf24", "gauge", "Thước cao 5.0 cm (nước 4.6 cm)"),
        ],
    },
    {
        "id": "step-04",
        "stepNumber": 4,
        "shortTitle": "Bước 4: Vách Mica",
        "title": "Bước 4: Lắp bộ vách Mica chắn nhiều lớp & trụ Standoff",
        "subtitle": "Ốp tấm phản quang sau, vách hông 3 lớp và cửa mica trong phía trước",
        "duration": "25 phút",
        "difficulty": "Trung bình",
        "collections": ["01_Frame_Structure", "04_LED_Lighting", "02_Hydroponic_Trays", "05_MultiLayer_Mica"],
        "instructions": [
            "Lắp tấm phản quang mặt lưng (Mica_Back_L1_Reflector) và khung lưng (Mica_Back_L2_Frame) vào mặt sau của kệ.",
            "Cố định các trụ ốc Standoff (dài 3.4 cm) tại các điểm góc hông và mặt trước để tạo khe hở đa lớp thông thoáng.",
            "Lần lượt lắp vách mica trong bên trái/phải (L1), khung viền mờ (L2) và các thanh nhấn trang trí (L3 AccentBand & VertFin).",
            "Cuối cùng gắn cánh cửa mica trong phía trước (Mica_Front_L1_ClearDoor) kèm tay nắm (Mica_Front_L1_Handle) và biển tầng.",
        ],
        "tips": [
            "Lớp mica đa tầng giúp giữ độ ẩm ổn định cho cây, tăng phản xạ ánh sáng LED và vẫn chừa khe đối lưu không khí.",
            "Bóc lớp giấy bảo vệ trên tấm mica trước khi bắt trụ Standoff; không siết quá căng gây nứt góc mica.",
        ],
        "bom": [
            {"partId": "mica-front", "name": "Cửa mica trong suốt mặt trước + viền mờ", "qty": "1 bộ", "sizeCm": "44.4 × 77.6"},
            {"partId": "mica-side", "name": "Vách mica hông trái/phải 3 lớp", "qty": "2 bộ", "sizeCm": "25.2 × 77.6"},
            {"partId": "mica-back", "name": "Tấm phản quang & khung lưng", "qty": "1 bộ", "sizeCm": "36.3 × 77.8"},
            {"partId": "standoff", "name": "Ốc trụ Inox Standoff", "qty": "24 bộ", "sizeCm": "Ø 1.1 × dài 3.4"},
        ],
        "checklist": [
            "Tấm phản quang mặt sau áp sát đúng vị trí",
            "Các trụ Standoff siết vừa tay, các lớp mica song song nhau",
            "Cửa mica trước đóng mở trơn tru, tay nắm chắc chắn",
        ],
        "dimensions": [
            make_linear("d4-full-w", "Rộng phủ bì (có vách Mica)", 50.5, [-0.252, 0.000, 0.785], [0.252, 0.000, 0.785], [0, -56], "#38bdf8", "mica-side"),
            make_linear("d4-full-h", "Chiều cao vách Mica", 77.8, [-0.248, -0.122, 0.011], [-0.248, -0.122, 0.789], [-85, 0], "#fbbf24", "mica-back"),
            make_linear("d4-full-d", "Sâu phủ bì (trước-sau)", 30.9, [0.252, -0.163, 0.780], [0.252, 0.146, 0.780], [56, -24], "#f472b6", "mica-front"),
            make_callout("d4-standoff", "Trụ Standoff 3.4 cm", 3.4, [0.235, -0.114, 0.778], [90, -25], "#34d399", "standoff", "Ốc trụ Standoff dài 3.4 cm"),
        ],
    },
    {
        "id": "step-05",
        "stepNumber": 5,
        "shortTitle": "Bước 5: Tưới tự động",
        "title": "Bước 5: Lắp hệ thống bơm, bình chứa và ống tưới tuần hoàn",
        "subtitle": "Kết nối bình chứa bên phải, máy bơm 12V, bộ hẹn giờ và hệ ống cấp - tràn - hồi",
        "duration": "25 phút",
        "difficulty": "Chuyên sâu",
        "collections": ["01_Frame_Structure", "04_LED_Lighting", "02_Hydroponic_Trays", "05_MultiLayer_Mica", "06_Auto_Irrigation_System"],
        "instructions": [
            "Đặt tấm lót cao su (14.4 × 21.2 cm) bên phải tủ, đặt bình chứa dung dịch (13.2 × 20.0 × 6.8 cm) lên trên và thả máy bơm chìm 12V (4.4 × 5.2 × 3.6 cm) vào khoang sau của bình.",
            "Đậy nắp bình chứa, gắn cổ đế + bộ hẹn giờ kỹ thuật số (Timer_Box 8.8 × 6.8 cm, mặt đồng hồ ở cao độ 14.5 cm) lên nắp bình.",
            "Lắp khớp xuyên thành (Bulkhead) vào các khay và đi ống cấp chính từ vòi bơm qua van tiết lưu (Supply_FlowValve) lên vòi phun tầng 3.",
            "Lắp 2 đoạn ống tràn liên tầng dài 23.6 cm (Tầng 3 → Tầng 2 bên phải, Tầng 2 → Tầng 1 bên trái qua lỗ Grommet trên sàn) và ống hồi 10.8 cm từ Tầng 1 về lại bình chứa.",
            "Đấu dây điện từ bơm chìm và trục dây đèn LED vào bộ hẹn giờ, cắm nguồn adapter 12V.",
        ],
        "tips": [
            "Luôn kiểm tra gioăng cao su ở các đầu Bulkhead và van tiết lưu để tránh rò rỉ nước khi bơm chạy.",
            "Cài đặt chu kỳ hẹn giờ gợi ý: bơm tuần hoàn 15 phút mỗi 2 giờ để sục oxy và cân bằng dinh dưỡng đều cả 3 tầng.",
        ],
        "bom": [
            {"partId": "reservoir", "name": "Bình chứa dung dịch + nắp & đế cao su", "qty": "1 bộ", "sizeCm": "13.2 × 20.0 × 6.8"},
            {"partId": "pump", "name": "Máy bơm chìm 12V DC", "qty": "1 cái", "sizeCm": "4.4 × 5.2 × 3.6"},
            {"partId": "timer", "name": "Bộ hẹn giờ điều khiển thông minh", "qty": "1 bộ", "sizeCm": "8.8 × 3.2 × 6.8"},
            {"partId": "pipe-overflow", "name": "Ống tràn liên tầng (T3→T2, T2→T1)", "qty": "2 đoạn", "sizeCm": "23.6"},
            {"partId": "pipe-return", "name": "Ống hồi từ tầng 1 về bình", "qty": "1 đoạn", "sizeCm": "10.8"},
            {"partId": "valve", "name": "Van điều chỉnh lưu lượng + Bulkhead", "qty": "1 van + 4 khớp", "sizeCm": "1.5 × 2.2"},
        ],
        "checklist": [
            "Máy bơm đặt ngập dưới mực nước bình chứa và nối dây vào Timer",
            "Ống cấp đi qua van chỉnh lưu lượng lên đầu phun tầng 3",
            "Ống tràn 3→2→1 và ống hồi về bình kín nước, không bị gập",
            "Đã test thử chu trình bơm 1 phút không rò rỉ",
        ],
        "dimensions": [
            make_linear("d5-total-w", "Tổng ngang cả hệ tưới", 66.9, [-0.252, -0.100, 0.000], [0.417, -0.100, 0.000], [0, 56], "#34d399", "reservoir"),
            make_linear("d5-res-w", "Bề rộng bình chứa", 13.2, [0.269, -0.100, 0.004], [0.401, -0.100, 0.004], [0, 36], "#38bdf8", "reservoir"),
            make_linear("d5-timer-h", "Cao độ tâm bộ hẹn giờ", 14.5, [0.335, 0.030, 0.000], [0.335, 0.030, 0.145], [76, 0], "#fbbf24", "timer"),
            make_callout("d5-overflow", "Ống tràn liên tầng", 23.6, [0.185, 0.052, 0.460], [88, -22], "#f472b6", "pipe-overflow", "Ống tràn cao 23.6 cm"),
            make_callout("d5-return", "Ống hồi về bình", 10.8, [0.230, -0.025, 0.064], [95, -38], "#38bdf8", "pipe-return", "Ống hồi dài 10.8 cm"),
        ],
    },
    {
        "id": "step-06",
        "stepNumber": 6,
        "shortTitle": "Bước 6: Cây & vận hành",
        "title": "Bước 6: Đặt cây giống, pha dinh dưỡng & hoàn thiện vận hành",
        "subtitle": "Gắn 18 cây con vào rọ, kiểm tra độ ngập rễ 4.6 cm và kích hoạt chế độ tự động",
        "duration": "10 phút",
        "difficulty": "Hoàn tất",
        "collections": ALL_MODEL_COLS,
        "instructions": [
            "Pha dung dịch dinh dưỡng thủy canh vào bình chứa (giữ mực nước trong khay khoảng 4.6 cm, bình chứa ở mức vạch chuẩn).",
            "Đặt nhẹ 18 cây giống (tán cao trung bình 4.1 – 5.0 cm, bộ rễ dài 4.6 cm) xuyên qua mút xốp vào 18 rọ trên 3 tầng sao cho chóp rễ chạm vào dung dịch.",
            "Bật công tắc đèn LED cho từng tầng trên bộ điều khiển và cài giờ tưới tự động (màn hình hiển thị thời gian thực).",
            "Đóng cửa mica trước, quan sát chu kỳ tuần hoàn đầu tiên để đảm bảo nước tràn đều qua cả 3 tầng và hồi êm về bình.",
        ],
        "tips": [
            "Trong 3 ngày đầu mới chuyển cây lên giàn, để mực nước cao hơn một chút để rễ non không bị khô.",
            "Vệ sinh lưới chắn rác ở đầu hút máy bơm (Submersible_Pump_Grate) mỗi 2 tuần/lần.",
        ],
        "bom": [
            {"partId": "plants", "name": "Cây giống thủy canh (tán 4.1–5.0 cm)", "qty": "18 cây (6/tầng)", "sizeCm": "Tán Ø ~11–14 × cao 4.6"},
            {"partId": "roots", "name": "Chiều sâu rễ thả trong khay", "qty": "18 cụm rễ", "sizeCm": "Dài 4.6 cm"},
            {"partId": "nutrient", "name": "Mực dung dịch dinh dưỡng trong khay", "qty": "3 khay", "sizeCm": "Sâu 4.6 cm"},
            {"partId": "full-sys", "name": "Hệ thống hoàn chỉnh sẵn sàng chạy", "qty": "1 hệ", "sizeCm": "66.9 × 30.9 × 79.8"},
        ],
        "checklist": [
            "18 cây giống đã đặt ngay ngắn vào 18 rọ trên 3 tầng",
            "Rễ cây tiếp xúc tốt với dung dịch dinh dưỡng (mực 4.6 cm)",
            "Cả 3 dàn đèn LED sáng đều và bộ hẹn giờ bơm hoạt động bình thường",
        ],
        "dimensions": [
            make_linear("d6-height", "Chiều cao hoàn thiện", 79.8, [-0.220, -0.130, 0.000], [-0.220, -0.130, 0.798], [-88, 0], "#fbbf24", "full-sys"),
            make_linear("d6-total-w", "Bề ngang tổng thể", 66.9, [-0.252, -0.100, 0.000], [0.417, -0.100, 0.000], [0, 56], "#34d399", "full-sys"),
            make_callout("d6-plant", "Cây giống 3 tầng (18 rọ)", 4.6, [-0.045, -0.046, 0.630], [-115, -35], "#34d399", "plants", "6 cây/tầng • Tán cao 4.1–5.0 cm"),
            make_callout("d6-water", "Mực nước & rễ 4.6 cm", 4.6, [-0.132, -0.097, 0.314], [-110, 15], "#38bdf8", "nutrient", "Mực dung dịch & rễ 4.6 cm"),
            make_callout("d6-timer", "Bộ hẹn giờ tự động", 14.5, [0.335, 0.015, 0.145], [75, -40], "#fbbf24", "full-sys", "Bộ hẹn giờ 8.8 × 6.8 cm"),
        ],
    },
]


def main():
    steps_output = []
    for step in STEPS_CONFIG:
        set_collections_visibility(step["collections"])
        img_filename = f"{step['id']}.jpg"
        img_abs_path = os.path.join(IMAGES_DIR, img_filename)
        scene.render.filepath = img_abs_path
        bpy.ops.render.render(write_still=True)

        step_data = {
            "id": step["id"],
            "stepNumber": step["stepNumber"],
            "shortTitle": step["shortTitle"],
            "title": step["title"],
            "subtitle": step["subtitle"],
            "duration": step["duration"],
            "difficulty": step["difficulty"],
            "image": f"assets/images/{img_filename}",
            "imageWidth": RES_X,
            "imageHeight": RES_Y,
            "instructions": step["instructions"],
            "tips": step["tips"],
            "bom": step["bom"],
            "checklist": step["checklist"],
            "dimensions": step["dimensions"],
        }
        steps_output.append(step_data)
        print(f"Rendered {img_filename} with {len(step['dimensions'])} dimensions")

    # Restore all collections visible before exiting without saving blend
    set_collections_visibility(ALL_MODEL_COLS)

    payload = {
        "projectTitle": "Mô Hình Thủy Canh 3 Tầng Tưới Tự Động",
        "sourceBlendFile": "mo_hinh_thuy_canh_3_tang_tuoi_tu_dong.blend",
        "unitDefault": "cm",
        "summarySpecs": {
            "cabinetSizeCm": "50.5 × 30.9 × 79.8 cm",
            "totalFootprintCm": "66.9 × 30.9 × 79.8 cm",
            "tiers": 3,
            "netCups": 18,
            "tierPitchCm": 25.4,
            "ledBars": 6,
        },
        "steps": steps_output,
    }

    with open(DATA_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)

    print(f"Saved metadata to {DATA_PATH}")


if __name__ == "__main__":
    main()
