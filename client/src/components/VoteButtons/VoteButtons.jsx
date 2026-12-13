import './VoteButtons.css';

export function VoteButtons({ score, userVote, onVote}) {
    return (
        <div className="vote-buttons">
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