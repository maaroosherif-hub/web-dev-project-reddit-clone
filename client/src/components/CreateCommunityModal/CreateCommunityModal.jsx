import { useState } from 'react';
import { createCommunity } from '../../api/api.js';
import { validateCommunityName } from '../../utils/validateCommunityName.js';
import { Button } from '../ui/Button/Button.jsx';
import { Input } from '../ui/Input/Input.jsx';
import { TextArea } from '../ui/Input/TextArea.jsx';
import { Modal } from '../ui/Modal/Modal.jsx';
import './CreateCommunityModal.css';

// The "Create a community" form.
// onCreated(community): called with the new community from the server.
export function CreateCommunityModal({ onClose, onCreated }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [nameError, setNameError] = useState('');
  const [serverError, setServerError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');

    const problem = validateCommunityName(name.trim());
    setNameError(problem);
    if (problem) return;

    setIsSaving(true);
    try {
      onCreated(await createCommunity(name.trim(), description.trim()));
    } catch (err) {
      setServerError(err.message); // e.g. "That community name is taken"
      setIsSaving(false);
    }
  }

  return (
    <Modal isOpen onClose={onClose} title="Create a community">
      <form className="create-community-modal" onSubmit={handleSubmit}>
        <Input
          label="Name (can't be changed later)"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setNameError('');
          }}
          maxLength={21}
          error={nameError}
          placeholder="webdev"
          autoFocus
        />
        <TextArea
          label="Description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={500}
          rows={4}
        />

        {serverError && (
          <p className="create-community-modal-error" role="alert">
            {serverError}
          </p>
        )}

        <div className="create-community-modal-actions">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isSaving} disabled={!name.trim()}>
            Create
          </Button>
        </div>
      </form>
    </Modal>
  );
}
