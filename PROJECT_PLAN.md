# KẾ HOẠCH TỔNG THỂ DỰ ÁN (MASTER PLAN)
## Hệ Thống Quản Lý & Ứng Dụng Trung Tâm / Chuỗi Chăm Sóc Thú Cưng Toàn Diện
*(Comprehensive Pet Care Center — Single Source of Truth)*

> **Mục đích tài liệu:** Đây là tài liệu gốc định hướng xuyên suốt toàn bộ quá trình lập trình từ dòng code đầu tiên đến bản phát hành `v1.0.0`. Mọi tính năng, cấu trúc cơ sở dữ liệu, giao diện và các đợt đẩy Git đều bám sát tài liệu này để **không bị lệch ý tưởng, không bỏ sót tính năng và không phải đập đi xây lại**.

---

## 1. Tầm Nhìn & Nguyên Tắc Cốt Lõi

### 1.1. Mô hình kinh doanh
* **Single-Brand / Multi-Branch Ready:** Xây dựng mới 100% cho **một trung tâm hoặc chuỗi cửa hàng riêng** (không phải sàn TMĐT đa đối tác), giúp kiểm soát trọn vẹn chất lượng dịch vụ, tồn kho, đội ngũ nhân sự và giữ chân khách hàng thân thiết.
* **4 Mảng nghiệp vụ hợp nhất (All-in-One):**
  1. **Spa & Grooming:** Tắm rửa, vệ sinh, cắt tỉa tạo kiểu, lưu trú (Pet Hotel).
  2. **Thú y (Vet Care):** Khám chữa bệnh, tiêm chủng, kê đơn, cấp cứu SOS, theo dõi sau khám.
  3. **Cửa hàng (Pet Shop):** Bán đồ ăn, cát vệ sinh, đồ chơi, phụ kiện, thuốc bổ theo hồ sơ thú cưng.
  4. **Chăm sóc & Thành viên (CRM & Loyalty):** Hồ sơ sức khỏe điện tử, sổ tắm Combo, tích xu Paw Coins, vòng cổ QR chống thất lạc.

### 1.2. Triết lý thiết kế sản phẩm: "Lấy Hồ Sơ Thú Cưng (Pet ID) Làm Trung Tâm"
Mọi luồng nghiệp vụ trong hệ thống đều xoay quanh dữ liệu của từng bé thú cưng:
* **Đặt lịch Spa:** Chọn bé → Tự suy ra bảng giá & thời lượng làm dịch vụ theo **loài + cân nặng + độ dài lông** + hiển thị **công thức cắt lông quen thuộc** và **ghi chú an toàn nội bộ** cho thợ.
* **Khám Thú y:** Chọn bé → Bác sĩ thấy ngay lịch sử tiêm phòng, bệnh nền, dị ứng thuốc → Kê đơn xong tự chuyển thành **báo thức nhắc uống thuốc** trên điện thoại chủ và gợi ý thực phẩm y tế tương ứng.
* **Mua sắm Pet Shop:** Đang chọn bé nào → Tự động lọc sản phẩm phù hợp độ tuổi/kích cỡ, **cảnh báo đỏ nếu chứa thành phần bé bị dị ứng**, và tự tính **ngày sắp hết hạt (Smart Pantry)** để nhắc mua lại.

### 1.3. Phân quyền người dùng (5 Vai trò - RBAC)
1. `CUSTOMER` (Khách hàng / Chủ nuôi): Sử dụng Mobile App.
2. `RECEPTIONIST` (Lễ tân / Thu ngân): Điều phối lịch hẹn, check-in tại quầy, bán hàng POS, chuẩn bị đơn nhận tại quầy.
3. `GROOMER` (Chuyên viên Spa & Chăm sóc nội trú): Kiểm tra da/lông trước tắm, cập nhật tiến trình Spa 5 bước, chụp ảnh Before/After, lưu công thức cắt, đăng nhật ký lưu chuồng.
4. `VET` (Bác sĩ thú y): Tiếp nhận ca khám & cấp cứu SOS, ghi bệnh án, kê đơn thuốc tương tác, chỉ định thức ăn y tế, đặt lịch hẹn tiêm/tái khám.
5. `ADMIN` (Chủ trung tâm / Quản lý chuỗi): Quản lý đa chi nhánh, danh mục dịch vụ & bảng giá, kho hàng, chương trình khuyến mãi/Happy Hour, nhân sự và báo cáo doanh thu.

---

## 2. Kiến Trúc Kỹ Thuật & Cấu Trúc Monorepo

### 2.1. Bộ công nghệ chuẩn (100% TypeScript)
* **Runtime & Quản lý gói:** Node.js v22+, npm workspaces.
* **Backend (`apps/api`):** NestJS, Prisma ORM, PostgreSQL (tương thích Neon / Supabase / Local Postgres), Socket.IO (cập nhật trạng thái Spa & SOS thời gian thực), `@nestjs/schedule` (Cron Jobs chạy ngầm nhắc lịch tiêm, uống thuốc, sắp hết hạt, sinh nhật), JWT Authentication (Access + Refresh Token), Swagger OpenAPI.
* **Lưu trữ Media & Thông báo:** Cloudinary / Supabase Storage (lưu ảnh Before/After, ảnh Pre-check da/lông, X-quang, video ngắn lưu chuồng), Expo Push Notifications + In-App Notification Center.
* **Web Quản trị & Tác nghiệp (`apps/admin`):** Next.js (App Router), TypeScript, Tailwind CSS (cấu hình sẵn bảng màu Pastel Thú cưng), shadcn/ui tùy biến bo tròn mềm mại, **Framer Motion & Lottie React** (chuyển cảnh mượt, hiệu ứng đóng dấu chân, sóng cảnh báo SOS), Lucide + Custom Pet SVG Icons, TanStack Query, Recharts.
* **Mobile App Khách hàng (`apps/mobile`):** React Native (Expo Router), TypeScript, **React Native Reanimated 3, Lottie & Expo Haptics** (hoạt ảnh thú cưng 60fps mượt mà kèm rung xúc giác nhẹ), **Expo Audio / AV** (âm thanh gọi Boss nhìn camera & nhạc tần số êm dịu khi đi xe), Google Fonts (`Nunito` / `Quicksand`), TanStack Query, Zustand, Expo Notifications, Expo Camera / Image Picker.
* **Thư viện dùng chung (`packages/shared`):** TypeScript Interfaces/DTOs, Enums trạng thái, Zod validation schemas, công thức tính khẩu phần & giá dịch vụ dùng chung.
* **CI/CD & Triển khai thực tế (Production Ready):** GitHub Actions (tự động kiểm tra Lint + Typecheck mỗi lần Push/PR), Vercel (Web Admin), Render / Railway (NestJS API), Neon / Supabase (Cloud PostgreSQL), Expo EAS Build (xuất file `.apk` cài đặt thật trên điện thoại Android & chạy qua Expo Go trên iOS/Android).

### 2.2. Cây thư mục chuẩn của dự án
```text
Comprehensive_Pet_Care_Center/
├── apps/
│   ├── api/                    # NestJS Backend + Prisma + WebSocket
│   │   ├── prisma/             # schema.prisma, migrations/, seed.ts
│   │   └── src/
│   │       ├── modules/        # auth, branches, pets, spa, vet, shop, loyalty, analytics
│   │       └── common/         # guards, decorators, interceptors, filters
│   ├── admin/                  # Next.js Web Portal (Admin, Lễ tân, Thợ Spa, Bác sĩ)
│   │   └── src/
│   │       ├── app/            # (auth), dashboard, calendar, spa-board, vet-clinic, pos-shop, inventory, settings
│   │       └── components/
│   └── mobile/                 # Expo React Native App (Khách hàng)
│       └── src/
│           ├── app/            # (auth), (tabs)/[home, booking, shop, pets, profile], sos, spa-tracker
│           └── components/
├── packages/
│   └── shared/                 # Shared Types, Enums, Zod Schemas, Constants
├── docs/                       # ERD, API Guide, Hướng dẫn vận hành & Deploy
├── .github/workflows/          # GitHub Actions CI kiểm tra tự động mỗi đợt push
├── PROJECT_PLAN.md             # Tài liệu kế hoạch tổng thể (File này)
└── package.json
```

### 2.3. Hệ Thống Thiết Kế Giao Diện Thú Cưng (UI/UX Design System: "Pawfect Pastel & Warm Cream")
> **Định hướng thẩm mỹ bắt buộc:** Tuyệt đối **KHÔNG** làm giao diện xám lạnh kiểu phần mềm văn phòng/bệnh viện cứng nhắc. Toàn bộ hệ thống mang phong cách **Boutique & Pet Spa Hàn Quốc — Dễ thương, Mũm mĩm, Ấm áp và Đậm chất Thú cưng** ngay từ giây đầu tiên mở App hoặc nhìn vào màn hình iPad tại quầy lễ tân.

* **Bảng màu "Đệm Chân & Kem Sữa" (Khóa mã Hex dùng chung trong `packages/shared`):**
  * `Background Cream` (**Kem Sữa Yến Mạch** / `#FFFBF5`, nền phụ `#FFF4E6`): Thay thế hoàn toàn nền trắng xám công sở, tạo cảm giác ấm cúng, sạch thơm và dịu mắt.
  * `Text Warm Cocoa` (**Nâu Cacao Lông Cún** / `#4A3728`, chữ phụ Nâu Latte `#8C7362`): Thay thế hoàn toàn màu chữ đen cứng `#000000`, giúp tổng thể mềm mại và đồng điệu với tông kem.
  * `Primary - Peach Paw` (**Hồng Đào Đệm Chân Mèo** / `#FF8A7A`, nền tag `#FFEAE5`, hover `#F26B5B`): Màu chủ đạo cho nút hành động chính, Đặt lịch Spa, điểm nhấn dấu chân `🐾`.
  * `Secondary - Mint Bubble` (**Xanh Bạc Hà Bọt Tắm & Y Tế Dịu** / `#5EC2B7`, nền tag `#E4F7F4`): Tượng trưng cho bọt xà phòng thơm mát và sự an tâm của Thú y (Sổ tiêm chủng, Khám bệnh, Huy hiệu *"Bác sĩ khuyên dùng / An toàn cho bé"*).
  * `Accent 1 - Butter Biscuit` (**Vàng Bánh Quy Xương Thưởng** / `#FFC857`, nền tag `#FFF5D6`): Dùng cho xu thưởng **Paw Coins**, khung giờ vàng **Happy Hour**, sao đánh giá.
  * `Accent 2 - Lavender Perfume` (**Tím Phấn Nước Hoa Spa** / `#B892FF`, nền tag `#F3ECFF`): Dùng cho bộ sưu tập mẫu lông **Lookbook**, thẻ **Sổ tắm Combo**, hộp quà **Birthday Box**.
  * `Danger / SOS - Berry Nose` (**Đỏ Dâu Mũi Cún** / `#FF5C6C`, nền tag `#FFE5E8`): Nổi bật rõ ràng cho nút **Cấp cứu SOS** và cảnh báo **Dị ứng thành phần thức ăn** nhưng không bị chói gắt.
  * `Card & Soft Shadow`: Thẻ trắng kem `#FFFFFF`, viền bánh quy mảnh `#F3E5D8`, đổ bóng màu nâu đào ấm `rgba(74, 55, 40, 0.06)`.
