import { SectionWrapper } from '@/components/SectionWrapper';
import { SECTION_IDS } from '@/lib/constants';

export function OurStory() {
  return (
    <SectionWrapper id={SECTION_IDS.ourStory} surface="cream" ariaLabel="Our Story">
      <p className="type-label text-caramel">01 — Section Scaffold</p>
      <h2 className="type-display mt-3">Our Story</h2>
      <p className="type-body mt-4 max-w-xl text-roasted-cocoa">
        Placeholder container ready for brand narrative and verified assets from{' '}
        <code className="rounded bg-warm-ivory px-1.5 py-0.5 text-sm">src/assets/</code>.
      </p>
    </SectionWrapper>
  );
}
