import { useState } from 'react';
import { Button } from '../../components/ui/Button/Button.jsx';
import { Input } from '../../components/ui/Input/Input.jsx';
import { TextArea } from '../../components/ui/Input/TextArea.jsx';
import { Avatar } from '../../components/ui/Avatar/Avatar.jsx';
import { Spinner } from '../../components/ui/Spinner/Spinner.jsx';

// Dev-only page at /dev/ui that shows every UI piece.
// (Inline style is fine here only: this page never ships to users.)
export function UiPreviewPage() {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  return (
    <div style={{ display: 'grid', gap: 24, padding: 16, maxWidth: 600 }}>
      <h1>UI pieces</h1>

      <section style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="danger">Danger</Button>
        <Button size="sm">Small</Button>
        <Button loading>Loading</Button>
        <Button disabled>Disabled</Button>
      </section>

      <Input
        label="Title"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        maxLength={300}
        error={title.length === 0 ? 'Title is required' : ''}
      />
      <TextArea label="Body" value={body} onChange={(event) => setBody(event.target.value)} />

      <section style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <Avatar name="omar" />
        <Avatar name="baher" size={48} />
        <Spinner />
      </section>
    </div>
  );
}
