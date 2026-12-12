# Nhật ký viết bài

Mục mới nhất ở trên cùng. Mỗi lần viết hoặc sửa bài, thêm một mục theo mẫu dưới đây.
Nhật ký giúp lần viết sau nắm được bối cảnh: đã quyết định gì, vì sao, còn gì dang dở.

```
## YYYY-MM-DD: <id bài> (<trạng thái mới>)
- Đã làm: …
- Quyết định: … (dataset, cách giải thích, chỉnh lộ trình, cảnh báo cố ý bỏ qua và lý do)
- Thuật ngữ / khái niệm mới đưa vào: …
- Cần lưu ý cho bài sau: …
- Còn dang dở: …
```

---

## 2026-12-12: nâng PGlite 0.5.17 → 0.6.3 (PostgreSQL 18.7 → 19.0)
- So toàn bộ đầu ra (cột, giá trị, notice, lỗi, EXPLAIN đã che thời gian) của 290 playground/bài tập PostgreSQL trên hai bản: 12 khác, trong đó 3 là nhiễu (UUID, now(), thời gian trigger). Snapshot của validate chỉ lưu số hàng nên không bắt được phần lớn các thay đổi này.
- Sửa bài theo PostgreSQL 19:
  - postgres/01: chuỗi `VERSION()` 19.0.
  - postgres/16, 17: mã transaction 752/753/754 → 662/663/664; `PG_CURRENT_SNAPSHOT()` `663:663:`. Đo trong trình duyệt, khớp Node.
  - postgres/24: lỗi đổi thành `PRIMARY KEY constraint on partitioned table must include all partitioning columns`.
  - postgres/14: kế hoạch có index giờ gom nhóm sớm (eager aggregation): `Partial GroupAggregate` trên index trước `Merge Join` (rows=12), `Finalize HashAggregate` ở trên, chi phí 9.21; viết lại đoạn giải thích, thêm thuật ngữ vào glossary và recap.
- Reviewer bắt thêm một chỗ không nằm trong playground: `Heap Fetches: 5` → `1` (bài 14). PostgreSQL 19 ghi trang vào visibility map khi đọc ghé trang (chạy lại ra 0; PG18 luôn 5). Sửa bài 14, 15 (câu về visibility map, callout bỏ VACUUM vẫn ra Bitmap Heap Scan 42.16 ở cả hai bản), 16. lesson-reviewer: PASS.
- Thử các khẳng định "PostgreSQL không có…" (STRFTIME, IIF/IF, LIMIT k,n, ROUND(real, n), DISTINCT + ORDER BY, cấu hình FTS tiếng Việt): vẫn đúng trên 19.
- Engine ~5,4 MB nén (wasm 3,4 + data 1,9), dòng "khoảng 5 MB" giữ nguyên. Validate, check:so-sanh, astro check: sạch.

## 2026-12-12: CI kiểm lại kết quả mẫu của lộ trình MySQL
- `scripts/check-mysql-lessons.mjs` (`npm run check:mysql`): chạy lại 97 khung `<MySQL>` trên MySQL 8.4, so với khối text trong bài. Mỗi bài từ shop sạch + các `*.mysql.sql` bài nhắc tới; khung nối tiếp, mỗi khung một phiên; "kết nối bằng X" chạy bằng user X; bài 2 bắt đầu khi chưa có shop và nạp dữ liệu ngay sau khung `CREATE DATABASE`. Bỏ phần in lại câu lệnh của `-vv`, `Database changed`, Note 1003 của EXPLAIN. Phần định dạng đầu ra tách ra `scripts/lib/mysql-output.mjs`, dùng chung với `sql.mjs`.
- Thuộc tính `check` của `<MySQL>`: `estimate` (5 khung EXPLAIN của bài 8, 17: rows/filtered đổi theo thống kê, có khung đổi giữa 11 và 12 qua các lần chạy) và `skip` (10 khung: 07 dung lượng bảng thí nghiệm, 11 hai phiên `data_locks`, 16 binlog/khôi phục/nguồn/bản sao). Chốt an toàn: khung có `SET GLOBAL`/replication mà không `skip` thì báo lỗi (lần chạy thử đầu đã bật super_read_only trên container kiểm tra).
- Phát hiện: bài 8 khung so sánh khác collation ghi "3 warnings" mà không in hai cảnh báo 1739 (các bài khác đều in cảnh báo) → thêm hai dòng và sửa câu giải thích, nói thêm client gõ tay phải `SHOW WARNINGS`.
- Kết quả: 87 khung khớp, 10 bỏ qua; 8 lần chạy liền ổn định.

## 2026-12-12: CI kiểm tra trang so sánh
- deploy.yml: khởi động `mysql:8.4` (container `hoc-mysql`) ngay sau checkout để chạy song song với npm ci/astro check/validate; trước khi build thì chờ server thật (log "ready for connections … port: 3306", bỏ qua server tạm lúc khởi tạo) rồi chạy `npm run check:so-sanh`. Sai một ô thì không deploy.

## 2026-12-12: học không cần mạng (service worker)
- `public/sw.js`: `_astro/*` cache trước (engine PostgreSQL ~5 MB, SQLite chỉ tải một lần); trang, dataset, chỉ mục tìm kiếm lấy mạng trước, giữ bản dự phòng; trang chưa lưu khi mất mạng thì hiện thông báo "Đang không có mạng" (503).
- Trang chủ, mục "Học không cần mạng": tải sẵn 150 file (24,5 MB trên máy), thanh tiến độ, báo bản offline đã cũ khi có build mới, xóa bản offline. Tải lại chỉ lấy file `_astro` chưa có và dọn file của build cũ.
- Lỗi gặp khi thử: `astro preview` trả `Vary: Origin`, font và module script gửi `Origin` nên `cache.match` trượt khi offline → thêm `ignoreVary: true`.
- Thử bằng Playwright: tải bản offline, tắt mạng, mở bài postgres/11 chưa từng mở, chạy CTE đệ quy ra 1..5; basics/02 chạy SQLite; trang lạ ra 503 thông báo offline. axe sạch.

## 2026-12-12: 404, thẻ chia sẻ, sitemap, tìm kiếm, cập nhật thư viện
- Trang 404 (`src/pages/404.astro`, noindex): link về trang chủ, các lộ trình, tra cứu, so sánh; gợi ý phím `/`.
- Base.astro: canonical, Open Graph, twitter:card. Ảnh xem trước `public/og.png` (1200×630, font và màu của trang; câu ví dụ trả đúng 4 hàng trên shop). Chỉ có địa chỉ tuyệt đối khi build với SITE_URL.
- `sitemap.xml` (tự sinh, không thêm thư viện): trang chủ, lộ trình, 75 bài, tra cứu, so sánh. Trang nằm dưới /hoc-sql/ nên robots.txt không có tác dụng; gửi sitemap qua Google Search Console.
- Chỉ mục tìm kiếm thêm 18 mục của trang so sánh (kèm tên hàm trong câu SQL: STRING_AGG, DATEDIFF…) và trang tra cứu.
- npm update trong phạm vi semver: astro 7.5.1, @astrojs/mdx 8.2, CodeMirror, font. Giữ PGlite 0.5 (0.6 là bản lớn) và TypeScript 6. Validate, astro check, contrast, axe: sạch.

