# Jetly – Hệ thống Đặt vé & Quản lý Chuyến bay (Airlines Reservation System)

## 1. Giới thiệu dự án

**Jetly – Airlines Reservation System (ARS)** là ứng dụng web full-stack hỗ trợ hãng hàng không quản lý lịch bay, kho ghế và toàn bộ vòng đời đặt vé của hành khách theo chuẩn kiến trúc 3 tầng (**React + TypeScript** / **ASP.NET Core Web API** / **SQL Server**).

### Tính năng chính cho Khách hàng & Khách vãng lai (User / Guest)
- **Phân quyền truy cập linh hoạt (SRS 3.1 – 3.2):** Hỗ trợ đăng nhập thành viên, đăng ký tài khoản mới (tự động khởi tạo `SkyMiles = 0`) hoặc tiếp tục tra cứu với tư cách khách vãng lai (`Guest`).
- **Tìm kiếm chuyến bay thông minh (SRS 3.3):**
  - Xử lý trùng tên thành phố theo vùng/quốc gia (ví dụ: *Springfield, Illinois* vs *Springfield, Missouri*).
  - Gợi ý thành phố phục vụ gần nhất kèm khoảng cách (miles/km) khi thành phố nhập chưa có đường bay trực tiếp (ví dụ: *Boston → New York*).
  - Tìm chuyến bay thẳng và tự động gợi ý tuyến nối chuyến kèm điểm trung chuyển khi không có bay thẳng (ví dụ: *Sydney → Dubai → London*).
  - Hỗ trợ tìm theo một ngày hoặc khoảng ngày, một chiều (`OneWay`) hoặc khứ hồi (`RoundTrip`), theo hạng ghế (`First Class`, `Business Class`, `Club Class`) và tùy chọn hút thuốc (`Smoking` / `Non-smoking`).
  - Quy đổi giờ khởi hành/đến theo múi giờ địa phương từng thành phố, tính giá vé động theo thời điểm đặt và hiển thị bảng chính sách hoàn hủy vé.
- **Đặt vé, Giữ chỗ & Quản lý vé (SRS 3.4 – 3.9):**
  - **Giữ chỗ miễn phí (`Blocked`):** Cho phép giữ chỗ khi ngày khởi hành còn trên 14 ngày; tự động nhắc nhở trước 3 tuần và tự hủy nếu quá hạn 2 tuần.
  - **Mua vé (`Confirmed`):** Thanh toán qua thẻ, sinh mã xác nhận (`CNF-...`) và tự động cộng dặm bay (`SkyMiles`).
  - **Xác nhận vé giữ chỗ, Đổi lịch vé & Hủy vé:** Hỗ trợ thanh toán xác nhận giữ chỗ, đổi lịch chuyến đã xác nhận (thu/hoàn chênh lệch giá), hủy vé kèm tính toán `%` hoàn tiền theo quy định.
  - **Tra cứu trạng thái vé & Chi tiết chuyến bay (SRS 3.9 – 3.10):** Tra cứu bằng mã đặt chỗ hoặc số hiệu chuyến bay + ngày bay, tự động làm nổi bật thay đổi giờ bay phút chót.
- **Trang 404 & Trải nghiệm thống nhất:** Nền động máy bay xuyên suốt toàn bộ các trang cùng trang **404 - Page Not Found** khi truy cập sai URL hoặc tài nguyên không tồn tại.

### Tính năng chính cho Quản trị viên & Nhân viên (Admin / Clerk)
- **Dashboard thống kê:** Theo dõi tổng số chuyến bay, đặt chỗ đang hoạt động, doanh thu ròng, tỷ lệ đúng giờ, tỷ lệ lấp đầy ghế và sản lượng hành khách theo tuyến bay.
- **Quản lý Chuyến bay & Danh sách hành khách:** CRUD Thành phố, Tuyến bay, Chuyến bay, Lịch bay (cập nhật trạng thái & thay đổi giờ phút chót), Kho ghế theo hạng, và **xem danh sách chi tiết hành khách đã đặt vé trên từng chuyến bay** (họ tên, liên hệ, mã vé, hạng ghế, trạng thái thanh toán).
- **Quản lý Đặt vé & Người dùng:** Đặt vé hộ khách hàng, xác nhận/hủy vé, quản lý tài khoản & phân quyền `Administrator` / `Clerk`, cấu hình chính sách giá, hoàn hủy và khuyến mãi.

