-- =============================================================================
-- Dataset "sales-sheet": sổ bán hàng của cửa hàng TRƯỚC khi dùng database
-- Chủ cửa hàng ghi mọi thứ vào một bảng tính phẳng. Dùng cho bài chuẩn hóa (basics/29).
-- Dữ liệu lấy từ các đơn 1, 2, 3, 5, 6, 7, 8 của dataset shop, kèm một lỗi ghi chép có chủ đích:
-- số điện thoại của Nguyễn Thu Hà ở đơn 3 bị gõ đảo hai số cuối (0912345687).
-- Dùng chung cho SQLite và PostgreSQL. Tài liệu: curriculum/datasets.md
-- =============================================================================

-- Bản ghi chép đầu tiên: mỗi đơn một hàng, các món gom vào một ô chữ.
CREATE TABLE sheet_raw (
  order_no   INTEGER,
  ordered_on DATE,
  customer   TEXT,
  phone      TEXT,
  city       TEXT,
  items      TEXT
);

INSERT INTO sheet_raw (order_no, ordered_on, customer, phone, city, items) VALUES
  (1, '2025-03-02', 'Nguyễn Thu Hà',  '0912345678', 'Hà Nội',  'Cà phê phin nhôm x1, Cà phê Robusta 500g x2'),
  (2, '2025-03-04', 'Trần Minh Khoa', NULL,         'TP.HCM',  'Cà phê Arabica 250g x1, Ly sứ men lam x2'),
  (3, '2025-04-15', 'Nguyễn Thu Hà',  '0912345687', 'Hà Nội',  'Trà ô long 200g x1, Bánh đậu xanh Hải Dương x3'),
  (5, '2025-05-08', 'Phạm Quốc Huy',  '0909876543', 'TP.HCM',  'Cà phê Robusta 500g x1, Bình giữ nhiệt 500ml x1, Bánh pía sầu riêng x2'),
  (6, '2025-06-12', 'Trần Minh Khoa', NULL,         'TP.HCM',  'Cà phê Culi 500g x2'),
  (7, '2025-06-30', 'Đặng Gia Linh',  '0987654321', 'Hà Nội',  'Cà phê Robusta 500g x3, Ly sứ men lam x1'),
  (8, '2025-07-19', 'Võ Thanh Tâm',   NULL,         'Cần Thơ', 'Bánh đậu xanh Hải Dương x4');

-- Bản ghi chép thứ hai: mỗi món của mỗi đơn một hàng, mọi thông tin khác chép lại trên từng hàng.
CREATE TABLE sales_sheet (
  order_no   INTEGER,
  ordered_on DATE,
  customer   TEXT,
  phone      TEXT,
  city       TEXT,
  product    TEXT,
  category   TEXT,
  quantity   INTEGER,
  unit_price INTEGER
);

INSERT INTO sales_sheet (order_no, ordered_on, customer, phone, city, product, category, quantity, unit_price) VALUES
  (1, '2025-03-02', 'Nguyễn Thu Hà',  '0912345678', 'Hà Nội',  'Cà phê phin nhôm',        'Dụng cụ', 1,  45000),
  (1, '2025-03-02', 'Nguyễn Thu Hà',  '0912345678', 'Hà Nội',  'Cà phê Robusta 500g',     'Cà phê',  2, 110000),
  (2, '2025-03-04', 'Trần Minh Khoa', NULL,         'TP.HCM',  'Cà phê Arabica 250g',     'Cà phê',  1, 165000),
  (2, '2025-03-04', 'Trần Minh Khoa', NULL,         'TP.HCM',  'Ly sứ men lam',           'Dụng cụ', 2,  89000),
  (3, '2025-04-15', 'Nguyễn Thu Hà',  '0912345687', 'Hà Nội',  'Trà ô long 200g',         'Trà',     1, 140000),
  (3, '2025-04-15', 'Nguyễn Thu Hà',  '0912345687', 'Hà Nội',  'Bánh đậu xanh Hải Dương', 'Bánh',    3,  55000),
  (5, '2025-05-08', 'Phạm Quốc Huy',  '0909876543', 'TP.HCM',  'Cà phê Robusta 500g',     'Cà phê',  1, 110000),
  (5, '2025-05-08', 'Phạm Quốc Huy',  '0909876543', 'TP.HCM',  'Bình giữ nhiệt 500ml',    'Dụng cụ', 1, 215000),
  (5, '2025-05-08', 'Phạm Quốc Huy',  '0909876543', 'TP.HCM',  'Bánh pía sầu riêng',      'Bánh',    2,  75000),
  (6, '2025-06-12', 'Trần Minh Khoa', NULL,         'TP.HCM',  'Cà phê Culi 500g',        'Cà phê',  2, 145000),
  (7, '2025-06-30', 'Đặng Gia Linh',  '0987654321', 'Hà Nội',  'Cà phê Robusta 500g',     'Cà phê',  3, 120000),
  (7, '2025-06-30', 'Đặng Gia Linh',  '0987654321', 'Hà Nội',  'Ly sứ men lam',           'Dụng cụ', 1,  89000),
  (8, '2025-07-19', 'Võ Thanh Tâm',   NULL,         'Cần Thơ', 'Bánh đậu xanh Hải Dương', 'Bánh',    4,  55000);
