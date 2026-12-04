-- Phần bổ sung riêng cho PostgreSQL, nạp SAU shop.sql: dataset="shop+shop-pg".
-- Không sửa dữ liệu có sẵn của shop, chỉ thêm cột mới.

-- Nhãn sản phẩm (postgres/06): mảng chữ. Trà ô long chưa ai gắn nhãn (NULL),
-- Trà shan tuyết đã xem nhưng không có nhãn nào (mảng rỗng).
ALTER TABLE products ADD COLUMN tags TEXT[];

UPDATE products SET tags = ARRAY['phin', 'bán chạy'] WHERE id = 1;
UPDATE products SET tags = ARRAY['robusta', 'đậm', 'bán chạy'] WHERE id = 2;
UPDATE products SET tags = ARRAY['arabica', 'quà tặng'] WHERE id = 3;
UPDATE products SET tags = ARRAY['gốm', 'quà tặng'] WHERE id = 4;
UPDATE products SET tags = ARRAY['quà tặng'] WHERE id = 5;
UPDATE products SET tags = ARRAY['đặc sản', 'quà tặng', 'cao cấp'] WHERE id = 7;
UPDATE products SET tags = ARRAY['đặc sản'] WHERE id = 8;
UPDATE products SET tags = ARRAY['đặc sản', 'bán chạy'] WHERE id = 9;
UPDATE products SET tags = ARRAY['cao cấp'] WHERE id = 10;
UPDATE products SET tags = ARRAY['robusta', 'đậm'] WHERE id = 11;
UPDATE products SET tags = '{}' WHERE id = 12;

-- Thuộc tính riêng của từng loại sản phẩm (postgres/07, 08): JSONB.
-- Cà phê, trà có khối lượng và vùng trồng (object lồng nhau); dụng cụ có chất liệu, dung tích;
-- bánh có hạn dùng. grind, colors là mảng JSON.
ALTER TABLE products ADD COLUMN attrs JSONB;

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

-- Sơ đồ tổ chức (postgres/11): mỗi nhân viên có một người quản lý trực tiếp (manager_id),
-- chủ cửa hàng không có ai quản lý. Sâu 4 cấp.
CREATE TABLE employees (
  id         INTEGER PRIMARY KEY,
  name       TEXT NOT NULL,
  title      TEXT NOT NULL,
  manager_id INTEGER REFERENCES employees (id)
);

INSERT INTO employees (id, name, title, manager_id) VALUES
  (1, 'Phan Minh Đức',   'Chủ cửa hàng',        NULL),
  (2, 'Vũ Thị Hằng',     'Quản lý kho',         1),
  (3, 'Lâm Quốc Bảo',    'Quản lý bán hàng',    1),
  (4, 'Hồ Văn Nam',      'Nhân viên kho',       2),
  (5, 'Tạ Thu Trang',    'Nhân viên kho',       2),
  (6, 'Kiều Anh Thư',    'Trưởng nhóm online',  3),
  (7, 'Đinh Gia Huy',    'Nhân viên cửa hàng',  3),
  (8, 'Mạc Thảo Vy',     'Nhân viên online',    6),
  (9, 'Lục Tuấn Kiệt',   'Nhân viên online',    6);

-- Cây danh mục của trang web (postgres/11): lá trùng tên với products.category.
CREATE TABLE categories (
  id        INTEGER PRIMARY KEY,
  name      TEXT NOT NULL,
  parent_id INTEGER REFERENCES categories (id)
);

INSERT INTO categories (id, name, parent_id) VALUES
  (1, 'Tất cả sản phẩm', NULL),
  (2, 'Đồ uống',         1),
  (3, 'Cà phê',          2),
  (4, 'Trà',             2),
  (5, 'Đồ ăn',           1),
  (6, 'Bánh',            5),
  (7, 'Dụng cụ',         1);