* **Typography (Chữ bo tròn mũm mĩm, hỗ trợ Tiếng Việt hoàn hảo):**
  * **Tiêu đề, Tên thú cưng & Nút bấm:** Font **`Nunito`** / **`Quicksand`** (Bold / ExtraBold) — nét chữ tròn trịa, đáng yêu.
  * **Nội dung chi tiết, Đơn thuốc & Bảng số liệu Admin:** Font **`Plus Jakarta Sans`** / **`Nunito Sans`** — thoáng, rõ số liệu để bác sĩ và thu ngân đọc nhanh không nhầm lẫn.
* **Ngôn ngữ Hình khối & Chi tiết Đồ họa Đặc trưng Thú cưng (Signature Pet Motifs):**
  * **Bo góc mũm mĩm (Chubby UI):** Thẻ (Card) bo lớn `24px`, nút bấm bo tròn dạng viên kẹo (`9999px`), ô nhập liệu bo `16px`.
  * **Căn cước Thú cưng (Pet ID Card):** Hồ sơ mỗi bé thiết kế như một chiếc *"Thẻ căn cước công dân thú cưng"* xinh xắn có họa tiết dấu chân chìm, khung avatar tai mèo/tai cún theo loài và huy hiệu tính cách (*"Siêu quậy"*, *"Ưa nịnh"*, *"Sợ máy sấy"*).
  * **Thanh tiến trình Dấu Chân (Paw-Print Stepper):** Màn hình Live Spa Tracker dùng **5 dấu chân `🐾` chuyển màu & nhún nhảy** kèm icon bọt xà phòng, máy sấy, cây kéo thay cho thanh tiến trình thẳng khô khan.
  * **Sổ tắm dạng Thẻ Đóng Dấu Chân (Paw Stamp Card):** Gói Combo 10 buổi hiển thị như phiếu tích dấu ngoài đời thực — mỗi buổi tắm xong được đóng 1 **con dấu đệm chân hồng** lên ô cực kỳ thích mắt.
  * **Bát ăn trực quan (Visual Pet Bowl):** Tính năng Smart Pantry hiển thị hình chiếc bát/hũ hạt đầy hay vơi dần theo số ngày còn lại.
  * **Minh họa Linh vật & Ngôn từ thân thiện ("Boss & Sen"):** Mọi màn hình trống (Empty State) và Loading đều có hình minh họa cún/mèo đáng yêu kèm lời thoại ấm áp (*"Hôm nay bé [Tên Pet] muốn đi tắm thơm hay sắm bánh thưởng nào?"*, *"Giỏ hàng đang trống trơn như chiếc bát chờ giờ ăn tối..."*). Trên Web Admin giữ bố cục thoáng, bảng biểu rõ nét cho nhân viên làm việc 8 tiếng/ngày nhưng vẫn đồng bộ tông Kem Ấm + Hồng Đào + Mint để khách đứng tại quầy nhìn vào thấy chuyên nghiệp và đáng yêu.

#### 2.3.1. Hệ Thống 10 Hoạt Ảnh Thú Cưng Dễ Thương (Cute Pet Motion & Micro-Animations)
> **Nguyên tắc kỹ thuật:** Toàn bộ animation chạy mượt **60fps trên GPU/Native thread** (`Reanimated` trên Mobile, `Framer Motion` trên Web), phản hồi nhanh (`200ms–500ms`) không làm chậm thao tác của khách hay nhân viên, kết hợp rung xúc giác nhẹ (`Haptic Feedback`) và tôn trọng cài đặt `Reduce Motion` của thiết bị.

1. **Nút bấm Nảy Mềm "Jelly Paw" & Bung Dấu Chân:** Mọi nút chính và thẻ thú cưng có độ đàn hồi lò xo mũm mĩm khi chạm (`scale 0.95 → 1.03 → 1.0` + rung Haptic nhẹ); bấm Yêu thích bung chùm dấu chân hồng & trái tim bay lên.
2. **Loading "Dấu Chân Lạch Bạch & Cún Vẫy Đuôi":** Thay thế hoàn toàn vòng xoay `Spinner` mặc định bằng hoạt ảnh 4 dấu chân `🐾` in nối tiếp nhau hoặc bé cún/mèo lắc lư vẫy đuôi trong lúc tải dữ liệu.
3. **Linh Vật Tương Tác Theo Thời Gian Thực ở Trang Chủ:** Linh vật bé cún/mèo ở Header biết chớp mắt, vẫy tai; ban ngày tươi tỉnh vẫy chào, sau `21:00` tối chuyển sang **nằm cuộn tròn ngủ gật thở đều kèm bong bóng `Zzz...`**; khách chạm tay vào đầu bé sẽ nảy tim vui vẻ.
4. **Thẻ Căn Cước Pet ID Lật 2 Mặt 3D (3D Card Flip):** Chạm vào thẻ hồ sơ bé để xoay lật 3D mượt mà — Mặt trước là ảnh chân dung khung tai mèo/cún, mặt sau là **Mã Vòng cổ QR chống lạc & Ghi chú y tế khẩn cấp**.
5. **Hoạt Ảnh Sống Động Cho 5 Bước Live Spa:**
   * *Đang tắm:* **Bong bóng xà phòng màu Mint** bay lơ lửng quanh ảnh bé.
   * *Đang sấy:* Sóng gió ấm thổi nhẹ rung rinh.
   * *Đang cắt tỉa:* Cây kéo nhấp nháy tạo kiểu.
   * *Hoàn tất:* Ảnh bé tỏa **hiệu ứng ngôi sao lấp lánh `✨` (Sparkle Shimmer)** thơm phức.
6. **Thanh Kéo Trượt So Sánh Before / After Bằng Bàn Chân Mèo:** Khách kéo nút trượt hình đệm chân mèo qua trái/phải để xem sự "lột xác" của bé trước và sau khi tắm tỉa.
7. **Đóng Con Dấu Chân "CỘP!" Lên Sổ Tắm Combo:** Khi trừ 1 lượt tắm, con dấu đệm chân hồng hạ từ trên xuống đóng **"Cộp!"** vào ô trống kèm độ nảy lò xo và tia sáng nhỏ cực kỳ kích thích sưu tầm.
8. **Mưa Pháo Giấy Xương Thưởng & Xu Bay Vào Ví (Paw & Bone Confetti):** Khi đặt lịch thành công hoặc tích điểm, tung mưa pháo giấy hình khúc xương bánh quy, cá nhỏ & dấu chân; đồng xu **Paw Coins** bay vòng cung rót vào biểu tượng ví kèm số điểm nhảy tăng dần.
9. **Đổ Hạt Đầy Bát & Hộp Quà Sinh Nhật Rung Lắc:** Khi mua bao hạt mới, hạt đổ đầy chiếc bát minh họa trong **Smart Pantry**; tới tuần sinh nhật bé, hộp quà **Birthday Box** nhún nhảy rung lắc mời chủ chạm mở nắp hộp nhận voucher.
10. **Sóng Radar Nhịp Tim Cho Cấp Cứu SOS & Tick Uống Thuốc:** Nút SOS tỏa vòng sóng mềm dễ nhận diện; khi chủ tick hoàn thành cữ uống thuốc cho bé, viên thuốc hóa thành huy hiệu sao kèm hoạt ảnh thú cưng nhảy cẫng khen ngợi.

### 2.4. Bản Đồ Toàn Bộ Màn Hình (Complete Screen Map)

#### A. Mobile App Khách hàng (`apps/mobile` — 27 màn hình)
1. **Xác thực (3):** Onboarding giới thiệu → Đăng nhập / Đăng ký → Quên mật khẩu / Đổi mật khẩu.
2. **Trang chủ, Tiện ích & Khẩn cấp (6):** Trang chủ (Chuyển đổi nhanh bé cưng, Lịch sắp tới, Widget Live Spa, Smart Pantry) → Trung tâm Thông báo → **Trắc nghiệm 30 giây "Đọc Vị Triệu Chứng - Đèn Giao Thông Y Tế"** → **Màn hình Cấp cứu SOS 1 chạm** → **Cẩm nang sơ cứu 60 giây (Offline-ready)** → **Góc Tiện ích "Âm thanh gọi Boss & Nhạc êm dịu đi xe"**.
3. **Hồ sơ Thú cưng - Pet ID & Gia đình (5):** Danh sách thú cưng → Thêm/Sửa hồ sơ bé (tích hợp nút kêu *chít chít / lắc hạt* lúc chụp ảnh) & Dị ứng → Chi tiết bé (Biểu đồ cân nặng, Công thức cắt lông, **Huy hiệu & Khung Avatar Dũng sĩ**, **Mời người nhà "Ba Mẹ Cùng Chăm"**) → **Album Hành trình lớn khôn & Thiệp tổng kết "1 Năm Của Boss"** → Thẻ Vòng cổ QR chống lạc.
4. **Đặt lịch Spa, Thú y & Lưu trú (5):** Chọn Chi nhánh & Dịch vụ (hiện nhãn Happy Hour) → Thư viện mẫu lông **Lookbook** → Chọn Chuyên viên/Bác sĩ & Khung giờ → Xác nhận Biên bản Pre-check 30s → **Live Spa Tracker 5 bước, Khung ảnh Before/After & "Phiếu Bé Ngoan Đi Spa"** (kèm Nhật ký video Lưu chuồng & Thưởng súp từ xa).
5. **Sức khỏe & Bệnh án (2):** Sổ tiêm chủng & Nhắc lịch theo tuổi → Chi tiết Bệnh án & **Đơn thuốc tương tác đồng bộ gia đình** (Hiển thị rõ ai trong nhà vừa cho uống thuốc + Gửi ảnh phản hồi sau 3 ngày).
6. **Cửa hàng thông minh (3):** Kệ hàng cá nhân hóa theo Pet ID (Lọc dị ứng / Bác sĩ khuyên dùng) → Chi tiết sản phẩm (Thành phần & Khẩu phần gợi ý) → Giỏ hàng & Thanh toán VietQR/COD (tùy chọn *Gom đơn nhận tại quầy lúc đón bé*).
7. **Thành viên & Cá nhân (3):** Ví **Paw Coins**, Hạng thẻ & Tủ phụ kiện Avatar → **Sổ tắm điện tử (Combo Pass & QR trừ lượt)** + Ưu đãi **Birthday Box** → Quản lý Đơn hàng, Lịch hẹn (Đổi/Hủy lịch), Đánh giá sao & Cài đặt tài khoản.

