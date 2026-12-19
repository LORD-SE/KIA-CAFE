import { SectionWrapper } from '@/components/SectionWrapper';
import { SECTION_IDS } from '@/lib/constants';

export function Opportunity() {
  return (
    <SectionWrapper id={SECTION_IDS.opportunity} surface="ivory" ariaLabel="Opportunity">
      <p className="type-label text-caramel">02 — Section Scaffold</p>
      <h2 className="type-display mt-3">Opportunity</h2>
      <p className="type-body mt-4 max-w-xl text-roasted-cocoa">
        Placeholder container awaiting verified market opportunity content.
      </p>
    </SectionWrapper>
  );
}
