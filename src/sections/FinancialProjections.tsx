import { SectionWrapper } from '@/components/SectionWrapper';
import { SECTION_IDS } from '@/lib/constants';

export function FinancialProjections() {
  return (
    <SectionWrapper
      id={SECTION_IDS.financialProjections}
      surface="cream"
      ariaLabel="Financial Projections"
    >
      <p className="type-label text-caramel">06 — Section Scaffold</p>
      <h2 className="type-display mt-3">Financial Projections</h2>
      <p className="type-body mt-4 max-w-xl text-roasted-cocoa">
        Placeholder container — no financial figures included until verified data is provided.
      </p>
    </SectionWrapper>
  );
}
