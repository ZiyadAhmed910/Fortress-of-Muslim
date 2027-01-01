// Who is asking, and what each page may do.

/** A stand-in for who is asking, kept in memory only. IPv6 hands out whole /64 blocks per household. */
export function whoIs(request: Request): string {
  const ip = request.headers.get('cf-connecting-ip') ?? 'local';
  return ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip;
}

/** Only our own pages may open rooms or sockets; another site's page cannot do it in a visitor's name. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  try {
    return origin !== null && new URL(origin).host === new URL(request.url).host;
  } catch { return false; }
}

// Rooms, the teacher's page and the big screen are private to a class, so search engines are asked to
// leave them alone. What they may list is the page that explains the quiz and the page to join from.
export const listed = (url: URL) => url.hostname === 'fortressofmuslim.org' && /^\/class(\/about)?$/.test(url.pathname);

export type Page = 'student' | 'teach' | 'try' | 'screen' | 'powerpoint' | 'about' | 'board' | 'sizes' | 'my' | 'reports';

// The student's and teacher's pages may be framed by our own try-it page and by nobody else.
export function policyFor(page: Page, host: string, nonce: string): string {
  const own = [`connect-src 'self' ws://${host} wss://${host}`, "img-src 'self' data:", "base-uri 'none'", "object-src 'none'"];
  if (page === 'student') return ["default-src 'none'", `script-src 'nonce-${nonce}'`, `style-src 'nonce-${nonce}'`, "form-action 'self'", "frame-ancestors 'self'", ...own].join('; ');
  if (page === 'teach') return ["default-src 'none'", "script-src 'self'", "style-src 'self'", "frame-src 'self'", "form-action 'self'", "frame-ancestors 'self'", ...own].join('; ');
  // Same as the teacher's page, but nothing is ever shown inside it.
  if (page === 'my' || page === 'reports') return ["default-src 'none'", "script-src 'self'", "style-src 'self'", "form-action 'none'", "frame-ancestors 'self'", ...own].join('; ');
  if (page === 'try' || page === 'sizes') return ["default-src 'none'", "script-src 'self'", "style-src 'self'", "frame-src 'self'", "frame-ancestors 'self'", ...own].join('; ');
  if (page === 'about') return ["default-src 'none'", "style-src 'self'", "form-action 'none'", "frame-ancestors 'self'", ...own].join('; ');
  // The big screen may be shown inside another page: that is how web page add-ins put it in a slide.
  // It can only watch, so being framed gives nothing away.
  if (page === 'screen' || page === 'board') return ["default-src 'none'", "script-src 'self'", "style-src 'self'", "form-action 'none'", ...own].join('; ');
  // Office's own library has to come from Microsoft, which moves its parts between addresses, so this
  // page is looser than the rest. It holds nothing but the big screen.
  return ["default-src 'self'", "script-src 'self' https://appsforoffice.microsoft.com https://*.office.net https://*.officeapps.live.com https://ajax.aspnetcdn.com",
    "style-src 'self' 'unsafe-inline'", `connect-src 'self' https: ws://${host} wss://${host}`, "frame-src https:", "img-src 'self' data: https:",
    "base-uri 'none'", "object-src 'none'"].join('; ');
}
