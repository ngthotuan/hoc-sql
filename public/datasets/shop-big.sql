-- =============================================================================
-- Dataset "shop-big": bảng đơn hàng lớn để thấy tác dụng của index (basics/31)
-- 200000 đơn của 20000 khách, sinh bằng công thức (không ngẫu nhiên) nên kết quả luôn giống nhau.
-- CHỈ DÙNG CHO SQLITE: dùng hàm date() và phép nối chuỗi || của SQLite để sinh ngày.
-- Tài liệu: curriculum/datasets.md
-- =============================================================================

CREATE TABLE orders_big (
  id          INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL,
  ordered_on  DATE NOT NULL,
  status      TEXT NOT NULL,
  total       INTEGER NOT NULL
);

-- Mỗi khách đúng 10 đơn; ngày từ 2023-01-01 tới 2025-11-01; 85% đơn đã giao.
WITH RECURSIVE n(i) AS (
  SELECT 1
  UNION ALL
  SELECT i + 1 FROM n WHERE i < 200000
)
INSERT INTO orders_big (id, customer_id, ordered_on, status, total)
SELECT i,
       (i * 7919) % 20000 + 1,
       date('2023-01-01', '+' || ((i * 31) % 1036) || ' days'),
       CASE (i + i / 20000) % 20
         WHEN 0 THEN 'đã hủy'
         WHEN 1 THEN 'chờ xác nhận'
         WHEN 2 THEN 'đang giao'
         ELSE 'đã giao'
       END,
       ((i * 104729) % 950 + 50) * 1000
FROM n;
