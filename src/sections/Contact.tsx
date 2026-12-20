import { SectionWrapper } from '@/components/SectionWrapper';
import { SECTION_IDS } from '@/lib/constants';

export function Contact() {
  return (
    <SectionWrapper
      id={SECTION_IDS.contact}
      surface="ivory"
      ariaLabel="Contact"
      className="min-h-0 flex-1"
    >
      <p className="type-label text-caramel">08 Section Scaffold</p>
      <h2 className="type-display mt-3">Contact</h2>
      <p className="type-body mt-4 max-w-xl text-roasted-cocoa">
        Placeholder container awaiting official investor relations contact details and inquiry flow.
      </p>
    </SectionWrapper>
  );
}
