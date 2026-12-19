import { SectionWrapper } from '@/components/SectionWrapper';
import { SECTION_IDS } from '@/lib/constants';

export function Menu() {
  return (
    <SectionWrapper id={SECTION_IDS.menu} surface="cream" ariaLabel="Menu">
      <p className="type-label text-caramel">04 — Section Scaffold</p>
      <h2 className="type-display mt-3">Menu</h2>
      <p className="type-body mt-4 max-w-xl text-roasted-cocoa">
        Placeholder container awaiting approved menu items and food photography.
      </p>
    </SectionWrapper>
  );
}
