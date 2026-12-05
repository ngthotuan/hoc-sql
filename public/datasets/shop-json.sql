-- =============================================================================
-- Dataset "shop-json": thuộc tính sản phẩm dạng JSON (bài mysql/09). Dùng kèm shop: dataset="shop+shop-json".
-- Cùng dữ liệu với cột attrs của shop-pg.sql (lộ trình PostgreSQL). SQLite lưu JSON trong cột TEXT.
-- Tài liệu: curriculum/datasets.md
-- =============================================================================

ALTER TABLE products ADD COLUMN attrs TEXT;

UPDATE products SET attrs = '{"material": "nhôm", "size_ml": 250}' WHERE id = 1;
UPDATE products SET attrs = '{"weight_g": 500, "origin": {"province": "Đắk Lắk"}, "roast": "đậm", "grind": ["hạt", "bột"]}' WHERE id = 2;
UPDATE products SET attrs = '{"weight_g": 250, "origin": {"province": "Lâm Đồng", "farm": "Cầu Đất"}, "roast": "vừa", "grind": ["hạt"]}' WHERE id = 3;
UPDATE products SET attrs = '{"material": "sứ", "size_ml": 300, "dishwasher": true}' WHERE id = 4;
UPDATE products SET attrs = '{"material": "thép không gỉ", "size_ml": 500, "dishwasher": false, "colors": ["đen", "trắng", "xanh"]}' WHERE id = 5;
UPDATE products SET attrs = '{"weight_g": 200, "origin": {"province": "Lâm Đồng"}}' WHERE id = 6;
UPDATE products SET attrs = '{"weight_g": 100, "origin": {"province": "Hà Nội", "farm": "Tây Hồ"}, "gift_box": true}' WHERE id = 7;
UPDATE products SET attrs = '{"weight_g": 400, "expiry_days": 60}' WHERE id = 8;
UPDATE products SET attrs = '{"weight_g": 250, "expiry_days": 90}' WHERE id = 9;
UPDATE products SET attrs = '{"material": "thép không gỉ", "warranty_months": 12}' WHERE id = 10;
UPDATE products SET attrs = '{"weight_g": 500, "origin": {"province": "Gia Lai"}, "roast": "đậm", "grind": ["hạt", "bột"]}' WHERE id = 11;
UPDATE products SET attrs = '{"weight_g": 100, "origin": {"province": "Hà Giang"}, "gift_box": true}' WHERE id = 12;