## 2026-12-12: tiến độ bài tập, sao lưu tiến độ, trang so sánh
- Tiến độ: cuối bài và trang lộ trình hiện "Đã giải x/y bài tập" (đếm khóa `ex:<đường dẫn>#…` mà Exercise ghi).
- Trang chủ có mục "Tiến độ học": tải file JSON tiến độ, nạp từ file (gộp, không xóa cái đang có; giữ "bài mở gần nhất" của máy này), xóa tiến độ (bấm hai lần).
- Trang `/so-sanh/`: 18 việc hay gặp viết trên SQLite, PostgreSQL, MySQL, kèm kết quả. Dữ liệu `src/data/so-sanh.ts`; `npm run check:so-sanh` chạy thật cả 54 ô (MySQL qua Docker) và so với `kq` ghi trong file. Phát hiện khi viết: MySQL chỉ cho `->>` sau tên cột, không sau biểu thức `CAST(... AS JSON)`.
- Thêm link "So sánh" ở header. axe-core: sạch ở cả hai giao diện.

## 2026-12-11: dọn nợ kỹ thuật (validate, khả năng truy cập, hiệu năng)
- Validate: kiểm "điều kiện thừa" giờ bỏ qua câu UPDATE/DELETE nằm sẵn trong `starter` (người học không viết) và câu trong transaction kết thúc bằng ROLLBACK (bài cố ý cho thấy nó không để lại gì). Hết 2 cảnh báo basics/30, mysql/14. postgres/06 bài tập 1 đổi sang nhãn "quà tặng", tồn kho từ 30 để cả hai điều kiện đều cần (nhãn "bán chạy" thì mọi sản phẩm đều tồn kho ≥ 80 nên điều kiện tồn kho thừa). Toàn bộ: 0 lỗi, 0 cảnh báo.
- Khả năng truy cập (axe-core 4.10 trên 6 trang, sáng + tối, cả ô tìm kiếm và ô thực hành sau khi chạy): sạch. Đã sửa:
  - `[hidden]` bị `display: flex` của class đè, nên khung "Học tiếp" rỗng (link không tên) hiện ra với người chưa học bài nào → `[hidden] { display: none !important }` trong global.css.
  - Ô góc trống của bảng so sánh (`| | SQLite | PostgreSQL |`, 70 bảng) là `<th>` rỗng → component `TableHead` (thay thẻ `th` trong MDX) vẽ ô rỗng thành `<td>`. Plugin rehype không dùng được với processor Markdown mới của Astro 7.
  - Landmark trùng tên: Playground/Exercise (`section`), Callout (`aside`), TableWrap/lưới kết quả (`role="region"`) → `div role="group"` / `role="note"`.
- Hiệu năng (đo bằng Playwright, chưa nén): trang chủ ~180 KB (phần lớn là font); trang bài ~60 KB HTML + font, CodeMirror ~345 KB chỉ khi ô thực hành hiện ra; SQLite ~340 KB nén ở lần Chạy đầu; PGlite ~5,1 MB nén trên GitHub Pages (wasm + data), dòng trạng thái đã báo "khoảng 5 MB". Không có thay đổi hiệu năng.

## 2026-12-11: rà soát nhất quán toàn khóa học + tiến độ, tìm kiếm, tra cứu
- Rà soát: 4 agent đọc chéo basics/01–17, basics/18–33, postgres, mysql chỉ tìm lỗi **giữa các bài** (câu nối, tham chiếu "bài N", khái niệm dùng trước khi dạy, giải thích mâu thuẫn, thuật ngữ, lời hẹn giữa lộ trình). Không có lỗi sai kiến thức lớn; đã sửa:
  - Lời hẹn chưa giữ: basics/32 hẹn PostgreSQL nói về ghi qua view → thêm mục "Ghi qua view" (WITH CHECK OPTION) vào postgres/18; postgres/20 hẹn quyền với trigger → thêm câu ở postgres/22. WITH CHECK chuyển sang được dạy ở postgres/18, bài 22 nhắc lại.
  - Mâu thuẫn giữa bài: SQLite nhận NULL ở khóa chính (basics/15 so với 27), truy vấn con trong FROM "tạo bảng tạm" (19 so với 22, 32), VACUUM không làm file nhỏ đi (postgres/24 so với 16), SELECT trước INSERT "không làm được" (postgres/23 so với 16 SERIALIZABLE), "Function cũng vậy" nói ngược (postgres/22).
  - MySQL: các bài 11–16 thay đổi `shop` mà bài sau giả định `shop` sạch → thêm Callout "Bắt đầu từ shop sạch" (lệnh nạp lại) đầu bài 12–15, cuối bài 16 dặn nạp lại, bài 17 nạp lại cả shop và shop-big (bài 8 để lại index trên orders_big).
  - Thuật ngữ: cột sinh (không "cột sinh tự động"), storage engine, bảng mã (character set), truy vấn con (subquery), index (chỉ mục), thủ tục lưu trữ, "lộ trình" thay "chương", "phép nối chuỗi" thay "phép nối" khi nói `||`.
  - basics/13 thêm Callout thử GROUP BY customer_id vì bài 13, 14 coi như người học đã chạy câu đó.
- Trang web: tiến độ học (localStorage), tìm kiếm toàn văn không dấu (chỉ mục sinh lúc build, ~360 KB nén, tải khi mở), trang /tra-cuu/ từ `introduces`. Kiểm bằng Playwright (máy tính + 390px, không lỗi console, không cuộn ngang); check:contrast thêm các cặp mới.
- Cảnh báo validate còn lại (đã chấp nhận từ trước): basics/30:271, mysql/14 (starter), postgres/06:325.
- Bài học kinh nghiệm: style-guide mục 8 đã có quy tắc "khung MySQL để lại tác dụng phụ phải dọn", nhưng chỉ áp cho đối tượng (trigger/event); với lộ trình chạy trên một database dùng chung, mỗi bài nên tự nói trạng thái bắt đầu của nó.

## 2026-12-10: mysql/11–17 (transaction, khóa, procedure, trigger/event, phân quyền, sao lưu/replication, dự án)
- Đã làm (done, reviewer PASS hoặc sửa xong mọi vấn đề của vòng cuối): 11 transaction isolation, 12 khóa và deadlock, 13 procedure (vòng 4), 14 trigger và Event Scheduler (vòng 6), 15 người dùng và phân quyền (vòng 2), 16 sao lưu và replication (vòng 3), 17 dự án (vòng 2).
- Vượt giới hạn 3 vòng của skill ở 13 và 14: mỗi vòng sau chỉ còn một hai lỗi cụ thể mới (múi giờ của event theo time_zone của phiên, dọn event trong câu hỏi viết tay…), nên tiếp tục sửa thay vì dừng. Vòng cuối của 14 và 17 chỉ còn lỗi nhỏ đã sửa đúng như đề xuất và kiểm lại bằng --mysql; đánh dấu done không chạy thêm vòng.
- Harness (scratchpad, không commit):
  - Nhiều phiên/người dùng cho bài 15: `l15.sh` (tạo user, kết nối lại để thấy thời điểm quyền có hiệu lực: bảng/cột ngay, database ở lần USE sau, global ở kết nối mới).
  - Bài 16: `l16.sh` (container mới `hoc-bk`: mysqldump --source-data=2 --flush-logs, xóa nhầm, SHOW BINLOG EVENTS trước khi nạp lại, mysqlbinlog của Homebrew vì image mysql:8.4 không có), `l16r.sh` (hai container `hoc-nguon`/`hoc-bansao`, mạng `hoc-net`, GTID).
  - Bài 14, 17: ghép mọi khung MySQL theo thứ tự rồi chạy --mysql một lần, so từng dòng.