---

## 2. Công nghệ sử dụng (Tech Stack)

| Thành phần | Công nghệ / Thư viện |
|---|---|
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS 4 (`@tailwindcss/vite`), React Router DOM v7, Axios, Lucide React |
| **Backend** | ASP.NET Core Web API (.NET 10.0), Entity Framework Core 10 (Code First + LINQ), AutoMapper 13, JWT Bearer Authentication, Swagger / Swashbuckle |
| **Database** | Microsoft SQL Server (20 bảng chuẩn hóa theo `ARS_Database.sql`) |
| **Terminal Orchestration** | Node.js / npm + `concurrently` (khởi chạy đồng thời Backend và Frontend trực tiếp trên 1 Terminal) |

---

## 3. Cấu trúc thư mục (Project Structure)

```text
AirlinesReservationSystem_Project/
├── package.json                                 # Script chạy trực tiếp Backend + Frontend trên Terminal
├── README.md                                    # Tài liệu hướng dẫn dự án
├── database/
│   ├── 01_schema.sql                            # Script SQL Server tạo CSDL ARS và 20 bảng
│   └── 02_seed.sql                              # Dữ liệu tham chiếu và dữ liệu mẫu ban đầu
├── backend/                                     # ASP.NET Core Web API (.NET 10.0)
│   ├── Ars.Api.csproj
│   ├── Program.cs                               # Cấu hình DI, JWT, CORS, Swagger, DB startup & logging
│   ├── appsettings.Example.json                 # Mẫu cấu hình ConnectionStrings, JWT, CORS, SMTP
│   ├── Controllers/                             # REST API Controllers (Auth, Cities, Flights, Reservations, Profile, Admin/*)
│   ├── Services/                                # Tầng nghiệp vụ & BackgroundService (ReservationLifecycleService)
│   ├── Repositories/                            # Tầng truy cập dữ liệu (GenericRepository, UnitOfWork, Flight/Reservation/User)
│   ├── Models/                                  # 20 Entity khớp 100% schema SQL Server
│   ├── DTOs/                                    # Request / Response DTOs
│   ├── Mappings/                                # AutoMapper Profile
│   ├── Data/                                    # ArsDbContext (Fluent API) & DbSeeder
│   └── Migrations/                              # EF Core Code First Migrations
└── frontend/                                    # ReactJS + TypeScript + Vite + Tailwind CSS
    ├── .env.example                             # Mẫu biến môi trường VITE_API_BASE_URL
    ├── package.json
    ├── vite.config.ts
    └── src/
        ├── App.tsx                              # Định tuyến toàn hệ thống (bao gồm 404 & ProtectedRoute)
        ├── index.css                            # Theme Jetly & animation nền máy bay
        ├── types/                               # TypeScript interfaces
        ├── context/                             # AuthContext (JWT, role, Guest mode, safe logout)
        ├── services/                            # Axios client (ApiError) & các API service modules
        ├── routes/                              # ProtectedRoute theo vai trò
        ├── components/                          # GlobalAirplaneBackground, ErrorBoundary, Navbar, Footer, Sidebars, StatusBadge
        └── pages/                               # Các trang User/Guest, NotFoundPage (404) và admin/*
```

---

## 4. Hướng dẫn cài đặt & Khởi chạy trên Terminal

### Yêu cầu môi trường
- **.NET SDK 10.0** (`dotnet --list-sdks`)
- **Node.js 20+** và **npm** (`node -v`, `npm -v`)
- **Microsoft SQL Server** đang chạy trên máy (ví dụ `localhost` / `SQLEXPRESS` / `MSSQLLocalDB`)

