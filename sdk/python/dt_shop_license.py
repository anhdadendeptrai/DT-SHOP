"""
DT SHOP - Python License SDK
Thương hiệu: DT SHOP (Đỗ Đức Trí)

SDK hỗ trợ tích hợp bản quyền vào Tool MMO viết bằng Python (PyQt, Tkinter, CLI, v.v.).
Tính năng:
- Lấy Hardware ID (HWID) ổn định theo máy tính (Windows MachineGuid + thông tin phần cứng)
- Khóa License Key theo đúng Tool (product_slug / product_id)
- Kích hoạt key bản quyền (Activate) & bắt buộc xác thực online (Verify)
- Cập nhật token cache an toàn, chặn lùi giờ hệ thống nếu bật allow_offline
- Gỡ bản quyền để chuyển máy (Deactivate)
"""

import os
import sys
import json
import time
import uuid
import base64
import hashlib
import platform
import threading
import urllib.request
import urllib.error
from datetime import datetime, timezone
from typing import Optional, Dict, Any, Callable


class DtShopLicenseError(Exception):
    """Lỗi bản quyền do server từ chối (sai key, hết hạn, bị khóa, sai tool, quá số máy...)"""
    pass


class DtShopLicenseNetworkError(DtShopLicenseError):
    """Lỗi kết nối mạng tới máy chủ DT SHOP"""
    pass