#### B. Web Quản trị, Lễ tân, Spa & Phòng khám (`apps/admin` — 16 phân trang)
1. **Chung (3):** Đăng nhập nhân viên → Trang Quét Vòng cổ QR công khai (`/pet-tag/[code]`) → Hồ sơ cá nhân & Ca trực.
2. **Lễ tân & Thu ngân (3):** Lịch hẹn tổng thể (Calendar kéo thả, Check-in, Trừ lượt Sổ tắm QR) → Bán hàng tại quầy (POS) & Đơn hàng Online (ưu tiên đơn *Gom nhận lúc đón bé*) → Quản lý Khách hàng & Hồ sơ Pet (gắn Ghi chú an toàn nội bộ).
3. **Phòng Spa & Nội trú - Giao diện Tablet/PC (2):** Bảng Kanban Spa (Lập biên bản Pre-check 30s, Chuyển 5 bước tắm/cắt, Tải ảnh Before/After, Lưu công thức cắt) → Sơ đồ Chuồng lưu trú & Đăng nhật ký video hàng ngày.
4. **Phòng khám Bác sĩ (2):** Hàng đợi Khám & **Còi báo động ca SOS đang tới** → Màn hình Khám bệnh (Nhập bệnh án, X-quang, Kê đơn nhắc giờ, Gắn thức ăn y tế, Xem phản hồi sau 3 ngày).
5. **Chủ chuỗi & Quản trị kho (6):** Executive Dashboard (Biểu đồ doanh thu & KPI nhân sự) → Quản lý Đa chi nhánh & Lịch nghỉ nhân viên → Cấu hình Dịch vụ Spa (Bảng giá theo cân nặng) & Lookbook → Quản lý Sản phẩm & Xuất-Nhập-Tồn kho → Cấu hình Gói Combo, Happy Hour, Voucher & Paw Coins → Nhật ký Hệ thống & Sao lưu.

---

## 3. Quy Chuẩn Quản Lý Git & Phát Hành Từng Đợt

### 3.1. Mô hình nhánh (Git Branching)
* `main`: Nhánh sản phẩm ổn định. Chỉ nhận code merge khi kết thúc một Đợt và được gắn tag phiên bản (`v0.1.0` → `v1.0.0`).
* `develop`: Nhánh tích hợp liên tục giữa các đợt.
* Nhánh công việc theo từng đợt: `feat/<ten-dot>`, `fix/<ten-loi>`, `docs/<noi-dung>`, `chore/<cau-hinh>`.

### 3.2. Quy ước viết Commit Message (Conventional Commits)
* `chore: ...` — Khởi tạo cấu trúc, cài đặt công cụ, cấu hình build.
* `docs: ...` — Cập nhật tài liệu, sơ đồ kiến trúc, hướng dẫn.
* `feat(db): ...` — Thiết kế hoặc cập nhật Prisma schema, seed data.
* `feat(shared): ...` — Thêm kiểu dữ liệu, hằng số, schema dùng chung.
* `feat(api): ...` — Xây dựng API endpoint, logic nghiệp vụ, WebSocket.
* `feat(admin): ...` — Xây dựng giao diện và tính năng trên Web Quản trị.
* `feat(mobile): ...` — Xây dựng màn hình và luồng trải nghiệm trên App Điện thoại.
* `fix(<scope>): ...` — Sửa lỗi phát sinh và tối ưu.

### 3.3. Tiêu chuẩn hoàn thành mỗi Đợt (Definition of Done)
Trước khi gộp nhánh vào `main` và gắn Git Tag cho bất kỳ đợt nào, bắt buộc đảm bảo:
1. Code biên dịch sạch lỗi TypeScript (`typecheck` pass).
2. Không chứa dữ liệu nhạy cảm (`.env` nằm trong `.gitignore`, luôn có `.env.example` đầy đủ).
3. Tính năng của đợt đó chạy thông suốt từ Database → Backend API → Web Admin & Mobile App.
4. Đánh dấu `[x]` hoàn thành các hạng mục tương ứng ngay trong file `PROJECT_PLAN.md` này.

---

## 4. Bản Đồ Cơ Sở Dữ Liệu Tổng Thể (Database Blueprint)

Ngay từ **Đợt 1**, Database Schema phải được thiết kế bao quát đầy đủ các thực thể sau để các đợt sau không phải sửa cấu trúc nền tảng:

1. **Tổ chức & Nhân sự:** `Branch` (Chi nhánh, giờ mở cửa, số bồn tắm/bàn cắt, tọa độ), `User` (Khách hàng & Nhân viên, phân quyền `Role`, hạng thành viên, số dư `pawCoins`), `StaffProfile` (Chuyên môn Groomer/Bác sĩ, ca làm việc, đánh giá trung bình).
2. **Hồ sơ Thú cưng & Đồng sở hữu Gia đình (Trái tim hệ thống):** `Pet` (Thông tin cơ bản, ảnh đại diện, `equippedFrameId`, mã `qrTagCode` chống lạc, cân nặng hiện tại), `PetCoOwner` (**Chế độ "Ba Mẹ Cùng Chăm"** — liên kết nhiều thành viên gia đình cùng quản lý 1 bé), `PetWeightLog` (Lịch sử cân nặng), `PetAllergy` (Dị ứng thức ăn/thuốc), `PetGroomingFormula` (Công thức cắt lông riêng của bé), `PetAchievementBadge` (Huy hiệu *"Dũng sĩ tiêm phòng"*, khung avatar mở khóa), `PetInternalNote` (Ghi chú an toàn nội bộ chỉ nhân viên thấy).
3. **Spa, Grooming & Nội trú:** `ServiceCatalog` (Dịch vụ Spa/Khám/Lưu chuồng), `ServicePriceTier` (Giá & thời lượng phút theo loài, mức cân nặng, độ dài lông), `GroomingStyle` (Thư viện mẫu lông Lookbook), `HappyHourRule` (Khung giờ giảm giá tự động), `Appointment` (Lịch hẹn tổng), `SpaPreCheck` (Biên bản chụp ảnh da/lông 30s trước tắm & xác nhận của khách), `SpaTrackingStep` (5 bước tiến trình + ảnh Before/After), `SpaReportCard` (**"Phiếu Bé Ngoan Đi Spa"**: sao hợp tác tắm, sao dũng cảm sấy, mùi hương hôm nay, lời khen của Groomer), `BoardingDiary` (Video/nhật ký lưu chuồng hàng ngày & món thưởng mua thêm).
4. **Thú y & Sức khỏe:** `MedicalRecord` (Bệnh án, triệu chứng, chẩn đoán, tệp đính kèm/X-quang, bác sĩ phụ trách), `Prescription`, `PrescriptionItem` & `MedicationDoseLog` (Đơn thuốc, khung giờ uống nhắc báo thức, lưu `completedByUserId` để cả nhà biết ai vừa cho bé uống thuốc, sản phẩm y tế khuyên dùng), `FollowUpCheck` (Hỏi thăm & ảnh phản hồi sau 3 ngày), `VaccinationRecord` & `CareReminder` (Phác đồ nhắc tiêm chủng, tẩy giun, nhỏ gáy, tầm soát theo tuổi), `SymptomTriageFlow` (Cây câu hỏi **Đọc vị triệu chứng 30 giây - Đèn Xanh/Vàng/Đỏ**), `SosAlert` (Cảnh báo cấp cứu khẩn cấp gửi tới cơ sở gần nhất).
5. **Pet Shop, Kho & Smart Pantry:** `ProductCategory`, `Product` (Đồ ăn, đồ chơi, cát, thuốc bổ; gắn thẻ loài, nhóm tuổi, thành phần nguyên liệu để đối chiếu dị ứng, lượng ăn gợi ý gram/kg/ngày), `BranchInventory` (Tồn kho & ngưỡng cảnh báo sắp hết theo chi nhánh), `Order` & `OrderItem` (Giao tận nhà hoặc **Nhận tại quầy cùng lịch đón bé Spa**, thanh toán VietQR/COD), `SmartPantryTracker` (Theo dõi ngày mua hạt/cát & dự báo ngày hết).
6. **Gói Combo, Thành viên & Ưu đãi:** `ComboPackage` & `CustomerComboPass` & `ComboUsageLog` (Sổ tắm điện tử trả trước như Mua 10 tặng 2, trừ lượt qua QR), `PawCoinTransaction` (Lịch sử tích/đổi xu liên thông), `Voucher` & `BirthdayBoxOffer` (Ưu đãi hộp quà sinh nhật bé).
7. **Vận hành, Ca trực & Thông báo hệ thống:** `StaffSchedule` & `StaffLeave` (Ca làm việc và ngày nghỉ phép của Groomer/Bác sĩ để không nhận lịch trùng ngày nghỉ), `Notification` & `DevicePushToken` (Lưu lịch sử thông báo và token gửi Push về điện thoại), `PaymentTransaction` (Đối soát trạng thái thanh toán VietQR/COD/POS và hoàn tiền), `AuditLog` (Nhật ký thao tác quan trọng của nhân viên: sửa tồn kho, trừ lượt Combo, hủy hóa đơn).

