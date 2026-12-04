# HACHIHI IT Inventory v2.0

Phiên bản cải tiến từ HACHIHI SAM Pro. Trang chính `index.html` chạy JavaScript thuần, SheetJS cục bộ, không cần backend, React CDN hoặc API AI. Giao diện SAM trước đây vẫn nằm ở `legacy.html`; đây là công cụ riêng, không đồng bộ dữ liệu/chứng từ với trang chính. Giao diện cũ vẫn dùng CDN như bản gốc.

## Chạy và triển khai

1. Giải nén toàn bộ source vào một thư mục. Cần Node.js 18+.
2. Mở CMD tại thư mục đó, chạy `npm run dev` (không cần npm install cho server tĩnh mới).
3. Mở `http://localhost:3000`. Không nên mở bằng HTTP qua IP LAN vì Web Crypto SHA-256 cần ngữ cảnh an toàn; dùng HTTPS hoặc localhost.
4. Build: `npm run build`, kết quả ở `dist/`. Vercel: Framework Preset Other, Build Command `npm run build`, Output Directory `dist`, không cần biến môi trường. Hoặc publish thư mục dist lên máy chủ web tĩnh HTTPS.
5. Khi cập nhật GitHub, thay source của dự án bằng toàn bộ nội dung thư mục này, commit/push và redeploy. Không đưa các file kiểm kê chứa dữ liệu nội bộ lên GitHub.

## Sử dụng

- Tổng quan → Chọn file / Chọn thư mục / kéo thả → xem kết quả → Xác nhận lưu.
- CSV dạng thông số–giá trị; XLS Excel XML 2003 có phần cứng/phần mềm/ngoại vi; XLSX/XLS bảng tổng hợp theo mẫu cũ.
- Gộp theo UUID, serial hoặc hostname khi không xung đột. Không dùng model để gộp. SHA-256 chống nhập lại nội dung file. Lỗi từng file không làm hỏng cả batch.
- Danh sách phần mềm và ngoại vi mới hơn thay snapshot tương ứng; CSV không xóa snapshot phần mềm. Ngày kiểm kê lấy từ nội dung/tên file khi nhận diện được, nếu không dùng lastModified. Lịch sử hiện lưu lượt nhập, chưa lưu mọi snapshot chi tiết để so sánh thay đổi từng kỳ.
- Báo cáo có Excel nhiều sheet và chức năng in/lưu PDF từ trình duyệt. Báo cáo SAM chuyên sâu cũ vẫn giữ exporter; báo cáo kế hoạch cũ bị chặn khi chưa đủ dữ liệu/giấy phép chưa xác định để tránh điểm tuân thủ sai.
- Dữ liệu lưu IndexedDB theo origin/trình duyệt. Không đồng bộ nhiều máy; sao lưu JSON định kỳ. Tránh thao tác đồng thời nhiều tab chỉnh sửa cùng bộ dữ liệu.
- Phần mềm không có quy tắc được đánh dấu chưa xác định. Danh mục chỉ là gợi ý, không phải kết luận pháp lý. Product Key và SID được bỏ trong parser file cấu hình mẫu; không xuất key vào báo cáo thông thường.
- Link phản hồi trong tab Giới thiệu & Hướng dẫn và footer. Sửa `FEEDBACK_URL` ở đầu `js/inventory-app.js` nếu cần đổi Google Form.

## Kiểm thử

`npm run test:inventory -- "C:\\duongdan\\CauHinhHeThong.csv" "C:\\duongdan\\BaoCaoKiemKe.xls"`

Hai file mẫu thật không được đóng gói vì chứa thông tin nội bộ. Bài kiểm thử đọc dữ liệu mẫu 1 CSV + 1 XLS: 1 máy, 77 bản ghi phần mềm, 58 ngoại vi; thử thứ tự ngược, nhập lại, file lỗi, xung đột định danh, phần mềm chưa xác định, mẫu XLSX đi kèm. Bộ test chỉ dành cho đúng hai mẫu này. Test trình duyệt tự động bị chặn điều hướng bởi chính sách môi trường kiểm thử, cần xác minh thao tác UI, tải Excel, IndexedDB và in PDF trên máy người dùng trước khi triển khai chính thức. Không tuyên bố đã kiểm thử UI end-to-end.
