import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

function localDateOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

test('1. Hủy lịch trong tương lai thì được', async () => {
  const resBook = await app.book({date: '2099-07-01', title: 'Họp tương lai'});
  assert.equal(resBook.status, 201);
  const target = (await app.listBookings()).find((b) => b.title === 'Họp tương lai');
  const resCancel = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(resCancel.status, 200);
  const saved = (await app.listBookings()).find((b) => b.id === target.id);
  assert.equal(saved.status, 'cancelled');
});

test('2. Hủy lịch đã bắt đầu hoặc đã qua thì bị từ chối (409), lịch vẫn Đã đặt', async () => {
  const yesterday = localDateOffset(-1);
  const resBook = await app.book({date: yesterday, title: 'Họp hôm qua'});
  assert.equal(resBook.status, 201);
  const target = (await app.listBookings()).find((b) => b.title === 'Họp hôm qua');
  const resCancel = await app.api(`/api/bookings/${target.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(resCancel.status, 409);
  const saved = (await app.listBookings()).find((b) => b.id === target.id);
  assert.equal(saved.status, 'booked');
});

test('3. Hủy các buổi còn lại chỉ hủy những buổi chưa bắt đầu', async () => {
  const startPast = localDateOffset(-10);
  const resBook = await app.book({
    date: startPast,
    title: 'Chuỗi họp định kỳ',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(resBook.status, 201);
  const series = (await app.listBookings())
    .filter((b) => b.title === 'Chuỗi họp định kỳ')
    .sort((a, b) => a.date.localeCompare(b.date));
  assert.equal(series.length, 3);

  // Buổi 0 (-10 ngày) và buổi 1 (-3 ngày) đã qua; buổi 2 (+4 ngày) chưa bắt đầu
  const resCancel = await app.api(`/api/bookings/${series[0].id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(resCancel.status, 200);

  const afterSeries = (await app.listBookings())
    .filter((b) => b.title === 'Chuỗi họp định kỳ')
    .sort((a, b) => a.date.localeCompare(b.date));
  assert.equal(afterSeries[0].status, 'booked');
  assert.equal(afterSeries[1].status, 'booked');
  assert.equal(afterSeries[2].status, 'cancelled');
});
