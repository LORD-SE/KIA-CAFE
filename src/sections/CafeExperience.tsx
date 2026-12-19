import { SectionWrapper } from '@/components/SectionWrapper';
import { SECTION_IDS } from '@/lib/constants';

export function CafeExperience() {
  return (
    <SectionWrapper id={SECTION_IDS.cafeExperience} surface="sand" ariaLabel="Café Experience">
      <p className="type-label text-roasted-cocoa">03 — Section Scaffold</p>
      <h2 className="type-display mt-3">Café Experience</h2>
      <p className="type-body mt-4 max-w-xl text-espresso-brown/80">
        Placeholder container awaiting hospitality photography and optional Three.js visual module.
      </p>
    </SectionWrapper>
  );
}
