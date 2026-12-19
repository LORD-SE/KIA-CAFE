import { SectionWrapper } from '@/components/SectionWrapper';
import { SECTION_IDS } from '@/lib/constants';

export function BusinessModel() {
  return (
    <SectionWrapper id={SECTION_IDS.businessModel} surface="ivory" ariaLabel="Business Model">
      <p className="type-label text-caramel">05 — Section Scaffold</p>
      <h2 className="type-display mt-3">Business Model</h2>
      <p className="type-body mt-4 max-w-xl text-roasted-cocoa">
        Placeholder container awaiting verified operational and revenue model details.
      </p>
    </SectionWrapper>
  );
}
