import { useState } from 'react';
import { TextArea } from '../../ui/Input/TextArea.jsx';
import { MarkdownBody } from '../MarkdownBody/MarkdownBody.jsx';
import './MarkdownEditor.css';

// A TextArea with "Write" and "Preview" tabs, used when creating and editing posts.
// Preview shows the text exactly as the post will look (same MarkdownBody as PostCard).
// All other props (label, value, onChange, maxLength, rows...) go straight to the TextArea.
export function MarkdownEditor({ value, ...textAreaProps }) {
  const [isPreview, setIsPreview] = useState(false);

  return (
    <div className="markdown-editor">
      <div className="markdown-editor-tabs" role="group" aria-label="Write or preview">
        <button
          type="button"
          className={
            isPreview ? 'markdown-editor-tab' : 'markdown-editor-tab markdown-editor-tab-active'
          }
          aria-pressed={!isPreview}
          onClick={() => setIsPreview(false)}
        >
          Write
        </button>
        <button
          type="button"
          className={
            isPreview ? 'markdown-editor-tab markdown-editor-tab-active' : 'markdown-editor-tab'
          }
          aria-pressed={isPreview}
          onClick={() => setIsPreview(true)}
        >
          Preview
        </button>
      </div>

      {isPreview ? (
        <div className="markdown-editor-preview">
          {value.trim() ? (
            <MarkdownBody text={value} />
          ) : (
            <p className="markdown-editor-empty">Nothing to preview</p>
          )}
        </div>
      ) : (
        <TextArea value={value} {...textAreaProps} />
      )}

      {!isPreview && (
        <p className="markdown-editor-hint">
          Markdown works: **bold**, *italic*, - lists, &gt; quotes, `code`, [link](https://...)
        </p>
      )}
    </div>
  );
}
