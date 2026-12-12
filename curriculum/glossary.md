# Thuật ngữ thống nhất

Dùng đúng cột **"Dùng"** trong mọi bài. Lần đầu xuất hiện trong mỗi bài, ghi kèm tiếng Anh trong ngoặc: "khóa chính (primary key)".
Từ ở cột **"Tránh"** sẽ bị `npm run validate` cảnh báo khi xuất hiện trong phần văn bản.

<!-- Bảng dưới đây được script đọc. Giữ đúng định dạng 4 cột. -->

| Tiếng Anh | Dùng | Tránh | Ghi chú |
|---|---|---|---|
| database | database | cơ sở dữ liệu, CSDL | Giữ "database" vì đây là từ người làm nghề dùng hằng ngày |
| table | bảng | | |
| row | hàng | bản ghi, record | "dòng" chỉ dùng cho dòng code |
| column | cột | trường dữ liệu, field | "trường" một mình cũng tránh khi nói về cột; "trường hợp" thì dùng bình thường |
| query | câu truy vấn | truy xuất | Câu SELECT |
| statement | câu lệnh | | Mọi câu SQL nói chung |
| result set | kết quả, bảng kết quả | tập kết quả | |
| clause | mệnh đề | | WHERE, GROUP BY… |
| keyword | từ khóa | | |
| alias | bí danh | | |
| expression | biểu thức | | |
| condition | điều kiện | | |
| NULL | NULL | giá trị rỗng | NULL nghĩa là "không biết / không có giá trị", khác chuỗi rỗng |
| data type | kiểu dữ liệu | | |
| primary key | khóa chính | | |
| foreign key | khóa ngoại | | |
| constraint | ràng buộc | | |
| index | index | chỉ mục | Lần đầu: "index (chỉ mục)" |
| aggregate function | hàm tổng hợp | hàm gộp, hàm kết tập | |
| subquery | truy vấn con | | |
| correlated subquery | truy vấn con tương quan | | |
| join | phép nối (JOIN) | | Trong văn bản thường viết "JOIN" |
| window function | window function | hàm cửa sổ | Lần đầu: "window function (hàm cửa sổ)" |
| common table expression | CTE | | Lần đầu: "CTE (common table expression)" |
| transaction | transaction | giao dịch | Lần đầu: "transaction (giao dịch)" |
| isolation level | mức cô lập | | READ COMMITTED, REPEATABLE READ, SERIALIZABLE |
| snapshot | ảnh chụp dữ liệu, ảnh chụp | | Những transaction đã chốt mà một câu lệnh/transaction nhìn thấy |
| session | phiên | | Một kết nối tới server |
| lock | khóa | | Lần đầu: "khóa (lock)"; phân biệt với khóa chính/khóa ngoại (key) |
| deadlock | deadlock | | Lần đầu: "deadlock (khóa chết)" |
| advisory lock | khóa tư vấn | | PG_ADVISORY_LOCK |
| function (user-defined) | function | | Lần đầu: "function (hàm)"; "hàm" dùng cho hàm có sẵn (UPPER, COUNT…) |
| parameter | tham số | | |
| variable | biến | | PL/pgSQL |
| trigger | trigger | | |
| row version (tuple) | phiên bản hàng | | MVCC; phiên bản chết = dead tuple |
| view | view | khung nhìn | |
| schema | schema | lược đồ | |
| execution plan | kế hoạch thực thi | | Kết quả của EXPLAIN |
| eager aggregation | gom nhóm sớm | | PostgreSQL 19: gom một phần (`Partial …Aggregate`) trước khi nối, `Finalize …Aggregate` gom nốt |
| engine | engine | | SQLite, PostgreSQL, MySQL đều gọi là database; "engine" dùng cho phần chạy trong trình duyệt |
| dataset | dataset | bộ dữ liệu mẫu | Dữ liệu cửa hàng `shop` |
| normalization | chuẩn hóa | | |
| duplicate | trùng lặp | | |
| case-sensitive | phân biệt hoa thường | | |
| role | role | | Lần đầu: "role (vai trò)"; role LOGIN là người dùng, NOLOGIN là nhóm |
| privilege | quyền | | GRANT, REVOKE |
| policy (RLS) | policy | chính sách bảo mật | Lần đầu: "policy (chính sách)" |
| enum type | ENUM | | Lần đầu: "kiểu liệt kê (enum)" |
| exclusion constraint | ràng buộc loại trừ | | EXCLUDE |
| partition | phân vùng | | Lần đầu: "phân vùng (partition)" |
| partition pruning | partition pruning | cắt tỉa | Lần đầu: "partition pruning (cắt tỉa phân vùng)" |
| character set | bảng mã | | Lần đầu: "bảng mã (character set)"; utf8mb4 |
| collation | collation | | Quy tắc so sánh và sắp xếp chữ |
| storage engine | storage engine | | Lần đầu: "storage engine (bộ máy lưu trữ)"; InnoDB |
| clustered index | clustered index | | Lần đầu: "clustered index (index cụm)" |
| secondary index | index phụ | | Lần đầu: "index phụ (secondary index)" |
| generated column | cột sinh | | Lần đầu: "cột sinh (generated column)" |
| locking read | câu đọc có khóa | | `SELECT … FOR UPDATE`, `FOR SHARE` |
| stored procedure | procedure | thủ tục lưu trữ | Lần đầu: "stored procedure (thủ tục lưu trữ)"; `CALL` |
| definer | definer | người định nghĩa | Tài khoản tạo procedure/view/trigger/event; mặc định chạy với quyền của nó |
| event (MySQL) | event | | Tác vụ theo lịch của Event Scheduler |
| backup | bản sao lưu | | Lần đầu: "bản sao lưu (backup)"; `mysqldump` là sao lưu logic |
| binary log | binary log | | Viết tắt binlog được dùng sau lần đầu; nhật ký thay đổi của MySQL; dùng cho khôi phục tới thời điểm và replication |
| point-in-time recovery | khôi phục tới một thời điểm | | Nạp bản sao lưu rồi chạy lại binlog tới trước câu gây hại |
| replication | replication | | Lần đầu: "replication (sao chép)"; nguồn (source), bản sao (replica) |
