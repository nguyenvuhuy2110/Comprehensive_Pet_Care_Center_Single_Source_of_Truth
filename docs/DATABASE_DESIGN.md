# 🗄️ Thiết Kế Cơ Sở Dữ Liệu Tổng Thể — Pawfect Care Center

Tài liệu này mô tả chi tiết sơ đồ thực thể (ERD) và mối quan hệ giữa **7 phân hệ dữ liệu** trong `apps/api/prisma/schema.prisma`, đảm bảo phục vụ trọn vẹn từ Đợt 1 (`v0.1.0`) tới Đợt 8 (`v1.0.0`).

---

## 1. Sơ Đồ Quan Hệ Cốt Lõi (Mermaid ERD)

```mermaid
erDiagram
    Branch ||--o{ StaffProfile : "quản lý nhân sự"
    Branch ||--o{ Appointment : "tiếp nhận lịch"
    Branch ||--o{ BranchInventory : "lưu tồn kho"
    Branch ||--o{ SosAlert : "nhận báo động SOS"

    User ||--o{ Pet : "sở hữu chính"
    User ||--o{ PetCoOwner : "đồng sở hữu gia đình"
    User ||--o{ Appointment : "đặt lịch"
    User ||--o{ Order : "mua sắm"
    User ||--o{ CustomerComboPass : "mua sổ tắm Combo"
    User ||--o{ PawCoinTransaction : "tích & đổi xu"

    Pet ||--o{ PetCoOwner : "Ba Mẹ Cùng Chăm"
    Pet ||--o{ PetWeightLog : "biểu đồ cân nặng"
    Pet ||--o{ PetAllergy : "cảnh báo dị ứng"
    Pet ||--o| PetGroomingFormula : "công thức cắt lông riêng"
    Pet ||--o{ PetInternalNote : "ghi chú an toàn cho thợ"
    Pet ||--o{ PetAchievementBadge : "huy hiệu Dũng sĩ"
    Pet ||--o{ Appointment : "lịch Spa & Khám"
    Pet ||--o{ MedicalRecord : "bệnh án điện tử"
    Pet ||--o{ VaccinationRecord : "sổ tiêm chủng"
    Pet ||--o{ SmartPantryTracker : "đếm ngược ngày hết hạt"

    Appointment ||--o| SpaPreCheck : "biên bản da lông 30s"
    Appointment ||--o{ SpaTrackingStep : "5 bước dấu chân"
    Appointment ||--o| SpaReportCard : "Phiếu Bé Ngoan Đi Spa"
    Appointment ||--o{ BoardingDiary : "nhật ký lưu chuồng"
    Appointment ||--o{ Order : "gom đơn nhận lúc đón bé"

    MedicalRecord ||--o| Prescription : "kê đơn thuốc"
    Prescription ||--o{ PrescriptionItem : "chi tiết thuốc & giờ uống"
    PrescriptionItem ||--o{ MedicationDoseLog : "ai trong nhà vừa cho uống"
    MedicalRecord ||--o| FollowUpCheck : "hỏi thăm sau 3 ngày"
```

---

## 2. Phân Nhóm Thực Thể Chi Tiết (34 Bảng)

### Nhóm 1: Tổ chức, Chi nhánh & Nhân sự
- `Branch`: Cơ sở/chi nhánh, giờ mở cửa, giờ nghỉ trưa, số bồn tắm (`maxBathTubs`), số bàn cắt (`maxGroomingTables`), số phòng khám (`maxVetRooms`), số chuồng nội trú (`maxHotelCages`), tọa độ GPS.
- `User`: Khách hàng & nhân viên (`CUSTOMER`, `RECEPTIONIST`, `GROOMER`, `VET`, `ADMIN`), hạng thẻ (`MembershipTier`), số dư `pawCoins`.
- `StaffProfile`: Gắn nhân viên với chi nhánh, chuyên môn, tiểu sử, điểm sao trung bình (`ratingAvg`).
- `StaffSchedule` & `StaffLeave`: Ca trực theo thứ trong tuần và đơn nghỉ phép để thuật toán đặt lịch tự khóa slot.

### Nhóm 2: Hồ sơ Thú cưng (Pet ID) & Đồng sở hữu Gia đình
- `Pet`: Tên, loài, giống, giới tính, ngày sinh, cân nặng hiện tại, độ dài lông (`CoatLength`), triệt sản, tính cách, khung Avatar đang đeo (`equippedFrameCode`), mã vòng cổ chống lạc `qrTagCode` (duy nhất).
- `PetCoOwner`: Liên kết vợ/chồng/người thân cùng quản lý bé (*"Ba Mẹ Cùng Chăm"*), kèm mã mời `inviteCode`.
- `PetWeightLog`: Lịch sử đo cân nặng theo thời gian.
- `PetAllergy`: Dị ứng thức ăn/thuốc/sữa tắm kèm mức độ (`MILD`, `MODERATE`, `SEVERE`) để đối chiếu tự động ở Pet Shop & Phòng khám.
- `PetGroomingFormula`: Lưu thông số lưỡi tông đơ lưng/bụng/chân, kiểu tai/đuôi, mùi nước hoa yêu thích.
- `PetInternalNote`: Cảnh báo an toàn nội bộ chỉ hiển thị cho nhân viên/bác sĩ (ẩn tuyệt đối khỏi API khách hàng).
- `AvatarBadgeCatalog` & `PetAchievementBadge`: Danh mục và các huy hiệu/khung Avatar bé đã mở khóa (*Dũng sĩ tiêm phòng*, *Nơ hồng thơm phức*, *Vương miện Boss VIP*).

