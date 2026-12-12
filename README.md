# 🐾 Pawfect Care — Hệ Thống Trung Tâm & Chuỗi Chăm Sóc Thú Cưng Toàn Diện

> **All-in-One Single-Brand Pet Care Ecosystem:** Đặt lịch Spa & Grooming trực tiếp 5 bước dấu chân `🐾`, Phòng khám Thú y & Đơn thuốc nhắc giờ đồng bộ gia đình, Cửa hàng Pet Shop lọc dị ứng thông minh, Sổ tắm Combo đóng dấu chân & Tích xu Paw Coins.

---

## ✨ Điểm Nhấn Khác Biệt

- 🎨 **Giao diện "Pawfect Pastel & Warm Cream":** Tông màu Kem Sữa Yến Mạch (`#FFFBF5`), Hồng Đào Đệm Chân Mèo (`#FF8A7A`), Xanh Bạc Hà Bọt Tắm (`#5EC2B7`), Vàng Bánh Quy (`#FFC857`) & Chữ Nâu Cacao (`#4A3728`) cùng hệ thống **10 hoạt ảnh thú cưng 60fps**.
- 🪪 **Lấy Hồ Sơ Thú Cưng (Pet ID) Làm Trung Tâm:** Thẻ căn cước lật 3D 2 mặt, vòng cổ QR chống thất lạc, chế độ **"Ba Mẹ Cùng Chăm"** đồng sở hữu trong gia đình và nút âm thanh *chít chít / lắc hạt* gọi Boss nhìn camera.
- 🛁 **Spa & Grooming Minh Bạch:** Tự tính giá & thời lượng theo *Loài + Cân nặng + Độ dài lông*, biên bản kiểm tra da/lông 30s trước tắm, thư viện mẫu lông **Lookbook**, theo dõi tiến trình 5 bước dấu chân realtime, thanh trượt bàn chân mèo xem ảnh **Before/After** và **"Phiếu Bé Ngoan Đi Spa"**.
- 🩺 **Thú Y Chủ Động & Cấp Cứu SOS:** Trắc nghiệm 30s **"Đọc Vị Triệu Chứng Lúc Nửa Đêm"** (Đèn Xanh/Vàng/Đỏ), nút báo động cấp cứu SOS tới phòng khám gần nhất, đơn thuốc nhắc giờ uống tại nhà đồng bộ cả nhà & nhật ký lưu chuồng **Pet Hotel**.
- 🥣 **Smart Pet Shop & Smart Pantry:** Cảnh báo đỏ thành phần bé bị dị ứng, huy hiệu xanh *"Bác sĩ khuyên dùng"*, gợi ý *"Tiện tay gom đơn nhận tại quầy khi đón bé đi Spa"* và bát ăn minh họa đếm ngược ngày sắp hết hạt.
- 🎟️ **Sổ Tắm Combo & Kỷ Niệm Lớn Khôn:** Sổ tắm điện tử đóng con dấu chân *"Cộp!"* qua QR, khung giờ ưu đãi **Happy Hour**, huy hiệu **Dũng Sĩ Thú Cưng**, hộp quà **Birthday Box** và thiệp tổng kết **"1 Năm Của Boss"**.

---

## 🏗️ Kiến Trúc Monorepo (100% TypeScript)

```text
Comprehensive_Pet_Care_Center/
├── apps/
│   ├── api/          # Backend API: NestJS + Prisma ORM + PostgreSQL + Socket.IO + Swagger
│   ├── admin/        # Web Quản trị (Chủ chuỗi, Lễ tân, Groomer, Bác sĩ): Next.js + Tailwind + Framer Motion
│   └── mobile/       # Mobile App Khách hàng (iOS & Android): React Native (Expo Router) + Reanimated 3
├── packages/
│   └── shared/       # Domain Enums, Types, Zod Schemas & PAWFECT_THEME Design Tokens dùng chung
├── docs/             # Thiết kế Database (ERD), Hướng dẫn cài đặt & Triển khai
└── PROJECT_PLAN.md   # Kế hoạch tổng thể 8 Đợt phát hành (v0.1.0 -> v1.0.0)
```

---

## 🚀 Hướng Dẫn Khởi Chạy Nhanh

### 1. Yêu cầu môi trường
- **Node.js** `>= 20.x` (khuyến nghị `v22 LTS`)
- **PostgreSQL** (Cloud miễn phí như **Neon / Supabase** hoặc PostgreSQL cài máy)

### 2. Cài đặt & Khởi tạo Database
```bash
# 1. Cài đặt toàn bộ dependencies cho cả 4 workspaces
npm install

# 2. Tạo file biến môi trường cho Backend API
cp apps/api/.env.example apps/api/.env
# (Điền chuỗi kết nối PostgreSQL vào DATABASE_URL trong apps/api/.env)

# 3. Sinh Prisma Client, đồng bộ bảng & nạp dữ liệu mẫu Tiếng Việt
npm run db:generate
npm run db:migrate
npm run db:seed
```

### 3. Chạy các phân hệ ở chế độ Development
```bash
# Build gói dùng chung (@pawfect/shared)
npm run build:shared

# Chạy Backend API (http://localhost:4000 | Swagger: http://localhost:4000/api/docs)
npm run dev:api

# Chạy Web Quản trị & Tác nghiệp (http://localhost:3000)
npm run dev:admin

# Chạy Mobile App Khách hàng với Expo (Quét QR bằng Expo Go trên iPhone / Android)
npm run dev:mobile
```

---

## 📅 Lộ Trình Phát Hành Theo Đợt (Git Releases)

Chi tiết toàn bộ hạng mục được quản lý tại [PROJECT_PLAN.md](./PROJECT_PLAN.md):

| Phiên bản | Nhánh | Nội dung |
| :---: | :--- | :--- |
| `v0.1.0` | `feat/foundation-and-db` | Monorepo, `PAWFECT_THEME`, NestJS/Next.js/Expo Shells, Toàn bộ Prisma Schema & Seed Data |
| `v0.2.0` | `feat/auth-and-pet-profile` | JWT RBAC 5 quyền, Chi nhánh, Thẻ Pet ID lật 3D, Vòng cổ QR, Ba Mẹ Cùng Chăm & Âm thanh gọi Boss |
| `v0.3.0` | `feat/spa-booking-tracker` | Đặt lịch Spa tự tính giá, Biên bản 30s, Lookbook, Live Tracker 5 dấu chân & Phiếu Bé Ngoan |
| `v0.4.0` | `feat/vet-medical-records` | Bệnh án, Đơn thuốc đồng bộ gia đình, Đọc vị triệu chứng 30s, SOS & Nhật ký lưu chuồng |
| `v0.5.0` | `feat/smart-pet-shop` | Kho hàng đa chi nhánh, Shop lọc dị ứng, VietQR, Gom đơn đón bé & Bát ăn Smart Pantry |
| `v0.6.0` | `feat/loyalty-and-combos` | Sổ tắm đóng dấu chân QR, Paw Coins, Happy Hour, Huy hiệu Dũng sĩ & Album 1 Năm Của Boss |
| `v0.7.0` | `feat/admin-analytics` | Executive Dashboard doanh thu chuỗi, KPI thợ/bác sĩ & Trung tâm thông báo |
| `v1.0.0` | `chore/release-v1` | Kiểm thử E2E, Cấu hình Cloud Deploy & Xuất bản cài đặt `.apk` (Expo EAS) |
