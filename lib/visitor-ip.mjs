/*
  The address to rate-limit a visitor by.

  Only a header the host itself writes can be trusted. The first entry of
  x-forwarded-for is whatever the caller sent, so limiting by it lets anyone
  reset their own limit with a made-up value. Cloudflare sets cf-connecting-ip
  and Vercel sets x-real-ip; each overwrites what the client sent, but
  neither knows the other's header, so the platform decides which one is read.
*/
export function visitorIp(headers, onVercel = Boolean(process.env.VERCEL)) {
  return headers.get(onVercel ? 'x-real-ip' : 'cf-connecting-ip')?.trim() || 'unknown';
}
