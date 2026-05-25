const pad = (n) => String(n).padStart(2, '0');
const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function nextNDays(n, startOffset = 1) {
  const out = [];
  const today = new Date();
  for (let i = startOffset; i < startOffset + n; i++) {
    const ci = new Date(today);
    ci.setDate(today.getDate() + i);
    const co = new Date(ci);
    co.setDate(ci.getDate() + 1);
    out.push({ check_in: fmt(ci), check_out: fmt(co) });
  }
  return out;
}

export function withDates(bookingUrl, checkIn, checkOut) {
  const u = new URL(bookingUrl);
  u.searchParams.set('checkin', checkIn);
  u.searchParams.set('checkout', checkOut);
  u.searchParams.set('group_adults', u.searchParams.get('group_adults') || '2');
  u.searchParams.set('no_rooms', u.searchParams.get('no_rooms') || '1');
  return u.toString();
}
