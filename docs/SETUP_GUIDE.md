# 🛠️ Hướng Dẫn Cài Đặt & Chạy Thử Toàn Hệ Thống (`SETUP_GUIDE.md`)

Tài liệu này hướng dẫn cài đặt từ con số 0 cho toàn bộ Monorepo **Pawfect Care v1.0.0** trên Windows, macOS và Linux.

---

## 1. Yêu Cầu Môi Trường

- **Node.js:** `v20.x` trở lên (khuyến nghị **`v22 LTS`**) & `npm >= 10.x`.
- **PostgreSQL:** Phiên bản `14+` cài đặt trên máy, hoặc dùng miễn phí **Cloud PostgreSQL** tại [Neon.tech](https://neon.tech) / [Supabase](https://supabase.com) (không bắt buộc cài Docker).
- **Thiết bị di động (tùy chọn):** Cài ứng dụng **Expo Go** miễn phí từ App Store (iPhone/iPad) hoặc Google Play (Android) để quét mã QR trải nghiệm trực tiếp 10 hoạt ảnh thú cưng 60fps & Haptic.

> **Mẹo hay (Chế độ Offline Preview thông minh):** Cả Web Quản trị (`apps/admin`) và Mobile App (`apps/mobile`) đều được tích hợp **Smart Offline-Ready Fallback** bằng Tiếng Việt. Ngay cả khi bạn chưa bật PostgreSQL/Backend API, giao diện vẫn hiển thị trọn vẹn dữ liệu mẫu để trải nghiệm ngay lập tức!

---

## 2. Các Bước Cài Đặt Chi Tiết

### Bước 1: Clone dự án & Cài đặt thư viện
```bash
git clone https://github.com/nguyenvuhuy2110/Comprehensive_Pet_Care_Center_Single_Source_of_Truth.git
cd Comprehensive_Pet_Care_Center_Single_Source_of_Truth

# Cài đặt toàn bộ dependencies cho cả 4 workspaces (@pawfect/shared, api, admin, mobile)
npm install
```

### Bước 2: Thiết lập biến môi trường Backend (`apps/api/.env`)
Tạo file `apps/api/.env` từ file mẫu `apps/api/.env.example`:

```env
PORT=4000
NODE_ENV=development
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/pawfect_care?schema=public"

JWT_ACCESS_SECRET="pawfect_access_secret_2026_super_safe"
JWT_REFRESH_SECRET="pawfect_refresh_secret_2026_super_safe"
CORS_ORIGINS="http://localhost:3000,http://localhost:8081"

# Cấu hình sinh mã thanh toán Napas VietQR động tại POS & Mobile Shop
VIETQR_BANK_ID="MB"
VIETQR_ACCOUNT_NO="0000123456789"
VIETQR_ACCOUNT_NAME="TRUNG TAM THU CUNG PAWFECT CARE"
```

### Bước 3: Build gói Shared, Khởi tạo Database & Nạp dữ liệu mẫu Tiếng Việt
```bash
# 1. Build gói hợp đồng dùng chung (@pawfect/shared)
npm run build:shared

# 2. Kiểm tra & sinh Prisma Client (34 bảng)
npm run db:validate
npm run db:generate

# 3. Tạo bảng trên PostgreSQL & nạp dữ liệu mẫu (2 chi nhánh, 6 tài khoản đủ 5 vai trò, Pet ID, Sổ tắm, Kho hàng)
npm run db:migrate
npm run db:seed
```

---

## 3. Khởi Chạy Các Phân Hệ

Mở 3 cửa sổ Terminal tại thư mục gốc của dự án:

| Phân hệ | Lệnh khởi chạy | Địa chỉ truy cập |
| :--- | :--- | :--- |
| **1. Backend API & Socket.IO** | `npm run dev:api` | API: `http://localhost:4000/api/health`<br/>Swagger Docs: `http://localhost:4000/api/docs` |
| **2. Web Quản Trị & iPad Lễ Tân** | `npm run dev:admin` | Web Portal: `http://localhost:3000`<br/>Executive Dashboard: `http://localhost:3000/dashboard` |
| **3. Mobile App Khách Hàng (Expo)** | `npm run dev:mobile` | Quét mã QR trên Terminal bằng **Expo Go**, hoặc bấm `w` để mở bản Web Preview |

---

## 4. Kiểm Tra Chất Lượng Code & Automated Tests

```bash
# Kiểm tra chặt chẽ TypeScript (0 errors) trên cả 4 workspaces
npm run typecheck

# Chạy bộ 11 bài kiểm thử tự động các luồng nghiệp vụ & ca ngoại lệ (Spa, Thú y, Shop, QR, Privacy)
npm test
```
