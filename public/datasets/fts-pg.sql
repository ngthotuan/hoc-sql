-- Mô tả sản phẩm cho bài tìm kiếm toàn văn (postgres/21), nạp SAU shop.sql: dataset="shop+fts-pg".
-- Không sửa dữ liệu có sẵn của shop, chỉ thêm cột description.
ALTER TABLE products ADD COLUMN description TEXT;

UPDATE products SET description = 'Phin nhôm truyền thống để pha cà phê nhỏ giọt. Nhẹ, bền, dễ rửa; hợp pha cà phê sữa đá mỗi sáng.' WHERE id = 1;
UPDATE products SET description = 'Cà phê Robusta Đắk Lắk rang đậm, vị đắng mạnh, hậu ngọt. Hợp pha phin hoặc pha cà phê sữa đá.' WHERE id = 2;
UPDATE products SET description = 'Cà phê Arabica Cầu Đất, Lâm Đồng, rang vừa, hương thơm trái cây, vị chua nhẹ. Hợp pha máy hoặc pha thủ công.' WHERE id = 3;
UPDATE products SET description = 'Ly sứ men lam vẽ tay, dung tích 300 ml, dùng được trong máy rửa chén. Món quà tặng tinh tế cho người mê cà phê và trà.' WHERE id = 4;
UPDATE products SET description = 'Bình giữ nhiệt thép không gỉ 500 ml, giữ nóng 12 giờ, giữ lạnh 24 giờ. Mang cà phê hay trà đá theo suốt ngày.' WHERE id = 5;
UPDATE products SET description = 'Trà ô long Lâm Đồng, lá cuộn tròn, nước vàng sáng, hương hoa nhẹ. Pha nhiều nước vẫn thơm.' WHERE id = 6;
UPDATE products SET description = 'Trà sen Tây Hồ ướp thủ công bằng hoa sen Hồ Tây, hương sen thơm đậm. Hộp quà tặng cao cấp dịp lễ Tết.' WHERE id = 7;
UPDATE products SET description = 'Bánh pía Sóc Trăng nhân sầu riêng và đậu xanh, vỏ nhiều lớp. Ăn kèm trà nóng rất hợp.' WHERE id = 8;
UPDATE products SET description = 'Bánh đậu xanh Hải Dương mềm mịn, ngọt thanh, tan trong miệng. Đặc sản dùng với trà.' WHERE id = 9;
UPDATE products SET description = 'Máy xay cà phê tay lưỡi thép, chỉnh được độ mịn, xay hạt cho pha phin, pha máy hay pha lạnh.' WHERE id = 10;
UPDATE products SET description = 'Cà phê Culi hạt tròn, rang đậm, vị đắng sâu và thơm nồng. Hợp người thích cà phê đen đá.' WHERE id = 11;
UPDATE products SET description = 'Trà shan tuyết cổ thụ Hà Giang, búp phủ lông tơ trắng, vị chát dịu, hậu ngọt lâu. Hộp quà tặng.' WHERE id = 12;
