# Báo cáo bài tập Ex06: Hủy được cả cuộc họp đã diễn ra

## 1. Pha Đỏ (Red)

- **Tệp test mới:** `tests/cancel-rules.test.js` (chỉ viết test cho 3 tiêu chí trong `docs/criteria.md`, chưa sửa code ứng dụng).
- **Trạng thái `git status` trước khi commit:** `tests/cancel-rules.test.js` nằm ở mục `Untracked files` (chưa theo dõi).
- **Commit riêng tệp test:** `2efcf45` (`Red: add tests for cancel-future-only rules`).

### Kết quả chạy `npm test` ở pha Đỏ (12 tests: 9 pass, 3 fail)

| Test | Kết quả | Dòng lỗi chính / Giải thích |
|---|---|---|
| `1. hủy lịch trong tương lai thì được` | Pass (`ok 9`) | **Qua ngay** vì code ban đầu của `PATCH /api/bookings/:id/cancel` cho phép hủy mọi lịch đang ở trạng thái `booked` mà không kiểm tra thời gian bắt đầu. |
| `2a. hủy lịch đã qua thì bị từ chối (409), lịch vẫn Đã đặt` | Fail (`not ok 10`) | `Expected values to be strictly equal: 200 !== 409` — server vẫn cho hủy lịch ngày hôm qua và trả `200`. |
| `2b. hủy lịch đã bắt đầu (đang diễn ra) thì bị từ chối (409), lịch vẫn Đã đặt` | Fail (`not ok 11`) | `Expected values to be strictly equal: 200 !== 409` — server vẫn cho hủy lịch đang diễn ra (`00:00–23:59` hôm nay) và trả `200`. |
| `3. Hủy các buổi còn lại chỉ hủy những buổi chưa bắt đầu` | Fail (`not ok 12`) | `Expected values to be strictly deep-equal: actual [7, 8, 9], expected [9]` — server hủy cả buổi đã qua (`7`) và buổi đã bắt đầu (`8`) thay vì chỉ hủy buổi tương lai (`9`). |

## 2. Pha Xanh (Green)

- **Thay đổi code (không sửa tệp test):**
  - `server/index.js`: Kiểm tra thời gian hiện tại trên máy chủ (`YYYY-MM-DD` và `HH:MM` theo giờ địa phương của máy chủ) trước khi hủy. Nếu `scope === 'single'` mà lịch đã bắt đầu hoặc đã qua thì trả `409` (`Không thể hủy lịch đã bắt đầu hoặc đã qua`), giữ nguyên trạng thái `booked`. Nếu `scope === 'following'` thì chỉ hủy các buổi chưa bắt đầu; nếu tất cả các buổi còn lại đều đã bắt đầu/đã qua thì trả `409`.
  - `src/MyBookingsView.jsx`: Đóng hộp thoại xác nhận (`setConfirmTarget(null)`) trong nhánh `catch` khi API trả lỗi để người dùng nhìn thấy thông báo lỗi ngay trên trang.
- **Kết quả `npm test`:** `12` tests, `12` pass, `0` fail.
- **`git diff --stat`:**
  - `server/index.js | 30 +++++++++++++++++++++---------`
  - `src/MyBookingsView.jsx | 1 +`
- **Commit:** `18f39ed` (`Green: reject cancelling started or past bookings`).

## 3. Pha Dọn (Refactor)

- **Thay đổi:** Tách hàm `pad2`, `isBookingNotStarted(booking, now)` và `cancelBooking(bookingId, scope)` trong `server/index.js` để mã nguồn gọn, dễ đọc, không lặp logic kiểm tra thời gian, không thay đổi hành vi.
- **Kết quả chạy lại `npm test`:** `12` tests, `12` pass, `0` fail (lưu tại `evidence/test-results.txt`).
- **Commit:** `0deacf4` (`Refactor: extract isBookingNotStarted and cancelBooking helpers`).

## 4. Kiểm tra trên Web và Ảnh chụp màn hình

- Đặt lịch `"Họp hôm qua"` ngày `29/12/2026` (`09:00–10:00`) và `"Họp ngày mai"` ngày `31/12/2026` (`09:00–10:00`) tại `Phòng Sen`.
- Trên trang **Lịch của tôi**:
  - Bấm `Hủy lịch` -> `Xác nhận hủy` với `"Họp ngày mai"` (`31/12/2026`): trạng thái chuyển thành **Đã hủy**.
  - Bấm `Hủy lịch` -> `Xác nhận hủy` với `"Họp hôm qua"` (`29/12/2026`): bị từ chối với mã `409`, hiển thị thông báo lỗi `"Không thể hủy lịch đã bắt đầu hoặc đã qua"`, và thẻ lịch vẫn giữ trạng thái **Đã đặt**.
- Ảnh chụp màn hình minh chứng: [evidence/cancel-yesterday-tomorrow.png](evidence/cancel-yesterday-tomorrow.png).
