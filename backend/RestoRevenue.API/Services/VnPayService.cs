using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Net;
using System.Security.Cryptography;
using System.Text;

using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;

using RestoRevenue.API.Models;

namespace RestoRevenue.API.Services
{
    public class VnPayService
    {
        private readonly IConfiguration _configuration;

        private readonly string _tmnCode;
        private readonly string _hashSecret;
        private readonly string _baseUrl;
        private readonly string _returnUrl;

        // =====================================================
        // CONSTRUCTOR
        // =====================================================

        public VnPayService(IConfiguration configuration)
        {
            _configuration = configuration;

            _tmnCode = GetRequiredConfig("TmnCode");

            _hashSecret = GetRequiredConfig("HashSecret");

            _baseUrl = GetRequiredConfig("BaseUrl");

            _returnUrl = GetRequiredConfig("ReturnUrl");
        }

        // =====================================================
        // CONFIGURATION
        // =====================================================

        private string GetRequiredConfig(string key)
        {
            var value = _configuration[$"VnPay:{key}"];

            if (string.IsNullOrWhiteSpace(value))
            {
                throw new InvalidOperationException(
                    $"Chưa cấu hình VnPay:{key}."
                );
            }

            return value;
        }

        public string TmnCode => _tmnCode;

        public int ExpireMinutes
        {
            get
            {
                var value = _configuration[
                    "VnPay:ExpireMinutes"
                ];

                if (int.TryParse(value, out int minutes))
                {
                    return Math.Clamp(minutes, 5, 30);
                }

                return 15;
            }
        }

        public string FrontendUrl =>
            GetRequiredConfig("FrontendUrl");

        // =====================================================
        // TẠO MÃ THAM CHIẾU
        // =====================================================

        public string TaoMaThamChieu(int maDonHang)
        {
            return $"RR{maDonHang}" +
                Guid.NewGuid().ToString("N");
        }

        // =====================================================
        // MÚI GIỜ VIỆT NAM
        // =====================================================

        public DateTime ChuyenGioVietNam(DateTime utcTime)
        {
            var utc = DateTime.SpecifyKind(
                utcTime,
                DateTimeKind.Utc
            );

            return utc.AddHours(7);
        }

        // =====================================================
        // CHUYỂN ĐỔI SỐ TIỀN
        // =====================================================

        public long ChuyenSoTienVnPay(decimal soTien)
        {
            if (soTien <= 0)
            {
                throw new ArgumentException(
                    "Số tiền thanh toán phải lớn hơn 0."
                );
            }

            var amount = soTien * 100m;

            if (amount != decimal.Truncate(amount))
            {
                throw new ArgumentException(
                    "Số tiền thanh toán không hợp lệ."
                );
            }

            return checked((long)amount);
        }

        // =====================================================
        // TẠO URL THANH TOÁN
        // =====================================================

