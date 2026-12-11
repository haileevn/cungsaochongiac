# Hướng Dẫn Triển Khai Lên Coolify — Chùa Chơn Giác

Ứng dụng đã được đóng gói sẵn bằng **Dockerfile chuẩn Production** (Node 24 Alpine, chạy bằng user non-root `node`, tích hợp sẵn SQLite `node:sqlite` không cần cài thêm database server bên ngoài).

---

## Bước 1: Tạo ứng dụng mới trên Coolify

1. Đăng nhập bảng điều khiển **Coolify** của bạn.
2. Vào **Projects** → chọn (hoặc tạo mới) Project (ví dụ: `ChuaChonGiac`) → chọn Environment (`production`).
3. Bấm **+ Add Resource** → chọn **Public Repository** *(hoặc **Private Repository (with GitHub App / Deploy Key)** nếu bạn đặt repo là Private — **khuyến nghị đặt Private**)*.
4. Nhập URL Git repository:
   ```
   https://github.com/haileevn/cungsaochongiac
   ```
5. Chọn Branch: `main`.
6. Ở mục **Build Pack**: chọn **Dockerfile** (Coolify sẽ tự nhận file `Dockerfile` ở thư mục gốc).
7. Bấm **Continue**.

---

## Bước 2: Cấu hình Network, Domain & Healthcheck

Trong trang cấu hình ứng dụng vừa tạo trên Coolify:

