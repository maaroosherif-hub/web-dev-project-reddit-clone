import { useState } from 'react';
import { getDevUserId, setDevUserId } from '../../api/api.js';
import './DevUserBar.css';

// DEV ONLY until Team 2's login exists: choose which test user you are.
// The id is saved in the browser and sent as the x-user-id header by api.js.
export function DevUserBar() {
  const [id, setId] = useState(getDevUserId());

  function handleSave(event) {
    event.preventDefault();
    setDevUserId(id.trim());
    window.location.reload(); // reload so every page loads as the new user
  }

  return (
    <form className="dev-user-bar" onSubmit={handleSave}>
      <label htmlFor="dev-user-id">Dev user id</label>
      <input
        id="dev-user-id"
        value={id}
        onChange={(event) => setId(event.target.value)}
        placeholder="empty = DEV_USER_ID from server/.env"
      />
      <button type="submit">Use</button>
    </form>
  );
}
