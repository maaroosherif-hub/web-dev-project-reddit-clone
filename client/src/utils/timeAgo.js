// Shared helper (same as Baher's in comments/): use it for posts AND comments.
// Turns an ISO date into Reddit-style short text: "just now", "5m ago", "3h ago", "2d ago".
export function timeAgo(isoDate) {
  const seconds = Math.floor((Date.now() - new Date(isoDate)) / 1000);
  if (seconds < 60) return 'just now';

  const units = [
    ['y', 365 * 24 * 60 * 60],
    ['mo', 30 * 24 * 60 * 60],
    ['d', 24 * 60 * 60],
    ['h', 60 * 60],
    ['m', 60],
  ];
  for (const [label, size] of units) {
    if (seconds >= size) return `${Math.floor(seconds / size)}${label} ago`;
  }
  return 'just now';
}
