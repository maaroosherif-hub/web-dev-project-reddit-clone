import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { getCommunity } from '../../api/api.js';
import { AppearanceEditor } from '../../components/ModTools/AppearanceEditor.jsx';
import { BansPanel } from '../../components/ModTools/BansPanel.jsx';
import { MembersPanel } from '../../components/ModTools/MembersPanel.jsx';
import { RulesEditor } from '../../components/ModTools/RulesEditor.jsx';
import { PageLayout } from '../../components/PageLayout/PageLayout.jsx';
import { Button } from '../../components/ui/Button/Button.jsx';
import { Spinner } from '../../components/ui/Spinner/Spinner.jsx';
import './ModToolsPage.css';

const TABS = ['Rules', 'Appearance', 'Members', 'Banned'];

// /r/:name/mod, for the community's moderator.
// The check here only hides the page. The server checks every request again.
export function ModToolsPage() {
  const { name } = useParams();
  const [community, setCommunity] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('Rules');

  useEffect(() => {
    let ignore = false;

    async function load() {
      setCommunity(null);
      setError('');
      try {
        const data = await getCommunity(name);
        if (!ignore) setCommunity(data);
      } catch (err) {
        if (!ignore) setError(err.message);
      }
    }

    load();
    return () => {
      ignore = true;
    };
  }, [name]);

  if (!community && !error) {
    return (
      <PageLayout>
        <Spinner />
      </PageLayout>
    );
  }

  if (error || !community.isModerator) {
    return (
      <PageLayout>
        <h1>Mod tools</h1>
        <p role="alert">{error || 'Only moderators can see this page.'}</p>
        <Link to={`/r/${name}`}>Back to r/{name}</Link>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <Link to={`/r/${community.name}`}>Back to r/{community.name}</Link>
      <h1 className="mod-tools-page-title">Mod tools</h1>

      <div className="mod-tools-page-tabs">
        {TABS.map((label) => (
          <Button
            key={label}
            size="sm"
            variant={tab === label ? 'secondary' : 'ghost'}
            onClick={() => setTab(label)}
            aria-pressed={tab === label}
          >
            {label}
          </Button>
        ))}
      </div>

      {tab === 'Rules' && <RulesEditor community={community} onSaved={setCommunity} />}
      {tab === 'Appearance' && <AppearanceEditor community={community} onSaved={setCommunity} />}
      {tab === 'Members' && <MembersPanel communityName={community.name} />}
      {tab === 'Banned' && <BansPanel communityName={community.name} />}
    </PageLayout>
  );
}
