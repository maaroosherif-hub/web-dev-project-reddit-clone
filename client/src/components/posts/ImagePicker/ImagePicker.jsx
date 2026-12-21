import { useEffect, useMemo } from 'react';
import { Button } from '../../ui/Button/Button.jsx';
import './ImagePicker.css';

// Same rules as the server (server/src/middleware/uploadImage.js).
// Checking here too gives a quick message; the server still checks for real.
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_MB = 10;

// Pick one image and see it before posting. Nothing is uploaded here:
// the file only leaves the computer when the form is posted.
//   file           the picked File, or null
//   onChange(file) a new file was picked (or null = removed)
//   onError(msg)   the picked file isn't allowed
export function ImagePicker({ file, onChange, onError }) {
  // A temporary address (blob:...) for the file that is still on this computer,
  // so an <img> can show it. useMemo: make it once per file, not on every redraw.
  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);

  // Free that address when the file changes or the page closes (cleanup function).
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handlePick(event) {
    const picked = event.target.files[0];
    event.target.value = ''; // so picking the same file again still counts as a change
    if (!picked) return;

    if (!ALLOWED_TYPES.includes(picked.type)) {
      onError('Only JPG, PNG, GIF or WebP images');
      return;
    }
    if (picked.size > MAX_MB * 1024 * 1024) {
      onError(`Image must be at most ${MAX_MB} MB`);
      return;
    }
    onError('');
    onChange(picked);
  }

  if (file) {
    return (
      <div className="image-picker-preview">
        <img src={previewUrl} alt="Preview of the chosen image" />
        <div className="image-picker-preview-bar">
          <span className="image-picker-name">{file.name}</span>
          <Button variant="secondary" size="sm" onClick={() => onChange(null)}>
            Remove
          </Button>
        </div>
      </div>
    );
  }

  // The real file input is hidden; the whole box is its <label>, so clicking it opens the picker.
  return (
    <label className="image-picker-drop">
      <input
        type="file"
        className="image-picker-input"
        accept={ALLOWED_TYPES.join(',')}
        onChange={handlePick}
      />
      <span className="image-picker-title">Choose an image</span>
      <span className="image-picker-hint">JPG, PNG, GIF or WebP, up to {MAX_MB} MB</span>
    </label>
  );
}
