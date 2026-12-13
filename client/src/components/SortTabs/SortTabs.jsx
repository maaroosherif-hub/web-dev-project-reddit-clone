import './SortTabs.css';

// The New / Top tabs above the feed.
export function SortTabs({ sort, onChange }) {
  return (
    <div className="sort-tabs">
      <button
        type="button"
        className={`sort-tabs-tab ${sort === 'new' ? 'sort-tabs-active' : ''}`}
        onClick={() => onChange('new')}
      >
        New
      </button>
      <button
        type="button"
        className={`sort-tabs-tab ${sort === 'top' ? 'sort-tabs-active' : ''}`}
        onClick={() => onChange('top')}
      >
        Top
      </button>
    </div>
  );
}