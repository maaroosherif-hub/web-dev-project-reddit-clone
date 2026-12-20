import './CommunityAbout.css';

// The box with the community's description and rules.
export function CommunityAbout({ community }) {
  const { name, description, rules, createdAt } = community;

  return (
    <section className="community-about">
      <h2 className="community-about-heading">About r/{name}</h2>
      <p className="community-about-text">{description || 'No description yet.'}</p>
      <p className="community-about-date">Created {new Date(createdAt).toLocaleDateString()}</p>

      <h2 className="community-about-heading">Rules</h2>
      {rules.length === 0 ? (
        <p className="community-about-text">No rules yet.</p>
      ) : (
        <ol className="community-about-rules">
          {rules.map((rule, index) => (
            <li key={index}>
              <strong>{rule.title}</strong>
              {rule.description && <p className="community-about-text">{rule.description}</p>}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
