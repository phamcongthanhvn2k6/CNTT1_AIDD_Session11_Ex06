# Kết quả thực hành Red – Green – Refactor — S11 Bài 06

## 1. Giải thích pha Đỏ (Red)
- **Tệp test mới:** `tests/cancel-past-booking.test.js` (đã commit riêng trước ở mã `ec895ce`).
- **Kết quả chạy trước khi sửa code (`evidence/test-red.txt`):** `3 tests, 1 pass, 2 fail`.
  - **Test 1 ("Hủy lịch trong tương lai thì được") qua ngay (`ok 1`):** Vì trước khi sửa, API `PATCH /api/bookings/:id/cancel` cho phép hủy mọi lịch đang có trạng thái `'booked'` bất kể ngày giờ, nên lịch ngày tương lai (`2099-07-01`) hủy thành công (`200`) ngay từ đầu.
  - **Test 2 ("Hủy lịch đã bắt đầu hoặc đã qua thì bị từ chối (409), lịch vẫn Đã đặt") đỏ (`200 !== 409`):** Server cũ trả về `200` và đổi lịch hôm qua sang `'cancelled'` thay vì từ chối `409`.
  - **Test 3 ("Hủy các buổi còn lại chỉ hủy những buổi chưa bắt đầu") đỏ (`'cancelled' !== 'booked'`):** Khi gọi `scope: 'following'` trên chuỗi gồm buổi đã qua (`-10 ngày`, `-3 ngày`) và buổi tương lai (`+4 ngày`), server cũ hủy toàn bộ cả buổi đã qua lẫn buổi tương lai.

## 2. Kết quả pha Xanh (Green) và pha Dọn (Refactor)
- **Pha Xanh (`35478c3`):** Cập nhật `server/index.js` (không sửa tệp test) để so thời điểm bắt đầu `${date}T${startTime}:00` với giờ hiện tại của máy chạy máy chủ (`new Date()`):
  - `tests/booking-basics.test.js`: **8/8 pass**
  - `tests/cancel-past-booking.test.js`: **3/3 pass**
  - `git diff --stat`: `server/index.js | 27 ++++++++++++++++++---------` (1 file changed).
- **Pha Dọn (`feb8265`):** Tách logic kiểm tra `isUpcomingBooking` và `cancelBookingScope` sang `server/cancel-booking.js` để `server/index.js` gọn, không lặp code, không đổi hành vi; chạy lại toàn bộ 11/11 test đều pass và `npm run build` thành công.

## 3. Kiểm chứng trên giao diện web
- Đã đặt lịch `"Họp hôm qua (đã qua)"` (`29/12/2026`) và `"Họp ngày mai (tương lai)"` (`31/12/2026`) cho `Nam`, bấm hủy cả hai trên màn `"Lịch của tôi"`:
  - Lịch ngày mai chuyển sang trạng thái `"Đã hủy"`.
  - Lịch hôm qua bị máy chủ từ chối (`409`) và giữ nguyên trạng thái `"Đã đặt"` (xem [cancel-web-check.png](evidence/cancel-web-check.png)).
