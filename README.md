# Giám sát Tapo

Phần mềm xem và ghi hình camera **TP-Link Tapo** trên máy tính Windows (chạy được cả macOS/Linux),
vì TP-Link chưa có ứng dụng Tapo cho PC. Kết nối trực tiếp tới camera trong mạng LAN qua giao thức RTSP,
không đi qua cloud.

## Tính năng

- Xem nhiều camera cùng lúc: lưới 1 / 4 / 6 / 9 / 16 ô, có chuyển trang (PgUp / PgDown).
- Nhấp đúp vào một camera để xem riêng ở chất lượng HD; ở chế độ lưới dùng luồng SD cho nhẹ máy.
- Tự kết nối lại khi camera mất mạng hoặc khởi động lại.
- **Ghi hình** ra tệp MP4, chia đoạn (mặc định 10 phút/tệp), có âm thanh. Video được sao chép
  nguyên bản nên gần như không tốn CPU. Tệp vẫn xem được nếu máy bị tắt đột ngột.
- Tuỳ chọn **luôn ghi hình** khi mở phần mềm, tự chạy lại nếu ghi bị gián đoạn.
- **Tự xoá bản ghi cũ** sau N ngày (mặc định 7 ngày) để không đầy ổ cứng.
- **Chụp ảnh** nhanh (📷).
- **Phát hiện chuyển động** đơn giản: viền đỏ quanh hình + ghi vào nhật ký sự kiện.
- Mật khẩu camera được cất trong **Windows Credential Manager**, không lưu dạng chữ thường trong tệp.
- Toàn màn hình: F11, thoát bằng Esc.

## Chuẩn bị camera (làm 1 lần cho mỗi camera)

1. Mở ứng dụng **Tapo** trên điện thoại → chọn camera → ⚙ **Cài đặt** → **Cài đặt nâng cao**
   → **Tài khoản camera** (Camera Account). Tạo tên đăng nhập và mật khẩu riêng.
   Đây **không phải** tài khoản TP-Link ID (email) của bạn.
2. Với firmware mới, có thể cần bật thêm: tab **Tôi (Me)** → **Tapo Lab** →
   **Tương thích bên thứ ba (Third-Party Compatibility)** → Bật.
3. Xem địa chỉ IP của camera: trong Tapo, Cài đặt → **Thông tin thiết bị** (Device Info).
   Nên đặt **IP tĩnh** cho camera trong trang quản trị router (DHCP reservation) để IP không bị đổi.

> Camera chạy pin (C400, C420, C425… nối qua Hub H200) thường **không** hỗ trợ RTSP nên không xem được
> bằng phần mềm này. Các mẫu cắm điện như C100, C110, C200, C210, C220, C310, C320WS, C500, C520WS… đều dùng được.

## Cài đặt và chạy

### Cách 1 (dễ nhất): tải bộ cài setup.exe

1. Vào trang [Releases](https://github.com/kirateppei/giamsat/releases) của dự án, tải tệp
   **`GiamSatTapo-Setup-x.y.z.exe`** ở bản mới nhất.
2. Mở tệp vừa tải. Nếu Windows hiện *“Windows protected your PC”*, bấm **More info → Run anyway**
   (do phần mềm chưa được ký số, không phải virus).
3. Bấm **Tiếp theo** cho tới khi xong. Có thể chọn tạo biểu tượng ngoài Desktop và *Tự chạy khi khởi động Windows*.

Gỡ cài đặt: *Settings → Apps* hoặc mục **Gỡ cài đặt Giám sát Tapo** trong Start Menu.
Danh sách camera và bản ghi vẫn được giữ lại sau khi gỡ.

Bộ cài được GitHub Actions tự tạo mỗi khi đẩy mã mới (xem `.github/workflows/build-windows.yml`).
Muốn ra bản chính thức: sửa `__version__` trong `app/__init__.py`, rồi tạo tag `v1.0.1` và đẩy tag lên.

### Cách 2: chạy từ mã nguồn (Windows)

1. Cài **Python 3.10 trở lên** từ <https://www.python.org/downloads/> (nhớ tích *Add python.exe to PATH*).
2. Tải mã nguồn về, nhấp đúp **`run.bat`**. Lần đầu sẽ tự cài thư viện (mất vài phút), các lần sau mở ngay.

Hoặc chạy bằng dòng lệnh:

```bash
pip install -r requirements.txt
```

```bash
python main.py
```

### Cách 3: tự tạo setup.exe trên máy mình

Cài [Inno Setup 6](https://jrsoftware.org/isdl.php), sau đó nhấp đúp **`build.bat`**.
Bộ cài `GiamSatTapo-Setup-x.y.z.exe` sẽ nằm trong thư mục `dist\`.

## Sử dụng

1. Bấm **＋ Thêm camera** (Ctrl+N), nhập tên, IP, tên đăng nhập và mật khẩu *Tài khoản camera*.
   Bấm **Kiểm tra kết nối** để thử trước, rồi **Lưu**.
2. Trên mỗi ô camera: 📷 chụp ảnh, ⏺ bắt đầu/dừng ghi, ⛶ xem riêng.
3. Chuột phải vào camera trong danh sách bên trái để sửa, xoá, đổi thứ tự.
4. **⚙ Cài đặt**: thư mục lưu bản ghi / ảnh, độ dài mỗi tệp ghi, số ngày giữ bản ghi, độ nhạy chuyển động.

Mặc định bản ghi lưu ở `Videos\GiamSatTapo\Recordings\<tên camera>\` và ảnh ở `Videos\GiamSatTapo\Snapshots\`.
Cấu hình và nhật ký nằm trong `%APPDATA%\GiamSatTapo\`.

## Xử lý sự cố

| Hiện tượng | Cách xử lý |
|---|---|
| “Không kết nối được” | Kiểm tra IP, máy tính và camera cùng mạng; tên đăng nhập/mật khẩu là của *Tài khoản camera*; đã bật *Third-Party Compatibility*. |
| Hình bị giật / trễ | Dùng mạng dây cho máy tính, giảm số ô hiển thị. Ở chế độ lưới phần mềm đã dùng luồng SD. |
| Xem được nhưng không ghi được / ghi chập chờn | Camera Tapo giới hạn số kết nối RTSP cùng lúc (thường 2–3). Đóng các phần mềm khác (VLC, NVR…) đang mở camera. |
| Mở tệp ghi không có tiếng | Mở bằng VLC. Một số mẫu camera tắt micro mặc định – bật trong ứng dụng Tapo. |

## Cấu trúc mã nguồn

```
main.py              Điểm khởi chạy, giao diện tối
installer/           Script Inno Setup tạo setup.exe (giao diện tiếng Việt)
assets/              Biểu tượng phần mềm
app/config.py        Lưu danh sách camera, cài đặt, mật khẩu (keyring)
app/stream.py        Thread đọc hình RTSP (OpenCV), tự kết nối lại, phát hiện chuyển động
app/recorder.py      Ghi hình bằng ffmpeg (chia đoạn, MP4 phân mảnh), dọn bản ghi cũ
app/widgets.py       Ô hiển thị camera
app/dialogs.py       Hộp thoại thêm/sửa camera, cài đặt
app/main_window.py   Cửa sổ chính
```

## Hướng phát triển tiếp

- Điều khiển xoay/nghiêng (PTZ) cho C200/C210/C500 qua ONVIF (cổng 2020).
- Tự ghi hình khi có chuyển động, xem lại bản ghi theo dòng thời gian ngay trong phần mềm.
- Thông báo lên khay hệ thống / âm báo khi có chuyển động.
- Tự dò camera trong mạng LAN.