class DtShopLicense:
    def __init__(
        self,
        api_url: str = "https://dt-shop.vercel.app",
        product_slug: Optional[str] = None,
        product_id: Optional[str] = None,
        allow_offline: bool = False,
        cache_file: str = ".license_token.dat",
    ):
        self.api_url = api_url.rstrip("/")
        self.product_slug = product_slug.strip() if product_slug else None
        self.product_id = product_id.strip() if product_id else None
        self.allow_offline = allow_offline
        self.cache_file = cache_file
        self.hwid = self._get_machine_hwid()
        self.device_name = platform.node() or "PC-User"
        self.license_info: Optional[Dict[str, Any]] = None
        self._stop_background_thread = False
        self._thread: Optional[threading.Thread] = None

    def _get_machine_guid(self) -> Optional[str]:
        """Đọc MachineGuid cố định từ Windows Registry (không đổi khi đổi VPN/adapter mạng)"""
        if platform.system() != "Windows":
            return None
        try:
            import winreg
            access = winreg.KEY_READ | getattr(winreg, "KEY_WOW64_64KEY", 0)
            with winreg.OpenKey(
                winreg.HKEY_LOCAL_MACHINE,
                r"SOFTWARE\Microsoft\Cryptography",
                0,
                access,
            ) as key:
                value, _ = winreg.QueryValueEx(key, "MachineGuid")
                if value and str(value).strip():
                    return str(value).strip()
        except Exception:
            pass
        return None

    def _get_machine_hwid(self) -> str:
        """Sinh mã định danh phần cứng máy tính (Hardware ID - HWID) ổn định và khó trùng"""
        machine_guid = self._get_machine_guid()
        system_info = f"{platform.system()}-{platform.machine()}-{platform.node()}"
        if machine_guid:
            raw_hwid = f"{machine_guid}-{system_info}"
        else:
            mac_addr = hex(uuid.getnode())
            raw_hwid = f"{system_info}-{platform.processor()}-{mac_addr}"
        return hashlib.sha256(raw_hwid.encode("utf-8")).hexdigest()[:32].upper()

    def _http_post(self, endpoint: str, data: Dict[str, Any]) -> Dict[str, Any]:
        """Gửi request POST bằng urllib tiêu chuẩn và giữ nguyên thông báo lỗi từ server"""
        url = f"{self.api_url}{endpoint}"
        json_data = json.dumps(data).encode("utf-8")
        req = urllib.request.Request(
            url,
            data=json_data,
            headers={"Content-Type": "application/json", "User-Agent": "DT-SHOP-Python-SDK/1.1"},
        )
        try:
            with urllib.request.urlopen(req, timeout=10) as response:
                return json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            err_message = f"HTTP Error {e.code}: {e.reason}"
            try:
                raw_body = e.read().decode("utf-8", errors="replace")
                err_data = json.loads(raw_body)
                if isinstance(err_data, dict) and err_data.get("message"):
                    err_message = str(err_data["message"])
            except Exception:
                pass
            raise DtShopLicenseError(err_message) from e
        except (urllib.error.URLError, TimeoutError, OSError) as e:
            raise DtShopLicenseNetworkError(f"Lỗi kết nối máy chủ: {str(e)}") from e
        except Exception as e:
            raise DtShopLicenseError(f"Lỗi xử lý phản hồi máy chủ: {str(e)}") from e

    def _save_cache(self, clean_key: str, token: Optional[str]) -> None:
        if not token:
            return
        try:
            with open(self.cache_file, "w", encoding="utf-8") as f:
                json.dump(
                    {
                        "token": token,
                        "key": clean_key,
                        "hwid": self.hwid,
                        "last_verified_at": int(time.time()),
                    },
                    f,
                )
        except Exception:
            pass

    def _matches_configured_product(self, product_id: Optional[str], product_slug: Optional[str]) -> bool:
        if self.product_id and product_id != self.product_id:
            return False
        if self.product_slug and product_slug != self.product_slug:
            return False
        return True

    def activate(self, license_key: str) -> Dict[str, Any]:
        """Kích hoạt License Key cho máy tính hiện tại và đúng phần mềm"""
        clean_key = license_key.strip().upper()
        payload: Dict[str, Any] = {
            "key": clean_key,
            "hwid": self.hwid,
            "device_name": self.device_name,
        }
        if self.product_id:
            payload["product_id"] = self.product_id
        if self.product_slug:
            payload["product_slug"] = self.product_slug

        res = self._http_post("/api/license/activate", payload)
        if res.get("success"):
            prod = res.get("product") or {}
            if not self._matches_configured_product(prod.get("id"), prod.get("slug")):
                raise DtShopLicenseError("License Key này không dành cho phần mềm hiện tại.")
            self.license_info = res
            self._save_cache(clean_key, res.get("token"))
            return res
        raise DtShopLicenseError(res.get("message", "Kích hoạt thất bại."))

    def verify(self, license_key: Optional[str] = None) -> bool:
        """Kiểm tra tính hợp lệ của bản quyền với máy chủ (bắt buộc online theo mặc định)"""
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

        clean_key = key_to_check.strip().upper()
        payload: Dict[str, Any] = {
            "key": clean_key,
            "hwid": self.hwid,
        }
        if self.product_id:
            payload["product_id"] = self.product_id
        if self.product_slug:
            payload["product_slug"] = self.product_slug

        try:
            res = self._http_post("/api/license/verify", payload)
            if res.get("valid") and self._matches_configured_product(
                res.get("product_id"), res.get("product_slug")
            ):
                self.license_info = res
                self._save_cache(clean_key, res.get("token"))
                return True
            return False
        except DtShopLicenseNetworkError:
            # Chỉ fallback cache offline nếu developer chủ động bật allow_offline=True và chỉ khi rớt mạng
            if self.allow_offline:
                return self._verify_offline_cache()
            return False
        except DtShopLicenseError:
            # Lỗi HTTP 4xx từ server (key bị khóa, hết hạn, sai tool, máy bị gỡ...) -> từ chối ngay
            return False

    def _verify_offline_cache(self) -> bool:
        """Kiểm tra token offline tạm thời khi rớt mạng (chỉ dùng khi allow_offline=True)"""
        if not os.path.exists(self.cache_file):
            return False
        try:
            with open(self.cache_file, "r", encoding="utf-8") as f:
                cached = json.load(f)
            token = cached.get("token", "")
            last_verified_at = int(cached.get("last_verified_at", 0))
            parts = token.split(".")
            if len(parts) != 3:
                return False

            payload_str = parts[1] + ("=" * (-len(parts[1]) % 4))
            payload_json = json.loads(base64.urlsafe_b64decode(payload_str).decode("utf-8"))

            now = time.time()
            # Chặn lùi đồng hồ máy tính
            if last_verified_at and now + 60 < last_verified_at:
                return False

            exp = float(payload_json.get("exp", 0))
            if exp <= now:
                return False

            if payload_json.get("hwid") != self.hwid:
                return False

            if self.product_id and payload_json.get("product_id") != self.product_id:
                return False

            expires_at = payload_json.get("expires_at")
            if expires_at:
                expires_ts = datetime.fromisoformat(str(expires_at).replace("Z", "+00:00")).timestamp()
                if expires_ts <= now:
                    return False

            return True
        except Exception:
            return False

    def deactivate(self, license_key: str) -> bool:
        """Gỡ bản quyền máy tính này để chuyển sang máy khác"""
        payload = {
            "key": license_key.strip().upper(),
            "hwid": self.hwid,
        }
        res = self._http_post("/api/license/deactivate", payload)
        if os.path.exists(self.cache_file):
            try:
                os.remove(self.cache_file)
            except Exception:
                pass
        return bool(res.get("success"))

    def start_background_check(
        self,
        interval_seconds: int = 3600,
        on_license_expired: Optional[Callable[[], None]] = None,
    ):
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
    sdk = DtShopLicense(
        api_url="https://dt-shop.vercel.app",
        product_slug="sub-studio",  # Thay bằng slug sản phẩm của bạn trong Admin
        allow_offline=False,        # Bắt buộc có mạng để xác thực bản quyền
    )
    print(f"HWID máy tính: {sdk.hwid}")
    print(f"Tên máy tính: {sdk.device_name}")

    user_key = "2345-ABCD-EFGH-6789"
    try:
        print("Đang kích hoạt key...")
        # res = sdk.activate(user_key)
        # print("Kích hoạt thành công:", res)
        # sdk.start_background_check(interval_seconds=1800)
    except DtShopLicenseError as e:
        print(f"Lỗi kích hoạt: {e}")