### 4.1. Quy Tắc Xử Lý Ngoại Lệ & Thực Tế Vận Hành (Edge Cases & Business Rules)
Để phần mềm dùng được thật tại cửa hàng mà không bị rối dữ liệu, code bắt buộc tuân thủ 5 quy tắc sau:
1. **Đổi / Hủy lịch hẹn & Khách không đến (No-Show):**
   * Khách được tự đổi/hủy miễn phí trên App trước giờ hẹn `>= 2 tiếng` → Hệ thống tự giải phóng slot bồn tắm/thợ cho khách khác đặt.
   * Nếu lịch hẹn dùng **Sổ tắm Combo**: Lượt tắm chỉ bị trừ chính thức khi Lễ tân bấm **Check-in** (hoặc hoàn lại lượt tự động nếu lịch bị hủy).
2. **Khóa lịch theo Ca trực & Nghỉ phép:**
   * Thuật toán tìm slot trống phải trừ đi ngày nghỉ phép (`StaffLeave`), giờ nghỉ trưa của chi nhánh và các ca cấp cứu SOS đang chiếm bàn khám.
3. **Quản lý Tồn kho chống bán âm (Atomic Inventory):**
   * Khi đặt đơn Online hoặc bán POS tại quầy, trừ tồn kho trong Database Transaction; nếu đơn bị hủy (`CANCELLED`), tự động hoàn trả số lượng về đúng kho chi nhánh đó.
4. **Xác nhận Thanh toán & Đánh giá dịch vụ:**
   * Hỗ trợ sinh mã VietQR chuẩn Napas (kèm mã đơn tự động trong nội dung chuyển khoản) và nút xác nhận thanh toán cho Thu ngân (sẵn sàng cắm thêm Webhook ngân hàng tự động).
   * Mỗi lịch hẹn/đơn hàng hoàn tất chỉ được đánh giá sao 1 lần để chống spam điểm KPI nhân viên.
5. **Quyền riêng tư & Bảo vệ dữ liệu y tế:**
   * Khách hàng chỉ xem được thú cưng và bệnh án của chính mình; `PetInternalNote` tuyệt đối được lọc bỏ ở tầng Backend trước khi trả JSON về Mobile App; trang quét `qrTagCode` khi bé đi lạc chỉ hiện Tên bé, Ghi chú sức khỏe khẩn cấp và nút Gọi/Gửi vị trí cho chủ (không lộ địa chỉ nhà riêng).

---

## 5. Chi Tiết 8 Đợt Triển Khai & Đẩy Git (`v0.1.0` → `v1.0.0`)

---

### ĐỢT 1 (`v0.1.0`) — Khởi Tạo Nền Tảng Monorepo & Thiết Kế Toàn Bộ Database
* **Nhánh Git:** `feat/foundation-and-db`
* **Mục tiêu:** Dựng bộ khung chuẩn doanh nghiệp cho cả 4 workspace (`shared`, `api`, `admin`, `mobile`), thiết kế hoàn chỉnh Prisma Schema phủ trọn 6 nhóm nghiệp vụ và tạo bộ dữ liệu mẫu tiếng Việt phong phú.

#### Hạng mục công việc (Đã hoàn thành `v0.1.0`)
- [x] Khởi tạo Git repository, cấu hình `.gitignore`, `.editorconfig`, Prettier, ESLint, `package.json` gốc (npm workspaces) và **GitHub Actions CI (`.github/workflows/ci.yml`)** tự động kiểm tra code mỗi đợt push.
- [x] Khởi tạo `packages/shared`: Định nghĩa toàn bộ Enums (`UserRole`, `PetSpecies`, `CoatLength`, `AppointmentStatus`, `SpaStage`, `OrderFulfillmentType`, `AllergySeverity`...), bộ Design Tokens **`PAWFECT_THEME`** (mã màu Pastel Kem Sữa/Đệm Chân Hồng/Mint, bo góc, bóng đổ ấm) và Zod schemas cơ bản.
- [x] Khởi tạo `apps/api` (NestJS): Cấu hình biến môi trường, Swagger `/api/docs`, Health-check endpoint, Prisma Module, Upload Media Service (hỗ trợ lưu local khi dev & Cloudinary/S3 khi lên production) và Cron Scheduler khung cơ sở.
- [x] Viết trọn bộ `apps/api/prisma/schema.prisma` theo đúng Mục 4 (Database Blueprint).
- [x] Viết `apps/api/prisma/seed.ts` tạo dữ liệu mẫu thực tế tại Việt Nam:
  - 2 Chi nhánh mẫu, tài khoản Admin/Lễ tân/Groomer/Bác sĩ/Khách hàng mẫu.
  - Bảng giá tắm vệ sinh & cắt tỉa theo 5 mức cân nặng, thư viện mẫu lông Lookbook, danh mục vaccine, 20+ sản phẩm thức ăn/cát/đồ chơi có thông tin thành phần & khẩu phần ăn.
- [x] Khởi tạo khung sườn chạy được cho `apps/admin` (Next.js + Tailwind + Framer Motion cấu hình sẵn font `Nunito` & bảng màu `PAWFECT_THEME`) và `apps/mobile` (Expo Router + Reanimated + bộ UI động cơ sở: Jelly Paw Button nảy mềm, Paw-Walk Loader, Interactive Mascot Header ngủ ngày/đêm) kết nối thử vào `/api/health`.
- [x] Viết `README.md` tổng quan dự án và `docs/DATABASE_DESIGN.md`.

#### Kế hoạch Commit Đợt 1
1. `chore: initialize monorepo workspace, gitignore and code standards`
2. `docs: add project master plan and architecture overview`
3. `feat(shared): define domain enums, types and shared constants`
4. `feat(api): scaffold nestjs backend with swagger and prisma integration`
5. `feat(db): implement comprehensive pet care center prisma schema`
6. `feat(db): add realistic vietnamese seed data for branches, services and shop`
7. `chore(clients): scaffold nextjs admin portal and expo mobile app shells`

---

### ĐỢT 2 (`v0.2.0`) — Xác Thực Phân Quyền, Chi Nhánh & Hồ Sơ Thú Cưng (Pet ID + Smart QR Tag)
* **Nhánh Git:** `feat/auth-and-pet-profile`
* **Mục tiêu:** Hoàn thiện đăng nhập phân quyền trên cả App/Web và xây dựng "trái tim" của hệ thống là **Hồ sơ Thú cưng điện tử** kèm mã QR vòng cổ chống thất lạc và ghi chú nội bộ cho nhân viên.

#### Hạng mục công việc (Đã hoàn thành `v0.2.0`)
- [x] **Backend (`apps/api`):**
  - Module `Auth`: Đăng ký, đăng nhập SĐT/Email + mật khẩu (JWT Access/Refresh Token), Guards kiểm tra Role (`@Roles(...)`).
  - Module `Branches`: CRUD cơ sở/chi nhánh, cấu hình giờ làm việc, số bồn tắm/bàn cắt tối đa.
  - Module `Pets`: CRUD hồ sơ thú cưng của khách, chế độ **"Ba Mẹ Cùng Chăm" (`PetCoOwner` — tạo mã mời & đồng bộ quyền chăm sóc cho người thân trong gia đình)**, nhật ký cân nặng (`PetWeightLog`), danh sách dị ứng (`PetAllergy`), sinh mã định danh `qrTagCode`.
  - Endpoint công khai quét **Vòng cổ QR chống thất lạc** (`GET /public/pet-tag/:code`): Trả về thông tin liên hệ các đồng chủ nuôi (ẩn thông tin nhạy cảm), nút gửi tọa độ GPS người nhặt được và thông tin trung tâm thú y.
  - Endpoint dành riêng cho nhân viên (`PetInternalNote`): Thêm/xem cảnh báo an toàn (*"sợ máy sấy lớn"*, *"dễ cắn khi cắt móng"* — ẩn hoàn toàn với khách hàng).
- [x] **Web Quản trị (`apps/admin`):**
  - Trang Đăng nhập phân luồng giao diện theo vai trò (`ADMIN`, `RECEPTIONIST`, `GROOMER`, `VET`).
  - Quản lý Chi nhánh & Nhân sự.
  - Danh sách Khách hàng & Hồ sơ Thú cưng chi tiết (xem biểu đồ cân nặng, thành viên gia đình đồng sở hữu, dị ứng, gắn thẻ Ghi chú nội bộ, in mã QR vòng cổ).
- [x] **Mobile App (`apps/mobile`):**
  - Màn hình Onboarding minh họa thú cưng dễ thương, Đăng ký / Đăng nhập ấm áp.
  - Tab **Thú cưng của tôi**: Thiết kế dạng **"Thẻ Căn Cước Thú Cưng lật 3D 2 mặt (3D Flip Pet ID Card)"** có khung avatar tai mèo/tai cún theo loài, huy hiệu tính cách đáng yêu, mặt sau lật ra mã QR vòng cổ chống lạc; thêm/sửa bé cưng (tích hợp **nút âm thanh vịt kêu *chít chít* / lắc hạt thu hút bé nhìn vào camera**), mời người nhà **"Ba Mẹ Cùng Chăm"**, biểu đồ tăng trưởng cân nặng mượt mà, khai báo dị ứng thức ăn/thuốc.
  - Góc tiện ích nhỏ **"Âm thanh Gọi Boss & Nhạc tần số êm dịu dỗ thú cưng khi đi xe tới tiệm"** + Thanh chuyển đổi nhanh "Bé đang chọn" ở đầu Trang chủ.

---

### ĐỢT 3 (`v0.3.0`) — Đặt Lịch Spa Thông Minh, Biên Bản 30s, Lookbook & Tiến Trình Realtime
* **Nhánh Git:** `feat/spa-booking-tracker`
* **Mục tiêu:** Đưa toàn bộ trải nghiệm Spa & Grooming khác biệt nhất lên hệ thống: tự tính giá & thời lượng theo cân nặng, chọn mẫu lông Lookbook, biên bản kiểm tra da/lông trước tắm và theo dõi tiến trình 5 bước trực tiếp kèm khung ảnh Before/After.

