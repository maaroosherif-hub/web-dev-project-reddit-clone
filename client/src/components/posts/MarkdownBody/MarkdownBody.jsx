import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { safeHttpUrl } from '../../../utils/safeLink.js';
import './MarkdownBody.css';

// Shows a post's text with Markdown: **bold**, *italic*, lists, > quotes, `code`,
// [links](https://...), tables and ~~strikethrough~~ (remark-gfm = "GitHub style" Markdown).
//
// Why this is safe (XSS):
// - The text is turned into React elements, never into an HTML string, and we do
//   NOT turn on raw HTML. So <script> or <img onerror=...> typed in a post is never run.
// - Every link goes through safeHttpUrl: only http(s). [click](javascript:...) loses its link.
// - Pictures are not loaded: ![x](https://tracker.com/a.png) would tell another site who
//   read the post (and could be huge). We show the picture's description instead.
// - Links open in a new tab with the same rel as link posts (see PostCard).
//
// isShort: in lists, only the first lines are shown (the CSS fades out the rest).
export function MarkdownBody({ text, isShort = false }) {
  return (
    <div className={isShort ? 'markdown-body markdown-body-short' : 'markdown-body'}>
      <Markdown
        remarkPlugins={[remarkGfm]}
        urlTransform={(url) => safeHttpUrl(url) ?? ''}
        components={{
          a: ({ href, children }) =>
            href ? (
              <a href={href} target="_blank" rel="noopener noreferrer nofollow ugc">
                {children}
              </a>
            ) : (
              <span>{children}</span>
            ),
          img: ({ alt }) => (
            <span className="markdown-body-image">[image: {alt || 'no description'}]</span>
          ),
        }}
      >
        {text}
      </Markdown>
    </div>
  );
}
