import { useState } from 'react';
import { updateCommunity } from '../../api/api.js';
import { Avatar } from '../ui/Avatar/Avatar.jsx';
import { Button } from '../ui/Button/Button.jsx';
import { Input } from '../ui/Input/Input.jsx';
import './ModTools.css';

// Links for the community's icon and banner. Leave a field empty to remove the picture.
// onSaved(community): the updated community from the server.
export function AppearanceEditor({ community, onSaved }) {
  const [iconUrl, setIconUrl] = useState(community.iconUrl);
  const [bannerUrl, setBannerUrl] = useState(community.bannerUrl);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  async function handleSave(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setIsSaving(true);
    try {
      const updated = await updateCommunity(community.name, { iconUrl: iconUrl.trim(), bannerUrl: bannerUrl.trim() });
      setIconUrl(updated.iconUrl);
      setBannerUrl(updated.bannerUrl);
      onSaved(updated);
      setMessage('Pictures saved');
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="mod-tools-form" onSubmit={handleSave}>
      <p className="mod-tools-note">Paste a link to a picture (starting with https://). Leave it empty for none.</p>

      <div className="mod-tools-preview">
        <div className="mod-tools-preview-banner">{bannerUrl.trim() && <img src={bannerUrl.trim()} alt="" />}</div>
        <Avatar src={iconUrl.trim()} name={community.name} size={48} />
      </div>

      <Input
        label="Icon link"
        type="url"
        value={iconUrl}
        onChange={(event) => {
          setIconUrl(event.target.value);
          setMessage('');
        }}
        maxLength={500}
        disabled={isSaving}
      />
      <Input
        label="Banner link"
        type="url"
        value={bannerUrl}
        onChange={(event) => {
          setBannerUrl(event.target.value);
          setMessage('');
        }}
        maxLength={500}
        disabled={isSaving}
      />

      {error && (
        <p className="mod-tools-error" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="mod-tools-note" role="status">
          {message}
        </p>
      )}

      <div className="mod-tools-actions">
        <Button type="submit" loading={isSaving}>
          Save pictures
        </Button>
      </div>
    </form>
  );
}