#### Hạng mục công việc (Đã hoàn thành `v0.3.0`)
- [x] **Backend (`apps/api`):**
  - Module `SpaCatalog`: Quản lý dịch vụ tắm, vệ sinh, cắt tỉa, nhuộm, sục Ozone; cấu hình bảng giá & số phút thực hiện theo `Loài + Mức cân nặng + Độ dài lông`; quản lý thư viện `GroomingStyle` (Lookbook).
  - Thuật toán kiểm tra khung giờ trống thông minh: Dựa trên thời lượng dự kiến của bé (VD: Poodle 4kg = 60 phút, Alaska 35kg = 180 phút) đối chiếu với số bồn/số thợ Groomer trực tại chi nhánh.
  - Quy trình thực hiện Spa tại tiệm:
    1. **Biên bản 30s trước Spa (`SpaPreCheck`):** Thợ tick tình trạng lông rối/vết xước cũ/ve rận/nấm tai + đính kèm ảnh → gửi thông báo cho khách xác nhận 1 chạm trên App (và nút tạo nhanh phiếu chuyển khám Bác sĩ nếu phát hiện bệnh da liễu).
    2. **WebSocket / Realtime `SpaTrackingStep`:** Cập nhật 5 bước (*Đã tiếp nhận → Đang tắm thảo dược → Đang sấy & chải bung → Đang cắt tỉa tạo kiểu → Hoàn tất chờ đón*) + tải ảnh **Before / After**.
    3. Lưu **Công thức cắt riêng của bé (`PetGroomingFormula`)** và phát hành **"Phiếu Bé Ngoan Đi Spa" (`SpaReportCard` — chọn nhanh 5 giây điểm hợp tác tắm, dũng cảm sấy, mùi hương & lời khen của Groomer)** gửi về máy cả gia đình chủ nuôi.
- [x] **Web Quản trị (`apps/admin`):**
  - Lịch hẹn dạng Calendar cho Lễ tân (kéo thả, lọc theo chi nhánh/thợ).
  - **Màn hình Kanban Tác nghiệp Phòng Spa** (tối ưu cho iPad): Xem ghi chú an toàn + công thức cắt cũ của bé, lập biên bản Pre-check 30s, bấm chuyển bước tắm/sấy/cắt, tải ảnh Before/After & bấm cấp **"Phiếu Bé Ngoan"** 1 chạm.
- [x] **Mobile App (`apps/mobile`):**
  - Luồng Đặt lịch Spa: Chọn chi nhánh → Chọn bé → Xem giá tự động minh bạch → Chọn kiểu lông từ **Lookbook** (hoặc chọn *"Cắt theo công thức lần trước"*) → Chọn chuyên viên & khung giờ.
  - Màn hình xác nhận Biên bản kiểm tra trước Spa.
  - Màn hình **Live Spa Tracker** với **thanh tiến trình 5 dấu chân `🐾` nhún nhảy**, hoạt ảnh **bong bóng xà phòng bay lên / gió sấy / sao lấp lánh `✨`** + **Thanh kéo trượt bàn chân mèo so sánh ảnh Before/After** + Thiệp **"Phiếu Bé Ngoan Đi Spa"** đóng dấu bông hoa hồng dễ thương để Share lên Story Facebook/TikTok nhận xu thưởng.

---

### ĐỢT 4 (`v0.4.0`) — Thú Y Chuyên Sâu: Bệnh Án Điện Tử, Đơn Thuốc Nhắc Giờ, SOS & Nội Trú
* **Nhánh Git:** `feat/vet-medical-records`
* **Mục tiêu:** Số hóa toàn diện phòng khám thú y và khu lưu chuồng nội trú: từ cấp cứu SOS khẩn cấp, khám & kê đơn nhắc giờ uống thuốc tại nhà, phác đồ nhắc tiêm theo tuổi đến nhật ký video lưu chuồng mỗi ngày.

#### Hạng mục công việc (Đã hoàn thành `v0.4.0`)
- [x] **Backend (`apps/api`):**
  - Module `VetClinic`: Đặt lịch khám bệnh/tiêm phòng; lưu `MedicalRecord` (triệu chứng, nhiệt độ, cân nặng lúc khám, chẩn đoán, ảnh X-quang/xét nghiệm).
  - Module `Prescriptions`: Bác sĩ kê đơn thuốc chi tiết (sáng/trưa/tối, trước/sau ăn, số ngày) → Tự sinh danh sách lịch nhắc uống thuốc **đồng bộ thời gian thực giữa các thành viên gia đình** (ghi rõ ai vừa cho uống cữ sáng để không cho uống trùng 2 lần) + gắn danh sách **Sản phẩm/Thức ăn y tế bác sĩ khuyên dùng**; tự động tạo phiếu **Hỏi thăm sau 3 ngày (`FollowUpCheck`)**.
  - Module `LifecycleCare & Triage`: Phác đồ tự động tính lịch nhắc tiêm vaccine nhắc lại, tẩy giun 3 tháng, nhỏ gáy 1 tháng, tầm soát tuổi già; API cây quyết định **Trắc nghiệm 30 giây "Đọc Vị Triệu Chứng" (Đèn Xanh / Vàng / Đỏ)** điều hướng chuẩn xác sang Đặt lịch khám hoặc Báo động SOS.
  - Module `EmergencySOS`: Khách bấm nút SOS → Phát sự kiện Socket.IO còi báo khẩn cấp lên màn hình Lễ tân & Bác sĩ chi nhánh gần nhất kèm tóm tắt bệnh sử/dị ứng thuốc của bé.
  - Module `PetHotel`: Đặt phòng lưu trú theo ngày; nhân viên đăng `BoardingDiary` (clip ngắn/ảnh, mức độ ăn uống, vệ sinh, tâm trạng) + API cho chủ bấm mua thêm súp thưởng/đồ chơi phục vụ ngay tại chuồng.
- [x] **Web Quản trị (`apps/admin`):**
  - **Màn hình Phòng khám Bác sĩ:** Hàng đợi bệnh nhân, banner cảnh báo đỏ kèm âm báo khi có ca **SOS đang trên đường tới**, form nhập bệnh án nhanh, kê đơn thuốc mẫu, hẹn ngày tái khám/tiêm mũi kế tiếp, xem ảnh phản hồi sau 3 ngày của khách.
  - **Màn hình Quản lý Lưu chuồng:** Sơ đồ chuồng trống/đang ở, cập nhật nhật ký ăn ngủ hàng ngày và nhận yêu cầu "thưởng thêm đồ ăn tại chuồng".
- [x] **Mobile App (`apps/mobile`):**
  - Trợ lý **Trắc nghiệm 30 giây "Đọc Vị Triệu Chứng Lúc Nửa Đêm"** có minh họa dễ thương trả kết quả Đèn Giao Thông Y Tế + Nút đỏ **Cấp cứu SOS tỏa sóng Radar mềm** + **Cẩm nang sơ cứu 60 giây** (hoạt động cả khi mạng yếu).
  - Sổ sức khỏe & Tiêm chủng điện tử trong hồ sơ bé.
  - Màn hình **Đơn thuốc tương tác đồng bộ gia đình**: Tick hoàn thành từng cữ thuốc (hiện rõ *"Mẹ đã cho uống lúc 08:05"* + hoạt ảnh thú cưng nhảy cẫng khen ngợi), gửi ảnh vết thương phản hồi cho bác sĩ sau khám.
  - Màn hình **Nhật ký Lưu chuồng (Pet Hotel Story)** & nút thưởng súp thưởng từ xa cho bé.

---

### ĐỢT 5 (`v0.5.0`) — Smart Pet Shop, Quản Lý Kho, Lọc Dị Ứng & Gom Đơn Khi Đón Bé
* **Nhánh Git:** `feat/smart-pet-shop`
* **Mục tiêu:** Xây dựng hệ thống bán lẻ & quản lý kho mới hoàn toàn, đánh bại trải nghiệm mua hàng thông thường nhờ bộ lọc an toàn theo Pet ID, gợi ý mua kèm khi bé đang tắm và đếm ngược ngày hết hạt.

#### Hạng mục công việc (Đã hoàn thành `v0.5.0`)
- [x] **Backend (`apps/api`):**
  - Module `Products & Inventory`: Quản lý danh mục Đồ ăn, Cát vệ sinh, Đồ chơi, Phụ kiện, Thuốc bổ; khai báo thành phần nguyên liệu (`ingredients`), đối tượng (`species`, `ageGroup`, `weightRange`) và định mức ăn `dailyGramPerKg`; quản lý xuất-nhập-tồn kho theo từng chi nhánh (`BranchInventory`).
  - Bộ lọc thông minh theo `petId`: Tự gắn cờ `SAFE_MATCH`, `VET_RECOMMENDED` (nếu nằm trong đơn bác sĩ chỉ định của bé), hoặc `ALLERGY_WARNING` (nếu thành phần trùng với `PetAllergy` của bé).
  - Module `Orders & Payment`: Đặt hàng *Giao tận nhà* hoặc *Nhận tại quầy*; sinh mã thanh toán **VietQR** động đúng số tiền & nội dung đơn hàng hoặc COD; bán hàng trực tiếp tại quầy (POS) cho lễ tân.
  - Cơ chế **Pick-up Cross-sell (Gom đơn khi đón bé Spa):** Khi bé đang ở trạng thái *Đang tắm/Đang sấy*, API tự đề xuất các món bé sắp hết hoặc hay mua kèm ưu đãi giảm 5% nếu chọn *"Gói sẵn ở quầy lễ tân lúc đón bé"*.
  - Thuật toán **Smart Pantry (Đếm ngược ngày hết hạt/cát):** Khi đơn hàng hoàn tất có bao hạt/túi cát, hệ thống tự tính `estimatedRunOutDate` theo cân nặng của bé (hoặc tổng các bé cùng loài trong nhà) để lên lịch nhắc trước 4 ngày.
- [x] **Web Quản trị (`apps/admin`):**
  - Quản lý Sản phẩm, Nhập/Xuất kho theo chi nhánh, cảnh báo mặt hàng chạm ngưỡng tồn tối thiểu.
  - Màn hình xử lý Đơn hàng Online & Bán hàng nhanh tại quầy (POS), đánh dấu riêng các đơn **"Khách nhận lúc đón bé Spa lúc HH:mm"** để lễ tân soạn sẵn.
- [x] **Mobile App (`apps/mobile`):**
  - Tab **Cửa hàng**: Tự động cá nhân hóa kệ hàng theo bé đang chọn, hiển thị huy hiệu xanh *"An toàn / Bác sĩ khuyên dùng cho [Tên bé]"* và cảnh báo đỏ rõ ràng nếu bé bị dị ứng thành phần đó.
  - Banner thông minh trên màn hình Live Spa Tracker: *"Tiện tay mua thêm nhận ngay lúc đón bé (0đ ship + giảm 5%)"*.
  - Widget **Tủ đồ ăn của bé (Smart Pantry)**: Minh họa hoạt ảnh **đổ hạt đầy bát khi mới mua & vơi dần** theo ngày ước tính còn lại kèm nút *"Đặt lại 1 chạm"*.

