# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | Đỏ: viết test cho ba tiêu chí trong `docs/criteria.md` rồi dừng, chưa sửa code. | Tạo `tests/cancel-rules.test.js` gồm 4 test cho 3 tiêu chí; chạy `npm test` ra 9 pass, 3 fail; commit riêng tệp test (`2efcf45`). | Đọc từng dòng lỗi `200 !== 409` và `actual [7, 8, 9]`, xác nhận test 1 qua ngay vì server chưa kiểm tra giờ, đồng ý sang pha Xanh. |
| 2 | Xanh: viết code đáp ứng 3 tiêu chí, không sửa tệp test, chạy `npm test` và `git diff --stat`. | Cập nhật `server/index.js` và `src/MyBookingsView.jsx`, chạy `npm test` đạt 12/12 pass, commit (`18f39ed`). | Kiểm tra `git diff --stat` không đụng `tests/cancel-rules.test.js`, xác nhận đủ 12 test pass. |
| 3 | Dọn: dọn phần vừa thêm, không đổi hành vi; chạy lại test. | Tách helper `pad2`, `isBookingNotStarted`, `cancelBooking` trong `server/index.js`, chạy `npm test` vẫn 12/12 pass, commit (`0deacf4`). | Kiểm tra lại `npm test` 12/12 pass và hành vi không đổi. |
| 4 | Kiểm tra trên web: đặt 1 lịch hôm qua và 1 lịch ngày mai, bấm hủy cả hai, chụp màn hình. | Chạy server, đặt lịch `29/12/2026` và `31/12/2026`, hủy trên UI và chụp `evidence/cancel-yesterday-tomorrow.png`. | Xem ảnh chụp xác nhận lịch ngày mai thành `Đã hủy`, lịch hôm qua báo lỗi và giữ `Đã đặt`. |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm | `npm test` | `tests 8, pass 8, fail 0` | (Không có) | `9be4f1b` |
| Đỏ | `npm test` | `tests 12, pass 9, fail 3` | `200 !== 409`; `actual [7, 8, 9], expected [9]` | `2efcf45` |
| Xanh | `npm test` | `tests 12, pass 12, fail 0` | (Không có) | `18f39ed` |
| Dọn | `npm test` | `tests 12, pass 12, fail 0` | (Không có) | `0deacf4` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Kiểm tra trường hợp trong `MyBookingsView.jsx` nếu không đóng modal khi API trả `409` | Test API vẫn xanh, nhưng trên web thông báo lỗi bị che sau modal | Giữ `setConfirmTarget(null)` trong nhánh `catch` của `MyBookingsView.jsx` và build lại `dist/`. |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- Lệch gì: Ở code UI ban đầu (`src/MyBookingsView.jsx`), khi API hủy lịch trả lỗi `409`, hộp thoại xác nhận không tự đóng khiến dòng `<p className="feedback error">` nằm phía sau lớp nền modal.
- Phát hiện bằng cách nào: Đọc `src/MyBookingsView.jsx` trước khi kiểm tra trên trình duyệt.
- Đã xử lý và kiểm lại ra sao: Bổ sung `setConfirmTarget(null)` trong nhánh `catch`, build lại giao diện (`npm run build`) và kiểm tra trực tiếp trên trình duyệt cho thấy thông báo `"Không thể hủy lịch đã bắt đầu hoặc đã qua"` hiển thị rõ ràng.

## 5. Giải thích bằng lời của mình

- Test nào canh quy tắc, nó gửi gì và mong gì?
  - `1. hủy lịch trong tương lai thì được`: gửi `PATCH /api/bookings/:id/cancel` với lịch đặt sau hôm nay 2 ngày, mong nhận `200` và trạng thái đổi thành `cancelled`.
  - `2a. hủy lịch đã qua thì bị từ chối (409), lịch vẫn Đã đặt`: gửi `PATCH` với lịch hôm qua, mong nhận `409` và trạng thái vẫn là `booked`.
  - `2b. hủy lịch đã bắt đầu (đang diễn ra) thì bị từ chối (409), lịch vẫn Đã đặt`: gửi `PATCH` với lịch hôm nay khung `00:00–23:59`, mong nhận `409` và trạng thái vẫn là `booked`.
  - `3. Hủy các buổi còn lại chỉ hủy những buổi chưa bắt đầu`: tạo chuỗi 3 tuần (tuần trước, hôm nay `00:00–23:59`, tuần sau), gửi `PATCH` với `scope: 'following'`, mong nhận `200` nhưng `cancelledIds` chỉ chứa buổi tuần sau, hai buổi trước vẫn `booked`.
- Bộ test còn chưa canh điều gì?
  - Chưa có test tự động cho giao diện React (`MyBookingsView.jsx`), chỉ kiểm tra thủ công/trên trình duyệt.
  - Chưa test mốc ranh giới chính xác đến từng phút (`startTime === currentTime` trên cùng một ngày).
