// Application entry point configuring DI, JWT authentication, CORS, Swagger,
// database migration synchronization, and background reservation lifecycle hosting.
using System.Text;
using Ars.Api.Data;
using Ars.Api.Mappings;
using Ars.Api.Middleware;
using Ars.Api.Repositories;
using Ars.Api.Repositories.Interfaces;
using Ars.Api.Services;
using Ars.Api.Services.Background;
using Ars.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<ArsDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddAutoMapper(typeof(MappingProfile));

builder.Services.AddScoped(typeof(IGenericRepository<>), typeof(GenericRepository<>));
builder.Services.AddScoped<IFlightRepository, FlightRepository>();
builder.Services.AddScoped<IReservationRepository, ReservationRepository>();
builder.Services.AddScoped<IUserRepository, UserRepository>();
builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();

builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IProfileService, ProfileService>();
builder.Services.AddScoped<ICityResolutionService, CityResolutionService>();
builder.Services.AddScoped<IPricingService, PricingService>();
builder.Services.AddScoped<IRouteSearchService, RouteSearchService>();
builder.Services.AddScoped<IFlightService, FlightService>();
builder.Services.AddScoped<IReservationService, ReservationService>();
builder.Services.AddScoped<IAdminService, AdminService>();
builder.Services.AddScoped<IPaymentGateway, SimulatedPaymentGateway>();

builder.Services.AddSingleton<ReservationLifecycleService>();
builder.Services.AddHostedService(sp => sp.GetRequiredService<ReservationLifecycleService>());

var jwtKey = builder.Configuration["Jwt:Key"] ?? throw new InvalidOperationException("Jwt:Key is not configured.");
var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "JetlyArsApi";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "JetlyArsClient";

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtIssuer,
            ValidAudience = jwtAudience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey))
        };
    });

builder.Services.AddAuthorization();

var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? ["http://localhost:5173"];
builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendCors", policy =>
    {
        policy.WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo { Title = "Jetly Airlines Reservation System API", Version = "v1" });
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header
    });
    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            Array.Empty<string>()
        }
    });
});

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ArsDbContext>();
    var connection = db.Database.GetDbConnection();
    await connection.OpenAsync();
    using (var cmd = connection.CreateCommand())
    {
        cmd.CommandText = "SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = 'dbo' AND TABLE_NAME = 'City'";
        var existsObj = await cmd.ExecuteScalarAsync();
        var tablesExist = Convert.ToInt32(existsObj) > 0;
        app.Logger.LogInformation("Database connection established. Schema present: {TablesExist}", tablesExist);

        if (tablesExist)
        {
            cmd.CommandText = @"
                IF OBJECT_ID(N'dbo.__EFMigrationsHistory', N'U') IS NULL
                BEGIN
                    CREATE TABLE dbo.__EFMigrationsHistory (
                        MigrationId nvarchar(150) NOT NULL,
                        ProductVersion nvarchar(32) NOT NULL,
                        CONSTRAINT PK___EFMigrationsHistory PRIMARY KEY (MigrationId)
                    );
                END
                IF NOT EXISTS (SELECT 1 FROM dbo.__EFMigrationsHistory WHERE MigrationId = N'20261204070228_InitialCreate')
                BEGIN
                    INSERT INTO dbo.__EFMigrationsHistory (MigrationId, ProductVersion)
                    VALUES (N'20261204070228_InitialCreate', N'10.0.0');
                END";
            await cmd.ExecuteNonQueryAsync();
        }
    }
    await connection.CloseAsync();

    var pending = (await db.Database.GetPendingMigrationsAsync()).ToList();
    if (pending.Count > 0)
    {
        app.Logger.LogInformation("Applying pending EF Core migrations: {Migrations}", string.Join(", ", pending));
        await db.Database.MigrateAsync();
    }

    await DbSeeder.SeedAsync(db, app.Logger);
}

app.Logger.LogInformation("Jetly ARS Backend API ready. Swagger UI: /swagger | Health/Cities: /api/cities");

app.UseMiddleware<ExceptionHandlingMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("FrontendCors");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
