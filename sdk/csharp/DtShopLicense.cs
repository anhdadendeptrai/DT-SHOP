using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Net.NetworkInformation;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Win32;

namespace DtShop.Security
{
    /// <summary>
    /// DT SHOP - C# License SDK (.NET 6.0+ / .NET Framework 4.8+)
    /// Thương hiệu: DT SHOP (Đỗ Đức Trí)
    /// </summary>
    public class DtShopLicense
    {
        private readonly string _apiUrl;
        private readonly string? _productSlug;
        private readonly string? _productId;
        private readonly bool _allowOfflineCache;
        private readonly string _cacheFile;
        private readonly HttpClient _http;
        private Timer? _backgroundTimer;

        public string Hwid { get; }
        public string DeviceName { get; }

        public event Action? OnLicenseInvalid;

        public DtShopLicense(
            string apiUrl = "https://dt-shop.vercel.app",
            string? productSlug = null,
            string? productId = null,
            bool allowOfflineCache = false,
            string cacheFile = ".license_token.dat")
        {
            _apiUrl = apiUrl.TrimEnd('/');
            _productSlug = string.IsNullOrWhiteSpace(productSlug) ? null : productSlug.Trim();
            _productId = string.IsNullOrWhiteSpace(productId) ? null : productId.Trim();
            _allowOfflineCache = allowOfflineCache;
            _cacheFile = cacheFile;
            _http = new HttpClient { Timeout = TimeSpan.FromSeconds(10) };
            _http.DefaultRequestHeaders.Add("User-Agent", "DT-SHOP-CSharp-SDK/1.1");

            Hwid = GetMachineHwid();
            DeviceName = Environment.MachineName;
        }

        /// <summary>
        /// Tạo HWID ổn định và khó trùng (ưu tiên Windows MachineGuid + thông tin máy)
        /// </summary>
        public static string GetMachineHwid()
        {
            string? machineGuid = GetWindowsMachineGuid();
            string raw;

            if (!string.IsNullOrEmpty(machineGuid))
            {
                raw = $"{machineGuid}-{Environment.MachineName}-{Environment.ProcessorCount}";
            }
            else
            {
                string macs = string.Join(",",
                    NetworkInterface.GetAllNetworkInterfaces()
                        .Where(n => n.NetworkInterfaceType != NetworkInterfaceType.Loopback && n.OperationalStatus == OperationalStatus.Up)
                        .Select(n => n.GetPhysicalAddress().ToString())
                        .Where(m => !string.IsNullOrEmpty(m))
                        .OrderBy(m => m, StringComparer.Ordinal));

                raw = $"{Environment.MachineName}-{Environment.ProcessorCount}-{macs}";
            }

            using var sha = SHA256.Create();
            byte[] bytes = sha.ComputeHash(Encoding.UTF8.GetBytes(raw));
            return BitConverter.ToString(bytes).Replace("-", "").Substring(0, 32);
        }

        private static string? GetWindowsMachineGuid()
        {
            if (Environment.OSVersion.Platform != PlatformID.Win32NT) return null;
            try
            {
                using var baseKey = RegistryKey.OpenBaseKey(RegistryHive.LocalMachine, RegistryView.Registry64);
                using var subKey = baseKey.OpenSubKey(@"SOFTWARE\Microsoft\Cryptography");
                return subKey?.GetValue("MachineGuid")?.ToString()?.Trim();
            }
            catch
            {
                return null;
            }
        }

        /// <summary>
        /// Kích hoạt License Key cho máy hiện tại và đúng phần mềm
        /// </summary>
        public async Task<LicenseResult> ActivateAsync(string licenseKey)
        {
            string cleanKey = licenseKey.Trim().ToUpperInvariant();
            var payload = new Dictionary<string, object?>
            {
                ["key"] = cleanKey,
                ["hwid"] = Hwid,
                ["device_name"] = DeviceName
            };
            if (_productId != null) payload["product_id"] = _productId;
            if (_productSlug != null) payload["product_slug"] = _productSlug;

            try
            {
                var (_, res) = await PostJsonAsync("/api/license/activate", payload);
                if (res.Success)
                {
                    if (!MatchesConfiguredProduct(res.Product?.Id, res.Product?.Slug))
                    {
                        return new LicenseResult
                        {
                            Success = false,
                            Valid = false,
                            Status = "product_mismatch",
                            Message = "License Key này không dành cho phần mềm hiện tại."
                        };
                    }

                    await SaveCacheAsync(cleanKey, res.Token);
                }
                return res;
            }
            catch (Exception ex)
            {
                return new LicenseResult { Success = false, Message = $"Lỗi kết nối: {ex.Message}" };
            }
        }