### Bước 1: Clone repository & di chuyển vào thư mục dự án
```bash
git clone https://github.com/Maiki3568/Project-AirlinesReservationSystem.git
cd Project-AirlinesReservationSystem
```

### Bước 2: Cấu hình biến môi trường & chuỗi kết nối
1. **Backend (`backend/appsettings.json`):**
   ```powershell
   copy backend\appsettings.Example.json backend\appsettings.json
   ```
   Cập nhật `ConnectionStrings:DefaultConnection` phù hợp với SQL Server của bạn (mặc định: `Server=localhost;Database=ARS;Trusted_Connection=True;TrustServerCertificate=True;`) và `Jwt:Key` (tối thiểu 32 ký tự).

2. **Frontend (`frontend/.env`):**
   ```powershell
   copy frontend\.env.example frontend\.env
   ```
   Giá trị mặc định:
   ```env
   VITE_API_BASE_URL=http://localhost:5050/api
   ```

3. **Khởi tạo Database (tùy chọn thủ công hoặc tự động):**
   - Cách 1 (tự động): Khi chạy Backend lần đầu, ứng dụng tự kiểm tra CSDL `ARS`, áp dụng EF Core Migration nếu chưa có bảng và tự động nạp dữ liệu mẫu qua `DbSeeder` (in log chi tiết ngay trên Terminal).
   - Cách 2 (SQL Script): Chạy lần lượt `database/01_schema.sql` và `database/02_seed.sql` trong SSMS hoặc `sqlcmd`.

### Bước 3: Cài đặt toàn bộ dependencies
Tại thư mục gốc dự án, chạy lệnh:
```bash
npm run install:all
```

### Bước 4: Khởi chạy Backend & Frontend trực tiếp trên Terminal
Chạy **cả Backend và Frontend trong cùng một cửa sổ Terminal**:
```bash
npm run dev
```
Hoặc chạy riêng từng dịch vụ trên Terminal nếu cần:
- Chỉ chạy Backend: `npm run dev:backend`
- Chỉ chạy Frontend: `npm run dev:frontend`
- Build kiểm tra toàn bộ hệ thống: `npm run build`

Sau khi khởi chạy thành công:
- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:5050`
- **Swagger UI:** `http://localhost:5050/swagger`

---

## 5. Tài khoản mẫu (Demo Accounts)

| Vai trò | User ID | Mật khẩu | Ghi chú |
|---|---|---|---|
| **Administrator** | `admin` | `Admin@123` | Toàn quyền quản trị lịch bay, kho ghế, hành khách trên chuyến bay, đặt vé, tài khoản & chính sách |
| **Reservation Clerk** | `clerk1` | `Clerk@123` | Xem thống kê, tra cứu chuyến bay/hành khách và đặt/xác nhận/hủy vé hộ khách hàng |
| **Customer** | `alexchen` | `Customer@123` | Có `12,450 SkyMiles`, 1 vé đã xác nhận (`CNF-JT88421` trên chuyến `JT-101` đang bị trễ) và 1 vé giữ chỗ (`BLK-JT90154`) |
| **Customer** | `sarahj` | `Customer@123` | Có `5,200 SkyMiles` và 1 vé đã xác nhận (`CNF-JT87903`) |


---

## Demo thanh toán

### 1. Yêu cầu môi trường và cách chạy nhanh
- **Yêu cầu:** `.NET SDK 10.0`, `Node.js 20+` + `npm`, Microsoft SQL Server (`localhost` / `SQLEXPRESS` / `MSSQLLocalDB`).
- **Cài đặt dependencies:**
  ```powershell
  npm run install:all
  ```
- **Cấu hình Backend (`backend/appsettings.json`):**
  ```powershell
  copy backend\appsettings.Example.json backend\appsettings.json
  ```
  Chỉnh `ConnectionStrings:DefaultConnection` trỏ tới SQL Server thật và đặt `Jwt:Key` dài **từ 32 ký tự trở lên**.
