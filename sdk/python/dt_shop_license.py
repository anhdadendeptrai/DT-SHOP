"""
DT SHOP - Python License SDK
Thương hiệu: DT SHOP (Đỗ Đức Trí)
Website: https://dtshop.vn

SDK hỗ trợ tích hợp bản quyền vào Tool MMO viết bằng Python (PyQt, Tkinter, CLI, v.v.).
Tính năng:
- Lấy Hardware ID (HWID) phần cứng máy tính độc nhất
- Kích hoạt key bản quyền (Activate)
- Kiểm tra bản quyền định kỳ (Periodic Verify)
- Hỗ trợ chạy offline tạm thời qua JWT có chữ ký số
- Gỡ bản quyền để chuyển máy (Deactivate)
"""

import os
import sys
import json
import time
import uuid
import hashlib
import platform
import threading
import urllib.request
import urllib.error
from typing import Optional, Dict, Any, Callable

class DtShopLicenseError(Exception):
    """Lớp lỗi bản quyền DT SHOP"""
    pass

class DtShopLicense:
    def __init__(self, api_url: str = "https://dtshop.vn", cache_file: str = ".license_token.dat"):
        self.api_url = api_url.rstrip("/")
        self.cache_file = cache_file
        self.hwid = self._get_machine_hwid()
        self.device_name = platform.node() or "PC-User"
        self.license_info: Optional[Dict[str, Any]] = None
        self._stop_background_thread = False
        self._thread: Optional[threading.Thread] = None

    def _get_machine_hwid(self) -> str:
        """Sinh mã định danh phần cứng máy tính (Hardware ID - HWID) duy nhất"""
        system_info = f"{platform.system()}-{platform.machine()}-{platform.processor()}"
        mac_addr = hex(uuid.getnode())
        raw_hwid = f"{system_info}-{mac_addr}"
        return hashlib.sha256(raw_hwid.encode("utf-8")).hexdigest()[:32].upper()

    def _http_post(self, endpoint: str, data: Dict[str, Any]) -> Dict[str, Any]:
        """Gửi request POST bằng urllib tiêu chuẩn (không cần cài thêm requests)"""
        url = f"{self.api_url}{endpoint}"
        json_data = json.dumps(data).encode("utf-8")
        req = urllib.request.Request(
            url,
            data=json_data,
            headers={"Content-Type": "application/json", "User-Agent": "DT-SHOP-Python-SDK/1.0"}
        )
        try:
            with urllib.request.urlopen(req, timeout=10) as response:
                return json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            try:
                err_data = json.loads(e.read().decode("utf-8"))
                raise DtShopLicenseError(err_data.get("message", f"HTTP Error {e.code}"))
            except Exception:
                raise DtShopLicenseError(f"HTTP Error {e.code}: {e.reason}")
        except Exception as e:
            raise DtShopLicenseError(f"Lỗi kết nối máy chủ: {str(e)}")

    def activate(self, license_key: str) -> Dict[str, Any]:
        """Kích hoạt License Key cho máy tính hiện tại"""
        clean_key = license_key.strip().upper()
        payload = {
            "key": clean_key,
            "hwid": self.hwid,
            "device_name": self.device_name
        }
        res = self._http_post("/api/license/activate", payload)
        if res.get("success"):
            self.license_info = res
            # Lưu token vào cache để kiểm tra offline tạm thời
            token = res.get("token")
            if token:
                try:
                    with open(self.cache_file, "w", encoding="utf-8") as f:
                        json.dump({"token": token, "key": clean_key, "hwid": self.hwid}, f)
                except Exception:
                    pass
            return res
        else:
            raise DtShopLicenseError(res.get("message", "Kích hoạt thất bại."))

    def verify(self, license_key: Optional[str] = None) -> bool:
        """Kiểm tra tính hợp lệ của bản quyền với máy chủ"""
        key_to_check = license_key
        if not key_to_check and os.path.exists(self.cache_file):
            try:
                with open(self.cache_file, "r", encoding="utf-8") as f:
                    cached = json.load(f)
                    key_to_check = cached.get("key")
            except Exception:
                pass

        if not key_to_check:
            return False

        payload = {
            "key": key_to_check.strip().upper(),
            "hwid": self.hwid
        }

        try:
            res = self._http_post("/api/license/verify", payload)
            if res.get("valid"):
                self.license_info = res
                return True
            return False
        except DtShopLicenseError:
            # Nếu mất mạng, kiểm tra xem cache token còn hạn không
            return self._verify_offline_cache()

    def _verify_offline_cache(self) -> bool:
        """Kiểm tra token offline tạm thời khi bị rớt mạng"""
        if not os.path.exists(self.cache_file):
            return False
        try:
            with open(self.cache_file, "r", encoding="utf-8") as f:
                cached = json.load(f)
                token = cached.get("token", "")
                parts = token.split(".")
                if len(parts) != 3:
                    return False
                import base64
                payload_str = parts[1]
                payload_str += "=" * (-len(payload_str) % 4)
                payload_json = json.loads(base64.urlsafe_b64decode(payload_str).decode("utf-8"))
                exp = payload_json.get("exp", 0)
                if exp > time.time() and payload_json.get("hwid") == self.hwid:
                    return True
        except Exception:
            pass
        return False

    def deactivate(self, license_key: str) -> bool:
        """Gỡ bản quyền máy tính này để chuyển sang máy khác"""
        payload = {
            "key": license_key.strip().upper(),
            "hwid": self.hwid
        }
        res = self._http_post("/api/license/deactivate", payload)
        if os.path.exists(self.cache_file):
            try:
                os.remove(self.cache_file)
            except Exception:
                pass
        return bool(res.get("success"))

    def start_background_check(self, interval_seconds: int = 3600, on_license_expired: Optional[Callable[[], None]] = None):
        """Khởi chạy luồng chạy ngầm kiểm tra bản quyền định kỳ (không làm đơ giao diện)"""
        self._stop_background_thread = False

        def loop():
            while not self._stop_background_thread:
                time.sleep(interval_seconds)
                if self._stop_background_thread:
                    break
                is_valid = self.verify()
                if not is_valid:
                    if on_license_expired:
                        on_license_expired()
                    else:
                        print("\n[CẢNH BÁO] License Key của bạn đã hết hạn hoặc bị khóa!")
                        sys.exit(1)

        self._thread = threading.Thread(target=loop, daemon=True)
        self._thread.start()

    def stop_background_check(self):
        """Dừng kiểm tra chạy ngầm khi đóng tool"""
        self._stop_background_thread = True


# ==========================================
# VÍ DỤ SỬ DỤNG TRONG TOOL PYTHON:
# ==========================================
if __name__ == "__main__":
    sdk = DtShopLicense(api_url="http://localhost:3000")
    print(f"HWID máy tính: {sdk.hwid}")
    print(f"Tên máy tính: {sdk.device_name}")

    # Nhập key từ người dùng
    user_key = "2345-ABCD-EFGH-6789"
    try:
        print("Đang kích hoạt key...")
        # res = sdk.activate(user_key)
        # print("Kích hoạt thành công:", res)
        # sdk.start_background_check(interval_seconds=1800)
    except DtShopLicenseError as e:
        print(f"Lỗi kích hoạt: {e}")