---

### ĐỢT 6 (`v0.6.0`) — Sổ Tắm Điện Tử (Combo QR), Tích Xu Paw Coins, Happy Hour & Hộp Quà Sinh Nhật
* **Nhánh Git:** `feat/loyalty-and-combos`
* **Mục tiêu:** Kích hoạt cỗ máy doanh thu định kỳ và giữ chân khách hàng lâu dài cho trung tâm/chuỗi.

#### Hạng mục công việc (Đã hoàn thành `v0.6.0`)
- [x] **Backend (`apps/api`):**
  - Module `ComboPasses` (Sổ tắm & Gói sức khỏe trả trước): Tạo các gói như *"Combo 10 buổi Tắm Vệ Sinh tặng 2"*, *"Gói An Tâm 365"*; quản lý số lượt còn lại, hạn sử dụng và mã QR/OTP trừ lượt minh bạch khi check-in.
  - Module `HappyHour`: Cấu hình quy tắc giảm giá tự động theo khung giờ và thứ trong tuần (VD: Giảm 15% dịch vụ Spa khung 09:00–14:00 từ Thứ 3 đến Thứ 5) hiển thị trực tiếp trên các slot đặt lịch.
  - Module `Loyalty, Badges & Memories`: Quy tắc cộng xu **Paw Coins** tự động; mở khóa **Huy hiệu & Khung trang trí Avatar** (*"Dũng sĩ tiêm phòng không khóc"*, *"Nơ hồng thơm phức"*, *"Vương miện Boss VIP"*); tổng hợp dữ liệu cho **"Album Hành Trình Lớn Khôn" & Thiệp Tổng Kết "1 Năm Của Boss" (Pet Wrapped)** (số lần đi tắm, số kg tăng trưởng, mũi tiêm dũng cảm, tổng kg hạt đã chén).
  - Module `BirthdayBox`: Tự động phát hiện thú cưng sắp đến tuần sinh nhật để mở ưu đãi **Birthday Pet Box** cá nhân hóa theo loài & kích cỡ bé.
- [x] **Web Quản trị (`apps/admin`):**
  - Cấu hình Gói Combo, chương trình Happy Hour, tỷ lệ tích/đổi Paw Coins, Huy hiệu Dũng sĩ và Voucher.
  - Quét mã / bấm trừ lượt Sổ tắm điện tử ngay trên màn hình Check-in lễ tân (hỗ trợ cả mã từ đồng chủ nuôi trong gia đình).
- [x] **Mobile App (`apps/mobile`):**
  - Tab **Thành viên & Sổ Combo**: Thẻ thành viên pastel theo hạng, hoạt ảnh **xu Paw Coins bay vào ví**, tủ gắn **Huy hiệu & Phụ kiện khung Avatar** cho bé, **Sổ tắm điện tử có hiệu ứng Đóng Con Dấu Chân "Cộp!" (Paw Stamp Slam)** kèm mã QR trừ lượt, quầy đổi quà bằng xu.
  - Màn hình **"Album Hành Trình Lớn Khôn"** (dòng thời gian ảnh Before/After + cân nặng từ bé tới lớn) và thiệp chia sẻ **"1 Năm Của Boss"**.
  - Hiển thị nhãn giảm giá **Happy Hour (-15%)** màu vàng bánh quy nổi bật trên lịch chọn giờ + **Hộp quà Birthday Box rung lắc mời chạm mở nắp** khi tới tháng sinh nhật của bé.

---

### ĐỢT 7 (`v0.7.0`) — Dashboard Quản Trị Chuỗi, Báo Cáo Doanh Thu & Hiệu Suất Nhân Sự
* **Nhánh Git:** `feat/admin-analytics`
* **Mục tiêu:** Cung cấp bức tranh vận hành toàn diện theo thời gian thực cho chủ trung tâm/chuỗi cửa hàng.

#### Hạng mục công việc (Đã hoàn thành `v0.7.0`)
- [x] **Backend (`apps/api`):**
  - Module `Analytics`: Tổng hợp doanh thu theo ngày/tuần/tháng/chi nhánh, cơ cấu doanh thu 3 trụ cột (Spa vs Thú y vs Pet Shop), tỷ lệ lấp đầy khung giờ Spa, doanh thu thu trước từ gói Combo.
  - Thống kê hiệu suất & điểm đánh giá sao của từng Groomer và Bác sĩ (hỗ trợ tính KPI & hoa hồng minh bạch).
  - Danh sách khách hàng lâu chưa quay lại (Churn risk) và danh sách mặt hàng bán chạy / sắp hết kho.
- [x] **Web Quản trị (`apps/admin`):**
  - Trang **Executive Dashboard** với biểu đồ trực quan, bộ lọc so sánh giữa các cơ sở trong chuỗi, xuất báo cáo CSV/Excel.
  - Trang đánh giá nhân sự & phản hồi khách hàng sau dịch vụ.
- [x] **Mobile App (`apps/mobile`):**
  - Hoàn thiện tính năng Đánh giá sao & nhận xét cho từng chuyên viên Spa / Bác sĩ sau khi hoàn tất dịch vụ.
  - Trung tâm Thông báo (Notification Center) gom gọn mọi nhắc nhở: tiến trình Spa, giờ uống thuốc, lịch tiêm, sắp hết hạt, ưu đãi sinh nhật.

---

### ĐỢT 8 (`v1.0.0`) — Kiểm Thử Tổng Thể, Đóng Gói Triển Khai Thực Tế (Deploy & APK) & Bàn Giao
* **Nhánh Git:** `chore/release-v1`
* **Mục tiêu:** Đảm bảo toàn bộ hệ thống chạy mượt mà từ đầu đến cuối, sẵn sàng đưa lên môi trường Internet thật (Cloud API + Web Admin + File cài đặt điện thoại) và hoàn thiện hồ sơ dự án chuyên nghiệp trên GitHub.

#### Hạng mục công việc (Đã hoàn thành `v1.0.0`)
- [x] Kiểm thử tích hợp & Unit Tests tự động cho các luồng nghiệp vụ trọng yếu:
  1. Tạo Pet ID → Đặt lịch Spa (áp dụng Happy Hour / trừ lượt Sổ tắm Combo) → Biên bản Pre-check 30s → Tiến trình 5 bước → Gom đơn Shop nhận tại quầy → Tích Paw Coins → Đánh giá thợ.
  2. Bấm SOS / Đặt lịch Khám → Bác sĩ lập bệnh án & kê đơn → Cron Job bắn thông báo nhắc giờ uống thuốc & gợi ý mua hạt y tế an toàn không dị ứng.
  3. Kiểm thử các ca ngoại lệ: Hủy lịch hoàn lượt Combo, hủy đơn hoàn tồn kho, ẩn `PetInternalNote` khỏi API khách hàng, quét QR vòng cổ bé đi lạc.
- [x] Rà soát đồng bộ UI/UX theo đúng Mục 2.3 (Loading skeletons, Empty states, thông báo lỗi tiếng Việt rõ ràng, responsive mượt trên iPad quầy lễ tân).
- [x] Cấu hình sẵn sàng Triển khai Thực tế (Production Deployment Configs):
  - Cấu hình deploy Backend (`Dockerfile` / `render.yaml` / `railway.json`) & Migration script cho Cloud PostgreSQL.
  - Cấu hình deploy Web Admin lên Vercel (`next.config`).
  - Cấu hình **Expo EAS (`eas.json`)** để xuất bản cài đặt `.apk` cho Android và hướng dẫn chạy thử tức thì qua **Expo Go** trên cả iPhone & Android.
- [x] Hoàn thiện bộ tài liệu bàn giao trong `docs/` (`SETUP_GUIDE.md`, `DEPLOYMENT_GUIDE.md`, `API_OVERVIEW.md`, `DEMO_ACCOUNTS.md`) và cập nhật `README.md` chuẩn chỉnh.
- [x] Merge vào `main` và gắn tag phát hành chính thức `v1.0.0`.

---

## 6. Bảng Kiểm Soát Không Lệch Ý Tưởng (Anti-Drift Checklist)

> Trước khi kết thúc dự án, toàn bộ **26 tiêu chuẩn & tính năng đặc trưng** dưới đây phải có mặt đầy đủ trong code:

