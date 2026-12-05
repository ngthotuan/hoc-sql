# Datasets

Mọi bài học dùng dữ liệu từ `public/datasets/<tên>.sql`. Tài liệu này mô tả **những tình huống có sẵn trong dữ liệu**, để người viết chọn ví dụ mà không phải dò lại từ đầu.

Quy tắc:
- **Không sửa dữ liệu đã có** của một dataset khi đã có bài dùng nó. Cần thêm tình huống thì tạo dataset mới (ví dụ `shop-index` có nhiều hàng) và ghi vào đây.
- Dataset phải chạy được trên cả SQLite và PostgreSQL (trừ khi chỉ dành cho một engine, ghi rõ).
- Tra cứu nhanh: `node scripts/sql.mjs "SELECT ..."` (SQLite) hoặc `node scripts/sql.mjs --pg "SELECT ..."` (PostgreSQL).

---

## `shop`: cửa hàng cà phê bán online

Dùng cho: toàn bộ lộ trình `basics`, phần chạy được của `mysql`, các bài đầu của `postgres`.

```
customers (12)            orders (20)                 order_items (34)            products (12)
─────────────             ───────────                 ────────────────            ─────────────
id          PK  ◄──┐      id           PK  ◄────────  order_id    PK, FK          id        PK
name               │      customer_id  FK ─► customers product_id PK, FK ───────► name
city               │      ordered_on                  quantity                    category
email   (NULL, UNIQUE)    status                      unit_price                  price
phone   (NULL)     │      shipped_on   (NULL)                                     stock
referred_by FK ────┘ (tự tham chiếu: ai giới thiệu)
joined_on
```

### Tình huống có sẵn

| Tình huống | Dữ liệu | Dùng cho bài |
|---|---|---|
| Thành phố lặp lại | Hà Nội 4 khách (1, 6, 9, 12), TP.HCM 3 (2, 4, 10), Đà Nẵng 2 (3, 11), Cần Thơ, Huế, Hải Phòng mỗi nơi 1 | WHERE, GROUP BY, DISTINCT |
| NULL ở cột chữ | `email` NULL: khách 4, 9. `phone` NULL: khách 2, 5, 7, 9, 11 | NULL, COALESCE, COUNT(cột) |
| NULL ở cột ngày | `orders.shipped_on` NULL với đơn chờ xác nhận (17, 18, 20) và đã hủy (4, 12) | NULL, IS NULL |
| Tự tham chiếu | `referred_by`: 1 giới thiệu 3, 6, 12; 2 giới thiệu 4; 3 giới thiệu 7; 4 giới thiệu 10; 6 giới thiệu 9. Khách 1, 2, 5, 8, 11 tự tìm đến | Self join, CTE đệ quy (chuỗi giới thiệu 1 → 6 → 9) |
| Khách chưa có đơn | Khách 8, 10, 12 | LEFT JOIN, NOT EXISTS |
| Sản phẩm chưa bán được | Sản phẩm 12 (Trà shan tuyết) | LEFT JOIN, NOT IN |
| Hết hàng | `stock = 0`: sản phẩm 5, 8 | WHERE, CASE |
| Giá thay đổi theo thời gian | Robusta (2): `unit_price` 110000 ở đơn 1, 5; 120000 từ đơn 7 trở đi (= giá hiện tại) | Phân biệt giá hiện tại và giá lúc bán; chuẩn hóa |
| Trạng thái đơn | đã giao 12 (1, 2, 3, 5–11, 13, 14), đang giao 3 (15, 16, 19), chờ xác nhận 3 (17, 18, 20), đã hủy 2 (4, 12) | WHERE, GROUP BY, CASE |
| Khách nhiều đơn | Khách 1: 4 đơn; 2, 6: 3 đơn; 3, 4, 5, 9: 2 đơn; 7, 11: 1 đơn | GROUP BY, HAVING, window function |
| Danh mục | Cà phê 3 (2, 3, 11), Dụng cụ 4 (1, 4, 5, 10), Trà 3 (6, 7, 12), Bánh 2 (8, 9) | GROUP BY, IN |
| Giá | Thấp nhất 45000 (1), cao nhất 450000 (10); 4 sản phẩm dưới 100000 (1, 4, 8, 9) | WHERE, BETWEEN, MIN/MAX |
| Tên có dấu, mẫu chữ | 4 sản phẩm tên bắt đầu bằng "Cà phê" (1, 2, 3, 11), 3 bắt đầu bằng "Trà" (6, 7, 12) | LIKE, so sánh có dấu |
| Sắp xếp chữ có dấu | SQLite so sánh theo mã ký tự: "Đà Nẵng" xếp **sau** "TP.HCM" vì "Đ" (U+0110) lớn hơn mọi chữ Latin không dấu. PostgreSQL kết quả tùy collation | ORDER BY, collation (MySQL) |
| Số mục trong đơn | 34 hàng `order_items`; đơn 5 và 13 có 3 sản phẩm | JOIN, COUNT |
| Ngày | Khách đăng ký 2024-02-11 → 2025-10-02; đơn 2025-03-02 → 2025-11-16 | So sánh ngày, hàm ngày |

