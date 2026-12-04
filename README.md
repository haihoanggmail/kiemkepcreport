# Cập nhật v2.2

- Trang chính `/` là IT Inventory v2.2; `/legacy.html` là SAM cũ. Deploy bằng `npm run build`, output `dist`.
- Hai vùng nạp CSV và Excel riêng; nạp nhiều file hoặc thư mục theo loại. File hợp lệ tự lưu, file lỗi hiển thị riêng.
- Bảng máy tính hiển thị ngay tại Tổng quan và Máy tính; tìm/lọc, xuất tất cả hoặc danh sách lọc. Báo cáo có xem trước tối đa 100 dòng mỗi sheet, Excel xuất toàn bộ.
- Chế độ sáng/tối ghi nhớ cục bộ. Google Apps Script và biến môi trường v2.1 giữ nguyên.
- Không có dữ liệu mẫu tự động ở trang chính. Nếu thấy SAM v2026.09 hãy kiểm tra URL và deployment.

# HACHIHI IT Inventory v2.1

Phiên bản cải tiến từ HACHIHI SAM Pro. Trang chính `index.html` chạy JavaScript thuần, SheetJS cục bộ, không cần backend cho dữ liệu kiểm kê, React CDN hoặc API AI. Giao diện SAM trước đây vẫn nằm ở `legacy.html`; đây là công cụ riêng, không đồng bộ dữ liệu/chứng từ với trang chính. Giao diện cũ vẫn dùng CDN như bản gốc.

## Chạy và triển khai

1. Giải nén toàn bộ source vào một thư mục. Cần Node.js 18+.
2. Mở CMD tại thư mục đó, chạy `npm run dev` (không cần npm install cho server tĩnh mới).
3. Mở `http://localhost:3000`. Không nên mở bằng HTTP qua IP LAN vì Web Crypto SHA-256 cần ngữ cảnh an toàn; dùng HTTPS hoặc localhost.
4. Build: `npm run build`, kết quả ở `dist/`. Vercel: Framework Preset Other, Build Command `npm run build`, Output Directory `dist`, đã có vercel.json. Nếu muốn ghi nhật ký, cấu hình hai biến môi trường theo hướng dẫn bên dưới. Hoặc publish thư mục dist lên máy chủ web tĩnh HTTPS.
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

## Nhật ký v2.1 – Vercel → Apps Script → Google Sheets

1. Tạo một Google Sheet riêng, chọn Tiện ích mở rộng → Apps Script; dán toàn bộ `apps-script/Code.gs` vào Code.gs.
2. Project Settings → Script Properties: thêm `SPREADSHEET_ID` (chuỗi nằm giữa `/d/` và `/edit` trong URL Sheet) và `SECRET_TOKEN` (chuỗi ngẫu nhiên ít nhất 24 ký tự; nên dùng 32 byte ngẫu nhiên). Chạy `initLog` một lần để cấp quyền và tạo tab log với đúng 11 cột; tab đã có dữ liệu phải giữ nguyên hàng tiêu đề. Không đổi tên cột.
3. Deploy → New deployment → Web app → Execute as Me → Who has access: Anyone (không yêu cầu đăng nhập). Copy URL `/exec`, không dùng `/dev`. Nếu Workspace không cho phép Anyone, hỏi quản trị viên; không tự ý mở quyền chia sẻ Sheet. Khi sửa Code.gs, cập nhật deployment thành version mới.
4. Vercel: import repository chứa thư mục gốc có package.json và vercel.json. Framework Other, Build Command `npm run build`, Output Directory `dist`. Settings → Environment Variables: `GAS_WEB_APP_URL` = URL /exec, `SECRET_TOKEN` = token trùng với Apps Script; chọn Production và các môi trường cần log. Redeploy sau khi thay biến. Không đặt token trong js frontend hay commit .env.
5. Mở `https://TEN-MIEN/api/log` kiểm tra `{"ok":true,"configured":true}` (chỉ kiểm tra cấu hình, chưa xác nhận ghi Sheet). Mở webapp, chuyển tab, nhập và xác nhận dữ liệu, xuất Excel; kiểm tra các hàng tương ứng trong Sheet log. Nếu thiếu log, xem Vercel Logs của /api/log và Apps Script Executions. Apps Script doGet chỉ kiểm tra dịch vụ, không ghi log.

Cột: Time, IP, Country, City, VisitorId, SessionId, Action, Detail, UserAgent, Lang, Screen. Time là thời gian ghi phía Apps Script, múi giờ Asia/Ho_Chi_Minh. VisitorId và SessionId ngẫu nhiên được lưu localStorage/sessionStorage (theo trình duyệt/origin và phiên tab, không phải tài khoản người dùng). IP là IP công cộng Vercel nhận; địa lý xấp xỉ, VPN/proxy có thể làm sai lệch. Detail chỉ có loại báo cáo, định dạng, số lượng và trạng thái; API bỏ trường ngoài danh sách cho phép. EXPORT là thao tác khởi tạo tải file/hộp thoại in, không xác nhận người dùng đã lưu thành công. IMPORT_PREVIEW là kiểm tra; IMPORT_CONFIRM là xác nhận gộp; persisted=false là chỉ lưu trong phiên vì IndexedDB lỗi. Không log tên file, hostname, key, nội dung báo cáo hoặc dữ liệu nhập.

Logger gửi batch tối đa 20 sự kiện, queue bộ nhớ tối đa 100, thử lại tối đa 2 lần khi lỗi tạm thời, chống trùng best-effort bằng cache Apps Script (6 giờ, có thể bị thu hồi sớm). Không bảo đảm đủ 100% log khi mất mạng, đóng trang, quota hoặc lỗi upstream. Không chặn thao tác kiểm kê nếu log hỏng. Khi chưa có cấu hình, webapp vẫn chạy và logger dừng sau lỗi 503. Localhost và trang file:// không gửi log; bản chỉ publish dist không có API cũng không ghi log. Giao diện legacy.html không được gắn logger; các báo cáo SAM gọi từ giao diện mới được ghi nhận.

Thông báo thu thập log có trong Giới thiệu & Hướng dẫn, link ở footer. Quản trị viên nên giới hạn người xem Google Sheet, định kỳ xóa log theo chính sách phù hợp (ví dụ 90 ngày), thông báo trước khi sử dụng. Endpoint public chỉ hạn chế schema, kích thước, origin trình duyệt và xác thực upstream; không thay thế xác thực người dùng hoặc rate limit chống spam. Nếu mở công khai và lưu lượng cao, cấu hình giới hạn tần suất /api/log tại Vercel Firewall nếu gói hỗ trợ. Kiểm tra quota Apps Script và Vercel, và điều khoản gói Vercel phù hợp sử dụng doanh nghiệp.

Kiểm thử: `npm run test:log` chạy API và Apps Script mô phỏng, không gọi dịch vụ thật; kiểm tra token, header, lọc dữ liệu, lỗi upstream, chống trùng và 11 cột. Kiểm thử CSV/XLS thực tế giữ nguyên. Cần deploy thật và kiểm tra ghi log end-to-end với Sheet của bạn. Không có thông tin đăng nhập hoặc token thật trong source.
