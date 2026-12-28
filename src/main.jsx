import { lazy, Suspense, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { BookOpenText, ChartColumn, CodeXml, House, Lock } from 'lucide-react';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource/ibm-plex-mono/400.css';
import './styles.css';
import { load, useRoute } from './lib.js';
import { useSlider } from './motion.js';
import { Wait } from './ui.jsx';
import Home from './Home.jsx';
import Round from './Round.jsx';
import Study from './Study.jsx';
import Welcome from './Welcome.jsx';
import { Results, Score, Sheet } from './Results.jsx';

const Coding = lazy(() => import('./Coding.jsx'));
const Private = lazy(() => import('./Private.jsx'));

const NAV = [['', 'Home', House], ['study', 'Study', BookOpenText], ['code', 'Coding', CodeXml], ['results', 'Results', ChartColumn], ['private', 'Private', Lock]];

function Nav({ here }) {
  const ref = useRef(null);
  useSlider(ref, 'a[aria-current]', here);
  return (
    <nav aria-label="Main" className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 flex justify-center sm:bottom-9">
      <div ref={ref} className="nav bar-glass pointer-events-auto relative flex">
        <span className="slider" aria-hidden="true" />
        {NAV.map(([to, name, Icon]) => <a key={to} href={`#/${to}`} aria-current={here === to ? 'page' : undefined}><Icon size={21} strokeWidth={2} aria-hidden="true" />{name}</a>)}
      </div>
    </nav>
  );
}

function App() {
  const [page, id] = useRoute();
  useEffect(() => { scrollTo(0, 0); }, [page, id]);
  if (page === 'round') return <div className="shell"><Round /></div>;
  if (page === 'welcome') return <div className="shell"><Welcome /></div>;
  const view = page === 'study' ? <Study id={id} /> : page === 'code' ? <Coding id={id} /> : page === 'private' ? <Private /> : page === 'results' ? <Results /> : page === 'score' ? <Score key={id} id={id} /> : page === 'sheet' ? <Sheet key={id} id={id} /> : <Home />;
  return (
    <>
      <main className="shell"><Suspense fallback={<Wait />}>{view}</Suspense></main>
      <Nav here={['score', 'sheet'].includes(page) ? 'results' : page} />
    </>
  );
}

// First visit: show the welcome screen
if (!load('hello') && !location.hash.replace(/^#\/?/, '')) location.replace('#/welcome');
createRoot(document.getElementById('root')).render(<App />);