        /// <summary>
        /// Xác thực bản quyền với server (mặc định bắt buộc online; chỉ fallback cache nếu allowOfflineCache = true)
        /// </summary>
        public async Task<bool> VerifyAsync(string? licenseKey = null)
        {
            string? keyToCheck = licenseKey;
            if (string.IsNullOrEmpty(keyToCheck) && File.Exists(_cacheFile))
            {
                try
                {
                    string json = await File.ReadAllTextAsync(_cacheFile);
                    using var doc = JsonDocument.Parse(json);
                    if (doc.RootElement.TryGetProperty("key", out var k))
                    {
                        keyToCheck = k.GetString();
                    }
                }
                catch { }
            }

            if (string.IsNullOrEmpty(keyToCheck)) return false;

            string cleanKey = keyToCheck.Trim().ToUpperInvariant();
            var payload = new Dictionary<string, object?>
            {
                ["key"] = cleanKey,
                ["hwid"] = Hwid
            };
            if (_productId != null) payload["product_id"] = _productId;
            if (_productSlug != null) payload["product_slug"] = _productSlug;

            try
            {
                var (statusCode, res) = await PostJsonAsync("/api/license/verify", payload);

                // Server trả 4xx (key sai, khóa, hết hạn, sai tool, chưa kích hoạt máy) -> từ chối ngay
                if ((int)statusCode >= 400 && (int)statusCode < 500)
                {
                    return false;
                }

                if (res.Valid && MatchesConfiguredProduct(res.ProductId, res.ProductSlug))
                {
                    await SaveCacheAsync(cleanKey, res.Token);
                    return true;
                }

                return false;
            }
            catch (HttpRequestException)
            {
                return _allowOfflineCache && VerifyOfflineCache();
            }
            catch (TaskCanceledException)
            {
                return _allowOfflineCache && VerifyOfflineCache();
            }
            catch
            {
                return false;
            }
        }

        private bool MatchesConfiguredProduct(string? productId, string? productSlug)
        {
            if (_productId != null && !string.Equals(productId, _productId, StringComparison.Ordinal))
            {
                return false;
            }
            if (_productSlug != null && !string.Equals(productSlug, _productSlug, StringComparison.Ordinal))
            {
                return false;
            }
            return true;
        }

        private async Task SaveCacheAsync(string cleanKey, string? token)
        {
            if (string.IsNullOrEmpty(token)) return;
            try
            {
                var cacheData = new
                {
                    token,
                    key = cleanKey,
                    hwid = Hwid,
                    last_verified_at = DateTimeOffset.UtcNow.ToUnixTimeSeconds()
                };
                await File.WriteAllTextAsync(_cacheFile, JsonSerializer.Serialize(cacheData));
            }
            catch { }
        }