- **Cấu hình Frontend (`frontend/.env`):**
  ```powershell
  copy frontend\.env.example frontend\.env
  ```
  Giữ `VITE_API_BASE_URL=http://localhost:5050/api`.
- **Tạo CSDL / Migration / Seed lịch bay (tùy chọn thủ công qua CLI):**
  ```powershell
  dotnet ef database update --project backend/Ars.Api.csproj
  sqlcmd -S localhost -E -C -i database/03_seed_flights_nov_dec_2026.sql
  ```
  *(Lưu ý: khi chạy Backend qua `npm run dev`, `Program.cs` tự đồng bộ `__EFMigrationsHistory`, chạy `MigrateAsync()` và gọi `DbSeeder.SeedAsync` bao gồm lịch bay `01/11/2026 – 31/12/2026`.)*
- **Khởi chạy cả Backend (`5050`) và Frontend (`5173`):**
  ```powershell
  npm run dev
  ```

### 2. Tài khoản demo và bảng thẻ test

> **Cảnh báo bảo mật:** Đây là cổng thanh toán **giả lập (`SimulatedPaymentGateway`)** phục vụ kiểm thử nội bộ. **Không bao giờ nhập số thẻ ngân hàng thật.** Hệ thống chỉ lưu 4 số cuối, hãng thẻ và hạn MM/YY; không lưu PAN đầy đủ hay CVV vào CSDL, log hay `localStorage`.

| Vai trò | Tên đăng nhập | Mật khẩu | Phạm vi kiểm thử |
|---|---|---|---|
| **Customer** | `alexchen` | `Customer@123` | Tìm chuyến, giữ chỗ, thanh toán, xem vé điện tử `176-...`, đổi lịch, hủy vé, xem SkyMiles |
| **Clerk** | `clerk1` | `Clerk@123` | Đặt vé & thanh toán hộ khách hàng (`ProcessedByUserId = clerk1`) |
| **Administrator** | `admin` | `Admin@123` | Toàn quyền quản trị chuyến bay, hành khách, chính sách (`HoldDurationMinutes`, `TaxRatePercent`, `RescheduleFee`) |

| Số thẻ test | Hãng thẻ | Hạn / CVV hợp lệ | Kết quả mong đợi |
|---|---|---|---|
| `4242 4242 4242 4242` | Visa | Hạn tương lai (VD `12/29`), `123` | **Thành công** (`Payment.Status = Succeeded`, xuất vé `176-XXXXXXXXXX`, cộng SkyMiles) |
| `4000 0000 0000 0002` | Visa | Hạn tương lai, `123` | **Thất bại (402)** – *"Card was declined by the issuing bank."* (giữ chỗ vẫn `Blocked`) |
| `4000 0000 0000 9995` | Visa | Hạn tương lai, `123` | **Thất bại (402)** – *"Insufficient funds on card."* (giữ chỗ vẫn `Blocked`) |
| `4000 0000 0000 0127` | Visa | Hạn tương lai, `123` | **Thất bại (402)** – *"Invalid CVV security code."* (giữ chỗ vẫn `Blocked`) |
| Bất kỳ số thẻ hợp lệ Luhn khác | Visa/MC/Amex | Hạn chưa hết, CVV 3 số (Amex 4 số) | **Thành công** theo luồng chuẩn |

### 3. Kịch bản demo từng bước (10 luồng)

1. **Giữ chỗ (`Blocked`), chưa có vé:**
   - Đăng nhập `alexchen` → vào `/booking` → tìm chuyến cách hiện tại > 14 ngày (hoặc tuyến nối `Hanoi` → `Ho Chi Minh City` qua `Da Nang` ngày `2026-12-20`) → chọn hành trình → nhấn **Block Free Hold**.
   - **Kết quả mong đợi:** Trạng thái `Blocked` (`Held (Unpaid)`), có mã PNR `BLK-JT...` và hạn `HoldExpiresAtUtc` (`30` phút), **không có** `TicketNumber`, **không hiện** nút `View E-Ticket` / check-in, chưa cộng SkyMiles.
