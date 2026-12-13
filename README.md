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
