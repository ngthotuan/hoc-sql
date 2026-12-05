-- =============================================================================
-- Dataset "shop-big" cho MySQL 8 (dùng kèm shop.mysql.sql, bài mysql/08 trở đi).
-- Cùng công thức với public/datasets/shop-big.sql (SQLite) và shop-big-pg.sql, nên các con số giống nhau:
-- 200000 đơn của 20000 khách, ngày 2023-01-01 → 2025-11-01, 85% đơn đã giao. Chỉ có index của khóa chính.
--
-- Nạp vào database shop đã có dữ liệu cửa hàng (mất vài giây):
--   mysql -u root -p shop < shop-big.mysql.sql
-- =============================================================================

SET NAMES utf8mb4;
SET SESSION cte_max_recursion_depth = 200000;

DROP TABLE IF EXISTS orders_big;

CREATE TABLE orders_big (
  id          INT PRIMARY KEY,
  customer_id INT NOT NULL,
  ordered_on  DATE NOT NULL,
  status      VARCHAR(20) NOT NULL,
  total       INT NOT NULL
) DEFAULT CHARSET = utf8mb4;

INSERT INTO orders_big (id, customer_id, ordered_on, status, total)
WITH RECURSIVE n (i) AS (
  SELECT 1
  UNION ALL
  SELECT i + 1 FROM n WHERE i < 200000
)
SELECT i,
       (i * 7919) % 20000 + 1,
       DATE_ADD('2023-01-01', INTERVAL (i * 31) % 1036 DAY),
       CASE (i + i DIV 20000) % 20
         WHEN 0 THEN 'đã hủy'
         WHEN 1 THEN 'chờ xác nhận'
         WHEN 2 THEN 'đang giao'
         ELSE 'đã giao'
       END,
       ((i * 104729) % 950 + 50) * 1000
FROM n;

ANALYZE TABLE orders_big;
