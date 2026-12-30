# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | Pha Đỏ: viết tệp test mới `tests/cancel-past-booking.test.js` kiểm tra 3 tiêu chí trong `docs/criteria.md` rồi dừng, chưa sửa code ứng dụng. | Agent tạo `tests/cancel-past-booking.test.js` kiểm tra 3 tiêu chí (hủy tương lai 200, hủy hôm qua 409, hủy các buổi còn lại chỉ hủy buổi chưa bắt đầu). | Chạy `node tests/cancel-past-booking.test.js` thấy 1 pass, 2 fail đúng dự kiến; kiểm tra `git status` chỉ có tệp test mới và commit riêng (`ec895ce`). |
| 2 | Pha Xanh: sửa `server/index.js` để 3 tiêu chí đều qua, không sửa tệp test. | Agent bổ sung kiểm tra `new Date(\`${date}T${startTime}:00\`) > now` cho cả `single` và `following` trong `server/index.js`. | Chạy cả 2 tệp test (8/8 + 3/3 pass), kiểm tra `git diff --stat` không chạm `tests/` rồi commit (`35478c3`). |
| 3 | Pha Dọn: tách logic hủy lịch ra helper sạch sẽ, không đổi hành vi và chạy lại test. | Agent tách `isUpcomingBooking` và `cancelBookingScope` sang `server/cancel-booking.js` và gọi gọn trong `server/index.js`. | Chạy lại cả 2 tệp test (11/11 pass), `npm run build` thành công rồi commit (`feb8265`). |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm | `node tests/booking-basics.test.js` | `tests 8, pass 8, fail 0` | Không có | `7976d60` |
| Đỏ | `node tests/cancel-past-booking.test.js` | `tests 3, pass 1, fail 2` | `200 !== 409` (tiêu chí 2) và `'cancelled' !== 'booked'` (tiêu chí 3) | `ec895ce` |
| Xanh | `node tests/booking-basics.test.js` & `node tests/cancel-past-booking.test.js` | `tests 11, pass 11, fail 0` | Không có | `35478c3` |
| Dọn | `node tests/booking-basics.test.js` & `node tests/cancel-past-booking.test.js` | `tests 11, pass 11, fail 0` | Không có | `feb8265` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Thử bỏ điều kiện `if (!isUpcomingBooking(existing, now))` ở `server/cancel-booking.js` | Test đỏ ngay tại test 2 (`200 !== 409`) | Khôi phục lại điều kiện kiểm tra và chạy lại toàn bộ 11/11 test xanh |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- Lệch gì: Không thấy chỗ lệch; tuy nhiên khi chụp ảnh màn hình kiểm chứng trên web bằng script tự động lần đầu, nút trong modal có chữ `"Xác nhận hủy"` (chữ `X` hoa) nên cần khớp đúng nhãn nút.
- Phát hiện bằng cách nào: Mở xem ảnh chụp lần đầu thấy modal xác nhận vẫn đang mở.
- Đã xử lý và kiểm lại ra sao: Chỉnh lại selector bấm đúng `"Xác nhận hủy"` cho lịch ngày mai và lịch hôm qua, kiểm tra lại ảnh `evidence/cancel-web-check.png` thấy lịch ngày mai chuyển `"Đã hủy"`, lịch hôm qua giữ `"Đã đặt"`.

## 5. Giải thích bằng lời của mình

- **Test nào canh quy tắc, nó gửi gì và mong gì?**
  - Test 1 tạo lịch ngày `2099-07-01`, gửi `PATCH /api/bookings/:id/cancel` (`scope: 'single'`), mong nhận `200` và `status` thành `'cancelled'`.
  - Test 2 tạo lịch ngày hôm qua (`-1 ngày`), gửi `PATCH /api/bookings/:id/cancel` (`scope: 'single'`), mong nhận `409` và `status` vẫn là `'booked'`.
  - Test 3 tạo chuỗi 3 tuần bắt đầu từ `-10 ngày` (gồm 2 buổi đã qua và 1 buổi tương lai `+4 ngày`), gửi `PATCH /api/bookings/:id/cancel` (`scope: 'following'`), mong nhận `200` nhưng 2 buổi đã qua vẫn là `'booked'`, chỉ buổi `+4 ngày` chuyển sang `'cancelled'`.
- **Bộ test còn chưa canh điều gì?**
  - Chưa test trường hợp lịch diễn ra **chính hôm nay** nhưng sát giờ bắt đầu (ví dụ còn 1 phút nữa bắt đầu vs vừa bắt đầu xong 1 phút trước theo giờ máy chủ).
