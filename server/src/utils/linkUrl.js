import { httpError } from './httpError.js';

// The longest link we accept (browsers handle about 2000 characters well).
export const MAX_URL_LENGTH = 2000;

// Checks a link someone wants to post, and returns it in a clean, standard form.
// Throws a 400 error if it isn't a safe web address.
//
// Why so strict? The link ends up in <a href="..."> on everyone's screen.
// A "link" like  javascript:alert(document.cookie)  would RUN CODE in our site
// when clicked (XSS), and could steal the login token. React does NOT block that
// kind of href, so we only ever accept normal web pages: http:// and https://.
export function cleanLinkUrl(input) {
  const text = String(input ?? '').trim();
  if (!text) throw httpError(400, 'Paste a link');
  if (text.length > MAX_URL_LENGTH) {
    throw httpError(400, `Link must be at most ${MAX_URL_LENGTH} characters`);
  }

  // new URL() understands the address the same way a browser does.
  // Anything it can't read isn't a web address.
  let url;
  try {
    url = new URL(text);
  } catch {
    throw httpError(400, 'That is not a valid link (it should start with https://)');
  }

  // An allow-list: only these two. Everything else (javascript:, data:, file:...) is refused.
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw httpError(400, 'Only http:// and https:// links are allowed');
  }

  // http://user:password@site.com hides a password in the link, and is a common
  // trick to make a link look like a different site ("google.com@evil.com").
  if (url.username || url.password) {
    throw httpError(400, 'Links with a username or password are not allowed');
  }

  // A real site has a name with a dot (example.com) or is an IP address.
  if (!url.hostname.includes('.') && !url.hostname.includes(':')) {
    throw httpError(400, 'That is not a valid link');
  }

  return url.href; // the standard form, e.g. "HTTPS://Example.com" → "https://example.com/"
}
