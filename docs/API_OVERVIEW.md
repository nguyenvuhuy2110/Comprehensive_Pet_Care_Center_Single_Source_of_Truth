# 📡 Tổng Quan Kiến Trúc API & Realtime WebSockets (`API_OVERVIEW.md`)

Backend **Pawfect Care API (`v1.0.0`)** được xây dựng bằng **NestJS + Prisma ORM + Socket.IO + Zod Validation**.
Khi chạy server, tài liệu tương tác **OpenAPI / Swagger UI** đầy đủ luôn sẵn sàng tại:
👉 `http://localhost:4000/api/docs`

---

## 1. Phân Quyền Bảo Mật (JWT + 5 Vai Trò RBAC)

Mọi endpoint bảo vệ yêu cầu header `Authorization: Bearer <accessToken>`. Hệ thống phân tách chặt chẽ 5 vai trò:
- `CUSTOMER`: Chủ nuôi & thành viên gia đình đồng sở hữu (*"Ba Mẹ Cùng Chăm"*).
- `RECEPTIONIST`: Lễ tân check-in, điều phối lịch, thu ngân POS & quét QR Sổ tắm.
- `GROOMER`: Chuyên viên Spa lập biên bản 30s, cập nhật Kanban 5 bước & viết Phiếu Bé Ngoan.
- `VET`: Bác sĩ thú y tiếp nhận ca SOS, lập bệnh án, kê đơn thuốc & xem phản hồi sau 3 ngày.
- `ADMIN`: Chủ trung tâm / chuỗi quản trị chi nhánh, kho hàng, cấu hình Happy Hour & xem Executive Dashboard.

---

## 2. Danh Mục Nhóm Endpoint Trọng Tâm (`/api/...`)

