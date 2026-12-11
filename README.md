# Hệ Thống Quản Lý Phật Tử — Chùa Chơn Giác

Ứng dụng web quản lý thông tin Phật tử **Cúng Sao · Cầu An · Cầu Siêu · Tử Vi & Lá Số 12 Cung · Công Đức · Lịch Âm · Quy Y & Mừng Thọ**, hỗ trợ giải mã font VNI-Windows → Unicode chuẩn từ file Microsoft Access (`.MDB`) và lưu trữ an toàn bằng SQLite cục bộ.

## Khởi chạy trên máy cục bộ (Local)

```bash
npm install
npm run build
npm start
```

Mở trình duyệt tại: **http://localhost:3005**

> Khi chạy lần đầu với cơ sở dữ liệu trống, hãy đặt biến môi trường `ADMIN_USERNAME` và `ADMIN_PASSWORD` (xem [.env.example](.env.example)), hoặc xem mật khẩu ngẫu nhiên khởi tạo một lần trong log console của server rồi đổi ngay sau khi đăng nhập.

## Triển khai lên Coolify (Docker Production)

Xem hướng dẫn chi tiết từng bước tại **[COOLIFY_DEPLOY.md](COOLIFY_DEPLOY.md)**.

## Tính năng chính

1. **Đăng nhập bảo mật & Phân quyền (RBAC):** Mật khẩu băm `scrypt`, session token băm `SHA-256` + cookie `HttpOnly / Secure / SameSite=Lax`, chống brute-force (Rate Limit), chống CSRF, CSP & Security Headers.
2. **Quản lý Hộ Gia Đình & Lọc/Gộp Trùng Thông Minh:** Tìm kiếm có/không dấu, menu sổ xuống cảnh báo trùng địa chỉ/số nhà ngay khi nhập mới, công cụ lọc trùng 3 chế độ và gộp hộ an toàn 1 chạm.
3. **Quản lý Phật Tử (Cúng Sao · Cầu An) & Cầu Siêu (Hương Linh):** Tự động tính tuổi âm lịch và Sao Hạn theo từng năm (2025, 2026, 2027...), lọc theo Cửu Diệu, Cúng Căn, Tam Tai, Cầu Thọ.
4. **In Sớ A4 Đơn & Hàng Loạt + Sớ Tổng Hợp theo Sao:** Tách từng trang A4 có kèm mã QR riêng cho mỗi hộ gia đình.
5. **Tử Vi & Lá Số Đẩu Số 12 Cung Chuẩn Việt Nam:** Lục Thập Hoa Giáp (60 Nạp Âm), Cung Phi Bát Trạch, Thái Tuế, Tam Tai, Kim Lâu, Hoang Ốc, nghi thức dâng sao và lập Lá Số 12 Cung 4×4 (14 Chính Tinh, Phụ Tinh, Tràng Sinh, Đại Vận).
6. **Cổng Tra Cứu Mã QR Công Khai cho Phật Tử (`/tra-cuu/:token`):** Chỉ đọc theo mã hộ, kèm biểu mẫu gửi yêu cầu cập nhật về văn phòng chùa duyệt.
7. **Sổ Công Đức · Phiếu Thu · Trạng Thái Cúng Lễ theo Năm:** Tự sinh số phiếu, in Phiếu Công Đức, xuất Excel UTF-8 chống CSV Injection.
8. **Lịch Âm Dương & Nhắc Lễ · Soạn tin nhắn Zalo 1 chạm · Quy Y & Mừng Thọ:** Quy đổi Âm–Dương UTC+7, nhắc ngày Giỗ / Rằm / Cúng Sao, in Chứng Nhận Quy Y & Danh Sách Mừng Thọ.
9. **Sao Lưu Tự Động Hàng Ngày · Nhật Ký Chỉnh Sửa (Audit Log) · Thùng Rác Khôi Phục:** An toàn dữ liệu tối đa, tránh xóa nhầm.
