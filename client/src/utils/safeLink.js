// Helpers for links that strangers posted (link posts).

// Returns the link only if it is a normal web page (http:// or https://), otherwise null.
// The server already refuses anything else; this is a second lock, so even an old
// or broken post can never put  javascript:...  into an <a href> on our pages.
export function safeHttpUrl(text) {
  try {
    const url = new URL(text);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

// "https://www.example.com/a/b?c" → "example.com" (what the card shows, like Reddit).
export function linkDomain(text) {
  try {
    return new URL(text).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}