| Phân hệ | Method & Đường dẫn tiêu biểu | Mô tả nghiệp vụ cốt lõi |
| :--- | :--- | :--- |
| **Health** | `GET /api/health` | Kiểm tra kết nối API, phiên bản `1.0.0` & trạng thái thức/ngủ của linh vật theo giờ thật. |
| **Auth** | `POST /api/auth/register`<br/>`POST /api/auth/login`<br/>`POST /api/auth/refresh`<br/>`GET /api/auth/me` | Đăng ký, đăng nhập SĐT/Email, cấp & làm mới cặp Access/Refresh JWT Token. |
| **Branches** | `GET /api/branches`<br/>`POST /api/branches` | Danh sách cơ sở trong chuỗi, số lượng bồn tắm/bàn cắt/phòng khám/chuồng VIP & giờ nghỉ trưa. |
| **Pets & Family** | `GET /api/pets`<br/>`POST /api/pets`<br/>`POST /api/pets/:id/weight-logs`<br/>`POST /api/pets/:id/allergies`<br/>`POST /api/pets/:id/co-owners/invite`<br/>`POST /api/pets/co-owners/accept`<br/>`POST /api/pets/:id/internal-notes` | Hồ sơ Pet ID trung tâm, biểu đồ cân nặng, cảnh báo dị ứng, mời người thân *"Ba Mẹ Cùng Chăm"* và Ghi chú nội bộ nhân viên (**Quy tắc 4.1.5:** tự động ẩn `internalNotes` khỏi `CUSTOMER`). |
| **Public QR Tag** | `GET /api/public/pet-tag/:code`<br/>`POST /api/public/pet-tag/:code/report-found` | Trang công khai khi người đi đường quét vòng cổ QR bé đi lạc + gửi tọa độ GPS Google Maps khẩn cấp cho cả gia đình. |
| **Spa & Grooming** | `GET /api/spa/services`<br/>`GET /api/spa/lookbook`<br/>`GET /api/spa/slots`<br/>`POST /api/spa/appointments`<br/>`PATCH /api/spa/appointments/:id/cancel`<br/>`POST /api/spa/appointments/:id/pre-check`<br/>`PATCH /api/spa/appointments/:id/stage`<br/>`POST /api/spa/appointments/:id/report-card` | Tự tính giá & thời lượng theo *Loài + Cân nặng + Độ dài lông*, tự áp dụng **Happy Hour**, hủy lịch trước `>= 2h` tự hoàn lượt Sổ tắm, biên bản da/lông 30s, tiến trình 5 bước dấu chân & *"Phiếu Bé Ngoan Đi Spa"*. |
| **Vet, Triage, SOS & Hotel** | `GET /api/vet/triage-flows`<br/>`POST /api/vet/sos-alerts`<br/>`POST /api/vet/medical-records`<br/>`GET /api/vet/pets/:petId/dossier`<br/>`POST /api/vet/prescriptions/items/:itemId/log-dose`<br/>`POST /api/vet/vaccinations`<br/>`POST /api/vet/hotel/diaries` | Trắc nghiệm đọc vị triệu chứng 30s (Xanh/Vàng/Đỏ), báo động SOS tới cơ sở gần nhất (Haversine), bệnh án & đơn thuốc chống uống trùng liều trong gia đình, tiêm phòng mở khóa huy hiệu & Nhật ký lưu chuồng. |
| **Smart Pet Shop & Pantry** | `GET /api/shop/products`<br/>`PATCH /api/shop/inventory/adjust`<br/>`POST /api/shop/orders`<br/>`PATCH /api/shop/orders/:id/cancel`<br/>`GET /api/shop/smart-pantry` | Kệ hàng gắn cờ `ALLERGY_WARNING` / `VET_RECOMMENDED` / `SAFE_MATCH` theo `petId`, gom đơn nhận lúc đón bé Spa (`-5%` + `0đ` ship), sinh mã VietQR động, hủy đơn tự hoàn kho & đếm ngược ngày hết hạt **Smart Pantry**. |
| **Loyalty, Combo & Wrapped** | `GET /api/loyalty/combo-packages`<br/>`POST /api/loyalty/combo-passes/purchase`<br/>`POST /api/loyalty/combo-passes/redeem-qr`<br/>`POST /api/loyalty/happy-hour`<br/>`POST /api/loyalty/vouchers/redeem`<br/>`GET /api/loyalty/pets/:petId/memories` | Sổ tắm đóng dấu chân QR/OTP 6 số, quy tắc Happy Hour, đổi Voucher/Khung Avatar bằng Paw Coins, Hộp quà **Birthday Pet Box** & thiệp tổng kết **"1 Năm Của Boss"**. |
| **Analytics, Reviews & Notifs** | `GET /api/analytics/executive-dashboard`<br/>`GET /api/analytics/export-csv`<br/>`GET /api/analytics/reviews`<br/>`POST /api/analytics/reviews`<br/>`GET /api/analytics/notifications` | Báo cáo quản trị chuỗi 3 trụ cột, xuất báo cáo `.csv` UTF-8 BOM, chấm sao thợ/bác sĩ 1 lần/lịch hẹn `COMPLETED` (+5 xu) & Trung tâm Thông báo hợp nhất. |

---

## 3. Các Kênh WebSocket Thời Gian Thực (Socket.IO)

1. **Namespace `/spa-tracker`**:
   - Sự kiện `joinAppointmentRoom` (`{ appointmentId }`)
   - Phát tức thì `spaStageUpdated` khi Groomer chuyển cột Kanban (*Đón bé → Tắm bọt → Sấy chải → Cắt tỉa → Thơm phức sẵn sàng đón*) hoặc hoàn tất biên bản Pre-check / Phiếu Bé Ngoan.
2. **Namespace `/vet-clinic`**:
   - Sự kiện `incomingSosAlert` phát còi báo động khẩn cấp lên màn hình Lễ tân & Bác sĩ của chi nhánh gần nhất ngay giây phút khách bấm nút đỏ SOS kèm hồ sơ dị ứng thuốc của bé.