| # | Tính năng đặc trưng tạo khác biệt | Nằm ở Đợt | Trạng thái |
| :-: | :--- | :-: | :-: |
| 1 | Giao diện chuẩn **Pawfect Pastel & Warm Cream** (Nền kem sữa, chữ nâu cacao, hồng đệm chân, font tròn `Nunito`, thẻ Căn cước Pet ID & minh họa thú cưng xuyên suốt) | Đợt 1 → 8 | [x] |
| 2 | **Hệ thống 10 Hoạt ảnh Thú cưng 60fps** (Nút nảy Jelly Paw, Loading dấu chân bước đi, Mascot thức/ngủ theo giờ, Lật thẻ Pet ID 3D, Bong bóng tắm/Sao lấp lánh, Kéo trượt Before/After, Đóng dấu chân Cộp!, Mưa xương thưởng & Mở hộp quà sinh nhật) | Đợt 1 → 6 | [x] |
| 3 | Hồ sơ thú cưng trung tâm (Pet ID) + Biểu đồ cân nặng + Khai báo dị ứng | Đợt 2 | [x] |
| 4 | **Chế độ "Ba Mẹ Cùng Chăm" (Đồng sở hữu gia đình)** — cùng nhận thông báo Spa, quét QR đón bé & chống cho uống thuốc trùng liều | Đợt 2 & 4 | [x] |
| 5 | **Tiện ích "Âm thanh Gọi Boss nhìn Camera"** (tiếng vịt chít chít, lắc hạt) & **Nhạc tần số êm dịu dỗ thú cưng đi xe** | Đợt 2 | [x] |
| 6 | Vòng cổ QR chống thất lạc (Trang quét công khai + gửi vị trí GPS cho chủ) | Đợt 2 | [x] |
| 7 | Ghi chú an toàn nội bộ cho nhân viên (ẩn với khách, đồng bộ toàn chuỗi) | Đợt 2 | [x] |
| 8 | Tự động tính giá & thời lượng chiếm bồn Spa theo Loài + Cân nặng + Độ dài lông | Đợt 3 | [x] |
| 9 | Biên bản chụp ảnh kiểm tra da/lông 30 giây trước khi Spa & chuyển khám Thú y nhanh | Đợt 3 | [x] |
| 10 | Thư viện mẫu lông Lookbook & Lưu "Công thức cắt riêng của bé" cho các lần sau | Đợt 3 | [x] |
| 11 | Theo dõi tiến trình Spa 5 bước dấu chân `🐾` Realtime + Ảnh ghép Before/After dán khung sticker | Đợt 3 | [x] |
| 12 | **"Phiếu Bé Ngoan Đi Spa"** đóng dấu bông hoa hồng sau mỗi buổi tắm tỉa (Share khoe mạng xã hội 1 chạm) | Đợt 3 | [x] |
| 13 | Đơn thuốc tương tác nhắc giờ cho uống thuốc tại nhà (đồng bộ cả nhà) + Hỏi thăm kèm ảnh sau 3 ngày | Đợt 4 | [x] |
| 14 | Phác đồ tự động nhắc tiêm chủng, tẩy giun, nhỏ gáy, tầm soát tuổi già theo ngày sinh | Đợt 4 | [x] |
| 15 | **Trắc nghiệm 30 giây "Đọc Vị Triệu Chứng Lúc Nửa Đêm"** (Đèn Giao Thông Xanh / Vàng / Đỏ) | Đợt 4 | [x] |
| 16 | Nút Cấp cứu SOS báo động tới phòng khám gần nhất + Cẩm nang sơ cứu 60 giây | Đợt 4 | [x] |
| 17 | Nhật ký lưu chuồng hàng ngày (Pet Hotel Diary) + Mua thêm súp thưởng tại chuồng từ xa | Đợt 4 | [x] |
| 18 | Bộ lọc sản phẩm An toàn / Cảnh báo đỏ dị ứng / Nhãn xanh Mint "Bác sĩ khuyên dùng" | Đợt 5 | [x] |
| 19 | Gợi ý "Tiện tay gom đơn nhận tại quầy" ngay trong lúc khách đang chờ bé tắm Spa | Đợt 5 | [x] |
| 20 | Smart Pantry — Minh họa bát ăn vơi dần & đếm ngược ngày sắp hết hạt/cát để nhắc đặt lại | Đợt 5 | [x] |
| 21 | Sổ tắm điện tử dạng **Thẻ Đóng Dấu Chân (Paw Stamp Card)** trừ lượt bằng mã QR | Đợt 6 | [x] |
| 22 | Giá linh hoạt giờ thấp điểm (Happy Hour) tự động kéo khách sang ngày thường | Đợt 6 | [x] |
| 23 | Tích xu xương thưởng (Paw Coins) liên thông Spa - Thú y - Shop & Hộp quà sinh nhật (Birthday Box) | Đợt 6 | [x] |
| 24 | **Huy hiệu "Dũng Sĩ Thú Cưng" & Tủ Phụ kiện trang trí Khung Avatar** (Nơ hồng, Dũng sĩ tiêm phòng, Vương miện) | Đợt 6 | [x] |
| 25 | **"Album Hành Trình Lớn Khôn"** & Thiệp tổng kết **"1 Năm Của Boss" (Pet Wrapped)** | Đợt 6 | [x] |
| 26 | Dashboard quản trị chuỗi đa chi nhánh, quản lý tồn kho & thống kê hiệu suất thợ/bác sĩ | Đợt 7 | [x] |
| 27 | **Bộ Nhận Diện Thương Hiệu & Hệ 24 Biểu Tượng Vector Thú Cưng Riêng (Bespoke Pet SVG Icons & 3D Clay App Icon)** — Loại bỏ 100% Emoji thô trên thanh điều hướng & nút chức năng | Đợt 9 → 11 | [x] |
| 28 | **Ngôn ngữ Thiết kế UI/UX Pro Max (Soft Claymorphism + iOS Frosted Glass + Bento Grid 2 cột + Ảnh sắc nét)** | Đợt 9 → 11 | [x] |
| 29 | **Sân khấu Thú cưng 3D Đất Sét Tương tác Thời gian thực (`Three.js` + `expo-gl`)** — Cún Poodle 3D, Mèo Anh 3D, Corgi 3D có mắt bóng phản sáng, thở & vẫy đuôi, gắn phụ kiện Vương miện / Nơ hồng 3D thật | Đợt 9 | [x] |
| 30 | **Hệ thống 6 Cử chỉ & Cảm biến Vật lý 3D trên iPhone:** Nghiêng máy Gyroscope nhìn theo & ánh kim Hologram thẻ Pet ID, Lắc máy gọi ăn, Búng bánh thưởng/bóng len 3D, Xoa đầu / Nhấn giữ phơi bụng hồng rung Purr Haptics / Chạm đúp High-Five / Pinch Zoom & Xoay 360° | Đợt 9 | [x] |
| 31 | **Phòng Tắm Xà Phòng 3D Tương Tác (`Interactive 3D Spa Bath`)** — Tự tay chà bông tắm tạo bọt 3D trắng xóa, xả vòi sen & sấy lấp lánh trên Live Spa Tracker | Đợt 9 & 10 | [x] |
| 32 | **Đại tu đồng bộ toàn bộ màn hình Mobile (`Qiaomu UI` + `Animate UI` + Nhân vật hoạt hình 3D Pixar đa tư thế) & Web Quản trị 4 Cổng Cô lập (`v2.0.0`)** | Đợt 10 → 12 | [x] |

---

## 7. Giai Đoạn II (`v1.1.0` → `v2.0.0`) — Đại Tu Giao Diện "UI/UX Pro Max", Bộ Logo/Icon Thú Cưng Thiết Kế Riêng & Sân Khấu Tương Tác 3D

### ĐỢT 9 (`v1.1.0`) — Thiết Kế Bộ Logo/Biểu Tượng Thú Cưng, Engine Thú Cưng 3D 6 Cử Chỉ & Nâng Cấp Bento Home / Glass TabBar / 3D Spa
* **Nhánh Git:** `feat/brand-icons-and-3d-pet-engine`
* **Mục tiêu:** Lột xác hoàn toàn cảm nhận thị giác & xúc giác ngay khi mở trên iPhone (Expo Go SDK 58): Bộ Logo & 24 Biểu tượng Vector Thú cưng độc quyền, Sân khấu Thú cưng 3D WebGL điều khiển bằng 6 cử chỉ cảm biến vật lý, Thẻ Pet ID ánh kim Hologram, Thanh điều hướng Kính mờ nổi (Frosted Glass TabBar) và Trang chủ Bento Grid.

#### Hạng mục công việc (Đã hoàn thành `v1.1.0`)
- [x] **Thiết kế Nhận diện Thương hiệu & Hệ Biểu tượng Thú cưng độc quyền (`PetBrandIcons`):**
  - App Icon 1024x1024 & Splash Artwork phong cách **3D Soft Claymorphism** (`apps/mobile/assets/icon.png`, `splash-art.png`, `apps/admin/public/logo-3d.png`).
  - Thiết kế Vector SVG **`PawfectLogoMark`** (Đệm chân trái tim lồng tai cún & mèo) + **24 Biểu tượng Vector Duotone Thú cưng bo tròn** (*Ngôi nhà chuồng ấm, Kéo & lược Spa, Ống nghe tim Thú y, Bát hạt xương cá, Vương miện Boss, Vòng cổ QR, Khiên cấp cứu SOS, Bông tắm xà phòng, Bánh quy xương, Cá hồi, Bóng len...*) thay thế triệt để Emoji hệ thống.
- [x] **Engine Thú Cưng 3D Đất Sét Mềm (`Pet3DInteractiveStage.tsx` — `expo-gl` + `Three.js` + `expo-sensors`):**
  - Dựng mô hình 3D Chibi Clay chi tiết cho **Poodle bông xù (Mochi)**, **Mèo Anh mũm mĩm (Lu)** và **Corgi mông tròn** với ánh sáng Studio 3 điểm, mắt đen bóng có điểm phản quang, má hồng, nhịp thở tự nhiên, vẫy đuôi và chế độ cuộn tròn ngủ đêm.
  - Gắn phụ kiện 3D thật trực tiếp lên đầu bé (*Vương miện vàng đính ngọc*, *Nơ hồng lụa Spa*, *Khăn choàng Dũng sĩ tiêm phòng*).
  - Tích hợp trọn bộ **6 nhóm cử chỉ & cảm biến vật lý iPhone**:
    1. **Gyroscope Parallax:** Nghiêng iPhone → đầu & mắt bé 3D nghiêng nhìn theo + mặt thẻ Pet ID 3D lấp lánh dải **Hologram 7 màu**.
    2. **Accelerometer Shake:** Lắc nhẹ iPhone → rung xóc hạt, bé dựng tai chạy nhào sát camera xin ăn.
    3. **Drag & Fling 3D Treats/Toys:** Búng bánh quy xương, cá hồi hoặc quả bóng len 3D vào sân khấu cho bé nhảy lên đớp gọn & bắn hạt tim 3D.
    4. **Multi-Zone Touch & Purr Haptics:** Vuốt đỉnh đầu (cụp tai cười tít), Nhấn giữ gãi bụng (lật ngửa phơi bụng hồng + rung Haptic nhịp tiếng mèo gừ), Chạm đúp 2 lần (Paw High-Five đập chân lên màn hình), Vuốt xoay 360° & Pinch-to-Zoom.
    5. **Interactive 3D Bath Scrubbing:** Chế độ bồn tắm gỗ 3D trên màn hình **Live Spa Tracker** cho phép chà ngón tay tạo bọt xà phòng 3D trắng xóa, xả nước & sấy sao lấp lánh.
    6. **Swipe Pet Stage & Frosted Glass Bottom Sheet:** Vuốt chuyển bé trên sân khấu 3D & ngăn kéo kính mờ đàn hồi lò xo.
- [x] **UI/UX Pro Max Kit & Nâng cấp ngay các màn hình cốt lõi trên iPhone:**
  - `ClayCard`, `ClayButton`, `FrostedGlassTabBar` (`expo-blur` + `expo-linear-gradient`), `HologramPetIdCard`.
  - Thiết kế lại **Trang chủ Bento Grid (`index.tsx`)**, **Thanh điều hướng nổi (`_layout.tsx`)**, **Live Spa 3D (`spa-tracker.tsx`)** và **Hồ sơ Thẻ Pet ID Hologram (`pets.tsx`)**.

---