Cập nhật bảng trên khi một bài phát hiện thêm tình huống hữu ích.

## `sales-sheet`: sổ bán hàng phẳng (trước khi dùng database)

Dùng cho: `basics/29-chuan-hoa`. Chép lại các đơn 1, 2, 3, 5, 6, 7, 8 của `shop` theo cách ghi sổ cũ.

- `sheet_raw` (7 hàng): mỗi đơn một hàng, các món gom vào một ô chữ `items` (`Cà phê phin nhôm x1, Cà phê Robusta 500g x2`). Vi phạm 1NF.
- `sales_sheet` (13 hàng): mỗi món của mỗi đơn một hàng; ngày đặt, tên khách, số điện thoại, thành phố, danh mục chép lại trên từng hàng. Khóa tự nhiên (`order_no`, `product`).

| Tình huống | Dữ liệu |
|---|---|
| Rắc rối khi sửa | Nguyễn Thu Hà: đơn 1 ghi `0912345678`, đơn 3 ghi `0912345687` (gõ đảo hai số cuối) |
| Rắc rối khi xóa | Võ Thanh Tâm (Cần Thơ) chỉ có đơn 8 (1 món) |
| Phụ thuộc một phần khóa | `category` theo `product`; `ordered_on`, `customer`… theo `order_no` |
| Số liệu | 5 khách, 7 đơn, 9 sản phẩm; Bánh đậu xanh 7 hộp, Robusta 6 gói; doanh thu Cà phê 1145000, Bánh 535000, Dụng cụ 527000, Trà 140000 |

## `shop-big`: bảng đơn hàng lớn (chỉ SQLite)

Dùng cho: `basics/31-index`. Một bảng `orders_big (id, customer_id, ordered_on, status, total)` gồm 200000 đơn sinh bằng công thức (không ngẫu nhiên), dùng `date()` và `||` của SQLite nên **không chạy trên PostgreSQL**. Không có khóa ngoại tới `shop`.

| Tình huống | Dữ liệu |
|---|---|
| Khách | 20000 khách (`customer_id` 1–20000), mỗi khách đúng 10 đơn; trạng thái thay đổi giữa các đơn của cùng một khách |
| Ngày | 1036 ngày khác nhau, 2023-01-01 → 2025-11-01; tháng 3/2024 có 5985 đơn; năm 2024 có 70657 đơn |
| Trạng thái | 85% `đã giao`, 5% mỗi loại `đã hủy`, `chờ xác nhận`, `đang giao` |
| Khách 4242 | 10 đơn từ 2023-03-19 tới 2025-10-18, có đơn đã hủy (36639), đang giao (76639), chờ xác nhận (56639) |
| Kích thước | 1798 trang (4096 byte); index `customer_id` +532 trang, index `ordered_on` +928 trang |
| `total` | 50000–999000, bước 1000; `total = 931000` có 210 đơn |

## `shop-pg`: phần bổ sung cho PostgreSQL (dùng kèm `shop`)

Dùng cho: `postgres/06` trở đi, khi bài cần kiểu dữ liệu riêng của PostgreSQL. **Không đứng một mình**: ghi `dataset="shop+shop-pg"` (dấu `+` ghép nhiều file, nạp lần lượt; `fetchDataset`, validator và `scripts/sql.mjs` đều hiểu). File chỉ thêm cột vào bảng có sẵn bằng `ALTER TABLE … ADD COLUMN` rồi `UPDATE`, không sửa dữ liệu cũ của `shop`.

| Cột | Dữ liệu |
|---|---|
| `products.tags TEXT[]` (bài 06) | 9 nhãn khác nhau, 19 cặp (sản phẩm, nhãn). "quà tặng" 4 sản phẩm (3, 4, 5, 7), "bán chạy" 3 (1, 2, 9), "đặc sản" 3 (7, 8, 9), "cao cấp" 2 (7, 10), "robusta"/"đậm" 2 (2, 11). Sản phẩm 6 `tags` NULL, sản phẩm 12 mảng rỗng `{}`. Đơn chứa cả sản phẩm 1 và 2: đơn 1, 13 |
| `products.attrs JSONB` (bài 07, 08) | Cà phê/trà: `weight_g`, `origin` (object lồng: `province`, có khi thêm `farm`); cà phê thêm `roast` (đậm: 2, 11; vừa: 3) và mảng `grind`. Dụng cụ: `material`, `size_ml` (1, 4, 5), `dishwasher` (4 true, 5 false), `colors` (5, mảng 3 màu), `warranty_months` (10). Bánh: `weight_g`, `expiry_days` (8: 60, 9: 90). Trà 7, 12 có `gift_box: true`. Vùng Lâm Đồng: 3, 6 |
| `employees (id, name, title, manager_id)` (bài 11) | 9 nhân viên, sâu 4 cấp: 1 Phan Minh Đức (chủ) → 2 Vũ Thị Hằng (kho: 4, 5), 3 Lâm Quốc Bảo (bán hàng: 6 Kiều Anh Thư → 8, 9; 7). Chuỗi đi lên từ 9: 9 → 6 → 3 → 1 |
| `categories (id, name, parent_id)` (bài 11) | 1 Tất cả sản phẩm → 2 Đồ uống (3 Cà phê, 4 Trà), 5 Đồ ăn (6 Bánh), 7 Dụng cụ. Tên lá trùng `products.category` |

