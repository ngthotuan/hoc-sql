// Dữ liệu trang /so-sanh/: cùng một việc viết thế nào trên SQLite, PostgreSQL và MySQL.
// Mọi ô `sql` là câu chạy được trên dataset shop của engine đó; `kq` là giá trị cột kq của hàng
// kết quả đầu tiên (hoặc chữ "lỗi" khi câu đó báo lỗi). Kiểm tra bằng: node scripts/check-so-sanh.mjs
// (MySQL cần container hoc-mysql đang chạy, xem scripts/sql.mjs).

export type Engine = 'sqlite' | 'postgres' | 'mysql';

export interface Cell {
  sql: string;
  /** Giá trị cột `kq` của hàng đầu tiên, hoặc 'lỗi' */
  kq: string;
  /** Câu chạy trước `sql` (tạo bảng thử…), không hiện trên trang */
  setup?: string;
  note?: string;
}

export interface Row {
  id: string;
  topic: string;
  /** Bài dạy chủ đề này: id trong syllabus.json */
  lessons: string[];
  cells: Record<Engine, Cell>;
  /** Một câu giải thích điểm khác */
  gist: string;
}

const T_SETUP = {
  sqlite: 'CREATE TABLE thu (id INTEGER PRIMARY KEY, ten TEXT NOT NULL);',
  postgres: 'CREATE TABLE thu (id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY, ten TEXT NOT NULL);',
  mysql: 'CREATE TABLE thu (id INT AUTO_INCREMENT PRIMARY KEY, ten VARCHAR(50) NOT NULL);',
};

