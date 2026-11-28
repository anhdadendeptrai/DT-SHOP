using System;
using System.IO;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;

namespace DtShop.Security
{
    /// <summary>
    /// DT SHOP - C# License SDK (.NET 6.0 / .NET Framework 4.8+)
    /// Thương hiệu: DT SHOP (Đỗ Đức Trí) - Website: https://dtshop.vn
    /// </summary>
    public class DtShopLicense
    {
        private readonly string _apiUrl;
        private readonly string _cacheFile;
        private readonly HttpClient _http;
        private Timer? _backgroundTimer;

        public string Hwid { get; }
        public string DeviceName { get; }

        public event Action? OnLicenseInvalid;

        public DtShopLicense(string apiUrl = "https://dtshop.vn", string cacheFile = ".license_token.dat")
        {
            _apiUrl = apiUrl.TrimEnd('/');
            _cacheFile = cacheFile;
            _http = new HttpClient { Timeout = TimeSpan.FromSeconds(10) };
            _http.DefaultRequestHeaders.Add("User-Agent", "DT-SHOP-CSharp-SDK/1.0");

            Hwid = GetMachineHwid();
            DeviceName = Environment.MachineName;
        }

        /// <summary>
        /// Tạo HWID duy nhất từ thông tin bo mạch, tên máy và CPU
        /// </summary>
        public static string GetMachineHwid()
        {
            string raw = $"{Environment.MachineName}-{Environment.OSVersion}-{Environment.ProcessorCount}";
            using var sha = SHA256.Create();
            byte[] bytes = sha.ComputeHash(Encoding.UTF8.GetBytes(raw));
            return Convert.ToHexString(bytes).Substring(0, 32);
        }

        /// <summary>
        /// Kích hoạt License Key cho máy hiện tại
        /// </summary>
        public async Task<LicenseResult> ActivateAsync(string licenseKey)
        {
            string cleanKey = licenseKey.Trim().ToUpper();
            var payload = new
            {
                key = cleanKey,
                hwid = Hwid,
                device_name = DeviceName
            };

            var res = await PostJsonAsync("/api/license/activate", payload);
            if (res.Success && !string.IsNullOrEmpty(res.Token))
            {
                try
                {
                    var cacheData = new { token = res.Token, key = cleanKey, hwid = Hwid };
                    await File.WriteAllTextAsync(_cacheFile, JsonSerializer.Serialize(cacheData));
                }
                catch { }
            }
            return res;
        }

        /// <summary>
        /// Xác thực bản quyền online với server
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

            var payload = new { key = keyToCheck.Trim().ToUpper(), hwid = Hwid };

            try
            {
                var res = await PostJsonAsync("/api/license/verify", payload);
                return res.Success && res.Valid;
            }
            catch
            {
                // Mất mạng tạm thời -> Kiểm tra token JWT offline cache
                return VerifyOfflineCache();
            }
        }

        /// <summary>
        /// Kiểm tra token offline nếu máy tính tạm mất kết nối mạng
        /// </summary>
        private bool VerifyOfflineCache()
        {
            if (!File.Exists(_cacheFile)) return false;
            try
            {
                string json = File.ReadAllText(_cacheFile);
                using var doc = JsonDocument.Parse(json);
                string token = doc.RootElement.GetProperty("token").GetString() ?? "";
                var parts = token.Split('.');
                if (parts.Length != 3) return false;

                string payloadBase64 = parts[1].Replace('-', '+').Replace('_', '/');
                while (payloadBase64.Length % 4 != 0) payloadBase64 += "=";
                string payloadJson = Encoding.UTF8.GetString(Convert.FromBase64String(payloadBase64));

                using var payloadDoc = JsonDocument.Parse(payloadJson);
                long exp = payloadDoc.RootElement.GetProperty("exp").GetInt64();
                string hwid = payloadDoc.RootElement.GetProperty("hwid").GetString() ?? "";

                long now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
                return exp > now && hwid == Hwid;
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
            var payload = new { key = licenseKey.Trim().ToUpper(), hwid = Hwid };
            var res = await PostJsonAsync("/api/license/deactivate", payload);
            if (File.Exists(_cacheFile))
            {
                try { File.Delete(_cacheFile); } catch { }
            }
            return res.Success;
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

        private async Task<LicenseResult> PostJsonAsync(string endpoint, object data)
        {
            string url = $"{_apiUrl}{endpoint}";
            string jsonBody = JsonSerializer.Serialize(data);
            using var content = new StringContent(jsonBody, Encoding.UTF8, "application/json");

            try
            {
                var response = await _http.PostAsync(url, content);
                string respJson = await response.Content.ReadAsStringAsync();
                return JsonSerializer.Deserialize<LicenseResult>(respJson, new JsonSerializerOptions { PropertyNameCaseInsensitive = true })
                    ?? new LicenseResult { Success = false, Message = "Dữ liệu máy chủ rỗng" };
            }
            catch (Exception ex)
            {
                return new LicenseResult { Success = false, Message = $"Lỗi kết nối: {ex.Message}" };
            }
        }
    }

    public class LicenseResult
    {
        public bool Success { get; set; }
        public bool Valid { get; set; }
        public string? Status { get; set; }
        public string? Message { get; set; }
        public string? Token { get; set; }
    }
}
