import { BookOpenText, BrainCircuit, Cpu, Database, FileText, Handshake, Lightbulb, Monitor, Network, Percent, Puzzle, ScanSearch, Server, Shapes, Sigma, Terminal, Trophy } from 'lucide-react';

// One colour and icon per subject, used in rows, charts and category cards
const SUBJECTS = {
  aptitude: ['green', Percent], logical: ['indigo', Puzzle], verbal: ['fire', BookOpenText], technical: ['violet', Cpu], sql: ['sky', Database],
  dsa: ['amber', Network], ml: ['ink', BrainCircuit], maths: ['mint', Sigma], design: ['blue', Server], hr: ['fire', Handshake],
  'bank-quant': ['green', Percent], 'bank-logical': ['indigo', Puzzle], 'bank-analytical': ['blue', Shapes], 'bank-critical': ['fire', Lightbulb], 'bank-computer': ['sky', Monitor], 'bank-programming': ['violet', Terminal], 'bank-detail': ['mint', ScanSearch],
  study: ['fire', BookOpenText], paper: ['ink', FileText], guide: ['ink', FileText],
  'blu-logic': ['indigo', Puzzle], 'blu-maths': ['mint', Sigma],
};
export const subject = (key) => { const [name, Icon] = SUBJECTS[key] || SUBJECTS[String(key).split('-')[0]] || ['amber', Trophy]; return { color: `var(--color-${name})`, Icon }; };
