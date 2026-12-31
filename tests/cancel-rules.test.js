import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

const toLocalDateString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const addDays = (baseDate, days) => {
  const next = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + days);
  return toLocalDateString(next);
};

test('1. hủy lịch trong tương lai thì được', async () => {
  const futureDate = addDays(new Date(), 2);
  const createRes = await app.book({
    date: futureDate,
    title: 'Họp tương lai',
    startTime: '09:00',
    endTime: '10:00',
  });
  assert.equal(createRes.status, 201);

  const target = (await app.listBookings()).find((item) => item.title === 'Họp tương lai');
  const cancelRes = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(cancelRes.status, 200);
  assert.equal(cancelRes.body.status, 'cancelled');

  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'cancelled');
});

test('2a. hủy lịch đã qua thì bị từ chối (409), lịch vẫn Đã đặt', async () => {
  const pastDate = addDays(new Date(), -1);
  const createRes = await app.book({
    date: pastDate,
    title: 'Họp hôm qua',
    startTime: '09:00',
    endTime: '10:00',
  });
  assert.equal(createRes.status, 201);

  const target = (await app.listBookings()).find((item) => item.title === 'Họp hôm qua');
  const cancelRes = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(cancelRes.status, 409);

  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'booked');
});

test('2b. hủy lịch đã bắt đầu (đang diễn ra) thì bị từ chối (409), lịch vẫn Đã đặt', async () => {
  const todayDate = toLocalDateString(new Date());
  const createRes = await app.book({
    date: todayDate,
    title: 'Họp đang diễn ra',
    startTime: '00:00',
    endTime: '23:59',
  });
  assert.equal(createRes.status, 201);

  const target = (await app.listBookings()).find((item) => item.title === 'Họp đang diễn ra');
  const cancelRes = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(cancelRes.status, 409);

  const saved = (await app.listBookings()).find((item) => item.id === target.id);
  assert.equal(saved.status, 'booked');
});

test('3. Hủy các buổi còn lại chỉ hủy những buổi chưa bắt đầu', async () => {
  const now = new Date();
  const startDate = addDays(now, -7);
  const createRes = await app.book({
    roomId: 2,
    date: startDate,
    title: 'Chuỗi họp định kỳ',
    startTime: '00:00',
    endTime: '23:59',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(createRes.status, 201);

  const seriesBookings = (await app.listBookings()).filter((item) => item.title === 'Chuỗi họp định kỳ');
  assert.equal(seriesBookings.length, 3);
  const [pastSession, startedSession, futureSession] = seriesBookings;

  const cancelRes = await app.api(`/api/bookings/${pastSession.id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(cancelRes.status, 200);
  assert.deepEqual(cancelRes.body.cancelledIds, [futureSession.id]);

  const updated = (await app.listBookings()).filter((item) => item.title === 'Chuỗi họp định kỳ');
  assert.equal(updated.find((b) => b.id === pastSession.id).status, 'booked');
  assert.equal(updated.find((b) => b.id === startedSession.id).status, 'booked');
  assert.equal(updated.find((b) => b.id === futureSession.id).status, 'cancelled');
});