1. **General → Domains:**
   - Nhập tên miền bạn muốn chạy với HTTPS, ví dụ:
     ```
     https://cungsao.chuachongiac.vn
     ```
   - *(Lưu ý: trỏ bản ghi DNS `A` của tên miền về IP máy chủ Coolify trước, Coolify/Traefik sẽ tự cấp chứng chỉ SSL Let's Encrypt miễn phí.)*
2. **General → Ports Exposes:**
   - Nhập: `3005`
3. **Healthcheck (khuyến nghị bật):**
   - Path: `/api/health`
   - Port: `3005`
   - Method: `GET`
   - Return Code: `200`

---

## Bước 3: Gắn Ổ Lưu Trữ Bền Vững (Persistent Storage) — RẤT QUAN TRỌNG!

Vì dữ liệu SQLite (`chuachongiac.db`) và các bản sao lưu tự động nằm trong `/app/data`, **bắt buộc** phải gắn Persistent Storage để không bị mất dữ liệu mỗi lần Deploy cập nhật code mới:

1. Vào tab **Storages** trên Coolify.
2. Bấm **+ Add Volume Mount**:
   - **Name:** `chongiac-data`
   - **Destination Path (trong container):** `/app/data`
3. Bấm **Save**.

> **Lưu ý quyền thư mục:** Container chạy dưới user `node` (UID `1000`, GID `1000`). Nếu volume mới tạo trên VPS thuộc quyền `root`, bạn chỉ cần chạy 1 lần trên VPS (hoặc trong Terminal của Coolify):
> `chown -R 1000:1000 <duong-dan-volume-tren-host>`

---

## Bước 4: Cấu hình Biến Môi Trường (Environment Variables)

Vào tab **Environment Variables** trên Coolify và thêm các biến sau (xem mẫu trong `.env.example`):

| Biến | Giá trị khuyến nghị | Ghi chú |
| --- | --- | --- |
| `NODE_ENV` | `production` | Chế độ vận hành tối ưu & bảo mật |
| `PORT` | `3005` | Khớp với `Ports Exposes` |
| `TZ` | `Asia/Ho_Chi_Minh` | Đúng múi giờ Việt Nam cho Lịch Âm & Nhật ký |
| `DATA_DIR` | `/app/data` | Khớp với Volume Mount ở Bước 3 |
| `COOKIE_SECURE` | `true` | Bắt buộc cookie chỉ truyền qua HTTPS |
| `ADMIN_USERNAME` | `admin` | Tên đăng nhập Quản trị viên khởi tạo lần đầu |
| `ADMIN_PASSWORD` | *(Đặt mật khẩu mạnh ≥ 12 ký tự)* | **Bắt buộc thay bằng mật khẩu mạnh của riêng bạn!** |
| `ADMIN_FULL_NAME` | `Quản Trị Chùa Chơn Giác` | Tên hiển thị |

> **Bảo mật trên Coolify:** Khi thêm biến `ADMIN_PASSWORD` trong Coolify, hãy **bỏ chọn** mục *"Available at Buildtime"* (chỉ cần bật **Runtime**) để mật khẩu không bị nhúng vào Docker build args. Nếu bạn quên đặt `ADMIN_PASSWORD`, lần chạy đầu tiên server sẽ tự sinh mật khẩu ngẫu nhiên mạnh và in ra trong tab **Logs** của Coolify.

---

## Bước 5: Deploy & Đưa Dữ Liệu 3 File Access Lên Server

1. Bấm nút **Deploy** ở góc trên phải của Coolify và chờ khoảng 1–2 phút để Docker build xong.
2. Mở tên miền của bạn (ví dụ `https://cungsao.chuachongiac.vn`) và đăng nhập bằng tài khoản Admin đã đặt ở Bước 4.
3. **Đưa dữ liệu 3 file Access lên server (chọn 1 trong 2 cách):**

### Cách A (Đơn giản nhất — Trực tiếp trên giao diện Web):
1. Vào mục **Nhập Access / Xuất Excel** trên thanh menu trái.
2. Tải lần lượt 3 file `.MDB` theo đúng thứ tự từ cũ đến mới để dữ liệu 2026 (Chính) luôn ưu tiên cập nhật mới nhất:
   - File 1: `SAOGOC2025ChonGiacV2.MDB` — Năm: `2025`, Nhãn: `2025`
   - File 2: `SAOGOC2026ChonGiac_1.MDB_2` — Năm: `2026`, Nhãn: `2026 (Bản 2)`
   - File 3: `SAOGOC2026ChonGiac_1.MDB` — Năm: `2026`, Nhãn: `2026 (Chính)`
3. Hệ thống tự chuyển mã VNI → Unicode, chống trùng lặp và tạo ngay **2.104 Hộ Gia Đình · 14.514 Phật Tử**!

### Cách B (Chuyển nguyên file SQLite `data/chuachongiac.db` đã có sẵn từ máy cá nhân):
1. Dừng container trên Coolify (nút **Stop**).
2. Dùng `scp` / SFTP chép file `data/chuachongiac.db` từ máy tính vào volume `/app/data/chuachongiac.db` trên VPS (đảm bảo `chown 1000:1000 chuachongiac.db`).
3. Bấm **Start** lại trên Coolify — toàn bộ dữ liệu, phiếu công đức, tài khoản và mã QR được giữ nguyên vẹn.

---

## Bước 6: Kiểm Tra Bảo Mật Sau Khi Lên Mạng

- [ ] Truy cập bằng `https://...` (có khóa xanh SSL), kiểm tra cookie `cg_session` có cờ `HttpOnly`, `Secure`, `SameSite=Lax`.
- [ ] Vào **Tài Khoản & Bảo Mật** đổi mật khẩu Admin nếu dùng lại file `.db` từ máy local, và tạo riêng tài khoản vai trò **Thư ký** cho người nhập liệu (thư ký không thể tải file sao lưu DB gốc hay xóa vĩnh viễn thùng rác).
- [ ] Kiểm tra tab **Sao Lưu · Nhật Ký · QR → Sao Lưu Dữ Liệu** để chắc chắn bản sao lưu tự động hàng ngày đang hoạt động, và thỉnh thoảng tải 1 bản `.db` về máy tính / Google Drive để dự phòng ngoại tuyến.
- [ ] Thử quét **Mã QR** của 1 hộ gia đình trên điện thoại để kiểm tra link `https://ten-mien-cua-ban/tra-cuu/<token>` hoạt động mượt mà!
