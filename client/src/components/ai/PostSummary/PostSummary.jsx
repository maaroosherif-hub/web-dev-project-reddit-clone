import { useState } from 'react';
import { summarizePost } from '../../../api/api.js';
import { Button } from '../../ui/Button/Button.jsx';

export function PostSummary({ postId }) {
    const [summary, setSummary] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    async function handleSummarize() {
        if (isLoading || summary) return;

        setIsLoading(true);
        setError('');

        try {
            const data = await summarizePost(postId);

            setSummary(data.summary);

        } catch (error) {
            setError(error.message);

        } finally {
            setIsLoading(false);
        }
    }

    return (
        <section className="post-summary">

            {!summary && (
                <Button
                    variant="secondary"
                    onClick={handleSummarize}
                    loading={isLoading}
                    disabled={isLoading}
                >
                    Summarize post
                </Button>
            )}

            {error && <p role="alert">{error}</p>}

            {summary && (
                <div aria-live="polite">
                    <h3>AI Summary</h3>

                    <p style={{ whiteSpace: 'pre-line' }}>
                        {summary}
                    </p>
                </div>
            )}

        </section>
    );
}