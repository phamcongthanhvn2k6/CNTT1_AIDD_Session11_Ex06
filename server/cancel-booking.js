const PAST_BOOKING_ERROR = 'Không thể hủy lịch đã bắt đầu hoặc đã qua';

export function isUpcomingBooking(booking, now = new Date()) {
  return new Date(`${booking.date}T${booking.startTime}:00`) > now;
}

export function cancelBookingScope(db, existing, scope, now = new Date()) {
  if (scope === 'following' && existing.seriesId) {
    const candidates = db
      .prepare(
        "SELECT id, date, start_time AS startTime FROM bookings WHERE series_id = ? AND date >= ? AND status = 'booked' ORDER BY date ASC, id ASC",
      )
      .all(existing.seriesId, existing.date);
    const cancelledIds = candidates.filter((row) => isUpcomingBooking(row, now)).map((row) => row.id);
    if (candidates.length > 0 && cancelledIds.length === 0) {
      return {status: 409, body: {error: PAST_BOOKING_ERROR}};
    }
    if (cancelledIds.length > 0) {
      const placeholders = cancelledIds.map(() => '?').join(', ');
      db.prepare(`UPDATE bookings SET status = 'cancelled' WHERE id IN (${placeholders})`).run(...cancelledIds);
    }
    return {status: 200, body: {ok: true, id: existing.id, status: 'cancelled', cancelledIds}};
  }

  if (existing.status !== 'booked') {
    return {status: 200, body: {ok: true, id: existing.id, status: 'cancelled', cancelledIds: []}};
  }
  if (!isUpcomingBooking(existing, now)) {
    return {status: 409, body: {error: PAST_BOOKING_ERROR}};
  }
  db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(existing.id);
  return {status: 200, body: {ok: true, id: existing.id, status: 'cancelled', cancelledIds: [existing.id]}};
}
