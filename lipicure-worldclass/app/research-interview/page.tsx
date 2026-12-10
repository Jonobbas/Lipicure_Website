import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import InterviewApp from '@/components/validation-lab/InterviewApp';
import styles from '@/components/validation-lab/validation-lab.module.css';
import { resolveReleaseMode } from '@/lib/validation-lab/config.ts';

// Not indexed during the synthetic and connected-test releases. Add to the sitemap only after
// genuine public release is approved by the founder.
export const metadata: Metadata = {
  title: 'Research Interview | LipiCure Venture Validation Lab',
  description: 'LipiCure Venture Validation Lab — Research Interview on marine bioprocessing and omega-3 value chains.',
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function ResearchInterviewPage() {
  const mode = resolveReleaseMode(process.env.NEXT_PUBLIC_VALIDATION_LAB_MODE, process.env.NEXT_PUBLIC_VALIDATION_LAB_GENUINE_APPROVED);
  const privacyEmail = process.env.NEXT_PUBLIC_VALIDATION_LAB_PRIVACY_EMAIL || 'founder@lipicure.com';
  const retentionDate = process.env.NEXT_PUBLIC_VALIDATION_LAB_RETENTION_DATE || '[retention date pending founder approval]';
  return (
    <main>
      <Header />
      <div className={styles.page}>
        <div className={styles.shell}>
          <p className={styles.eyebrow}>Research · Market validation</p>
          <h1 className={styles.title}>LipiCure Venture Validation Lab</h1>
          <p className={styles.subtitle}>Research Interview — Marine Bioprocessing and Omega-3 Value Chains</p>
          <p className={styles.intro}>
            We want to understand how marine-oil and omega-3 ingredients are really sourced, processed, tested, bought and approved —
            and where problems arise. This is a research conversation, not a sales pitch: we ask about your experience before we
            discuss any solution.
          </p>
          <ul className={styles.points}>
            <li>About 10–12 minutes. Skip any question, go back, and review everything before you finish.</li>
            <li>Anonymous by default. Professional details are optional and kept separately.</li>
            <li>Please do not share patient data, personal details about others, or employer-confidential information.</li>
          </ul>
          <InterviewApp mode={mode} privacyEmail={privacyEmail} retentionDate={retentionDate} />
          <p className={styles.disclaimer}>
            The structure of this interview draws on the publicly described Disciplined Entrepreneurship method (market segmentation,
            beachhead selection, end-user profile and bottom-up market sizing). It is an independent LipiCure research tool and is not
            affiliated with or endorsed by MIT or the method&apos;s author.
          </p>
        </div>
      </div>
      <Footer />
    </main>
  );
}
