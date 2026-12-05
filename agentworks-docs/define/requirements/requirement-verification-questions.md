# Requirements Verification Questions

Nguồn yêu cầu: `docs/requirements.md`, `docs/TECH_STACK.md`, `docs/BRAND.md`, `seed/seed-products.json`, `README.vi.md`.

Phần bắt buộc của đề đã rõ, nên file này chỉ hỏi những điểm đề để mở hoặc có thể ảnh hưởng tới cách chấm. Mỗi câu có một phương án đề xuất. Ghi chữ cái sau thẻ `[Response]:`. Nếu không phương án nào phù hợp, chọn X và mô tả.

Câu 5 và 6 đã điền sẵn theo yêu cầu ban đầu của bạn ("Disable Security and Property-based Testing addons"). Sửa nếu muốn đổi.

## Đã chốt, không cần trả lời

- Stack: React + TypeScript + Vite (`frontend/`), Python 3.12 + uv + FastAPI (`backend/`), một file SQLite qua SQLAlchemy Core, không raw SQL.
- Bốn lệnh từ thư mục gốc: `npm install` (postinstall chạy `uv sync`), `npm run dev`, `npm run seed`, `npm test`.
- Test: Vitest, pytest (có test shipping và stock), một Playwright E2E đặt hàng chạy trên Chrome đã cài (`channel: 'chrome'`), database riêng cho test.
- Detail Level Lean, một Unit of Work, mục "Extras, if there's time" nằm ngoài phạm vi ban đầu.

## Question 1
Giao diện dùng ngôn ngữ nào cho nhãn, tên category, grade và status? Tên và mô tả sản phẩm luôn giữ tiếng Việt như seed.

A) Tiếng Anh: Laptop, Phone, Tablet, Accessory; A Like new, B Light wear, C Visible wear, Parts For parts; New, Shipping, Completed, Cancelled; nhãn "Sold out". Khớp nguyên văn `docs/requirements.md` (đề xuất)

B) Tiếng Việt: Laptop, Điện thoại, Máy tính bảng, Phụ kiện; Như mới, Trầy nhẹ, Trầy rõ, Lấy linh kiện (theo seed); Mới, Đang giao, Hoàn tất, Đã hủy; nhãn "Hết hàng"

X) Other (please describe after [Response]: tag below)

[Response]: A (recommended option applied: the user approved the current scope and asked to proceed without filling this tag, 2026-12-05T03:21:23Z)

## Question 2
Mã đơn hàng hiển thị ở trang xác nhận và trong Admin có dạng nào?

A) `TO-` cộng số thứ tự 6 chữ số, ví dụ `TO-000001` (đề xuất: đơn giản, dễ đối chiếu trong Admin)

B) `TO-` cộng ngày và số thứ tự, ví dụ `TO-20261205-0001`

C) `TO-` cộng 6 ký tự ngẫu nhiên, ví dụ `TO-7K3F9Q` (khó đoán hơn)

X) Other (please describe after [Response]: tag below)

[Response]: A (recommended option applied: the user approved the current scope and asked to proceed without filling this tag, 2026-12-05T03:21:23Z)

## Question 3
Khu vực Admin được mở từ đâu? Đề không yêu cầu đăng nhập.

A) Link "Admin" trên header của store, dẫn tới `/admin/products` và `/admin/orders` (đề xuất: dễ tìm khi chấm)

B) Không có link trên store, chỉ vào bằng URL `/admin`

X) Other (please describe after [Response]: tag below)

[Response]: A (recommended option applied: the user approved the current scope and asked to proceed without filling this tag, 2026-12-05T03:21:23Z)

## Question 4
`README.vi.md` yêu cầu `agentworks-docs/` có ít nhất `requirements.md`, `execution-plan.md` và `audit.md`. AgentWorks `813b56e` (bản đề đã chạy thử) lưu chúng tại `agentworks-docs/define/requirements/requirements.md`, `agentworks-docs/define/plans/execution-plan.md` và `agentworks-docs/audit.md`. Giữ vị trí nào?

A) Giữ đúng cấu trúc AgentWorks và ghi đường dẫn ba file trong `SUBMISSION.md` (đề xuất)

B) Giữ cấu trúc AgentWorks và thêm `agentworks-docs/README.md` làm mục lục trỏ tới ba file

C) Đặt cả ba file ngay tại gốc `agentworks-docs/` (lệch cấu trúc chuẩn của AgentWorks)

X) Other (please describe after [Response]: tag below)

[Response]: A (recommended option applied: the user approved the current scope and asked to proceed without filling this tag, 2026-12-05T03:21:23Z)

## Question 5: Security Addons
Có áp dụng các quy tắc của Security addon cho dự án này không?

A) Có - áp dụng toàn bộ quy tắc SEC như ràng buộc chặn (khuyên dùng cho ứng dụng production)

B) Không - bỏ qua toàn bộ quy tắc SEC (phù hợp PoC, prototype và dự án thử nghiệm)

X) Other (please describe after [Response]: tag below)

[Response]: B

## Question 6: Property Testing Addon
Có áp dụng các quy tắc property testing (PROPTEST) cho dự án này không?

A) Có - áp dụng toàn bộ quy tắc PROPTEST như ràng buộc chặn (khuyên dùng cho dự án có business logic, biến đổi dữ liệu, serialization hoặc component có trạng thái)

B) Một phần - chỉ áp dụng PROPTEST cho pure function và serialization round-trip (phù hợp dự án ít logic thuật toán)

C) Không - bỏ qua toàn bộ quy tắc PROPTEST (phù hợp ứng dụng CRUD đơn giản, dự án chỉ có UI, hoặc lớp tích hợp mỏng)

X) Other (please describe after [Response]: tag below)

[Response]: C

## Giả định sẽ áp dụng (không cần trả lời, ghi chú nếu muốn đổi)

1. Giỏ hàng chỉ lưu trong bộ nhớ trình duyệt; giữ giỏ sau khi refresh là một Extra. Thêm vào giỏ không giữ chỗ tồn kho; tồn kho chỉ giảm khi đơn được tạo.
2. Checkout: trường chỉ có khoảng trắng tính là trống. Kiểm tra định dạng phone và email là một Extra, không làm ở phạm vi này.
3. Sản phẩm hết hàng vẫn hiện trên trang chủ với nhãn "Sold out", nút thêm vào giỏ bị khóa.
4. Tìm kiếm khớp một phần tên sản phẩm, không phân biệt hoa thường, kết hợp (AND) với bộ lọc category và grade.
5. Form sản phẩm trong Admin sửa được mọi trường trừ id. Id sản phẩm mới nối tiếp seed (`d11`, `d12`, ...). Giá là số nguyên VND lớn hơn 0, tồn kho là số nguyên từ 0. Grade bắt buộc với mọi category. Pin bắt buộc (số nguyên 0-100) với Laptop, Phone, Tablet và để trống với Accessory. Ảnh: không có, hoặc một file trong `seed/images/`.
6. Mỗi dòng đơn lưu đơn giá tại thời điểm mua. Backend tính subtotal, shipping, total và kiểm tra tồn kho; đơn lỗi không thay đổi dữ liệu.
7. Status đơn hiển thị trong Admin nhưng chưa đổi được (đổi status là một Extra).
8. Chạy local: backend cổng 8000, frontend cổng 5173. URL mở app: http://localhost:5173.
