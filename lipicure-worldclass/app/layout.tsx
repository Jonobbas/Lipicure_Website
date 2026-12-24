import "@fontsource-variable/instrument-sans";
import "./globals.css";
import "./living.css";
import "./internal.css";

// Shared metadata and shell for the immersive LipiCure test version.
import type { Metadata, Viewport } from "next";
import MotionToggle from "@/components/ocean-v3/MotionToggle";
import { motionBoot } from "@/lib/ocean/motion";

export const metadata: Metadata = {
  title: "LipiCure | Engineering the Blue Bioeconomy",
  description: "India's marine bioprocess intelligence platform—translating marine biotechnology opportunities into licensable technologies.",
  metadataBase: new URL("https://lipicure.com"),
  openGraph: {
    title: "LipiCure | Engineering the Blue Bioeconomy",
    description: "Marine biotech translation from India: turning ocean science into licensable technologies.",
    type: "website",
    images: [{ url: "/images/lipicure-hero-v3.webp", width: 1672, height: 941, alt: "Illustration of an underwater marine biotechnology laboratory" }],
  },
};

export const viewport: Viewport = { themeColor: "#020b13" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: motionBoot }}/></head><body>{children}<MotionToggle/></body></html>;
}