        public string TaoUrlThanhToan(
            GiaoDichVnPay giaoDich,
            string ipAddress)
        {
            if (giaoDich == null)
            {
                throw new ArgumentNullException(
                    nameof(giaoDich)
                );
            }

            if (string.IsNullOrWhiteSpace(
                giaoDich.MaThamChieu))
            {
                throw new ArgumentException(
                    "Mã tham chiếu không hợp lệ."
                );
            }

            if (giaoDich.ThoiGianHetHan <= DateTime.UtcNow)
            {
                throw new InvalidOperationException(
                    "Giao dịch đã hết thời gian thanh toán."
                );
            }

            var createDate = ChuyenGioVietNam(
                giaoDich.ThoiGianTao
            );

            var expireDate = ChuyenGioVietNam(
                giaoDich.ThoiGianHetHan
            );

            var requestData =
                new SortedDictionary<string, string>(
                    StringComparer.Ordinal
                );

            requestData["vnp_Version"] =
                _configuration["VnPay:Version"]
                ?? "2.1.0";

            requestData["vnp_Command"] =
                _configuration["VnPay:Command"]
                ?? "pay";

            requestData["vnp_TmnCode"] =
                _tmnCode;

            requestData["vnp_Amount"] =
                ChuyenSoTienVnPay(giaoDich.SoTien)
                    .ToString(CultureInfo.InvariantCulture);

            requestData["vnp_CreateDate"] =
                createDate.ToString(
                    "yyyyMMddHHmmss",
                    CultureInfo.InvariantCulture
                );

            requestData["vnp_ExpireDate"] =
                expireDate.ToString(
                    "yyyyMMddHHmmss",
                    CultureInfo.InvariantCulture
                );

            requestData["vnp_CurrCode"] =
                _configuration["VnPay:CurrCode"]
                ?? "VND";

            requestData["vnp_IpAddr"] =
                ChuanHoaIpAddress(ipAddress);

            requestData["vnp_Locale"] =
                _configuration["VnPay:Locale"]
                ?? "vn";

            requestData["vnp_OrderInfo"] =
                $"Thanh toan don hang {giaoDich.MaDonHang}";

            requestData["vnp_OrderType"] =
                _configuration["VnPay:OrderType"]
                ?? "other";

            requestData["vnp_ReturnUrl"] =
                _returnUrl;

            requestData["vnp_TxnRef"] =
                giaoDich.MaThamChieu;

            var queryString = TaoQueryString(
                requestData
            );

            var secureHash = HmacSha512(
                _hashSecret,
                queryString
            );

            return $"{_baseUrl}?{queryString}" +
                   $"&vnp_SecureHash={secureHash}";
        }

        // =====================================================
        // CHUẨN HÓA IP ADDRESS
        // =====================================================

        public string ChuanHoaIpAddress(string? ipAddress)
        {
            if (IPAddress.TryParse(
                ipAddress,
                out var address))
            {
                if (address.IsIPv4MappedToIPv6)
                {
                    address = address.MapToIPv4();
                }

                if (IPAddress.IsLoopback(address))
                {
                    return "127.0.0.1";
                }

                return address.ToString();
            }

            return "127.0.0.1";
        }

        public string LayIpAddress(HttpContext context)
        {
            return ChuanHoaIpAddress(
                context.Connection.RemoteIpAddress
                    ?.ToString()
            );
        }

        // =====================================================
        // TẠO QUERY STRING
        // =====================================================

        private static string TaoQueryString(
            IEnumerable<KeyValuePair<string, string>> data)
        {
            return string.Join(
                "&",
                data
                    .Where(x =>
                        !string.IsNullOrEmpty(x.Value))
                    .OrderBy(
                        x => x.Key,
                        StringComparer.Ordinal
                    )
                    .Select(x =>
                        $"{WebUtility.UrlEncode(x.Key)}=" +
                        $"{WebUtility.UrlEncode(x.Value)}"
                    )
            );
        }

        // =====================================================
        // HMAC SHA512
        // =====================================================

        private static string HmacSha512(
            string key,
            string inputData)
        {
            var keyBytes = Encoding.UTF8.GetBytes(key);

            var inputBytes = Encoding.UTF8.GetBytes(
                inputData
            );

            using var hmac = new HMACSHA512(keyBytes);

            var hashBytes = hmac.ComputeHash(
                inputBytes
            );

            return Convert.ToHexString(hashBytes)
                .ToLowerInvariant();
        }

        // =====================================================
        // ĐỌC DỮ LIỆU PHẢN HỒI VNPAY
        // =====================================================

        public Dictionary<string, string> LayDuLieuPhanHoi(
            IQueryCollection query)
        {
            var result = new Dictionary<string, string>(
                StringComparer.Ordinal
            );

            foreach (var item in query)
            {
                if (!item.Key.StartsWith(
                    "vnp_",
                    StringComparison.Ordinal))
                {
                    continue;
                }

                if (item.Value.Count != 1)
                {
                    throw new ArgumentException(
                        "Tham số VNPAY bị trùng lặp."
                    );
                }

                result[item.Key] =
                    item.Value.ToString();
            }

            return result;
        }

        // =====================================================
        // KIỂM TRA CHỮ KÝ VNPAY
        // =====================================================

