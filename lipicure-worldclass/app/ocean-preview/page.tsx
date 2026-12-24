import LivingOceanHero from '@/components/ocean-v2/LivingOceanHero';

export const metadata = { title: 'Ocean preview | LipiCure', robots: { index: false, follow: false } };

export default function OceanPreviewPage() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <LivingOceanHero />
    </main>
  );
}
