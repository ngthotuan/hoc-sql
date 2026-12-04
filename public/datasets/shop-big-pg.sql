-- Bảng đơn hàng lớn cho PostgreSQL (postgres/14, 15), dùng kèm shop: dataset="shop+shop-big-pg".
-- Cùng công thức với shop-big (SQLite): 200000 đơn, 20000 khách, mỗi khách 10 đơn, 1036 ngày.
-- Không có index nào ngoài khóa chính: các bài tự tạo index để so sánh.
CREATE TABLE orders_big (
  id          INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL,
  ordered_on  DATE NOT NULL,
  status      TEXT NOT NULL,
  total       INTEGER NOT NULL
);

INSERT INTO orders_big (id, customer_id, ordered_on, status, total)
SELECT i,
       (i * 7919) % 20000 + 1,
       DATE '2023-01-01' + (i * 31) % 1036,
       CASE (i + i / 20000) % 20
         WHEN 0 THEN 'đã hủy'
         WHEN 1 THEN 'chờ xác nhận'
         WHEN 2 THEN 'đang giao'
         ELSE 'đã giao'
       END,
       ((i::BIGINT * 104729) % 950 + 50)::INTEGER * 1000
FROM GENERATE_SERIES(1, 200000) AS i;

-- Thống kê lấy mẫu toàn bộ bảng (300 × 1000 > 200000 hàng) để ước tính của EXPLAIN
-- giống nhau ở mọi lần nạp; mặc định ANALYZE lấy mẫu ngẫu nhiên 30000 hàng.
SET default_statistics_target = 1000;
ANALYZE orders_big;
RESET default_statistics_target;