### ĐỢT 10 (`v1.2.0`) — Khóa Chặt Bảo Mật Production, Đăng Nhập Google OAuth, Lưu Hồ Sơ Khách & Tách Biệt Tuyệt Đối 4 Cổng Nhân Sự
* **Nhánh Git:** `feat/security-google-auth-and-role-portals`
* **Mục tiêu:** Giải quyết triệt để bài toán bảo mật thương mại, chống lộ dữ liệu khách VIP giữa các bộ phận, tích hợp Google Sign-In 1 chạm, lưu hồ sơ & sổ địa chỉ khách hàng lâu dài và tách riêng 4 không gian làm việc cho Chủ chuỗi / Lễ tân / Chuyên viên Spa / Bác sĩ.
* **Hạng mục công việc (Đã hoàn thành `v1.2.0`):**
  - [x] **Nâng cấp Cơ sở dữ liệu & Hợp đồng Bảo mật (`schema.prisma` & `@pawfect/shared`):**
    - Mở rộng `User` hỗ trợ `googleId`, `authProvider` (`LOCAL` / `GOOGLE`), `birthDate`, `defaultBranchId`, `notifyMedication`, `notifySmartPantry`, `lastLoginAt`; thêm bảng **`CustomerAddress`** (Sổ địa chỉ giao hàng lưu sẵn Nhà riêng / Công ty).
    - Định nghĩa ma trận phân quyền cứng **`ROLE_PORTAL_ACCESS_MATRIX`** và hàm bảo mật **`maskCustomerPhoneForRole`** (tự động che SĐT khách thành `0912***678` đối với `GROOMER` để chống sao chép danh bạ khách VIP).
  - [x] **Backend Bảo mật Đa lớp, Google Sign-In & Lưu Hồ sơ Khách (`apps/api`):**
    - `POST /api/auth/google`: Xác thực `idToken` chuẩn Google OAuth 2.0 (tự động liên kết tài khoản SĐT cũ trùng Email hoặc khởi tạo hồ sơ khách hàng mới kèm ảnh đại diện Google).
    - `AuthRateLimitGuard`: Chống tấn công dò mật khẩu Brute-force (khóa tạm IP/tài khoản khi thử sai liên tiếp).
    - **Branch Isolation & Staff RBAC Management:** Lễ tân, Groomer, Bác sĩ chỉ truy xuất được lịch hẹn/đơn hàng thuộc đúng `branchId` công tác của mình; API riêng cho `ADMIN` tạo/khóa tài khoản nhân viên & điều chuyển chi nhánh (`/api/auth/staff-accounts`).
    - Module **`CustomerProfile`** (`GET/PATCH /api/customers/me`, `POST/PATCH/DELETE /api/customers/me/addresses`): Lưu hồ sơ cá nhân, cơ sở yêu thích, tùy chọn thông báo và sổ địa chỉ giao hàng đồng bộ lâu dài.
  - [x] **Web Portal: Next.js Security Middleware & 4 Cổng Tác Nghiệp Cô Lập (`apps/admin`):**
    - **`middleware.ts` khóa cửa 100%:** Mọi truy cập khi chưa đăng nhập bị đẩy thẳng về `/login`; nhân viên cố gõ URL của phòng ban khác (VD: Groomer gõ `/dashboard` hoặc `/vet-clinic`) bị chặn cứng ở tầng Edge Middleware và chuyển về đúng cổng của mình.
    - **4 Cổng Giao diện Riêng Biệt (4 Isolated Role Workspaces):**
      1. `/portal/admin` — **Cổng Chủ Chuỗi**: Doanh thu, KPI & Lương, Quản lý Nhân sự & Phân quyền, Chi nhánh, Cấu hình Khuyến mãi.
      2. `/portal/reception` — **Quầy Lễ Tân & POS (Theo chi nhánh)**: Lịch hẹn cơ sở, Quét QR Sổ tắm, Thu ngân POS & Soạn đơn khách đón bé.
      3. `/portal/groomer` — **iPad Phòng Tắm Spa**: Chỉ hiện ca tắm trong ngày, cảnh báo an toàn nội bộ, Pre-check 30s, kéo bước 1→5 & Phiếu Bé Ngoan (ẩn toàn bộ doanh thu & che SĐT khách).
      4. `/portal/vet` — **Buồng Khám Bác Sĩ & SOS**: Hàng đợi khám lâm sàng, Còi SOS, Bệnh án, Kê đơn thuốc & Tái khám 3 ngày.

---

### ĐỢT 11 (`v1.3.0`) — Tái Thiết Kế Toàn Diện UX/UI & Logic Mobile App Chuẩn iOS Hiện Đại (Google Login, Secure Profile & Full-Bleed Pet Room)
* **Nhánh Git:** `feat/modern-ios-mobile-redesign`
* **Hạng mục công việc (Đã hoàn thành `v1.3.0`):**
  - [x] **Auth Gate & Lưu Phiên Mã Hóa (`expo-secure-store`):** Mở app bắt buộc đi qua luồng Welcome / Google Sign-In 1 chạm / Đăng nhập thật; lưu phiên bền vững qua Keychain iOS; đồng bộ trạng thái thật của từng bé (không bày dữ liệu ảo hỗn độn).
  - [x] **Trang Chủ Chuẩn iOS HIG ("1 Màn Hình = 1 Trọng Tâm", Siêu Thoáng & Đáng Yêu):** Căn phòng thú cưng tràn viền (Full-Bleed Pastel Room) với nhân vật 3D Clay kết xuất sắc sảo như Pixar/PopMart + tương tác mượt, 4 nút tròn lối tắt tinh tế và thẻ **Live Activity Pill** chỉ trượt lên khi thực sự có lịch tắm/cữ thuốc.
  - [x] **Tách Luồng Wizard & E-commerce Hiện Đại:** Wizard Đặt lịch Spa 3 bước gọn gàng, Kệ hàng Pet Shop lưới 2 cột có ảnh thật + Bottom Sheet giỏ hàng, và Tab **Hồ Sơ Của Tôi & Sổ Địa Chỉ Giao Hàng**.

---

### ĐỢT 12 (`v2.0.0`) — Đại Tu Mỹ Thuật "Qiaomu UI + Animate UI" & Sân Khấu Hoạt Hình 3D Pixar Đa Tư Thế Toàn Hệ Thống
* **Nhánh Git:** `feat/qiaomu-animate-ui-v2`
* **Hạng mục công việc (Đã hoàn thành `v2.0.0`):**
  - [x] **Qiaomu UI ("Anti-AI-Slop") & Animate UI 60fps Motion Primitives (`AnimateUiPrimitives.tsx`):** Nạp bộ font chữ bo tròn `Nunito` (`@expo-google-fonts/nunito`), thanh tab trượt lò xo `AnimatedSegmentedTabs`, phản hồi nảy xúc giác `TactilePressable`, bộ đếm số lăn `AnimatedCoinCounter`, nhịp điệu Bento bất đối xứng + Dynamic Island Live Spa và loại bỏ 100% Emoji thô trên toàn bộ các màn hình Mobile (`index`, `booking`, `shop`, `vet-care`, `loyalty`, `pets`, `login`, `profile`).
  - [x] **Sân khấu Thú cưng Hoạt hình 3D Pixar Đa Tư Thế (`FullBleedPetSanctuary.tsx`):** Kết xuất lông tơ & đôi mắt long lanh chuẩn phim hoạt hình Disney/Pixar cho cún Mochi (tư thế ngồi tắm nắng & tư thế lăn ngửa phơi bụng cười tít mắt khi nhấn giữ gãi bụng Purr Haptics) và mèo Anh Bơ thắt nơ bạc hà, kèm hiệu ứng ném bánh thưởng bay vòng cung 3D, hạt bụi nắng lơ lửng và nghiêng 3D Gyroscope Parallax.
  - [x] Bộ kiểm thử tự động E2E (`14/14` pass) cho Google Auth, Lưu hồ sơ/địa chỉ khách, Chặn vượt quyền RBAC 4 cổng, Khóa dữ liệu chi nhánh & Che SĐT khách; gắn tag chính thức **`v2.0.0`**.

---

### ĐỢT 13 (`v2.1.0`) — Động Cơ Vận Hành Đa Cơ Sở Bền Vững, Tài Khoản & Google OAuth Thật, Khóa Phân Quyền 3 Chi Nhánh & Thông Báo Realtime 2 Chiều Toàn Hệ Thống
* **Nhánh Git:** `feat/live-multibranch-rbac-realtime`
* **Hạng mục công việc (Đã hoàn thành `v2.1.0`):**
  - [x] **Embedded Persistent Multi-Branch Store & Realtime Hub (`LiveCenterStoreService` — `apps/api/data/pawfect-live-center.json`):** Máy chủ `@pawfect/api` tự động vận hành trên `0.0.0.0:4000` (cho phép iPhone thực qua Wi-Fi LAN kết nối trực tiếp không cần cài PostgreSQL/Docker ngoài, đồng thời tự động chuyển sang Prisma khi cấu hình `DATABASE_URL`).
  - [x] **Tạo Tài Khoản Thật & Đăng Nhập Google Thật (`scrypt` + JWT + Google OAuth Sheet/Browser):** Khách hàng tạo tài khoản mới trên iPhone lưu bền vững trên máy chủ, đăng xuất/đăng nhập lại trên mọi thiết bị và bắn thông báo Realtime cho Admin & Lễ tân; nhân sự mới do Admin cấp đăng nhập được ngay.
  - [x] **Phân Quyền Cô Lập Từng Cơ Sở (`Quận 1` / `Thảo Điền` / `Phú Mỹ Hưng Q.7`) & Toàn Quyền Admin:** Nhân viên (`RECEPTIONIST`, `GROOMER`, `VET`) bị khóa cứng vào đúng cơ sở công tác (chặn cứng thao tác liên cơ sở `ForbiddenException`); `ADMIN` có bộ chuyển đổi `Toàn chuỗi (3 cơ sở)` hoặc lọc từng cơ sở trên Header, điều chuyển chi nhánh & khóa nhân sự tức thì.
  - [x] **Thông Báo Đẩy Realtime 2 Chiều (`SSE /api/live/stream` + `Long-Polling <5ms /api/live/wait`):** Kết nối tức thì từ Khách hàng ↔ Lễ tân / Groomer / Bác sĩ đúng cơ sở ↔ Chủ chuỗi Admin, kèm Chuông & Ngăn kéo thông báo trên Web, Banner thông báo nổi kiểu Dynamic Island trên iPhone và **17/17 bài kiểm thử E2E vượt qua 100%**.
