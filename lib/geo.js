// Approximate location from Vercel's IP geolocation headers, e.g. "Cebu City, PH".
// The IP address itself is never stored. Locally these headers don't exist.
export function locationFrom(req) {
  const h = req.headers;
  const dec = (v) => { try { return v ? decodeURIComponent(v) : ''; } catch { return v || ''; } };
  const city = dec(h.get('x-vercel-ip-city'));
  const country = dec(h.get('x-vercel-ip-country'));
  return [city, country].filter(Boolean).join(', ') || 'Unknown';
}
