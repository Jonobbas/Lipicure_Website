import Link from "next/link";

export const metadata = { title: "Page not found | LipiCure" };

export default function NotFound() {
  return <main className="lost"><div className="shell"><p className="eyebrow">Page not found</p><h1>This page isn’t on the map.</h1><p>The address may have changed or been typed incorrectly. These links will take you back.</p><div className="lost-links"><Link className="button-primary" href="/">Go to the homepage <span>→</span></Link><Link className="button-secondary" href="/technology">See the technology</Link></div></div></main>;
}
