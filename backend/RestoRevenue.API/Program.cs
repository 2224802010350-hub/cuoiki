using System.Text;

using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;

using RestoRevenue.API.Data;
using RestoRevenue.API.Services;
using RestoRevenue.API.Hubs;

var builder = WebApplication.CreateBuilder(args);

// =====================================================
// DATABASE
// =====================================================

builder.Services.AddDbContext<ApplicationDbContext>(
    options =>
        options.UseSqlServer(
            builder.Configuration.GetConnectionString(
                "DefaultConnection"
            )
        )
);

// =====================================================
// CONTROLLERS
// =====================================================

builder.Services.AddControllers();

// =====================================================
// SIGNALR
// =====================================================

builder.Services.AddSignalR();

// =====================================================
// NOTIFICATION SERVICES
// =====================================================

builder.Services.AddScoped<ThongBaoService>();

builder.Services.AddScoped<ThongBaoCaNhanService>();

// =====================================================
// FORECAST SERVICES
// =====================================================

builder.Services.AddScoped<ForecastService>();

builder.Services.AddScoped<DuBaoNguyenLieuService>();

// =====================================================
// VNPAY SERVICE
// =====================================================

builder.Services.AddScoped<VnPayService>();

var vnpayConfig = builder.Configuration
    .GetSection("VnPay");

if (
    string.IsNullOrWhiteSpace(
        vnpayConfig["TmnCode"]
    ) ||
    string.IsNullOrWhiteSpace(
        vnpayConfig["HashSecret"]
    )
)
{
    Console.WriteLine(
        "VNPAY WARNING: Chưa cấu hình đầy đủ VNPAY."
    );
}

// =====================================================
// BACKGROUND SERVICES
// =====================================================

builder.Services.AddHostedService<CanhBaoService>();

builder.Services.AddHostedService<
    CanhBaoDuBaoNguyenLieuService
>();

builder.Services.AddHostedService<NhacDangKyCaService>();

// =====================================================
// CORS
// =====================================================

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy
            .WithOrigins(
                "http://localhost:5173",
                "http://127.0.0.1:5173",
                "https://localhost:5173",
                "https://127.0.0.1:5173"
            )
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});
// =====================================================
// JWT AUTHENTICATION
// =====================================================

var jwtKey = builder.Configuration["Jwt:Key"];

if (string.IsNullOrWhiteSpace(jwtKey))
{
    throw new InvalidOperationException(
        "Jwt:Key chưa được cấu hình."
    );
}

var jwtIssuer = builder.Configuration["Jwt:Issuer"]
    ?? throw new InvalidOperationException(
        "Jwt:Issuer chưa được cấu hình."
    );

var jwtAudience = builder.Configuration["Jwt:Audience"]
    ?? throw new InvalidOperationException(
        "Jwt:Audience chưa được cấu hình."
    );

builder.Services
    .AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme =
            JwtBearerDefaults.AuthenticationScheme;

        options.DefaultChallengeScheme =
            JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters =
            new TokenValidationParameters
            {
                ValidateIssuer = true,

                ValidateAudience = true,

                ValidateLifetime = true,

                ValidateIssuerSigningKey = true,

                ValidIssuer = jwtIssuer,

                ValidAudience = jwtAudience,

                IssuerSigningKey =
                    new SymmetricSecurityKey(
                        Encoding.UTF8.GetBytes(jwtKey)
                    ),

                ClockSkew = TimeSpan.Zero
            };

        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                var accessToken =
                    context.Request.Query["access_token"];

                var path =
                    context.HttpContext.Request.Path;

                if (
                    !string.IsNullOrEmpty(accessToken) &&
                    path.StartsWithSegments(
                        "/hubs/thong-bao"
                    )
                )
                {
                    context.Token =
                        accessToken.ToString();
                }

                return Task.CompletedTask;
            },

            OnAuthenticationFailed = context =>
            {
                Console.WriteLine(
                    "JWT ERROR: " +
                    context.Exception.Message
                );

                return Task.CompletedTask;
            }
        };
    });

builder.Services.AddAuthorization();

// =====================================================
// SWAGGER
// =====================================================

builder.Services.AddEndpointsApiExplorer();

builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc(
        "v1",
        new OpenApiInfo
        {
            Title = "RestoRevenue API",
            Version = "v1"
        }
    );

    options.AddSecurityDefinition(
        "Bearer",
        new OpenApiSecurityScheme
        {
            Name = "Authorization",

            Type = SecuritySchemeType.Http,

            Scheme = "bearer",

            BearerFormat = "JWT",

            In = ParameterLocation.Header,

            Description =
                "Nhập JWT token để xác thực."
        }
    );

    options.AddSecurityRequirement(document =>
        new OpenApiSecurityRequirement
        {
            [new OpenApiSecuritySchemeReference(
                "Bearer",
                document
            )] = []
        }
    );
});

// =====================================================
// BUILD APPLICATION
// =====================================================

var app = builder.Build();

// =====================================================
// SWAGGER DEVELOPMENT
// =====================================================

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();

    app.UseSwaggerUI();
}

// =====================================================
// HTTPS
// =====================================================

app.UseHttpsRedirection();

// =====================================================
// CORS
// =====================================================

app.UseCors("Frontend");

// =====================================================
// STATIC FILES
// =====================================================

app.UseStaticFiles();

// =====================================================
// AUTHENTICATION AND AUTHORIZATION
// =====================================================

app.UseAuthentication();

app.UseAuthorization();

// =====================================================
// API CONTROLLERS
// =====================================================

app.MapControllers();

// =====================================================
// SIGNALR HUB
// =====================================================

app.MapHub<ThongBaoHub>("/hubs/thong-bao");

// =====================================================
// RUN APPLICATION
// =====================================================

app.Run();