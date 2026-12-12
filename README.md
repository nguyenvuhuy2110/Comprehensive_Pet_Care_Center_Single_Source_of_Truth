# 🐾 Pawfect Care (`v1.0.0`) — Hệ Thống Trung Tâm & Chuỗi Chăm Sóc Thú Cưng Toàn Diện

> **All-in-One Single-Brand Pet Care Ecosystem:** Đặt lịch Spa & Grooming trực tiếp 5 bước dấu chân `🐾`, Phòng khám Thú y & Đơn thuốc nhắc giờ đồng bộ gia đình, Cửa hàng Smart Pet Shop lọc dị ứng thông minh, Sổ tắm Combo đóng dấu chân *"Cộp!"*, Tích xu Paw Coins & Executive Dashboard quản trị chuỗi đa chi nhánh.

---

## ✨ Điểm Nhấn Khác Biệt (26/26 Tiêu Chuẩn Đặc Trưng)

- 🎨 **Giao diện "Pawfect Pastel & Warm Cream" & 10 Hoạt Ảnh 60fps:** Tông màu Kem Sữa Yến Mạch (`#FFFBF5`), Hồng Đào Đệm Chân Mèo (`#FF8A7A`), Xanh Bạc Hà Bọt Tắm (`#5EC2B7`), Vàng Bánh Quy (`#FFC857`) & Chữ Nâu Cacao (`#4A3728`); nút nảy Jelly Paw, linh vật thức/ngủ theo giờ thật, thẻ Pet ID lật 3D, mưa xương thưởng, bát hạt vơi dần & hộp quà sinh nhật rung lắc.
- 🪪 **Lấy Hồ Sơ Thú Cưng (Pet ID) Làm Trung Tâm:** Thẻ căn cước lật 3D 2 mặt, vòng cổ QR chống thất lạc gửi định vị GPS, chế độ **"Ba Mẹ Cùng Chăm"** đồng sở hữu gia đình, ghi chú an toàn nội bộ nhân viên và góc âm thanh *vịt chít chít / lắc hạt / nhạc 432Hz* dỗ bé đi xe.
- 🛁 **Spa & Grooming Minh Bạch:** Tự tính giá & thời lượng chiếm bồn theo *Loài + Cân nặng + Độ dài lông*, tự động áp dụng giảm giá **Happy Hour (-15%)**, biên bản chụp ảnh da/lông 30s trước tắm, thư viện **Lookbook** & lưu công thức lưỡi tông-đơ riêng, theo dõi tiến trình 5 bước realtime, thanh kéo bàn chân mèo **Before/After** và **"Phiếu Bé Ngoan Đi Spa"**.
- 🩺 **Thú Y Chủ Động, Cấp Cứu SOS & Pet Hotel:** Trắc nghiệm 30s **"Đọc Vị Triệu Chứng Lúc Nửa Đêm"** (Đèn Xanh/Vàng/Đỏ), nút cấp cứu SOS tỏa sóng radar báo động phòng khám gần nhất + cẩm nang sơ cứu 60s offline, đơn thuốc tương tác chống cho uống trùng liều trong gia đình, hỏi thăm sau 3 ngày & nhật ký lưu chuồng **Pet Hotel** (thưởng súp từ xa).
- 🥣 **Smart Pet Shop & Smart Pantry:** Cảnh báo đỏ thành phần bé bị dị ứng, nhãn xanh *"Bác sĩ khuyên dùng"*, banner *"Tiện tay gom đơn nhận tại quầy lúc đón bé Spa (-5% + 0đ ship)"*, thanh toán **VietQR** động và bát ăn đếm ngược ngày hết hạt.
- 🎟️ **Sổ Tắm Combo, Kỷ Niệm Lớn Khôn & Quản Trị Chuỗi:** Sổ tắm điện tử đóng dấu chân *"Cộp!"* bằng mã QR, tủ khung Avatar **Dũng Sĩ Thú Cưng**, hộp quà **Birthday Pet Box**, thiệp tổng kết **"1 Năm Của Boss" (Pet Wrapped)**, Trung tâm Thông báo hợp nhất và **Executive Dashboard** so sánh đa cơ sở + tính KPI hoa hồng Groomer/Bác sĩ + xuất CSV Excel.

---

## 🏗️ Kiến Trúc Monorepo (100% TypeScript)

```text
Comprehensive_Pet_Care_Center/
├── apps/
│   ├── api/            # Backend API (v1.0.0): NestJS + Prisma (34 models) + PostgreSQL + Socket.IO + Swagger
│   ├── admin/          # Web Quản trị & iPad Tác nghiệp (v1.0.0): Next.js 15 + Tailwind + Framer Motion
│   └── mobile/         # Mobile App Khách hàng iOS/Android (v1.0.1): Expo SDK 58 + Expo Router + Reanimated 4
├── packages/
│   └── shared/         # Domain Enums, DTOs, Zod Schemas, Business Engines & PAWFECT_THEME dùng chung
├── docs/
│   ├── DATABASE_DESIGN.md   # Thiết kế 34 bảng cơ sở dữ liệu & quan hệ ERD
│   ├── SETUP_GUIDE.md       # Hướng dẫn cài đặt chi tiết từ con số 0
│   ├── DEPLOYMENT_GUIDE.md  # Hướng dẫn deploy Cloud API, Vercel & xuất file .APK Android (Expo EAS)
│   ├── API_OVERVIEW.md      # Tổng quan toàn bộ REST Endpoints & Socket.IO Namespaces
│   └── DEMO_ACCOUNTS.md     # Tài khoản mẫu 5 vai trò RBAC & mã QR kiểm thử nhanh
├── render.yaml         # Blueprint triển khai Cloud API + PostgreSQL lên Render
├── railway.json        # Cấu hình triển khai Docker lên Railway
└── PROJECT_PLAN.md     # Kế hoạch tổng thể Single Source of Truth (Hoàn thành 8/8 Đợt)
```