### Nhóm 3: Spa, Grooming & Lưu trú (Pet Hotel)
- `ServiceCatalog` & `ServicePriceTier`: Danh mục dịch vụ và bảng giá + số phút làm thực tế theo `species + minWeightKg..maxWeightKg + coatLength`.
- `GroomingStyle`: Thư viện mẫu lông **Lookbook** theo giống loài.
- `HappyHourRule`: Quy tắc tự động giảm giá giờ thấp điểm (VD: Thứ 3–Thứ 5, `09:00–14:00`, giảm `15%`).
- `Appointment`: Lịch hẹn tổng hợp (Spa / Thú y / Lưu chuồng), hỗ trợ gắn mã giảm giá Happy Hour hoặc trừ lượt Sổ tắm Combo.
- `SpaPreCheck`: Biên bản 30s chụp ảnh da/lông trước tắm, khách bấm xác nhận 1 chạm trên app, có cờ chuyển khám bác sĩ nhanh (`referToVet`).
- `SpaTrackingStep`: Lưu mốc thời gian 5 bước dấu chân `🐾` và bộ ảnh `beforeImageUrl` / `afterImageUrl`.
- `SpaReportCard`: **"Phiếu Bé Ngoan Đi Spa"** (điểm hợp tác bồn tắm, điểm dũng cảm máy sấy, mùi hương hôm nay, lời nhắn của cô Groomer).
- `BoardingDiary`: Nhật ký video/ảnh hàng ngày khi gửi lưu chuồng nội trú kèm đánh giá ăn uống, vệ sinh, tâm trạng.

### Nhóm 4: Thú y, Đơn thuốc Đồng bộ Gia đình, Triệu chứng 30s & SOS
- `MedicalRecord`: Bệnh án điện tử, cân nặng & thân nhiệt lúc khám, triệu chứng, chẩn đoán, tệp đính kèm (X-quang, xét nghiệm).
- `Prescription` & `PrescriptionItem`: Đơn thuốc tương tác quy định liều lượng, mảng giờ uống trong ngày (`scheduleTimes`, VD: `["08:00", "20:00"]`), số ngày uống, kèm sản phẩm y tế khuyên dùng.
- `MedicationDoseLog`: Nhật ký từng cữ uống thuốc có lưu `completedByUserId` (*"Mẹ vừa cho uống lúc 08:05"*) để người nhà không cho uống trùng liều.
- `FollowUpCheck`: Phiếu tự động hỏi thăm tình trạng bé sau 3 ngày khám kèm ảnh phản hồi của chủ và nhận xét của bác sĩ.
- `VaccinationRecord` & `CareReminder`: Sổ tiêm chủng và bộ nhắc lịch tự động theo vòng đời (vaccine, tẩy giun, nhỏ gáy, xét nghiệm máu tuổi già).
- `SymptomTriageFlow`: Cây câu hỏi trắc nghiệm 30s *"Đọc vị triệu chứng lúc nửa đêm"* trả kết quả Đèn Xanh / Vàng / Đỏ.
- `SosAlert`: Tín hiệu cấp cứu khẩn cấp phát trực tiếp lên màn hình phòng khám gần nhất.

### Nhóm 5: Smart Pet Shop, Kho Đa Chi Nhánh & Smart Pantry
- `ProductCategory` & `Product`: Sản phẩm có mảng thành phần nguyên liệu (`ingredients` để đối chiếu dị ứng), loài phù hợp, nhóm tuổi, khối lượng tịnh (`packageWeightGrams`) và định mức ăn (`dailyGramPerKg`).
- `BranchInventory`: Số lượng tồn kho thực tế và ngưỡng cảnh báo sắp hết (`lowStockThreshold`) tại từng chi nhánh.
- `Order` & `OrderItem`: Hỗ trợ giao tận nhà, bán POS tại quầy, thưởng súp tại chuồng nội trú và đặc biệt là **`SPA_PICKUP_BUNDLE` (Gom đơn nhận tại quầy khi đón bé đi Spa — giảm 5% + 0đ ship)**.
- `SmartPantryTracker`: Tự tính khẩu phần gram/ngày và ngày dự kiến hết bao hạt/túi cát (`estimatedRunOutDate`) để nhắc đặt lại trước 4 ngày.

### Nhóm 6 & 7: Sổ Tắm Combo, Paw Coins, Sinh Nhật & Hạ tầng Vận hành
- `ComboPackage`, `CustomerComboPass` & `ComboUsageLog`: Sổ tắm điện tử trả trước (*Mua 10 tặng 2*), đóng dấu chân và trừ lượt bằng QR khi Check-in (tự hoàn lượt nếu hủy lịch hợp lệ).
- `PawCoinTransaction`, `Voucher` & `BirthdayBoxOffer`: Lịch sử tích/tiêu xu xương thưởng, mã khuyến mãi và hộp quà sinh nhật cá nhân hóa.
- `Review`: Đánh giá sao cho từng Groomer/Bác sĩ (khóa `unique` theo `appointmentId` chống spam KPI).
- `Notification`, `DevicePushToken`, `PaymentTransaction`, `AuditLog` & `SystemMeta`: Thông báo đẩy, đối soát giao dịch VietQR/COD và nhật ký kiểm toán thao tác nhạy cảm của nhân viên.
