# Jetly – Airlines Reservation System (ARS)

Full-stack Airline Reservation System built strictly from the project SRS, ERD (`ARS_ERD_v2.drawio`), SQL Server schema (`ARS_Database.sql`), Use Case diagrams (`usecase.drawio`), and UI designs (`Tài liệu Tuần 1.docx`).

## Project Structure

```text
AirlinesReservationSystem_Project/
├── backend/       ASP.NET Core Web API (.NET 10.0, EF Core Code First, AutoMapper, JWT, Swagger)
├── frontend/      ReactJS + TypeScript (Vite, Tailwind CSS, React Router, Axios, Context API)
├── database/      SQL Server DDL (01_schema.sql) and reference/sample seed (02_seed.sql)
└── README.md
```

## Prerequisites

- .NET SDK 10.0 (`dotnet --list-sdks`)
- Node.js 20+ and npm (`node -v`, `npm -v`)
- Microsoft SQL Server (local `MSSQLSERVER`, `SQLEXPRESS`, or `MSSQLLocalDB`)

## Database Setup

1. Ensure SQL Server is running on `localhost` (or update `ConnectionStrings:DefaultConnection` in `backend/appsettings.json`).
2. Option A (SQL scripts): Execute `database/01_schema.sql` then `database/02_seed.sql` in SSMS or via `sqlcmd`:
   ```powershell
   sqlcmd -S localhost -E -i database\01_schema.sql
   sqlcmd -S localhost -E -i database\02_seed.sql
   ```
3. Option B (EF Core Code First): If `ARS` database is empty, running the backend automatically applies the EF Core `InitialCreate` migration and seeds all reference data, flights, schedules, seat inventories, promotions, users, and sample reservations via `DbSeeder`.

## Backend Setup & Run

```powershell
cd backend
copy appsettings.Example.json appsettings.json
dotnet restore
dotnet build
dotnet run
```

- API base URL: `http://localhost:5050`
- Swagger UI: `http://localhost:5050/swagger`

## Frontend Setup & Run

```powershell
cd frontend
copy .env.example .env
npm install
npm run build
npm run dev
```

- Frontend URL: `http://localhost:5173`

## Demo Accounts

| Role | User ID | Password | Notes |
|---|---|---|---|
| Administrator | `admin` | `Admin@123` | Full management: schedules, seat inventory, flights, routes, cities, policies, users, bookings |
| Reservation Clerk | `clerk1` | `Clerk@123` | Staff booking desk, dashboard statistics, flight/schedule viewing |
| Customer | `alexchen` | `Customer@123` | Has 12,450 SkyMiles, 1 Confirmed booking (`CNF-JT88421` on a Delayed flight), 1 Blocked hold (`BLK-JT90154`) |
| Customer | `sarahj` | `Customer@123` | Has 5,200 SkyMiles and 1 Confirmed booking (`CNF-JT87903`) |

## Quick Feature Verification Scenarios

- **Ambiguous City Name (SRS 3.3.2)**: Search origin `Springfield` -> system lists `Springfield, Illinois` and `Springfield, Missouri` to disambiguate.
- **Nearest Unserved City (SRS 3.3.2)**: Search origin `Boston` -> system suggests `New York` with distance in miles/km.
- **Transfer / Connecting Route (SRS 3.3.3)**: Search `Sydney` -> `London` -> system builds 2-leg transfer itinerary `Sydney -> Dubai -> London`.
- **Last-Minute Change Highlight (SRS 3.9)**: Login as `alexchen` -> My Bookings -> view `CNF-JT88421` or query `JT-101` (+10 days from today) on Flight Details.
- **2-Week Block Cutoff (SRS 3.4, 3.5)**: Searching flights <= 14 days out disables `Block Free Hold` and allows `Buy Now` only; flights > 14 days out allow both `Block` and `Buy`.