---

## 🚀 Khởi Chạy Nhanh Trong 3 Phút

```bash
# 1. Cài đặt toàn bộ dependencies & build gói dùng chung
npm install
npm run build:shared

# 2. (Khi kết nối PostgreSQL) Tạo file apps/api/.env từ .env.example rồi khởi tạo DB & dữ liệu mẫu Tiếng Việt
npm run db:generate
npm run db:migrate
npm run db:seed

# 3. Chạy đồng thời các phân hệ (mỗi lệnh trên 1 cửa sổ Terminal)
npm run dev:api      # Backend API: http://localhost:4000 | Swagger: http://localhost:4000/api/docs
npm run dev:admin    # Web Quản trị & Executive Dashboard: http://localhost:3000/dashboard
npm run dev:mobile   # Mobile App Expo Go (iOS / Android / Web)

# 4. Kiểm tra Typecheck toàn hệ thống & Chạy bộ kiểm thử tự động
npm run typecheck
npm test
```

---

## 📚 Bộ Tài Liệu Bàn Giao Đầy Đủ

- 📖 **[Kế hoạch Tổng thể 8 Đợt & Anti-Drift Checklist (`PROJECT_PLAN.md`)](./PROJECT_PLAN.md)**
- 🗄️ **[Thiết kế Cơ sở dữ liệu 34 Bảng (`docs/DATABASE_DESIGN.md`)](./docs/DATABASE_DESIGN.md)**
- 🛠️ **[Hướng dẫn Cài đặt Môi trường (`docs/SETUP_GUIDE.md`)](./docs/SETUP_GUIDE.md)**
- ☁️ **[Hướng dẫn Deploy Thực tế & Xuất file `.APK` (`docs/DEPLOYMENT_GUIDE.md`)](./docs/DEPLOYMENT_GUIDE.md)**
- 📡 **[Tổng quan REST API & WebSockets (`docs/API_OVERVIEW.md`)](./docs/API_OVERVIEW.md)**
- 🔐 **[Danh sách Tài khoản Mẫu 5 Vai trò & Mã QR (`docs/DEMO_ACCOUNTS.md`)](./docs/DEMO_ACCOUNTS.md)**

---

## 🏁 Lịch Sử Phát Hành Gitflow (`v0.1.0` → `v1.0.0`)

| Tag Phát Hành | Nhánh Tính Năng | Hạng Mục Hoàn Thành | Trạng Thái |
| :---: | :--- | :--- | :---: |
| `v0.1.0` | `feat/foundation-and-db` | Monorepo, `PAWFECT_THEME`, 34-model Prisma Schema, Seed Tiếng Việt & App Shells | ✅ Đã phát hành |
| `v0.2.0` | `feat/auth-and-pet-profile` | JWT RBAC 5 quyền, Chi nhánh, Thẻ Pet ID lật 3D, Vòng cổ QR, Ba Mẹ Cùng Chăm & Soundboard | ✅ Đã phát hành |
| `v0.3.0` | `feat/spa-booking-tracker` | Đặt lịch Spa tự tính giá, Biên bản 30s, Lookbook, Live Tracker 5 dấu chân & Phiếu Bé Ngoan | ✅ Đã phát hành |
| `v0.4.0` | `feat/vet-medical-records` | Bệnh án, Đơn thuốc chống trùng liều, Đọc vị triệu chứng 30s, SOS & Nhật ký Pet Hotel | ✅ Đã phát hành |
| `v0.5.0` | `feat/smart-pet-shop` | Kho hàng đa cơ sở, Shop lọc dị ứng, VietQR động, Gom đơn đón bé & Bát ăn Smart Pantry | ✅ Đã phát hành |
| `v0.6.0` | `feat/loyalty-and-combos` | Sổ tắm đóng dấu chân QR, Paw Coins, Happy Hour, Huy hiệu Dũng sĩ, Birthday Box & Pet Wrapped | ✅ Đã phát hành |
| `v0.7.0` | `feat/admin-analytics` | Executive Dashboard chuỗi, Xuất CSV Excel, KPI hoa hồng thợ/bác sĩ & Trung tâm Thông báo | ✅ Đã phát hành |
| **`v1.0.0`** | `chore/release-v1` | Automated Tests (11/11 Pass), Đồng bộ UI/UX v1.0.0, Cloud Deploy Configs, EAS `.apk` & Docs | ✅ **Official Release** |
