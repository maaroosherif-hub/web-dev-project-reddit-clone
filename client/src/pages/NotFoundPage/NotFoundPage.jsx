import { Link } from 'react-router';

// Shown for any URL that matches no other route (styled later in B13).
export function NotFoundPage() {
  return (
    <div>
      <h1>Page not found</h1>
      <Link to="/">Go home</Link>
    </div>
  );
}
