import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const meeting = 'https://calendly.com/mehrzadsamadi/30min';
const week = 7 * 24 * 60 * 60 * 1000;

async function calendly(path, params = {}) {
  const url = new URL(path, 'https://api.calendly.com/');
  url.search = new URLSearchParams(params);
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${process.env.CALENDLY_TOKEN}` },
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Calendly ${path} returned HTTP ${response.status}`);
  return response.json();
}

export async function getAvailability(request = calendly, now = Date.now()) {
  const { resource } = await request('users/me');
  const types = await request('event_types', { user: resource.uri, active: true, count: 100 });
  const event = types.collection.find(type => type.scheduling_url === meeting && type.duration === 30);
  if (!event) throw new Error('Could not find the active 30-minute event for mehrzad.ai');

  // The event accepts bookings 14 days ahead. Query the earlier week first.
  const checkedAt = new Date(now).toISOString();
  const start = now + 60000;
  for (const from of [start, start + week]) {
    const { collection } = await request('event_type_available_times', {
      event_type: event.uri,
      start_time: new Date(from).toISOString(),
      end_time: new Date(from + week).toISOString(),
    });
    const times = collection.filter(slot => slot.status === 'available' && slot.invitees_remaining > 0)
      .map(slot => Date.parse(slot.start_time))
      .filter(time => time >= from && time <= from + week);
    if (times.length) return { checkedAt, next: new Date(Math.min(...times)).toISOString() };
  }
  return { checkedAt, next: null };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await getAvailability();
  let previous;
  try {
    previous = JSON.parse(readFileSync('next.json', 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  // Publish changes immediately. Refresh the timestamp periodically even if unchanged.
  if (result.next !== previous?.next || Date.now() - Date.parse(previous.checkedAt) >= 30 * 60000) {
    writeFileSync('next.json', JSON.stringify(result) + '\n');
  }
}
