import './VoteButtons.css';

// direction: 'column' (▲ score ▼ stacked) or 'row' (side by side, in a post's bottom bar)
export function VoteButtons({ score, userVote, onVote, direction = 'column' }) {
    return (
        <div className={direction === 'row' ? 'vote-buttons vote-buttons-row' : 'vote-buttons'}>
            <button 
                type="button"
                className={`vote-buttons-arrow ${userVote ===1 ? `vote-buttons-up` : ""}`}
                aria-label="Upvote"
                onClick={() => onVote(1)}>
                ▲ 
            </button>
            <span>{score}</span>
            <button
                type="button"
                className={`vote-buttons-arrow ${userVote ===-1 ? `vote-buttons-down` : ""}`}
                aria-label="Downvote"
                onClick={() => onVote(-1)}>
                   ▼ 
                </button>
        </div>
    );
}