2. **Thanh toán thành công, xuất PNR + số vé + cộng SkyMiles:**
   - Tại `/my-bookings`, nhấn **Pay Now** trên đơn `Blocked` → nhập tên chủ thẻ, số thẻ `4242 4242 4242 4242`, hạn `12/29`, CVV `123` → nhấn **Pay**.
   - **Kết quả mong đợi:** Chuyển sang `Confirmed` (`CNF-JT...`), sinh `TicketNumber` duy nhất dạng `176-XXXXXXXXXX`, mở modal vé điện tử với huy hiệu `Paid`, ghi nhận `Payment.Status = Succeeded`, tự động cộng `SkyMiles`.
3. **Thẻ bị từ chối (`4000 0000 0000 0002`):**
   - Dùng thẻ `4000 0000 0000 0002` thanh toán cho đơn `Blocked`.
   - **Kết quả mong đợi:** Backend trả HTTP `402` + thông báo *"Card was declined by the issuing bank."*, ghi 1 bản ghi `Payment.Status = Failed` để đối soát, booking vẫn ở trạng thái `Blocked` để thử lại.
4. **Không đủ số dư (`4000 0000 0000 9995`):**
   - Nhập thẻ `4000 0000 0000 9995` và gửi thanh toán.
   - **Kết quả mong đợi:** HTTP `402` *"Insufficient funds on card."*, không sinh `TicketNumber`, không cộng `SkyMiles`.
5. **CVV sai (`4000 0000 0000 0127`):**
   - Nhập thẻ `4000 0000 0000 0127` và gửi thanh toán.
   - **Kết quả mong đợi:** HTTP `402` *"Invalid CVV security code."*, không xuất vé, đơn vẫn `Blocked`.
6. **Bấm thanh toán 2 lần liên tiếp (Idempotency):**
   - Client tự sinh `IdempotencyKey` (UUID) theo phiên modal; khi gọi API `/api/reservations/{id}/pay` hoặc `/api/reservations/book` lặp lại với cùng `IdempotencyKey` (kể cả nhấn đúp / mạng chậm).
   - **Kết quả mong đợi:** Chỉ tạo **1** giao dịch `Succeeded` và **1** số vé `176-...`, không trừ tiền hoặc cộng `SkyMiles` 2 lần.
7. **Hết hạn giữ chỗ, tự động nhả ghế:**
   - Đăng nhập `admin` → vào **Policies and Promos** (`/admin/policies`) hoặc chạy SQL cập nhật `HoldDurationMinutes = 1` trong `dbo.AirlinePolicy`, sau đó dùng `alexchen` nhấn **Block Free Hold**.
   - Đợi > 1 phút (để `ReservationLifecycleService` chạy chu kỳ nền hoặc thử nhấn **Pay Now** sau khi hết `HoldExpiresAtUtc`).
   - **Kết quả mong đợi:** Thanh toán bị từ chối với lỗi giữ chỗ đã hết hạn; `Reservation.Status` chuyển thành `Expired` và `SeatInventory.AvailableSeats` được hoàn trả về kho.
8. **Hủy vé và hoàn tiền theo chính sách:**
   - Tại `/my-bookings`, nhấn **Cancel Booking** trên vé `Confirmed` → xem trước `%` hoàn tiền (VD 100%, 75%, 50%, 0%) và xác nhận hủy.
   - **Kết quả mong đợi:** Nếu hủy vé đã trả tiền, tạo bản ghi `Payment` loại `Refund` gắn `ParentPaymentId` của thanh toán gốc (tổng hoàn `<=` số đã thu), trả ghế về kho và trừ lại `SkyMiles` đã cộng; nếu hủy đơn `Blocked` chưa trả tiền thì chỉ nhả ghế (`Amount = 0`).