        /// <summary>
        /// Kiểm tra token offline nếu máy tính tạm mất kết nối mạng (chỉ chạy khi allowOfflineCache = true)
        /// </summary>
        private bool VerifyOfflineCache()
        {
            if (!File.Exists(_cacheFile)) return false;
            try
            {
                string json = File.ReadAllText(_cacheFile);
                using var doc = JsonDocument.Parse(json);
                string token = doc.RootElement.GetProperty("token").GetString() ?? "";
                long lastVerifiedAt = doc.RootElement.TryGetProperty("last_verified_at", out var lva)
                    ? lva.GetInt64()
                    : 0;

                var parts = token.Split('.');
                if (parts.Length != 3) return false;

                string payloadBase64 = parts[1].Replace('-', '+').Replace('_', '/');
                while (payloadBase64.Length % 4 != 0) payloadBase64 += "=";
                string payloadJson = Encoding.UTF8.GetString(Convert.FromBase64String(payloadBase64));

                using var payloadDoc = JsonDocument.Parse(payloadJson);
                long now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();

                // Chặn lùi đồng hồ hệ thống
                if (lastVerifiedAt > 0 && now + 60 < lastVerifiedAt) return false;

                long exp = payloadDoc.RootElement.GetProperty("exp").GetInt64();
                if (exp <= now) return false;

                string hwid = payloadDoc.RootElement.GetProperty("hwid").GetString() ?? "";
                if (hwid != Hwid) return false;

                if (_productId != null)
                {
                    string tokenProductId = payloadDoc.RootElement.TryGetProperty("product_id", out var pid)
                        ? pid.GetString() ?? ""
                        : "";
                    if (tokenProductId != _productId) return false;
                }

                if (payloadDoc.RootElement.TryGetProperty("expires_at", out var expAtProp) &&
                    expAtProp.ValueKind == JsonValueKind.String)
                {
                    string? expAtStr = expAtProp.GetString();
                    if (!string.IsNullOrEmpty(expAtStr) &&
                        DateTimeOffset.TryParse(expAtStr, out var expAtDate) &&
                        expAtDate.ToUnixTimeSeconds() <= now)
                    {
                        return false;
                    }
                }

                return true;
            }
            catch
            {
                return false;
            }
        }

        /// <summary>
        /// Gỡ máy này khỏi key để chuyển máy
        /// </summary>
        public async Task<bool> DeactivateAsync(string licenseKey)
        {
            var payload = new { key = licenseKey.Trim().ToUpperInvariant(), hwid = Hwid };
            try
            {
                var (_, res) = await PostJsonAsync("/api/license/deactivate", payload);
                if (File.Exists(_cacheFile))
                {
                    try { File.Delete(_cacheFile); } catch { }
                }
                return res.Success;
            }
            catch
            {
                return false;
            }
        }

        /// <summary>
        /// Bật Timer kiểm tra ngầm định kỳ (mặc định mỗi 60 phút)
        /// </summary>
        public void StartBackgroundCheck(int intervalMinutes = 60)
        {
            _backgroundTimer = new Timer(async _ =>
            {
                bool valid = await VerifyAsync();
                if (!valid)
                {
                    OnLicenseInvalid?.Invoke();
                }
            }, null, TimeSpan.FromMinutes(intervalMinutes), TimeSpan.FromMinutes(intervalMinutes));
        }

        private async Task<(HttpStatusCode StatusCode, LicenseResult Result)> PostJsonAsync(string endpoint, object data)
        {
            string url = $"{_apiUrl}{endpoint}";
            string jsonBody = JsonSerializer.Serialize(data);
            using var content = new StringContent(jsonBody, Encoding.UTF8, "application/json");

            var response = await _http.PostAsync(url, content);
            string respJson = await response.Content.ReadAsStringAsync();
            var parsed = JsonSerializer.Deserialize<LicenseResult>(respJson, new JsonSerializerOptions { PropertyNameCaseInsensitive = true })
                ?? new LicenseResult { Success = false, Valid = false, Message = "Dữ liệu máy chủ rỗng" };

            return (response.StatusCode, parsed);
        }
    }

    public class LicenseProductInfo
    {
        public string? Id { get; set; }
        public string? Slug { get; set; }
        public string? Name { get; set; }
        public string? Version { get; set; }
    }

    public class LicenseResult
    {
        public bool Success { get; set; }
        public bool Valid { get; set; }
        public string? Status { get; set; }
        public string? Error { get; set; }
        public string? Message { get; set; }
        public string? Token { get; set; }
        public LicenseProductInfo? Product { get; set; }

        [JsonPropertyName("product_id")]
        public string? ProductId { get; set; }

        [JsonPropertyName("product_slug")]
        public string? ProductSlug { get; set; }
    }
}
