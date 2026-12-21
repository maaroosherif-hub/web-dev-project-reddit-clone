import { useState } from 'react';
import { updateCommunity } from '../../api/api.js';
import { Button } from '../ui/Button/Button.jsx';
import { Input } from '../ui/Input/Input.jsx';
import { TextArea } from '../ui/Input/TextArea.jsx';
import './ModTools.css';

const MAX_RULES = 15; // same limit as the Community model

// Add, edit and remove rules. Nothing is sent until Save is pressed,
// then the whole list replaces the old one.
// onSaved(community): the updated community from the server.
export function RulesEditor({ community, onSaved }) {
  const [rules, setRules] = useState(community.rules);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  function changeRules(newRules) {
    setRules(newRules);
    setMessage(''); // "saved" is not true any more
  }

  function editRule(index, field, value) {
    changeRules(rules.map((rule, i) => (i === index ? { ...rule, [field]: value } : rule)));
  }

  async function handleSave(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setIsSaving(true);
    try {
      const updated = await updateCommunity(community.name, { rules });
      setRules(updated.rules);
      onSaved(updated);
      setMessage('Rules saved');
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="mod-tools-form" onSubmit={handleSave}>
      {rules.length === 0 && <p className="mod-tools-note">No rules yet.</p>}

      {/* fieldset disabled: no typing while saving, the answer would overwrite it */}
      {rules.map((rule, index) => (
        <fieldset key={index} className="mod-tools-rule" disabled={isSaving}>
          <legend>Rule {index + 1}</legend>
          <Input
            label="Title"
            value={rule.title}
            onChange={(event) => editRule(index, 'title', event.target.value)}
            maxLength={100}
            required
          />
          <TextArea
            label="Description (optional)"
            value={rule.description}
            onChange={(event) => editRule(index, 'description', event.target.value)}
            maxLength={500}
            rows={2}
          />
          <Button variant="ghost" size="sm" onClick={() => changeRules(rules.filter((_, i) => i !== index))}>
            Remove rule
          </Button>
        </fieldset>
      ))}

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
        <Button
          variant="secondary"
          onClick={() => changeRules([...rules, { title: '', description: '' }])}
          disabled={isSaving || rules.length >= MAX_RULES}
        >
          Add rule
        </Button>
        <Button type="submit" loading={isSaving}>
          Save rules
        </Button>
      </div>
    </form>
  );
}
