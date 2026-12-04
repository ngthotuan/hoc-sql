-- Hai bảng lớn cho postgres/15 (các loại index), dùng kèm shop: dataset="shop+shop-big-pg+index-big-pg".
-- Sinh bằng công thức (không ngẫu nhiên); thống kê lấy mẫu toàn bảng để EXPLAIN ổn định.

-- reviews_big: 100000 đánh giá, mỗi đánh giá có mảng nhãn và một object JSONB.
-- 'hàng lỗi' chỉ có ở 100 đánh giá (i chia hết cho 997), "spam": true ở 100 đánh giá (i chia hết cho 1000).
CREATE TABLE reviews_big (
  id         INTEGER PRIMARY KEY,
  product_id INTEGER NOT NULL,
  stars      INTEGER NOT NULL,
  tags       TEXT[] NOT NULL,
  meta       JSONB NOT NULL
);

INSERT INTO reviews_big (id, product_id, stars, tags, meta)
SELECT i,
       i % 12 + 1,
       i % 5 + 1,
       CASE i % 7
         WHEN 0 THEN ARRAY['giao nhanh']
         WHEN 1 THEN ARRAY['đóng gói đẹp', 'giao nhanh']
         WHEN 2 THEN ARRAY['đậm vị']
         WHEN 3 THEN ARRAY[]::TEXT[]
         WHEN 4 THEN ARRAY['đóng gói đẹp']
         WHEN 5 THEN ARRAY['thơm']
         ELSE ARRAY['thơm', 'đậm vị']
       END || CASE WHEN i % 997 = 0 THEN ARRAY['hàng lỗi'] ELSE ARRAY[]::TEXT[] END,
       JSONB_BUILD_OBJECT('device', CASE i % 3 WHEN 0 THEN 'web' WHEN 1 THEN 'android' ELSE 'ios' END)
         || CASE WHEN i % 1000 = 0 THEN '{"spam": true}'::JSONB ELSE '{}'::JSONB END
FROM GENERATE_SERIES(1, 100000) AS i;

-- visits: 200000 lượt xem trang, ghi theo thời gian nên thứ tự lưu trên đĩa trùng thứ tự thời gian
-- (cứ 30 giây một lượt, từ 2025-01-01 tới khoảng 2025-03-11). Dùng cho BRIN.
CREATE TABLE visits (
  id         INTEGER PRIMARY KEY,
  visited_at TIMESTAMP NOT NULL,
  page       TEXT NOT NULL
);

INSERT INTO visits (id, visited_at, page)
SELECT i,
       TIMESTAMP '2025-01-01 00:00' + i * INTERVAL '30 seconds',
       CASE i % 4 WHEN 0 THEN '/' WHEN 1 THEN '/san-pham' WHEN 2 THEN '/gio-hang' ELSE '/thanh-toan' END
FROM GENERATE_SERIES(1, 200000) AS i;

SET default_statistics_target = 1000;
ANALYZE reviews_big;
ANALYZE visits;
RESET default_statistics_target;
