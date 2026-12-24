import Link from 'next/link';
import { ArrowRight, Beaker, Droplets, Recycle, ShieldCheck, Snowflake, Wind } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata = {
  title: 'Technology | LipiCure',
  description: 'The low-temperature marine bioprocess pathway LipiCure is developing, the product families it targets and its current evidence status.',
};

const principles = [
  { icon: Snowflake, title: 'Low-temperature preservation', text: 'The process is designed around heat-sensitive marine bioactives such as EPA and DHA.' },
  { icon: Wind, title: 'Oxidation-aware decisions', text: 'Oxidation control is considered at each step, because lipid quality can be lost before purification begins.' },
  { icon: Droplets, title: 'Reduced harmful residues', text: 'The design aims to reduce dependence on chemical-intensive separation.' },
  { icon: Recycle, title: 'Circular fraction recovery', text: 'Every stream is treated as a potential product, so side fractions are planned for from the start.' },
];

const families = [
  ['Omega-3 lipids', 'EPA and DHA pathways for nutraceutical and pharmaceutical applications.'],
  ['Marine proteins', 'Hydrolysates and high-purity concentrates from pelagic biomass.'],
  ['Marine collagen', 'Type I and II collagen for health, biomaterials and cosmetics.'],
  ['Bioactive peptides', 'Functional fractions with potential therapeutic value.'],
  ['Chitin & chitosan', 'Marine polysaccharides for purification, pharma and agriculture.'],
  ['Marine minerals', 'Calcium, phosphorus and trace bioelements recovered by design.'],
  ['Marine pigments', 'Astaxanthin, carotenoids and specialty colourants.'],
  ['Specialty actives', 'Enzymes, antimicrobials and future marine-derived compounds.'],
];

const status = [
  ['Project state', 'In development'],
  ['Current layer', 'Moving from model to evidence'],
  ['Simulation outputs', 'Hypotheses until calibrated and experimentally validated'],
  ['Intended output', 'An evidence-backed technology package for licensing'],
];

export default function TechnologyPage() {
  return <main>
    <Header/>
    <section className="page-hero"><div className="section-shell">
      <div className="section-kicker">Technology</div>
      <h1 className="section-title max-w-5xl">Protect the molecule. Upgrade the value.</h1>
      <p className="section-copy">LipiCure is developing a low-temperature marine bioprocess pathway for South Indian pelagic biomass. The aim is to protect lipid quality, improve purification and recover value from every fraction.</p>
    </div></section>

    <section className="section-pad bg-ocean-900"><div className="section-shell">
      <div className="section-kicker">Design principles</div>
      <h2 className="section-title max-w-4xl">What the process is designed to do</h2>
      <p className="section-copy">These are development targets. They describe the intended design, not measured performance.</p>
      <div className="mt-12 grid gap-5 md:grid-cols-2">{principles.map(({ icon: Icon, title, text }) => <article key={title} className="grid-card p-7"><Icon className="text-cyanx" size={28}/><h3 className="mt-6 text-2xl font-semibold">{title}</h3><p className="mt-3 leading-7 text-slate-300">{text}</p></article>)}</div>
    </div></section>

    <section className="section-pad bg-[#03101b]"><div className="section-shell">
      <div className="section-kicker">Lead project</div>
      <h2 className="section-title max-w-4xl">Omega-3 demonstration project</h2>
      <p className="section-copy">The lead project explores the low-temperature approach on omega-3 lipids first. The work needs process modelling, lipid science, analytics, scale-up and regulatory expertise.</p>
      <dl className="mt-12 grid border-t border-cyan-300/20">{status.map(([k, v]) => <div key={k} className="grid gap-1 border-b border-cyan-300/20 py-5 md:grid-cols-[260px_1fr] md:gap-8"><dt className="text-sm text-slate-400">{k}</dt><dd className="text-lg text-white">{v}</dd></div>)}</dl>
    </div></section>

    <section className="section-pad bg-ocean-900"><div className="section-shell">
      <div className="section-kicker">Marine biorefinery</div>
      <h2 className="section-title max-w-4xl">One biomass, eight potential product families</h2>
      <p className="section-copy">These are development fields that a whole-biomass process could serve. They are not approved or available LipiCure products.</p>
      <div className="mt-12 grid gap-x-12 md:grid-cols-2">{families.map(([title, text]) => <div key={title} className="border-t border-cyan-300/20 py-6"><h3 className="text-xl font-semibold">{title}</h3><p className="mt-2 leading-7 text-slate-300">{text}</p></div>)}</div>
    </div></section>

    <section className="section-pad bg-[#03101b]"><div className="section-shell grid gap-5 lg:grid-cols-2">
      <article className="grid-card p-8"><Beaker className="text-cyanx" size={28}/><h2 className="mt-6 text-2xl font-semibold">How the process is developed</h2><p className="mt-3 leading-7 text-slate-300">PEARL-X narrows the options digitally. Laboratory experiments then test the most informative conditions.</p><Link href="/pearl-x" className="mt-6 inline-flex items-center gap-2 text-cyanx">Explore PEARL-X <ArrowRight size={17}/></Link></article>
      <article className="grid-card p-8"><ShieldCheck className="text-cyanx" size={28}/><h2 className="mt-6 text-2xl font-semibold">How claims are governed</h2><p className="mt-3 leading-7 text-slate-300">Predictions stay separate from validated evidence in everything LipiCure publishes.</p><Link href="/legal/scientific-disclaimer" className="mt-6 inline-flex items-center gap-2 text-cyanx">Read the scientific disclaimer <ArrowRight size={17}/></Link></article>
    </div></section>
    <Footer/>
  </main>;
}
