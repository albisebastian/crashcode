import { lazy, Suspense, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/ibm-plex-sans/300.css';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-mono/400.css';
import './styles.css';
import { useRoute } from './lib.js';
import { Logo, Wait } from './ui.jsx';
import Home from './Home.jsx';
import Round from './Round.jsx';
import { Results, Score, Sheet } from './Results.jsx';

const Coding = lazy(() => import('./Coding.jsx'));
const Private = lazy(() => import('./Private.jsx'));

const NAV = [['', 'Rounds'], ['code', 'Coding'], ['results', 'Results'], ['private', 'Private']];

function App() {
  const [page, id] = useRoute();
  useEffect(() => { scrollTo(0, 0); }, [page, id]);
  if (page === 'round') return <Round />;
  const view = page === 'code' ? <Coding id={id} /> : page === 'private' ? <Private /> : page === 'results' ? <Results /> : page === 'score' ? <Score id={id} /> : page === 'sheet' ? <Sheet id={id} /> : <Home />;
  const here = ['score', 'sheet'].includes(page) ? 'results' : page;
  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="page flex h-16 items-center justify-between gap-3">
          <Logo />
          <nav aria-label="Main" className="flex h-full gap-4 sm:gap-7">
            {NAV.map(([to, name]) => <a key={to} href={`#/${to}`} aria-current={here === to ? 'page' : undefined} className="flex items-center border-y-2 border-transparent font-normal text-soft transition-colors hover:text-ink aria-[current]:border-b-blue aria-[current]:text-ink">{name}</a>)}
          </nav>
        </div>
      </header>
      <main><Suspense fallback={<Wait />}>{view}</Suspense></main>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
