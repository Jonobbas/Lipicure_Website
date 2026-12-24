import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata = {
  title: 'Marine Bioprocess Intelligence | LipiCure',
  description: 'How LipiCure connects market need, process modelling, laboratory evidence and technology packaging in one development system.',
};

const stages = [
  ['Opportunity intelligence', 'Which problem is worth solving?', 'Market needs, patent landscapes and regulatory pathways define what is worth building.', 'Technology Development Specification'],
  ['Digital process model', 'How might the process work?', 'Mass balance, quality kinetics and process constraints become a testable simulation architecture.', 'Executable process hypothesis'],
  ['Design-space exploration', 'Which conditions deserve an experiment?', 'Design of Experiments and simulation narrow many combinations into experimentally meaningful windows.', 'Candidate operating envelope'],
  ['Experimental validation', 'What does the laboratory show?', 'Laboratory evidence calibrates the model and separates predictions from validated performance.', 'Evidence-backed design space'],
  ['Technology translation', 'Is it ready for a partner?', 'Scale-up logic, IP, economics and partner readiness converge into a licensable package.', 'Technology package'],
];

const roles = [
  ['Orchestrate', 'Connect public research infrastructure, specialist laboratories, scientists and industry capability around a defined translation problem.'],
  ['Integrate', 'Join market need, process modelling, experimental evidence, IP and scale-up logic into one governed development system.'],
  ['Translate', 'Prepare the evidence, specifications and controls required for pilot and licensing pathways.'],
];

export default function MarineBioprocessIntelligencePage() {
  return <main>
    <Header/>
    <section className="page-hero"><div className="section-shell">
      <div className="section-kicker">Marine Bioprocess Intelligence</div>
      <h1 className="section-title max-w-5xl">One system from market need to technology package</h1>
      <p className="section-copy">Marine Bioprocess Intelligence is the way LipiCure decides what to develop, what to test and when the evidence is strong enough to move on.</p>
    </div></section>

    <section className="section-pad bg-ocean-900"><div className="section-shell">
      <div className="section-kicker">Development sequence</div>
      <h2 className="section-title max-w-4xl">Five questions, answered in order</h2>
      <p className="section-copy">Each stage reduces a specific uncertainty and ends with a defined output. New evidence can send a project back to an earlier stage.</p>
      <ol className="mt-12 border-t border-cyan-300/20">{stages.map(([name, question, text, output], i) => <li key={name} className="grid gap-4 border-b border-cyan-300/20 py-8 lg:grid-cols-[60px_1fr_1.2fr_240px] lg:gap-8">
        <span className="text-xl text-cyanx">{i + 1}</span>
        <div><h3 className="text-2xl font-semibold">{question}</h3><p className="mt-2 text-sm text-cyanx">{name}</p></div>
        <p className="leading-7 text-slate-300">{text}</p>
        <div><div className="text-sm text-slate-400">Output</div><div className="mt-1 font-semibold">{output}</div></div>
      </li>)}</ol>
    </div></section>

    <section className="section-pad bg-[#03101b]"><div className="section-shell">
      <div className="section-kicker">LipiCure’s role</div>
      <h2 className="section-title max-w-4xl">Use what India has already built</h2>
      <div className="mt-12 grid gap-5 lg:grid-cols-3">{roles.map(([title, text]) => <article key={title} className="grid-card p-7"><h3 className="text-2xl font-semibold">{title}</h3><p className="mt-3 leading-7 text-slate-300">{text}</p></article>)}</div>
    </div></section>

    <section className="section-pad bg-gradient-to-br from-ocean-800 to-ocean-950"><div className="section-shell">
      <h2 className="section-title max-w-4xl">Current status</h2>
      <p className="section-copy">The platform is being developed progressively, starting with the Omega-3 demonstration project. Current simulation outputs remain hypotheses and decision-support evidence until calibrated and experimentally validated.</p>
      <div className="mt-8 flex flex-wrap gap-4"><Link href="/pearl-x" className="inline-flex items-center gap-2 rounded-xl bg-cyanx px-5 py-4 font-semibold text-ocean-950">See the PEARL-X workflow <ArrowRight size={18}/></Link><Link href="/technology" className="rounded-xl border border-white/20 px-5 py-4 font-semibold">See the technology</Link></div>
    </div></section>
    <Footer/>
  </main>;
}
