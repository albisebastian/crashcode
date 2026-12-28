import { BookOpenText, BrainCircuit, Cpu, Database, Handshake, Network, Percent, Puzzle, Server, Sigma, Trophy } from 'lucide-react';

// One colour and icon per subject, used in rows, charts and category cards
const SUBJECTS = {
  aptitude: ['green', Percent], logical: ['indigo', Puzzle], verbal: ['fire', BookOpenText], technical: ['violet', Cpu], sql: ['sky', Database],
  dsa: ['amber', Network], ml: ['ink', BrainCircuit], maths: ['mint', Sigma], design: ['blue', Server], hr: ['fire', Handshake],
  'blu-logic': ['indigo', Puzzle], 'blu-maths': ['mint', Sigma],
};
export const subject = (key) => { const [name, Icon] = SUBJECTS[key] || ['amber', Trophy]; return { color: `var(--color-${name})`, Icon }; };