9. **Đổi lịch phải trả chênh lệch giá + phí đổi:**
   - Tại `/my-bookings`, nhấn **Reschedule** trên vé `Confirmed` và chọn lịch bay mới có tổng tiền + `RescheduleFee` cao hơn vé cũ → nhập thẻ `4242 4242 4242 4242`.
   - **Kết quả mong đợi:** Thanh toán phần chênh lệch thành công trước khi hủy vé cũ; phát hành đơn mới `Confirmed` + số vé mới `176-...`. Nếu thẻ lỗi thì vé cũ vẫn giữ nguyên hiệu lực.
10. **Clerk đặt vé hộ khách hàng:**
    - Đăng nhập `clerk1` → vào `/admin/bookings` → chọn khách hàng `alexchen`, chọn lịch bay, chọn phương thức `Pay and Issue` → nhập thẻ `4242 4242 4242 4242`.
    - **Kết quả mong đợi:** Tạo đơn `Confirmed` + vé `176-...`, đồng thời `Reservation.ProcessedByUserId` và `Payment.ProcessedByUserId` lưu giá trị `'clerk1'`.

### 4. Truy vấn SQL kiểm chứng và lệnh chạy test

```sql
USE ARS;

SELECT ReservationId, ConfirmationNumber, BlockingNumber, TicketNumber, Status,
       HoldExpiresAtUtc, ProcessedByUserId, TotalAmount
FROM dbo.Reservation
ORDER BY ReservationId DESC;

SELECT PaymentId, ReservationId, PaymentType, Status, Amount,
       CardLast4, CardBrand, IdempotencyKey, GatewayTransactionId, ParentPaymentId, FailureReason
FROM dbo.Payment
ORDER BY PaymentId DESC;

SELECT UserId, SkyMiles, PreferredCardNumber
FROM dbo.Customer
WHERE UserId IN ('alexchen', 'sarahj');

SELECT fs.ScheduleId, f.FlightNumber, fs.FlightDate, fs.Status,
       si.InventoryId, cc.Code AS Cabin, si.TotalSeats, si.AvailableSeats
FROM dbo.FlightSchedule fs
JOIN dbo.Flight f ON f.FlightId = fs.FlightId
JOIN dbo.SeatInventory si ON si.ScheduleId = fs.ScheduleId
JOIN dbo.CabinClass cc ON cc.CabinClassId = si.CabinClassId
WHERE fs.FlightDate BETWEEN '2026-11-01' AND '2026-12-31'
ORDER BY fs.FlightDate DESC, f.FlightNumber;
```

Chạy bộ test kiểm tra nghiệp vụ và E2E:
```powershell
dotnet test backend.Tests/Ars.Api.Tests.csproj
```
*(Chạy E2E Playwright khi `npm run dev` đang bật ở cổng `5050` và `5173`):*
```powershell
node frontend/e2e/payment.spec.mjs
```

### 5. Xử lý sự cố thường gặp
- **Cổng `5050` không lắng nghe sau khi chạy `npm run dev`:** Kiểm tra lại `backend/appsettings.json` đã thay giá trị mẫu hay chưa (`Server=...` đúng SQL Server đang bật, thêm `TrustServerCertificate=True;` nếu gặp lỗi SSL local).
- **Lỗi khởi động JWT (`Signature` / `Key size`):** `Jwt:Key` trong `backend/appsettings.json` phải có độ dài tối thiểu **32 ký tự**.
- **Lỗi build bị khóa file `Ars.Api.exe` / `Ars.Api.dll` trên Windows:** Đóng các tiến trình backend cũ còn chạy nền bằng lệnh:
  ```powershell
  Stop-Process -Name "Ars.Api" -ErrorAction SilentlyContinue
  ```
- **Frontend không gọi được API (`Network Error` / CORS):** Kiểm tra `frontend/.env` có `VITE_API_BASE_URL=http://localhost:5050/api` và `Cors:AllowedOrigins` trong `backend/appsettings.json` chứa `http://localhost:5173`.
