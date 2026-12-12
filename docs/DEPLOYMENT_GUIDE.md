# ☁️ Hướng Dẫn Triển Khai Thực Tế & Xuất File Cài Đặt `.APK` (`DEPLOYMENT_GUIDE.md`)

Tài liệu này hướng dẫn đưa toàn bộ hệ thống **Pawfect Care v1.0.0** lên Internet thật:
1. **Cloud PostgreSQL + Backend NestJS API (`apps/api`)** lên **Render** hoặc **Railway / Docker**.
2. **Web Quản trị & Trang Quét Vòng Cổ QR Công Khai (`apps/admin`)** lên **Vercel**.
3. **Mobile App Khách hàng (`apps/mobile`)** chạy tức thì qua **Expo Go** hoặc xuất file cài đặt **`.apk` cho Android** qua **Expo EAS**.

---

## 1. Triển Khai Backend API & Cloud PostgreSQL (`apps/api`)

### Phương án A: Deploy tự động 1 chạm lên Render (`render.yaml`)
Dự án đã tích hợp sẵn file Blueprint `render.yaml` ở thư mục gốc:
1. Đăng nhập [Render.com](https://render.com) → chọn **New + → Blueprint**.
2. Kết nối tới GitHub repository `Comprehensive_Pet_Care_Center_Single_Source_of_Truth`.
3. Render sẽ tự động khởi tạo:
   - Cụm PostgreSQL `pawfect-care-postgres` và gán biến `DATABASE_URL`.
   - Web Service `pawfect-care-api` tự chạy `prisma migrate deploy` trước khi bật server và kiểm tra sức khỏe qua `/api/health`.
4. Sau khi deploy lần đầu thành công, mở **Shell** của service (hoặc chạy từ máy cá nhân trỏ `DATABASE_URL` về Cloud DB) để nạp dữ liệu khởi tạo:
   ```bash
   npm run db:seed
   ```

### Phương án B: Deploy bằng Docker hoặc Railway (`apps/api/Dockerfile` & `railway.json`)
Dự án có sẵn Multi-Stage `apps/api/Dockerfile` và `railway.json`:
```bash
# Build Docker image từ thư mục gốc monorepo
docker build -f apps/api/Dockerfile -t pawfect-care-api:1.0.0 .

# Chạy container thực tế
docker run -d -p 4000:4000 \
  -e DATABASE_URL="postgresql://user:pass@host:5432/pawfect_care" \
  -e JWT_ACCESS_SECRET="your_prod_access_secret" \
  -e JWT_REFRESH_SECRET="your_prod_refresh_secret" \
  pawfect-care-api:1.0.0
```

---

## 2. Triển Khai Web Quản Trị & Trang QR Vòng Cổ (`apps/admin`) Lên Vercel

Dự án đã cấu hình sẵn `apps/admin/vercel.json` và `apps/admin/next.config.ts` (`transpilePackages: ['@pawfect/shared']`):
1. Đăng nhập [Vercel.com](https://vercel.com) → **Add New Project** → Chọn repo GitHub của dự án.
2. Thiết lập **Root Directory** là: `apps/admin`.
3. Khai báo biến môi trường (Environment Variables):
   - `NEXT_PUBLIC_API_URL` = `https://<ten-api-cua-ban>.onrender.com/api`
4. Nhấn **Deploy**. Toàn bộ Portal quản trị, Executive Dashboard (`/dashboard`) và trang quét vòng cổ thú cưng đi lạc (`/pet-tag/PAWTAG-MOCHI-01`) sẽ hoạt động trực tuyến trên HTTPS!

---

## 3. Xuất File Cài Đặt `.APK` Android & Chạy Trên iPhone (`apps/mobile`)

### Cách 1: Trải nghiệm tức thì trên cả iPhone & Android qua Expo Go (Không cần build)
1. Đảm bảo điện thoại và máy tính cùng mạng Wi-Fi (hoặc dùng cờ `--tunnel`).
2. Chạy lệnh:
   ```bash
   npx --workspace=@pawfect/mobile expo start --tunnel
   ```
3. Mở Camera iPhone (hoặc app **Expo Go** trên Android) quét mã QR hiển thị trên màn hình để mở ứng dụng ngay lập tức.

### Cách 2: Xuất bản cài đặt `.APK` độc lập gửi cho khách hàng / hội đồng nghiệm thu (Expo EAS)
Dự án đã cấu hình sẵn profile `"preview"` với `"buildType": "apk"` trong `apps/mobile/eas.json`:

```bash
# 1. Cài đặt EAS CLI toàn cục và đăng nhập tài khoản Expo (miễn phí)
npm install -g eas-cli
eas login

# 2. Di chuyển vào thư mục apps/mobile
cd apps/mobile

# 3. Cập nhật EXPO_PUBLIC_API_URL trong eas.json trỏ tới URL Cloud API của bạn (nếu đổi tên miền)

# 4. Lệnh xuất trực tiếp file cài đặt .APK trên đám mây Expo (không cần cài Android Studio trên máy!)
eas build -p android --profile preview
```

Sau khoảng 8–12 phút build trên máy chủ Expo, EAS sẽ trả về **Đường link tải trực tiếp file `.apk` & Mã QR cài đặt** để bất kỳ điện thoại Android nào cũng có thể tải về và cài đặt độc lập!
