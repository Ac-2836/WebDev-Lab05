import { useCopilotTools } from '../agent/useCopilotTools.js';
import { useEffect, useState } from 'react';
import { useAppDispatch, useAppState } from '../context/AppProvider.jsx';
import { useWebMcpTools } from '../hooks/useWebMcpTools.js';
import { completeRedirectSignIn } from '../lib/sign-in.js';
import { ChatWorkspace } from './ChatWorkspace.jsx';
import { EvidenceGrid } from './EvidenceGrid.jsx';
import { ReelsFeed } from './ReelsFeed.jsx';
import { ThemeToggle } from './ThemeToggle.jsx';
import styles from './AppShell.module.css';

const TABS = [
  { id: 'evidence', label: 'Evidence', Panel: EvidenceGrid },
  { id: 'reels', label: 'Reels', Panel: ReelsFeed },
  { id: 'chat', label: 'Chat', Panel: ChatWorkspace },
];

export function AppShell() {
  const { theme, activeTab } = useAppState();
  const dispatch = useAppDispatch();
  useWebMcpTools();
  useCopilotTools();
  const [signInError, setSignInError] = useState('');

  // Finishes a redirect sign-in (popup fallback) from any tab.
  useEffect(() => {
    completeRedirectSignIn().catch((err) => setSignInError(err.message));
  }, []);
  const { Panel } = TABS.find((t) => t.id === activeTab) ?? TABS[0];

  return (
    <>
      <header className={styles.header}>
        <h1 className={styles.title}>#JusticeForHimassTanVuu</h1>
        <nav aria-label='Main'>
          <ul className={styles.tabs}>
            {TABS.map((tab) => (
              <li key={tab.id}>
                <button
                  type='button'
                  aria-current={tab.id === activeTab ? 'page' : undefined}
                  onClick={() => dispatch({ type: 'SET_TAB', tab: tab.id })}
                >
                  {tab.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <ThemeToggle theme={theme} />
      </header>
      <main>
        {signInError && (
          <p role='alert' className={styles.alert}>
            Sign-in failed: {signInError}
          </p>
        )}
        <Panel />
      </main>
    </>
  );
}