        public bool KiemTraChuKy(
            IReadOnlyDictionary<string, string> data)
        {
            if (!data.TryGetValue(
                "vnp_SecureHash",
                out var receivedHash))
            {
                return false;
            }

            if (string.IsNullOrWhiteSpace(receivedHash))
            {
                return false;
            }

            if (receivedHash.Length != 128)
            {
                return false;
            }

            var validData =
                new SortedDictionary<string, string>(
                    StringComparer.Ordinal
                );

            foreach (var item in data)
            {
                if (!item.Key.StartsWith(
                    "vnp_",
                    StringComparison.Ordinal))
                {
                    continue;
                }

                if (item.Key == "vnp_SecureHash" ||
                    item.Key == "vnp_SecureHashType")
                {
                    continue;
                }

                if (!string.IsNullOrEmpty(item.Value))
                {
                    validData[item.Key] = item.Value;
                }
            }

            var signData = TaoQueryString(validData);

            var calculatedHash = HmacSha512(
                _hashSecret,
                signData
            );

            try
            {
                var receivedBytes =
                    Convert.FromHexString(receivedHash);

                var calculatedBytes =
                    Convert.FromHexString(calculatedHash);

                return CryptographicOperations
                    .FixedTimeEquals(
                        receivedBytes,
                        calculatedBytes
                    );
            }
            catch (FormatException)
            {
                return false;
            }
        }

        // =====================================================
        // KIỂM TRA MÃ WEBSITE
        // =====================================================

        public bool KiemTraTmnCode(
            IReadOnlyDictionary<string, string> data)
        {
            return data.TryGetValue(
                "vnp_TmnCode",
                out var tmnCode
            ) &&
            string.Equals(
                tmnCode,
                _tmnCode,
                StringComparison.Ordinal
            );
        }

        // =====================================================
        // KIỂM TRA SỐ TIỀN
        // =====================================================

        public bool KiemTraSoTien(
            IReadOnlyDictionary<string, string> data,
            decimal soTienGoc)
        {
            if (!data.TryGetValue(
                "vnp_Amount",
                out var amount))
            {
                return false;
            }

            if (!long.TryParse(
                amount,
                NumberStyles.None,
                CultureInfo.InvariantCulture,
                out var receivedAmount))
            {
                return false;
            }

            if (receivedAmount <= 0)
            {
                return false;
            }

            try
            {
                var expectedAmount =
                    ChuyenSoTienVnPay(soTienGoc);

                return receivedAmount == expectedAmount;
            }
            catch (ArgumentException)
            {
                return false;
            }
            catch (OverflowException)
            {
                return false;
            }
        }

        // =====================================================
        // KIỂM TRA TRẠNG THÁI THANH TOÁN
        // =====================================================

        public bool ThanhToanThanhCong(
            IReadOnlyDictionary<string, string> data)
        {
            var responseCode = LayGiaTri(
                data,
                "vnp_ResponseCode"
            );

            var transactionStatus = LayGiaTri(
                data,
                "vnp_TransactionStatus"
            );

            return responseCode == "00" &&
                   transactionStatus == "00";
        }

        // =====================================================
        // LẤY GIÁ TRỊ PHẢN HỒI
        // =====================================================

        public string? LayGiaTri(
            IReadOnlyDictionary<string, string> data,
            string key)
        {
            return data.TryGetValue(
                key,
                out var value
            )
                ? value
                : null;
        }

        // =====================================================
        // ĐỌC THỜI GIAN THANH TOÁN
        // =====================================================

        public DateTime? LayThoiGianThanhToan(
            IReadOnlyDictionary<string, string> data)
        {
            var payDate = LayGiaTri(
                data,
                "vnp_PayDate"
            );

            if (string.IsNullOrWhiteSpace(payDate))
            {
                return null;
            }

            if (!DateTime.TryParseExact(
                payDate,
                "yyyyMMddHHmmss",
                CultureInfo.InvariantCulture,
                DateTimeStyles.None,
                out var vietnamTime))
            {
                return null;
            }

            return DateTime.SpecifyKind(
                vietnamTime.AddHours(-7),
                DateTimeKind.Utc
            );
        }
    }
}