export const rows: Row[] = [
  {
    id: 'noi-chuoi',
    topic: 'Nối chuỗi',
    lessons: ['basics/03-bi-danh-bieu-thuc', 'mysql/05-khac-biet-cu-phap'],
    gist: 'MySQL hiểu || là phép OR (mặc định), nên nối chuỗi phải dùng CONCAT. CONCAT có trên cả ba.',
    cells: {
      sqlite: { sql: "SELECT name || ' (' || city || ')' AS kq\nFROM customers\nWHERE id = 1;", kq: 'Nguyễn Thu Hà (Hà Nội)' },
      postgres: { sql: "SELECT name || ' (' || city || ')' AS kq\nFROM customers\nWHERE id = 1;", kq: 'Nguyễn Thu Hà (Hà Nội)' },
      mysql: { sql: "SELECT CONCAT(name, ' (', city, ')') AS kq\nFROM customers\nWHERE id = 1;", kq: 'Nguyễn Thu Hà (Hà Nội)' },
    },
  },
  {
    id: 'chia-nguyen',
    topic: 'Chia hai số nguyên',
    lessons: ['basics/03-bi-danh-bieu-thuc', 'mysql/05-khac-biet-cu-phap'],
    gist: 'SQLite và PostgreSQL bỏ phần lẻ khi chia hai số nguyên; MySQL trả số thập phân. Muốn chia nguyên trên MySQL dùng DIV.',
    cells: {
      sqlite: { sql: 'SELECT 7 / 2 AS kq;', kq: '3' },
      postgres: { sql: 'SELECT 7 / 2 AS kq;', kq: '3' },
      mysql: { sql: 'SELECT 7 / 2 AS kq;', kq: '3.5000' },
    },
  },
  {
    id: 'concat-null',
    topic: 'Nối với NULL',
    lessons: ['basics/07-null', 'mysql/05-khac-biet-cu-phap'],
    gist: '|| với NULL cho NULL. CONCAT của MySQL cũng cho NULL; CONCAT của PostgreSQL bỏ qua NULL.',
    cells: {
      sqlite: { sql: "SELECT COALESCE('Gọi: ' || phone,\n                'không có số') AS kq\nFROM customers\nWHERE phone IS NULL\nLIMIT 1;", kq: 'không có số' },
      postgres: { sql: "SELECT CONCAT('Gọi: ', phone) AS kq\nFROM customers\nWHERE phone IS NULL\nLIMIT 1;", kq: 'Gọi: ' },
      mysql: { sql: "SELECT COALESCE(CONCAT('Gọi: ', phone),\n                'không có số') AS kq\nFROM customers\nWHERE phone IS NULL\nLIMIT 1;", kq: 'không có số' },
    },
  },
  {
    id: 'tu-tang',
    topic: 'Cột mã tự tăng',
    lessons: ['basics/26-create-table', 'postgres/03-identity-uuid', 'mysql/06-auto-increment-upsert'],
    gist: 'Ba cách khai báo khác nhau; cả ba đều tự cấp mã khi câu INSERT không ghi cột id.',
    cells: {
      sqlite: { setup: T_SETUP.sqlite, sql: "-- id INTEGER PRIMARY KEY\nINSERT INTO thu (ten) VALUES ('a'), ('b');\nSELECT MAX(id) AS kq FROM thu;", kq: '2' },
      postgres: { setup: T_SETUP.postgres, sql: "-- id INTEGER GENERATED ALWAYS AS IDENTITY\nINSERT INTO thu (ten) VALUES ('a'), ('b');\nSELECT MAX(id) AS kq FROM thu;", kq: '2' },
      mysql: { setup: T_SETUP.mysql, sql: "-- id INT AUTO_INCREMENT\nINSERT INTO thu (ten) VALUES ('a'), ('b');\nSELECT MAX(id) AS kq FROM thu;", kq: '2' },
    },
  },
  {
    id: 'ma-vua-them',
    topic: 'Lấy mã vừa thêm',
    lessons: ['basics/24-insert', 'mysql/06-auto-increment-upsert'],
    gist: 'SQLite và PostgreSQL có RETURNING. MySQL không có; dùng LAST_INSERT_ID() ngay sau câu INSERT (với INSERT nhiều hàng, nó trả mã của hàng đầu tiên).',
    cells: {
      sqlite: { setup: T_SETUP.sqlite, sql: "INSERT INTO thu (ten)\nVALUES ('a')\nRETURNING id AS kq;", kq: '1' },
      postgres: { setup: T_SETUP.postgres, sql: "INSERT INTO thu (ten)\nVALUES ('a')\nRETURNING id AS kq;", kq: '1' },
      mysql: { setup: T_SETUP.mysql, sql: "INSERT INTO thu (ten) VALUES ('a');\nSELECT LAST_INSERT_ID() AS kq;", kq: '1' },
    },
  },
  {
    id: 'upsert',
    topic: 'Thêm, trùng thì sửa (upsert)',
    lessons: ['postgres/09-upsert-returning', 'mysql/06-auto-increment-upsert'],
    gist: 'Sản phẩm 2 đã có (giá 120000), nên câu INSERT sửa giá thay vì thêm hàng. SQLite và PostgreSQL: ON CONFLICT (cột) DO UPDATE, giá trị mới gọi là excluded. MySQL: ON DUPLICATE KEY UPDATE, đặt bí danh cho hàng mới (AS moi).',
    cells: {
      sqlite: { sql: "INSERT INTO products\n  (id, name, category, price, stock)\nVALUES\n  (2, 'Cà phê Robusta 500g', 'Cà phê',\n   125000, 80)\nON CONFLICT (id) DO UPDATE\n  SET price = excluded.price;\nSELECT price AS kq\nFROM products\nWHERE id = 2;", kq: '125000' },
      postgres: { sql: "INSERT INTO products\n  (id, name, category, price, stock)\nVALUES\n  (2, 'Cà phê Robusta 500g', 'Cà phê',\n   125000, 80)\nON CONFLICT (id) DO UPDATE\n  SET price = excluded.price;\nSELECT price AS kq\nFROM products\nWHERE id = 2;", kq: '125000' },
      mysql: { sql: "INSERT INTO products\n  (id, name, category, price, stock)\nVALUES\n  (2, 'Cà phê Robusta 500g', 'Cà phê',\n   125000, 80) AS moi\nON DUPLICATE KEY UPDATE\n  price = moi.price;\nSELECT price AS kq\nFROM products\nWHERE id = 2;", kq: '125000' },
    },
  },
  {
    id: 'thang',
    topic: 'Tách năm-tháng từ ngày',
    lessons: ['basics/10-ham-xu-ly', 'postgres/05-ngay-gio', 'mysql/10-window-cte'],
    gist: 'Mỗi engine một hàm định dạng ngày, với mã định dạng khác nhau.',
    cells: {
      sqlite: { sql: "SELECT STRFTIME('%Y-%m', ordered_on) AS kq\nFROM orders\nWHERE id = 1;", kq: '2025-03' },
      postgres: { sql: "SELECT TO_CHAR(ordered_on, 'YYYY-MM') AS kq\nFROM orders\nWHERE id = 1;", kq: '2025-03' },
      mysql: { sql: "SELECT DATE_FORMAT(ordered_on, '%Y-%m')\n       AS kq\nFROM orders\nWHERE id = 1;", kq: '2025-03' },
    },
  },
  {
    id: 'cong-ngay',
    topic: 'Cộng thêm số ngày',
    lessons: ['basics/10-ham-xu-ly', 'postgres/05-ngay-gio', 'mysql/14-trigger-event'],
    gist: 'SQLite dùng hàm DATE với chuỗi bổ sung; PostgreSQL và MySQL cộng INTERVAL (viết khác nhau một chút).',
    cells: {
      sqlite: { sql: "SELECT DATE(ordered_on, '+7 days') AS kq\nFROM orders\nWHERE id = 1;", kq: '2025-03-09' },
      postgres: { sql: "SELECT (ordered_on + INTERVAL '7 days')\n       ::DATE AS kq\nFROM orders\nWHERE id = 1;", kq: '2025-03-09' },
      mysql: { sql: 'SELECT ordered_on + INTERVAL 7 DAY AS kq\nFROM orders\nWHERE id = 1;', kq: '2025-03-09' },
    },
  },
  {
    id: 'so-ngay',
    topic: 'Số ngày giữa hai ngày',
    lessons: ['basics/10-ham-xu-ly', 'postgres/05-ngay-gio'],
    gist: 'SQLite trừ JULIANDAY; PostgreSQL trừ thẳng hai giá trị DATE ra số nguyên; MySQL dùng DATEDIFF.',
    cells: {
      sqlite: { sql: 'SELECT JULIANDAY(shipped_on)\n       - JULIANDAY(ordered_on) AS kq\nFROM orders\nWHERE id = 1;', kq: '2' },
      postgres: { sql: 'SELECT shipped_on - ordered_on AS kq\nFROM orders\nWHERE id = 1;', kq: '2' },
      mysql: { sql: 'SELECT DATEDIFF(shipped_on, ordered_on)\n       AS kq\nFROM orders\nWHERE id = 1;', kq: '2' },
    },
  },
  {
    id: 'gop-chuoi',
    topic: 'Gộp chuỗi trong nhóm',
    lessons: ['basics/13-group-by', 'postgres/07-jsonb-co-ban', 'mysql/05-khac-biet-cu-phap'],
    gist: 'SQLite và MySQL có GROUP_CONCAT (MySQL ghi dấu phân cách bằng SEPARATOR); PostgreSQL dùng STRING_AGG.',
    cells: {
      sqlite: { sql: "SELECT GROUP_CONCAT(name, ', ') AS kq\nFROM (SELECT name\n      FROM products\n      WHERE category = 'Trà'\n      ORDER BY id);", kq: 'Trà ô long 200g, Trà sen Tây Hồ 100g, Trà shan tuyết 100g' },
      postgres: { sql: "SELECT STRING_AGG(name, ', ' ORDER BY id)\n       AS kq\nFROM products\nWHERE category = 'Trà';", kq: 'Trà ô long 200g, Trà sen Tây Hồ 100g, Trà shan tuyết 100g' },
      mysql: { sql: "SELECT GROUP_CONCAT(name ORDER BY id\n                    SEPARATOR ', ') AS kq\nFROM products\nWHERE category = 'Trà';", kq: 'Trà ô long 200g, Trà sen Tây Hồ 100g, Trà shan tuyết 100g' },
    },
  },
  {
    id: 'ilike',
    topic: 'Tìm không phân biệt hoa thường',
    lessons: ['basics/06-in-between-like', 'mysql/04-charset-collation'],
    gist: 'LIKE của SQLite chỉ bỏ qua hoa thường với chữ không dấu; PostgreSQL phân biệt, dùng ILIKE; MySQL theo collation của cột (mặc định không phân biệt, cả dấu).',
    cells: {
      sqlite: { sql: "SELECT COUNT(*) AS kq\nFROM products\nWHERE name LIKE '%TRÀ%';", kq: '0' },
      postgres: { sql: "SELECT COUNT(*) AS kq\nFROM products\nWHERE name ILIKE '%TRÀ%';", kq: '3' },
      mysql: { sql: "SELECT COUNT(*) AS kq\nFROM products\nWHERE name LIKE '%TRÀ%';", kq: '3' },
    },
  },
  {
    id: 'null-sap-xep',
    topic: 'NULL khi sắp xếp tăng dần',
    lessons: ['basics/08-order-by', 'mysql/05-khac-biet-cu-phap'],
    gist: 'SQLite và MySQL xếp NULL lên đầu khi tăng dần; PostgreSQL xếp xuống cuối. NULLS FIRST/LAST có trên SQLite và PostgreSQL, MySQL thì không.',
    cells: {
      sqlite: { sql: "SELECT COALESCE(phone, 'NULL') AS kq\nFROM customers\nORDER BY phone\nLIMIT 1;", kq: 'NULL' },
      postgres: { sql: "SELECT COALESCE(phone, 'NULL') AS kq\nFROM customers\nORDER BY phone\nLIMIT 1;", kq: '0901222333' },
      mysql: { sql: "SELECT COALESCE(phone, 'NULL') AS kq\nFROM customers\nORDER BY phone\nLIMIT 1;", kq: 'NULL' },
    },
  },
  {
    id: 'if',
    topic: 'Chọn giá trị theo điều kiện',
    lessons: ['basics/11-case', 'mysql/05-khac-biet-cu-phap'],
    gist: 'CASE chạy trên cả ba. SQLite có thêm IIF, MySQL có IF; PostgreSQL chỉ có CASE.',
    cells: {
      sqlite: { sql: "SELECT IIF(stock = 0,\n           'hết hàng', 'còn hàng') AS kq\nFROM products\nWHERE id = 5;", kq: 'hết hàng' },
      postgres: { sql: "SELECT CASE WHEN stock = 0 THEN 'hết hàng'\n            ELSE 'còn hàng'\n       END AS kq\nFROM products\nWHERE id = 5;", kq: 'hết hàng' },
      mysql: { sql: "SELECT IF(stock = 0,\n          'hết hàng', 'còn hàng') AS kq\nFROM products\nWHERE id = 5;", kq: 'hết hàng' },
    },
  },
  {
    id: 'ten-dinh-danh',
    topic: 'Tên cột có dấu cách',
    lessons: ['basics/03-bi-danh-bieu-thuc', 'mysql/05-khac-biet-cu-phap'],
    gist: 'Chuẩn SQL dùng nháy kép cho tên; MySQL dùng backtick (nháy kép là chuỗi, trừ khi bật ANSI_QUOTES).',
    cells: {
      sqlite: { sql: 'SELECT "giá bán" AS kq\nFROM (SELECT price AS "giá bán"\n      FROM products\n      WHERE id = 1);', kq: '45000' },
      postgres: { sql: 'SELECT "giá bán" AS kq\nFROM (SELECT price AS "giá bán"\n      FROM products\n      WHERE id = 1) AS t;', kq: '45000' },
      mysql: { sql: 'SELECT `giá bán` AS kq\nFROM (SELECT price AS `giá bán`\n      FROM products\n      WHERE id = 1) AS t;', kq: '45000' },
    },
  },
  {
    id: 'full-join',
    topic: 'FULL OUTER JOIN',
    lessons: ['basics/17-outer-join'],
    gist: 'SQLite (từ 3.39) và PostgreSQL có FULL JOIN; MySQL không có, phải ghép LEFT JOIN với RIGHT JOIN bằng UNION.',
    cells: {
      sqlite: { sql: 'SELECT COUNT(*) AS kq\nFROM customers AS c\nFULL JOIN orders AS o\n  ON o.customer_id = c.id;', kq: '23' },
      postgres: { sql: 'SELECT COUNT(*) AS kq\nFROM customers AS c\nFULL JOIN orders AS o\n  ON o.customer_id = c.id;', kq: '23' },
      mysql: { sql: 'SELECT COUNT(*) AS kq\nFROM customers AS c\nFULL JOIN orders AS o\n  ON o.customer_id = c.id;', kq: 'lỗi' },
    },
  },
  {
    id: 'khoa-ngoai',
    topic: 'Kiểm tra khóa ngoại',
    lessons: ['basics/15-khoa-va-quan-he', 'basics/27-rang-buoc'],
    gist: 'PostgreSQL và MySQL (InnoDB) luôn kiểm; SQLite chỉ kiểm khi bật PRAGMA foreign_keys = ON (các ô thực hành đã bật).',
    cells: {
      sqlite: { setup: 'PRAGMA foreign_keys = OFF;', sql: "INSERT INTO orders\n  (id, customer_id, ordered_on, status)\nVALUES\n  (21, 99, '2025-11-20', 'chờ xác nhận');\nSELECT COUNT(*) AS kq FROM orders;", kq: '21', note: 'khi chưa bật PRAGMA foreign_keys' },
      postgres: { sql: "INSERT INTO orders\n  (id, customer_id, ordered_on, status)\nVALUES\n  (21, 99, '2025-11-20', 'chờ xác nhận');", kq: 'lỗi' },
      mysql: { sql: "INSERT INTO orders\n  (id, customer_id, ordered_on, status)\nVALUES\n  (21, 99, '2025-11-20', 'chờ xác nhận');", kq: 'lỗi' },
    },
  },
  {
    id: 'json',
    topic: 'Đọc một key trong JSON',
    lessons: ['postgres/07-jsonb-co-ban', 'mysql/09-json'],
    gist: 'Cả ba có toán tử ->> trả chữ. PostgreSQL ghi tên key; SQLite và MySQL ghi đường dẫn bắt đầu bằng $. MySQL chỉ cho dùng ->> sau tên cột, không sau một biểu thức.',
    cells: {
      sqlite: { sql: `SELECT '{"weight_g": 500}' ->> '$.weight_g'\n       AS kq;`, kq: '500' },
      postgres: { sql: `SELECT '{"weight_g": 500}'::JSONB\n       ->> 'weight_g' AS kq;`, kq: '500' },
      mysql: { sql: `SELECT j ->> '$.weight_g' AS kq\nFROM (SELECT CAST('{"weight_g": 500}'\n                   AS JSON) AS j) AS t;`, kq: '500', note: '->> chỉ dùng sau tên cột' },
    },
  },
  {
    id: 'sua-view',
    topic: 'Sửa định nghĩa view',
    lessons: ['basics/32-view'],
    gist: 'PostgreSQL và MySQL có CREATE OR REPLACE VIEW; SQLite không có, phải DROP VIEW rồi tạo lại.',
    cells: {
      sqlite: { setup: 'CREATE VIEW v AS SELECT 1 AS kq;', sql: 'CREATE OR REPLACE VIEW v AS\nSELECT 2 AS kq;', kq: 'lỗi' },
      postgres: { setup: 'CREATE VIEW v AS SELECT 1 AS kq;', sql: 'CREATE OR REPLACE VIEW v AS\nSELECT 2 AS kq;\nSELECT kq FROM v;', kq: '2' },
      mysql: { setup: 'CREATE VIEW v AS SELECT 1 AS kq;', sql: 'CREATE OR REPLACE VIEW v AS\nSELECT 2 AS kq;\nSELECT kq FROM v;', kq: '2' },
    },
  },
];
