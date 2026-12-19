import { SectionWrapper } from '@/components/SectionWrapper';
import { SECTION_IDS } from '@/lib/constants';

export function InvestmentOpportunity() {
  return (
    <SectionWrapper
      id={SECTION_IDS.investmentOpportunity}
      surface="sand"
      ariaLabel="Investment Opportunity"
    >
      <p className="type-label text-roasted-cocoa">07 — Section Scaffold</p>
      <h2 className="type-display mt-3">Investment Opportunity</h2>
      <p className="type-body mt-4 max-w-xl text-espresso-brown/80">
        Placeholder container — awaiting approved investor terms and offering details.
      </p>
    </SectionWrapper>
  );
}
