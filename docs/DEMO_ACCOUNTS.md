# 🔐 Danh Sách Tài Khoản Mẫu & Mã Test Nhanh (`DEMO_ACCOUNTS.md`)

Sau khi chạy lệnh `npm run db:seed`, hệ thống sẽ khởi tạo sẵn đầy đủ tài khoản cho cả **5 vai trò RBAC** cùng kịch bản gia đình đồng sở hữu **"Ba Mẹ Cùng Chăm"** để bạn kiểm thử trọn vẹn mọi phân hệ.

> Trên màn hình đăng nhập Web Quản trị (`http://localhost:3000/login`), bạn cũng có thể bấm các nút **"Đăng nhập nhanh 1 chạm"** cho từng vai trò nhân sự mà không cần gõ phím!

---

## 1. Tài Khoản Nội Bộ Trung Tâm / Chuỗi (Đăng nhập trên `apps/admin`)

Mật khẩu chung cho toàn bộ nhân sự mẫu: **`Pawfect@123`**

| Vai trò (`UserRole`) | Họ tên hiển thị | Số điện thoại | Email | Màn hình tác nghiệp chính |
| :--- | :--- | :--- | :--- | :--- |
| **`ADMIN`** (Chủ chuỗi) | Nguyễn Minh Quân | `0900000001` | `admin@pawfectcare.vn` | `/dashboard`, `/staff-kpi`, `/branches`, `/inventory`, `/loyalty` |
| **`RECEPTIONIST`** (Lễ tân & POS) | Trần Khánh Linh | `0900000002` | `letan@pawfectcare.vn` | `/calendar`, `/pos-shop` (Gom đơn đón bé), `/loyalty` (Quét QR Sổ tắm) |
| **`GROOMER`** (Chuyên viên Spa) | Lê Ngọc Mai | `0900000003` | `groomer.mai@pawfectcare.vn` | `/spa-board` (Kanban 5 bước, Pre-check 30s, Phiếu Bé Ngoan), `/pets` (Xem ghi chú nội bộ) |
| **`VET`** (Bác sĩ Thú y) | BS. Đỗ Hoàng Nam | `0900000004` | `bs.nam@pawfectcare.vn` | `/vet-clinic` (Nhận SOS, Bệnh án, Kê đơn, Xem ảnh tái khám 3 ngày), `/pet-hotel` |

---

## 2. Tài Khoản Khách Hàng & Gia Đình Đồng Sở Hữu (Đăng nhập trên `apps/mobile`)

Mật khẩu chung cho khách hàng mẫu: **`Khachhang@123`**

| Thành viên gia đình | Họ tên | Số điện thoại | Email | Hạng thẻ & Paw Coins | Kịch bản kiểm thử nổi bật |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Chủ nuôi chính (Mẹ)** | Phạm Thảo Vy | `0912345678` | `me.mochi@gmail.com` | Hạng Vàng 🌟 (`340 Xu`) | Đặt Spa cho **Mochi** (Toy Poodle, dị ứng *Thịt gà*) & **Lu**, xem Live Spa 5 bước, mở Hộp quà sinh nhật, chấm sao Groomer. |
| **Đồng sở hữu (Ba)** | Hoàng Gia Bảo | `0912345679` | `ba.mochi@gmail.com` | Hạng Bạc 🫧 (`120 Xu`) | Cùng quản lý bé Mochi, đưa mã QR Sổ tắm đi đón bé, thử bấm tick cữ thuốc sáng để kiểm chứng **Cảnh báo chống cho uống thuốc trùng liều**! |

---

## 3. Các Mã QR & Mã Nghiệp Vụ Dùng Để Quét / Nhập Thử Nhanh

- **Đường dẫn quét Vòng cổ QR thú cưng đi lạc (Công khai không cần đăng nhập):**
  - `http://localhost:3000/pet-tag/PAWTAG-MOCHI-01` *(Xem cảnh báo dị ứng khẩn cấp & bấm gửi định vị GPS về máy Ba Mẹ)*
- **Mã Sổ Tắm Điện Tử Đóng Dấu Chân (Quét trừ lượt tại `/loyalty`):**
  - `STAMP-MOCHI-8899` *(Combo 10 tặng 2 buổi tắm thảo dược dùng chung cho cả Mẹ Thảo Vy & Ba Gia Bảo)*
- **Mã Voucher Khuyến Mãi Mẫu:**
  - `WELCOME50K` (Giảm 50.000đ cho đơn đầu tiên)
  - `SPAHAPPY15` (Ưu đãi giảm 15% khung giờ vàng Happy Hour Thứ 3 – Thứ 5, 09:00–14:00)