- Quyết định:
  - Cảnh báo validate chấp nhận ở 14 (bài tập có `WHERE id = 20` nằm trong starter, người học không viết).
  - Bài 16 mở đầu bằng nạp lại `shop` sạch, vì các bài 11–15 đã thêm đơn, trigger, procedure; số vị trí binlog phụ thuộc máy nên dặn người học đọc từ máy mình.
  - Glossary: binary log (viết tắt binlog được dùng), replication (không dịch là "sao chép"); phân biệt "bản sao" (replica) và "bản sao lưu" (backup).
  - Style-guide mục 8 thêm: khung có tác dụng phụ phải dọn; khẳng định về kết nối/quyền phải khớp Docker; dữ liệu biên cho bài tập "tìm điểm dừng / dọn dẹp".
- Bài học kinh nghiệm: reviewer bắt được nhiều khẳng định "nghe đúng" nhưng sai với MySQL thật (NOW() trong binlog statement, mysqldump khóa từng bảng, mysqlbinlog dừng giữa transaction, event theo múi giờ server, collation vi trong WHERE). Luôn kiểm bằng thí nghiệm trước khi viết.
- Còn dang dở: không. Lộ trình MySQL hoàn tất.

## 2026-12-05: mysql/01–10 (nền tảng, khác biệt cú pháp, InnoDB, tính năng MySQL 8)
- Đã làm (done, reviewer PASS): 01 làm quen (vòng 2, viết lại bản nháp), 02 cài đặt (vòng 2), 03 kiểu dữ liệu (vòng 2), 04 bảng mã và collation (vòng 1), 05 khác biệt cú pháp (vòng 2), 06 AUTO_INCREMENT và upsert (vòng 4: các vòng sau chỉ còn một lỗi bài tập cụ thể, như bài tập chép playground, SELECT cuối không lộ giá trị nhập), 07 InnoDB và clustered index (vòng 2), 08 index và EXPLAIN (vòng 2), 09 JSON (vòng 3), 10 CTE và window function (vòng 3).
- Công cụ mới:
  - MySQL thật trong Docker: container `hoc-mysql` (mysql:8.4) và `hoc-mysql97` (mysql:9.7, để đối chiếu). `node scripts/sql.mjs --mysql [--dataset shop+shop-big] "SQL"` nạp lại `<dataset>.mysql.sql` vào database `shop` mỗi lần, in như mysql client `-vv` (Query OK, cảnh báo, lỗi đúng chỗ, bỏ "at line N"), vẽ lại bảng theo số ký tự (client đo theo byte nên lệch với tiếng Việt), có khóa để chạy song song. Mọi kết quả mẫu trong khung MySQL lấy từ đây.
  - Harness hai phiên (trong scratchpad, `hai/run.sh A.sql B.sql`, giữ thứ tự bằng `DO SLEEP(n)`) cho các bảng dòng thời gian của bài 11–12.
  - Component `<MySQL>` (câu lệnh ```sql + kết quả ```text, tiêu đề "Ví dụ trên MySQL 8.4") và `<Download file>` (link tải qua withBase).
  - validate: cờ `staticSql` của lộ trình (kiểm từ khóa và cách trình bày cả trong khối ```sql tĩnh); một từ khóa có thể được dạy ở nhiều lộ trình độc lập (keywordTeachers), nên bài mysql ghi lại vào `introduces` các từ khóa postgres đã dạy (VERSION, SHOW, TIMESTAMP, ENUM, ON CONFLICT, DROP INDEX, GENERATED, RECURSIVE, LAG…).
  - Dataset mới: `shop.mysql.sql`, `shop-big.mysql.sql`, `shop-json.sql` + `.mysql.sql` (xem datasets.md).
- Quyết định nội dung:
  - Lộ trình dùng MySQL 8.4 LTS (9.7 là LTS mới nhất từ 4/2026; từ 26.x đánh số theo lịch); đã chạy lại các ví dụ của bài 1, 3 trên 9.7 cho cùng kết quả.
  - Ô thực hành SQLite cho phần chung, mỗi khác biệt đặt cặp ô SQLite + khung MySQL cạnh nhau (collation, phép chia, CONCAT với NULL, LAST_INSERT_ID hàng đầu so với LAST_INSERT_ROWID hàng cuối, `->` so với chữ…).
  - Lời hứa từ basics đã trả: collation (04), LENGTH đếm byte (03, 04), `||` và IF và NULLS LAST và sql_safe_updates (05), InnoDB (07), biến @ (10).
- Cần lưu ý cho bài sau: bài 11 (đang duyệt) dùng FOR SHARE/FOR UPDATE và dạy chúng; bài 12 tiếp tục với khóa, deadlock (đã khảo sát: ERROR 1213, SHOW ENGINE INNODB STATUS, SKIP LOCKED, NOWAIT 3572, metadata lock, LOCK TABLES, ERROR 1093 khi UPDATE có truy vấn con trên chính bảng đó, UPDATE … ORDER BY … LIMIT 1).

## 2026-12-05: postgres/22–25 (bảo mật, thiết kế nâng cao, dự án): hết chương PostgreSQL
- Đã làm (done, reviewer PASS): 22 role, quyền và RLS (vòng 2), 23 ràng buộc và kiểu tự định nghĩa (vòng 2), 24 phân vùng bảng (vòng 2), 25 dự án hệ thống đơn hàng (kind "project", vòng 5: các vòng sau chỉ còn 1–2 lỗi cụ thể như đề thiếu kiểu kết quả, tháng đặt hay tháng giao, bài tập để lọt cách sửa sai, sửa dứt điểm nên tiếp tục).
- Công cụ: ô thực hành, validator, `scripts/sql.mjs` nạp thêm gói extension `btree_gist` (22 KB) cho `EXCLUDE`; bài vẫn `CREATE EXTENSION`.
- syllabus: 22 thêm SET ROLE, RESET ROLE, LOGIN, NOLOGIN, SESSION_USER, WITH CHECK, HAS_TABLE_PRIVILEGE, HAS_COLUMN_PRIVILEGE, USAGE (CURRENT_SETTING không đưa vào vì bài 16 đã dùng); 23 thêm ALTER TYPE, ADD VALUE, ENUM_RANGE, CREATE DOMAIN, VALUE, TSRANGE, INITIALLY DEFERRED, SET CONSTRAINTS, ALTER CONSTRAINT; 24 thêm PARTITION BY RANGE/LIST/HASH, MODULUS, REMAINDER, COSTS OFF, DETACH PARTITION (REGCLASS không đưa vào vì bài 17, 18 đã dùng). glossary thêm role, quyền, policy, ENUM, ràng buộc loại trừ, phân vùng, partition pruning.
- Quyết định nội dung:
  - PGlite một superuser: đóng vai bằng SET ROLE/RESET ROLE; RLS nhận khách qua `SET app.khach_id` + CURRENT_SETTING (dạng an toàn NULLIF(CURRENT_SETTING(…, true), '')). Thực hiện lời hứa của bài 3 (quyền sequence), bài 4 (schema inventory), bài 21 (quyền cài unaccent: extension trusted cần CREATE trên database).
  - Bài 23: ENUM sắp theo thứ tự khai báo (khác thứ tự chữ sau ADD VALUE BEFORE); EXCLUDE + ON CONFLICT DO NOTHING để trình chấm thấy được ràng buộc; DEFERRABLE minh họa bằng `vi_tri = vi_tri + 1`.
  - Bài 24: `tableoid::REGCLASS::TEXT` (REGCLASS sắp theo OID); EXPLAIN (COSTS OFF) để kế hoạch không phụ thuộc ước tính; so DETACH/DROP với DELETE (12 MB trước và sau).
  - Bài 25: schema `he_thong` riêng cho phần thiết kế; ô EXPLAIN dùng (ANALYZE, BUFFERS OFF) để số dòng ổn định.
- Cố ý giữ: bài 22, 23 có 11 playground, dài hơn mục tiêu (ô lỗi phải tách riêng). Bài 22 bài tập 4: validator báo "điều kiện thừa" trước khi sửa; nay câu UPDATE không còn WHERE. Bài 24 bài tập 2 giống dạng bài tập DATE_TRUNC ở bài 14 nhưng chấm partition pruning.
- Bài tiếp theo: mysql/01 (bản nháp cũ, cần viết lại).

## 2026-12-04: postgres/16–21 (đồng thời, đối tượng trong database, tìm kiếm)
- Đã làm (done, reviewer PASS): 16 MVCC và mức cô lập (vòng 5), 17 khóa và deadlock (vòng 3), 18 materialized view (vòng 2), 19 function và PL/pgSQL (vòng 4), 20 trigger (vòng 3), 21 tìm kiếm toàn văn (vòng 3).
- Vượt quy tắc 3 vòng ở 16 và 19 (21 PASS vòng 3 sau khi thay bài tập chép playground): mỗi vòng sau chỉ còn 1–2 khẳng định cơ chế sai cụ thể (xmax còn ghi khóa hàng; đọc-tính-ghi cần cùng transaction; function SQL nhúng với đối số; SELECT INTO lấy hàng đầu; tham số trùng tên cột trong function SQL lặng lẽ thành cột = cột) hoặc bài tập chưa loại được lời giải sai, sửa dứt điểm nên tiếp tục.
- Công cụ:
  - Ô PostgreSQL hiện NOTICE/WARNING (onNotice của PGlite) phía trên bảng kết quả; `scripts/sql.mjs` in cả chúng. Đã quét mọi ô cũ: chỉ một ô (bài 17, cố ý) có cảnh báo.
  - Trình chấm (`Exercise.tsx`): khôi phục database trước mỗi lần chấm khi lời giải có BEGIN/COMMIT/ROLLBACK/SET/REFRESH/VACUUM/ANALYZE/hàm *ADVISORY* (trước đây chỉ câu ghi và DDL), để khóa tư vấn, SET không rò giữa các lần chấm.
  - Worker, validator, `sql.mjs` nạp sẵn gói extension `unaccent` của PGlite (13 KB, bài vẫn `CREATE EXTENSION`). Dataset mới `fts-pg` (products.description).
- syllabus: 17 thêm PG_TRY_ADVISORY_LOCK, PG_ADVISORY_UNLOCK, PG_ADVISORY_XACT_LOCK; 19 bỏ PLPGSQL (tên ngôn ngữ viết thường như tên thiết lập), thêm RETURNS TABLE, RETURN QUERY, RECORD, FOUND; 20 thêm RETURNS TRIGGER, EXECUTE FUNCTION, IS DISTINCT FROM, TG_OP; 21 thêm PLAINTO_TSQUERY, WEBSEARCH_TO_TSQUERY, SETWEIGHT, CREATE EXTENSION, TEXT SEARCH CONFIGURATION. glossary thêm mức cô lập, ảnh chụp, phiên, phiên bản hàng, khóa, deadlock, khóa tư vấn, function, tham số, biến, trigger.
- Quyết định nội dung: tình huống hai phiên viết bằng bảng dòng thời gian (một kết nối), mỗi phiên có BEGIN; khóa nhìn qua xmax và pg_locks; mọi hàng shop có xmax 752 do khóa FOR KEY SHARE của khóa ngoại lúc nạp (trừ hàng không có hàng con). Tiếng Việt tìm kiếm bằng cấu hình `vi` (COPY simple + unaccent), nêu cái giá tây/tay.
- Cố ý giữ: bài 16 bài tập 3 không phân biệt `>` với `>=` (đơn 20 chỉ có hai món); bài 17/18 trình chấm không thấy mức khóa, SKIP LOCKED, CONCURRENTLY (đề ghi rõ giới hạn và cách tự kiểm). Bài 16 dài (~4700 từ) vì phủ 4 mục tiêu lớn.
- Bài tiếp theo: postgres/22 role và RLS (PGlite một người dùng: CREATE ROLE, SET ROLE vẫn chạy được, cần khảo sát).

## 2026-12-04: postgres/06–15 (kiểu dữ liệu mạnh, ghi dữ liệu, truy vấn nâng cao, hiệu năng)
- Đã làm (done, reviewer PASS): 06 mảng (vòng 2), 07 JSONB cơ bản (vòng 4), 08 JSONB nâng cao (vòng 1), 09 UPSERT/RETURNING (vòng 3), 10 CTE ghi dữ liệu và MATERIALIZED (vòng 3), 11 CTE đệ quy (vòng 5), 12 window chuyên sâu (vòng 2), 13 LATERAL (vòng 4), 14 EXPLAIN (vòng 7).
- 15 các loại index: PASS vòng 6 (vòng 5 còn 1 BLOCKER: bài tập cần ghi "không chạy ANALYZE" vì ANALYZE lấy mẫu làm đổi chuỗi kế hoạch; thêm bài tập thứ tự cột). Bài tiếp theo: postgres/16 MVCC.
- Vượt quy tắc 3 vòng ở 14 (7 vòng) và 15: các vòng sau chủ yếu bắt bài tập chép playground và đề chấm bằng chuỗi kế hoạch còn chỗ mơ hồ; mỗi vòng sửa dứt điểm.
- Vượt quy tắc 3 vòng ở 07, 11, 13: mỗi vòng chỉ còn 1–2 lỗi cụ thể (điều kiện bài tập không loại hàng, SELECT cuối không lộ giá trị UPDATE, khẳng định sai về LIMIT trong đệ quy, LATERAL/nested loop), sửa dứt điểm nên tiếp tục.
- Công cụ:
  - Dataset ghép bằng "+": `dataset="shop+shop-pg"` (fetchDataset, validator, scripts/sql.mjs đều hiểu). Dataset mới: `shop-pg` (products.tags, products.attrs JSONB, employees, categories), `shop-big-pg` (orders_big 200000 hàng, ANALYZE lấy mẫu toàn bảng), `index-big-pg` (reviews_big, visits). Mô tả trong datasets.md.
  - Ô PostgreSQL, validator, sql.mjs: mảng và JSON/JSONB hiển thị đúng dạng chữ PostgreSQL (`{a,"b c"}`, `{"k": 1}`) qua `parsers`; gặp lỗi `cannot run inside a transaction block` (VACUUM) thì chạy lại từng câu.
  - Validator: câu có ANALYZE coi là volatile (EXPLAIN ANALYZE in thời gian).
- syllabus: 06 thêm CARDINALITY, ARRAY_APPEND, ARRAY_REMOVE; 07 thêm JSON; 08 thêm JSONB_ARRAY_ELEMENTS_TEXT, JSONB_OBJECT_KEYS, JSONB_PATH_EXISTS, STORED; 10 thêm NULLIF; 11 thêm CYCLE, USING (bỏ USING khỏi 15); 12 thêm UNBOUNDED, LAST_VALUE; 15 thêm VACUUM (bỏ khỏi 16, ghi notes), DATERANGE; 19 đổi DO thành "DO $$" để không đụng DO NOTHING/DO UPDATE.
- Quyết định nội dung đáng nhớ: GIN phục vụ @> không phục vụ = ANY/->>; CTE ghi chạy đan xen với câu chính, khóa ngoại kiểm cuối câu, UNIQUE/CHECK kiểm từng hàng; CTE gộp khi nhắc một lần (minh họa bằng chia cho 0 với MATERIALIZED); LATERAL có LIMIT/tổng hợp mới là nested loop; PostgreSQL 18 có RETURNING old/new và skip scan; Index Only Scan cần VACUUM.
- Ngoài phạm vi bài (báo người dùng): ô thực hành không có timeout hay nút hủy; câu đệ quy không dừng làm treo ô tới khi tải lại trang.

## 2026-12-03: postgres/01–05 (nền tảng PostgreSQL, ngày giờ)
- Đã làm: 01 làm quen (viết lại hoàn toàn bản nháp, PASS vòng 2), 02 kiểu dữ liệu (PASS vòng 4), 03 IDENTITY/SEQUENCE/UUID (PASS vòng 4), 04 schema và search_path (PASS vòng 3), 05 ngày giờ và múi giờ (PASS vòng 3).
- Vượt quy tắc 3 vòng ở 02 và 03: mỗi vòng chỉ còn 1–2 lỗi cụ thể (bài tập không lộ giá trị nhập, đề không nói kiểu kết quả nên lời giải đúng bị chấm sai, ví dụ "số hóa đơn" mâu thuẫn với lời khuyên), sửa dứt điểm nên tiếp tục.
- Công cụ: ô thực hành PostgreSQL, validator và `scripts/sql.mjs` nay trả ngày giờ (date, time, timestamp, timestamptz, interval, timetz) đúng dạng chữ PostgreSQL (`parsers` của PGlite). Trước đó UI cắt mọi TIMESTAMP thành chỉ còn ngày. Snapshot của postgres/01 đã cập nhật theo.
- Quyết định nội dung:
  - PGlite: múi giờ phiên UTC, database `postgres`, collation C, một người dùng. Cả ô gửi một lần db.exec: các câu trước BEGIN đầu tiên cùng transaction ngầm; một câu lỗi hủy cả ô; `SET` giữ tới khi bấm Khôi phục.
  - Tên kiểu và tên hàm viết hoa trong khối SQL (`INTEGER`, `TIMESTAMPTZ`, `PG_TYPEOF`); tên thiết lập (`search_path`, `timezone`) viết thường. SEARCH_PATH bỏ khỏi introduces của postgres/04.
  - `AT TIME ZONE '+07'` là UTC−7 (POSIX); `SET timezone = '+07'` là UTC+7 nhưng `'+07:00'`/`'UTC+7'` là UTC−7: luôn dùng tên vùng.
  - Sequence không liền mạch (ROLLBACK, lỗi, crash); ví dụ sequence dùng mã vận đơn, không dùng số hóa đơn. Chèn mã bằng tay theo cách nào cũng phải SETVAL.
  - Chỉ từ khóa dành riêng (order, user, group) mới buộc nháy kép.
  - postgres/02 introduces bỏ VARCHAR/BOOLEAN (đã dạy ở basics/26), thêm PG_TYPEOF, OCTET_LENGTH; postgres/03 thêm CURRVAL, SETVAL, PG_GET_SERIAL_SEQUENCE, PG_COLUMN_SIZE, ALWAYS, BY DEFAULT; postgres/05 thêm CLOCK_TIMESTAMP, PG_SLEEP.
- Cần lưu ý cho bài sau (postgres/06 ARRAY): bài tập trên PG phải nói rõ kiểu kết quả khi có nhiều cách viết cho ra kiểu khác nhau (DATE so với TIMESTAMP), vì trình chấm so chuỗi.

## 2026-12-03: basics/26–33 (thiết kế bảng, vận hành, dự án): hết chương 1
- Đã làm: 26 CREATE TABLE và kiểu dữ liệu (PASS vòng 5), 27 ràng buộc (PASS vòng 4), 28 ALTER/DROP (PASS vòng 4), 29 chuẩn hóa (PASS vòng 2), 30 transaction (PASS vòng 2), 31 index (PASS vòng 2), 32 view (PASS vòng 4), 33 dự án báo cáo (PASS vòng 2, kind "project").
- Vượt quy tắc 3 vòng ở 26, 27, 28: mỗi vòng chỉ còn 1–2 lỗi cụ thể (khẳng định đúng với SQLite nhưng sai với MySQL/PostgreSQL, bài tập không lộ giá trị người học nhập), sửa dứt điểm nên tiếp tục. Reviewer nhiều lần bị ngắt do hết hạn mức hoặc máy ngủ; tiếp tục bằng SendMessage, có lần phải mở agent mới.
- Dataset mới:
  - `sales-sheet` (bài 29): sổ bán hàng phẳng `sheet_raw` (vi phạm 1NF) và `sales_sheet` (13 hàng, số điện thoại của Hà bị gõ đảo ở đơn 3).
  - `shop-big` (bài 31, chỉ SQLite): 200000 đơn sinh bằng công thức. Vòng 1 bắt lỗi công thức: `(i*37) % 1036` chỉ ra 28 ngày (1036 = 28 × 37), và `i % 20` làm mỗi khách chỉ có một trạng thái. Đã đổi thành `(i*31) % 1036` và `(i + i/20000) % 20`.
- syllabus: bài 26 introduces thêm VARCHAR, BOOLEAN, TYPEOF, STRICT (bỏ VARCHAR/BOOLEAN khỏi postgres/02, ghi notes); bài 33 kind "project".
- Quyết định nội dung:
  - SQLite: kiểu khai báo là gợi ý (affinity), DECIMAL vẫn là số thực, STRICT chỉ chặn sai kiểu; REAL của PostgreSQL là 4 byte; TEXT của MySQL tối đa 64 KB.
  - Ràng buộc: khóa chính không phải INTEGER PRIMARY KEY nhận NULL trên SQLite; khóa ngoại trỏ tới khóa chính hoặc UNIQUE; SET NULL cần cột cho NULL; mỗi khóa ngoại có ON DELETE riêng (xóa chị Hà vẫn bị orders chặn).
  - DROP TABLE bảng cha: PostgreSQL/MySQL chặn theo cấu trúc, SQLite chặn khi còn hàng con (nếu bật FK). Đổi tên bảng: SQLite/PostgreSQL tự sửa view, MySQL không.
  - Transaction: SQLite/MySQL câu vi phạm ràng buộc chỉ hủy chính nó, transaction vẫn mở; PostgreSQL đưa transaction vào trạng thái hỏng. Rollback journal (SQLite) khác WAL + nhiều phiên bản (PostgreSQL).
  - Index: SQLite LIKE không dùng index thường; trong index nhiều cột, cột so sánh bằng trước cột khoảng; bài 31 trả lời các lời hẹn của bài 13, 16, 17, 18, 20 (kế hoạch JOIN, GROUP BY, EXISTS, AUTOMATIC INDEX).
- Cảnh báo cố ý giữ: bài 30, bài tập ROLLBACK nhầm: "điều kiện thừa" ở câu UPDATE bị ROLLBACK (WHERE của nó không ảnh hưởng kết quả, đúng ý bài).
- style-guide mục 8 thêm: ô expect="error" chỉ hiện lỗi; bài tập tạo bảng nên liệt kê mọi hàng kèm cột CASE thay vì lọc; trình chấm không kiểm cấu trúc bảng; dữ liệu ví dụ không mâu thuẫn với shop; khẳng định kiểu dữ liệu và khóa ngoại theo từng engine; tên hàm viết hoa.
- Bài 1: thêm component `TableAnatomy` (bấm để tô bảng/hàng/cột/database trên dữ liệu thật).
- Cần lưu ý cho bài sau: lộ trình basics xong. Tiếp theo là viết lại postgres/01, mysql/01 (status rewrite) rồi các bài PostgreSQL. postgres/02 đã có notes về những gì basics/26 dạy.

## 2026-11-26: basics/21–25 (UNION, CTE, window function, INSERT, UPDATE/DELETE)
- Đã làm: 21 phép tập hợp (PASS vòng 4), 22 CTE (PASS vòng 3), 23 window function (PASS vòng 4), 24 INSERT (PASS vòng 3), 25 UPDATE/DELETE (PASS vòng 6: các vòng lần lượt bắt ví dụ ghi đè shipped_on, bài tập chấm đúng cả lời giải quên WHERE/xóa thừa, tình huống nhập kho phi logic). Bài 21, 23 vượt quy tắc 3 vòng: MAJOR còn lại là đề có điều kiện thừa (21) và cấu trúc bài (23), sửa dứt điểm nên tiếp tục.
- Một số reviewer bị ngắt do hết hạn mức (rate limit); tiếp tục bằng SendMessage tới chính agent đó, không phải chạy lại từ đầu.
- Công cụ:
  - `Exercise.tsx`: lời giải có INSERT/UPDATE/DELETE/CREATE/ALTER/DROP thì khôi phục dữ liệu gốc (`session.reset()`) trước khi chạy câu của người học. Bài tập thay đổi dữ liệu kết thúc bằng SELECT lộ ra mọi giá trị người học nhập (style-guide mục 5 đã cập nhật).
  - `npm run validate` thêm cảnh báo: đề nói tới "đơn" mà không nêu trạng thái (lời giải đọc `orders` mà không lọc `status`); dòng bắt đầu bằng `SELECT` (viết hoa) chứa luôn `FROM`; phép thử "chỉ giữ một vế của UNION" (vế kia thừa).
  - Phép thử mới: với lời giải có UPDATE/DELETE, bỏ WHERE của từng câu; kết quả cuối không đổi → SELECT cuối không lộ hàng bị sửa thừa.
  - Đã thêm "tính mọi trạng thái" vào đề ở bài 11, 16, 17, 18, 21, 23 (lời giải không đổi).
- Quyết định nội dung:
  - Phép tập hợp: SQLite làm UNION/INTERSECT trái sang phải và không cho ngoặc quanh SELECT; PostgreSQL ưu tiên INTERSECT. ORDER BY sau phép tập hợp không nhận biểu thức; PostgreSQL không nhận tên có tiền tố bảng. Phép tập hợp coi NULL bằng nhau.
  - CTE: SQLite báo `circular reference` khi CTE trùng tên đọc chính bảng đó; PostgreSQL hiểu là bảng thật. AS MATERIALIZED (SQLite 3.35+, PG 12+).
  - Window function: ROW_NUMBER khi hòa khác nhau giữa SQLite và PostgreSQL; cửa sổ chỉ thấy hàng đã qua WHERE; RANK() OVER (ORDER BY SUM(…)) sau GROUP BY không phải lồng hàm tổng hợp.
  - INSERT: PostgreSQL bỏ danh sách cột thì điền các cột đầu, có thể chạy thành công; SQLite nhận chữ vào cột số. Bỏ id: SQLite tự cấp, PostgreSQL lỗi.
  - UPDATE/DELETE: không ghi đè dữ liệu đúng (shipped_on là ngày gửi, không phải ngày nhận); truy vấn con tương quan trong SET nhắc bảng ngoài bằng tên bảng và cần WHERE (không thì NULL → lỗi NOT NULL).
- Cần lưu ý cho bài sau (basics/26 CREATE TABLE): bài 10 hẹn lưu tiền bằng số nguyên/DECIMAL; bài 24 hẹn cột tự tăng ở lộ trình PostgreSQL/MySQL (không phải bài 26); bài 27 hẹn DEFAULT, CASCADE, PRAGMA foreign_keys, NULL trong khóa chính SQLite.

## 2026-11-26: Xong basics/16–20; mục lục cuộn được
- Đã làm: 16 INNER JOIN (PASS vòng 2), 17 LEFT/RIGHT/FULL JOIN (PASS vòng 5), 18 nối nhiều bảng + tự nối + CROSS JOIN (PASS vòng 2), 19 truy vấn con (PASS vòng 3), 20 EXISTS + truy vấn con tương quan (PASS vòng 3) → `done`, có recap.
- basics/17 vượt quy tắc 3 vòng (5 vòng): các MAJOR còn lại đều là câu chữ/giải thích (thiếu "vì sao" điều kiện bảng trái phải ở WHERE; đề "mỗi thành phố bao nhiêu đơn" không nói trạng thái). Mỗi vòng sửa dứt điểm nên tiếp tục thay vì dừng.
- Nhiều reviewer bị ngắt do máy ngủ (API "computer went to sleep"); chạy lại là được.
- Công cụ `npm run validate` thêm:
  - Thẻ component (`<Playground>`…) nằm giữa dòng văn bản → **lỗi** (MDX build hỏng; bài 17 từng dính do chèn bằng script).
  - SELECT 1–2 cột thường mà tách dòng, và SELECT ≥3 cột trên một dòng → cảnh báo.
- Quyết định nội dung:
  - JOIN: luôn ghi tiền tố bí danh cho mọi cột; FROM+JOIN chạy trước (thứ tự logic), database được phép lọc trước/đổi thứ tự INNER JOIN.
  - LEFT JOIN: điều kiện bảng phải ở ON, bảng trái ở WHERE (ON không bao giờ loại hàng bên trái: TP.HCM ra 10 khách thay vì 1). Đếm bằng COUNT(khóa bên phải).
  - SQLite bí danh bảng trùng: không lỗi ngay, chỉ lỗi `ambiguous` khi dùng cột; PostgreSQL lỗi ngay.
  - Truy vấn con vô hướng nhiều hàng: SQLite lặng lẽ lấy một hàng, PostgreSQL/MySQL lỗi.
  - SQLite EXISTS dùng index tạm (AUTOMATIC PARTIAL COVERING INDEX); NOT EXISTS chạy CORRELATED SCALAR SUBQUERY. PostgreSQL: Hash Semi/Anti Join.
  - Đề bài tập phải nói rõ có tính đơn đã hủy hay không (lỗi lặp lại nhiều lần ở bài 17, 18, 20; đã có trong style-guide mục 8).
- UI: mục lục trang bài cuộn riêng (chỉ danh sách cuộn; nút ẩn/hiện và tên lộ trình đứng yên), tự cuộn tới bài đang đọc sau khi font tải xong; nới lề trái để số hai chữ số không bị cắt.
- syllabus notes: basics/21 có hẹn UNION thay FULL JOIN trên MySQL (từ bài 17).
- Cần lưu ý cho bài sau (basics/21 UNION, INTERSECT, EXCEPT): bài 20 câu nối hẹn "danh sách liên lạc gồm cả email lẫn số điện thoại" và "khách vừa có đơn hủy vừa có đơn đã giao". Bài 19/18 hẹn CTE ở bài 22.

## 2026-11-24: Xong basics/10–15; thêm nút ẩn/hiện mục lục; deploy GitHub Pages
- Đã làm: 10 (PASS vòng 4), 11 (PASS vòng 1), 12 (PASS vòng 4), 13 (PASS vòng 1), 14 (PASS vòng 2) → `done`, có recap. 15 (PASS vòng 3; vòng 2 bị MAJOR trình bày SELECT 3 cột trên một dòng → `npm run validate` nay tự cảnh báo lỗi này).
- basics/12 vượt quy tắc 3 vòng: vòng 3 chỉ còn 1 MAJOR về câu chữ đề bài ("nhận đơn" mơ hồ khi có đơn hủy). Đã sửa và cho duyệt vòng 4 thay vì dừng, vì lỗi nhỏ và rõ ràng.
- Quyết định nội dung:
  - Thứ tự xử lý: hàm tổng hợp được tính ở **bước gộp** (GROUP BY, hoặc cả bảng là một nhóm), không phải ở SELECT; SELECT chỉ chọn cột/đặt bí danh. Đã sửa đồng bộ bài 12, 13, 14 (reviewer bắt mâu thuẫn với HAVING chạy trước SELECT).
  - Bí danh: GROUP BY nhận bí danh trên SQLite/PostgreSQL/MySQL; HAVING nhận trên SQLite/MySQL, PostgreSQL lỗi; WHERE chỉ SQLite.
  - GROUP BY không hứa thứ tự: nhóm `muc_gia` ra khác thứ tự giữa SQLite và PostgreSQL.
  - Không GROUP BY + WHERE loại hết = 1 hàng (COUNT 0); có GROUP BY = 0 hàng; HAVING trượt = 0 hàng.
  - basics/15: khóa ngoại được phép NULL (referred_by); SQLite mặc định KHÔNG kiểm tra khóa ngoại (worker bật `PRAGMA foreign_keys = ON`). Ghi vào notes của basics/27, kèm chuyện SQLite cho NULL trong khóa chính không phải INTEGER PRIMARY KEY.
- Component mới: `src/components/ShopDiagram.astro` (sơ đồ quan hệ SVG, màu theo token, cuộn ngang trên điện thoại), đăng ký trong `components` của `[...slug].astro` để MDX dùng `<ShopDiagram />`.
- UI: nút ẩn/hiện mục lục trên trang bài (máy tính ≥ 861px), lưu `localStorage.toc`, áp dụng trước khi vẽ bằng script trong `Base.astro` (`html[data-toc="hidden"]`).
- Deploy: repo `ngthotuan/hoc-sql`, GitHub Pages qua `.github/workflows/deploy.yml` (check + validate + build với `BASE_PATH`). Đường dẫn nội bộ đi qua `withBase()` (`src/lib/url.ts`). Commit tiếng Anh, Conventional Commits, không `Co-Authored-By`.
- Cần lưu ý cho bài sau (basics/16 INNER JOIN): bài 15 hẹn JOIN nối `orders` với `customers` theo `customer_id = id`, và cách viết `bảng.cột`. Bài 13 hẹn LEFT JOIN (bài 17) cho khách chưa có đơn. Bài 12 hẹn truy vấn con (bài 19) cho "sản phẩm đắt hơn giá trung bình".

## 2026-11-20: Xong basics/06–09; basics/10 chờ duyệt vòng 4
- Đã làm: 06 (PASS vòng 6), 07 (PASS vòng 2), 08 (PASS vòng 3), 09 (PASS vòng 2) → `done`, có recap.
- basics/10-ham-xu-ly: **vẫn `drafting`**. Vòng 3 còn 2 MAJOR (bài tập 2 chép playground LENGTH; bài tập 5 "sắp theo tháng" có hai cách hiểu trong bối cảnh năm tài chính). Đã sửa: bài tập 2 → `SUBSTR(phone, 1, 3) = '090'` trong WHERE (2 khách); bài tập 5 → `ORDER BY joined_on`; thêm lưu ý PostgreSQL `ROUND(real, n)` lỗi; giải thích ICU cho UPPER của SQLite; rút gợi ý bài tập 4.
  → **Việc đầu tiên của phiên sau: chạy `lesson-reviewer` vòng 4 cho basics/10; PASS thì điền recap, đánh dấu done.**
- Công cụ: `npm run validate` thêm kiểm tra COALESCE thừa (thay COALESCE(x, …) bằng x mà kết quả không đổi → cảnh báo).
- Bài học rút ra (đã ghi vào style-guide mục 8): sửa đề thì sửa cả hint; hàm trong lời giải phải có tác dụng trên SQLite; không bịa số minh họa; ROUND(1.65, 1) ra 1.6 trên SQLite (sai số số thực) — tránh bài tập làm tròn rơi vào x.x5.
- Cần lưu ý cho bài sau (basics/11 CASE): bài 10 câu nối hẹn "gắn nhãn rẻ / vừa / đắt theo giá". Bài 10 hẹn bài 26 về lưu tiền bằng số nguyên/DECIMAL; bài 31 về index với hàm trên cột.

## 2026-11-20: Đang viết basics/06–09 (tiếp tục sau khi bị ngắt do hết hạn mức)
- Trạng thái: 06 (đã qua 5 vòng review, đang chờ vòng 6), 07 (vòng 2), 08 (vòng 2), 09 (vòng 1) — tất cả `drafting`. Nếu phiên bị ngắt: chạy `lesson-reviewer` cho từng bài này, PASS thì điền recap và đánh dấu done.
- Công cụ mới trong `npm run validate` (bắt các lỗi reviewer lặp đi lặp lại):
  - **Điều kiện thừa**: với lời giải bài tập, bỏ thử từng điều kiện AND ở cấp ngoài cùng của WHERE và từng đầu của BETWEEN; nếu kết quả không đổi → cảnh báo.
  - **DISTINCT thừa**: bỏ DISTINCT mà kết quả không đổi → cảnh báo.
  - Chưa bao phủ: phần tử thừa trong IN/OR, cách hiểu khác của đề — vẫn để reviewer kiểm.
- Sửa lại bài đã done: basics/05 bài tập 3 (sửa lỗi ngoặc) đổi sang 'đã hủy'/'chờ xác nhận' từ 2025-09-01 vì điều kiện trạng thái cũ không có tác dụng.
- syllabus: bỏ "NOT NULL" khỏi introduces của basics/27 (trùng chữ với IS NOT NULL); basics/08 thêm NULLS FIRST/LAST.
- Quyết định nội dung:
  - Bài 7 giới thiệu `SELECT` không có `FROM` và khái niệm hàm (function) qua COALESCE; hẹn bài 10 về đổi kiểu (CAST) cho `COALESCE(ngày, 'chữ')` lỗi trên PostgreSQL.
  - Bài 8: PGlite dùng collation C nên thứ tự chữ có dấu giống SQLite (Huế trước Hà Nội, Đà Nẵng sau TP.HCM, Nguyễn trước Ngô). PostgreSQL chỉ nhận bí danh đứng một mình trong ORDER BY. NULL: SQLite đầu khi ASC/cuối khi DESC; PostgreSQL ngược lại.
  - Bài 9: DISTINCT gộp các NULL thành một (khác với NULL = NULL); LIMIT hòa nhau ở ranh giới (2 sản phẩm stock 0).
- Cần lưu ý cho bài sau (basics/10 hàm): đã hẹn CAST để sửa `COALESCE(shipped_on, 'chưa gửi')` trên PostgreSQL; bài 9 câu nối hẹn "viết hoa tên, làm tròn số, lấy năm từ một ngày".

## 2026-11-19: basics/01–05 done; basics/06 còn đang viết (đã qua 3 vòng review)
- Đã làm: basics/01 (2 vòng), 02 (3 vòng), 03 (3 vòng), 04 (3 vòng), 05 (1 vòng) đều PASS và `done`, có `recap`.
- basics/06-in-between-like: **vẫn `drafting`**. Vòng 3 còn 1 MAJOR: bài tập sửa lỗi email không phân biệt được lời giải sai, vì mọi email đều có đuôi @example.com. Đã sửa theo đề xuất của reviewer: bài tập sửa lỗi đổi sang `'%500g'`; đầu số đổi sang 098; khoảng ngày bài 5 đổi sang 11-03..11-14 để có đơn rơi đúng mốc; bài 1 đổi sang khách đăng ký nửa đầu 2025 (Lý Kim Chi rơi đúng mốc 06-30); thêm Callout try cho `_`; tách đoạn dài; thêm (case-sensitive). Theo quy tắc tối đa 3 vòng, chưa đánh dấu done.
  → **Việc đầu tiên của phiên sau: chạy `lesson-reviewer` vòng 4 cho basics/06, PASS thì điền recap và đánh dấu done.**
- Quyết định: cách thụt lề canh thẳng mép phải với `WHERE` (`  AND`, `   OR`) được ghi chính thức vào style-guide mục 4.
- Cần lưu ý cho bài sau (basics/07 NULL):
  - Bài 4, 5, 6 đều hẹn bài 7 giải thích: `phone <> '0912345678'` ra 6 thay vì 11; `NOT email = 'ha.nguyen@…'` ra 9 thay vì 11; `NOT IN` loại hàng NULL. Bài 3 hẹn COALESCE cho `'Gọi: ' || phone`.
  - Bài 6 hẹn bài 20 về bẫy NOT IN khi danh sách có NULL; hẹn bài 26 về cột có cả ngày lẫn giờ.
  - Style-guide mục 8 đã có thêm: chạy thử mọi ví dụ trong bảng; mẫu LIKE dễ khớp bất ngờ ('%Anh%' khớp "Thanh"); mỗi điều kiện trong bài tập phải loại bớt hàng, kể cả hai đầu của BETWEEN (nên có hàng rơi đúng mốc).

## 2026-11-19: Chuyển sang viết và duyệt tự động; viết basics/01–05
- Đã làm:
  - Thiết kế lại dataset `shop` (12 khách, 12 sản phẩm, 20 đơn, 34 chi tiết) để phủ cả lộ trình: NULL ở email/phone/shipped_on, `referred_by` tự tham chiếu, `unit_price` khác `price`, khách chưa có đơn, sản phẩm chưa bán. Mô tả trong `datasets.md`.
  - Thêm `<Exercise>` tự chấm (so kết quả, bỏ qua tên cột, chỉ so thứ tự hàng khi lời giải có ORDER BY ngoài cùng), `starter` cho bài "sửa câu lỗi", `hint`.
  - Agent `lesson-reviewer`; skill `/viet-bai` thành vòng tự động; trạng thái `review` bị bỏ (không còn bước người duyệt); thêm `recap`.
  - Trang web đọc lộ trình từ `syllabus.json`; trang lộ trình hiện đủ chương trình theo module, bài chưa viết ghi "Sắp có".
  - Sửa engine SQLite: câu SELECT 0 hàng vẫn trả về bảng rỗng có tiêu đề cột (trước đây mất hẳn, làm bài tập báo sai "cần câu SELECT").
  - Snapshot gắn theo nội dung câu SQL, không theo vị trí.
- Quyết định:
  - Ghi đúng hành vi từng engine thay vì khẳng định chung "database …": SQLite dễ dãi về kiểu dữ liệu, bí danh trong WHERE, nháy kép, ngày lưu như chữ. Bài 4 có bảng "Khác nhau giữa các database".
  - Glossary: "trường" chỉ tránh khi nói về cột; mục cần tránh đổi thành "trường dữ liệu" để không báo nhầm "trường hợp". Chú thích trong ngoặc được phép dùng từ cần tránh, ví dụ "index (chỉ mục)".
- Review: basics/01 PASS vòng 2; basics/02 PASS vòng 3. basics/03, 04, 05 đang ở vòng 3, 2, 1. Các lỗi reviewer hay bắt đã ghi vào style-guide mục 8.
- Cần lưu ý cho bài sau:
  - Bài 4 và 5 đã hẹn bài 7 giải thích vì sao NULL không qua `<>`/`NOT` (ví dụ có sẵn: `phone <> '0912345678'` ra 6 khách; `NOT email = 'ha.nguyen@…'` ra 9 khách).
  - Bài 5 hẹn bài 6 dạy `IN` thay cho chuỗi `OR`, và nhắc `BETWEEN`, `LIKE`.
  - Bài 2 hẹn bài 8 giải thích cách gom các thành phố đứng cạnh nhau (sắp xếp); bài 1 hẹn bài 8 về thứ tự hàng.
  - SQLite so sánh chữ theo mã ký tự: "Đà Nẵng" xếp sau "TP.HCM" (ví dụ cho bài 8).

## 2026-11-19: Dựng hệ thống viết bài
- Đã làm: tạo `style-guide.md`, `glossary.md`, `syllabus.json` (75 bài: basics 33, postgres 25, mysql 17), script `npm run validate`, skill `/viet-bai`.
- Quyết định:
  - Dataset `shop` (4 bảng) cố định cho lộ trình basics; không sửa dữ liệu cũ, cần dữ liệu khác thì tạo dataset mới.
  - Lộ trình MySQL chạy phần chung bằng SQLite, phần riêng trình bày dạng ví dụ tĩnh kèm kết quả mẫu.
  - Thuật ngữ: giữ "database", "index", "transaction", "view", "schema", "window function" bằng tiếng Anh; dùng "hàng" (không dùng "bản ghi"), "cột" (không dùng "trường").
  - Trạng thái `review` = Claude viết xong, chờ người dùng duyệt; chỉ người dùng chuyển sang `done`.
- Cần lưu ý cho bài sau:
  - 5 bài viết trước khi có quy chuẩn đang ở trạng thái `draft`: basics/01, 02, 04 (WHERE, đổi tên từ 03), postgres/01, mysql/01. Bài 02 đang dùng `AS` (thuộc bài 03), bài 04 đang gộp nội dung của bài 05 và 06: khi viết lại phải tách ra.
  - basics/07 (NULL) cần dữ liệu có NULL mà `shop` chưa có.
  - Component `<Exercise>` (tự chấm bài) chưa có; tạm thời viết bài tập dạng đề bài + playground + lời giải trong `<details>`.
