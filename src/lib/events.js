export function eventStartDate(event) {
  if (!event?.startsAt) return null;
  return event.startsAt.toDate ? event.startsAt.toDate() : new Date(event.startsAt);
}

export function eventEndDate(event) {
  const start = eventStartDate(event);
  if (!start) return null;
  return new Date(start.getTime() + (event.durationMinutes || 0) * 60_000);
}

export function isPast(event) {
  const end = eventEndDate(event);
  return !!end && end.getTime() < Date.now();
}

// Display status: an active event whose end has passed shows as "completed".
// Plan / cancelled / explicitly-completed pass through unchanged.
export function effectiveStatus(event) {
  if (event?.status === 'active' && isPast(event)) return 'completed';
  return event?.status || '';
}

export function formatStart(event) {
  const d = eventStartDate(event);
  return d ? d.toLocaleString() : '';
}

export function formatDuration(minutes) {
  if (!minutes) return '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}