## `fts-pg`: mô tả sản phẩm cho tìm kiếm toàn văn (dùng kèm `shop`)

Dùng cho: `postgres/21`. Ghi `dataset="shop+fts-pg"`. Thêm cột `products.description TEXT`: 1–2 câu tiếng Việt cho cả 12 sản phẩm. Các từ đáng dùng: "cà phê" (1, 2, 3, 4, 5, 10, 11), "trà" (4, 5, 6, 7, 8, 9, 12), "quà tặng" (4, 7, 12), "pha phin" liền nhau (2, 10), "sữa đá" (1, 2), "hương … thơm" (3, 6, 7; liền nhau chỉ 3), "đậm" (2, 7, 11), "tay" (4 "vẽ tay", 10) trùng "tây" (7) khi bỏ dấu. Ô thực hành, validator và `scripts/sql.mjs` nạp sẵn gói extension `unaccent` (bài vẫn `CREATE EXTENSION unaccent`).

Gói extension `btree_gist` (22 KB) cũng được nạp sẵn từ `postgres/23` (ràng buộc `EXCLUDE` có phép `=` trên `TEXT`/`INTEGER`); bài vẫn `CREATE EXTENSION btree_gist`.

## `shop-big-pg`: bảng đơn hàng lớn cho PostgreSQL (dùng kèm `shop`)

Dùng cho: `postgres/14`, `postgres/15`. Ghi `dataset="shop+shop-big-pg"`. Bảng `orders_big (id, customer_id, ordered_on, status, total)` 200000 hàng, cùng công thức với `shop-big` (nên các con số của `shop-big` đúng ở đây), chỉ có index của khóa chính. Nạp mất khoảng 1 giây.

- Thống kê được lấy trên toàn bảng (`default_statistics_target = 1000` khi `ANALYZE`), nên ước tính của `EXPLAIN` giống nhau ở mọi lần nạp: `customer_id = 4242` ước 10 hàng, `status = 'đã giao'` ước 170001, `total = 931000` ước 210, tháng 3/2024 ước 5985.
- Bảng chiếm 1482 trang; Seq Scan có cost 3482 (1482 trang × 1 + 200000 hàng × 0.01), thêm điều kiện thì 3982.
- Các bảng của `shop` **chưa được ANALYZE**: `EXPLAIN` ước `customers` 480 hàng, `orders` 1070 hàng (thật là 12 và 20) cho tới khi chạy `ANALYZE customers`.

## `index-big-pg`: bảng lớn cho các loại index (dùng kèm `shop` và `shop-big-pg`)

Dùng cho: `postgres/15`. Ghi `dataset="shop+shop-big-pg+index-big-pg"`. Thống kê lấy mẫu toàn bảng như `shop-big-pg`.

| Bảng | Dữ liệu |
|---|---|
| `reviews_big (id, product_id, stars, tags TEXT[], meta JSONB)` | 100000 đánh giá. Nhãn theo `i % 7` (giao nhanh, đóng gói đẹp, đậm vị, thơm, có mảng rỗng); `'hàng lỗi'` chỉ ở 100 hàng (i chia hết cho 997). `meta` có `device` (web/android/ios), `"spam": true` ở 100 hàng. `product_id = 7` có 8333 hàng |
| `visits (id, visited_at TIMESTAMP, page)` | 200000 lượt xem, cách nhau 30 giây từ 2025-01-01 (tới 2025-03-11 10:40), lưu đúng thứ tự thời gian (correlation 1): BRIN 24 kB so với B-tree 4408 kB. Ngày 1/2 có 2880 lượt |

## Dataset cho lộ trình MySQL

Phần riêng của MySQL được kiểm bằng MySQL thật: `node scripts/sql.mjs --mysql [--dataset a+b] "SQL"` (container Docker `hoc-mysql`, xem đầu `scripts/sql.mjs`). Mỗi file `<tên>.mysql.sql` cũng là file người học tải về (component `<Download>`).

| File | Nội dung | Dùng cho |
|---|---|---|
| `shop.mysql.sql` | 4 bảng của `shop`, cùng dữ liệu, kiểu cột MySQL (`INT`, `VARCHAR(n)`, `DATE`, `CHECK`, khóa ngoại khai báo riêng), `SET NAMES utf8mb4` ở đầu | mọi bài `mysql/*` (bài 2 hướng dẫn nạp) |
| `shop-big.mysql.sql` | `orders_big` 200000 hàng, cùng công thức với `shop-big` (SQLite) và `shop-big-pg`, nên con số giống nhau; chỉ có index khóa chính | `mysql/08` trở đi, ghép `--dataset shop+shop-big` |
| `shop-json.sql` / `shop-json.mysql.sql` | thêm cột `products.attrs` (SQLite: `TEXT`; MySQL: `JSON`), cùng dữ liệu với cột `attrs` của `shop-pg` | `mysql/09`, ghi `dataset="shop+shop-json"` |
