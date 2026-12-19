import { lazy, Suspense } from 'react';
import { MotionConfig } from 'motion/react';
import { Footer, Navbar } from '@/components';
import { useLenis } from '@/hooks';
import { Hero } from '@/sections/Hero';

const OurStory = lazy(() =>
  import('@/sections/OurStory').then((module) => ({ default: module.OurStory })),
);
const Opportunity = lazy(() =>
  import('@/sections/Opportunity').then((module) => ({ default: module.Opportunity })),
);
const CafeExperience = lazy(() =>
  import('@/sections/CafeExperience').then((module) => ({ default: module.CafeExperience })),
);
const Menu = lazy(() =>
  import('@/sections/Menu').then((module) => ({ default: module.Menu })),
);
const BusinessModel = lazy(() =>
  import('@/sections/BusinessModel').then((module) => ({ default: module.BusinessModel })),
);
const FinancialProjections = lazy(() =>
  import('@/sections/FinancialProjections').then((module) => ({
    default: module.FinancialProjections,
  })),
);
const InvestmentOpportunity = lazy(() =>
  import('@/sections/InvestmentOpportunity').then((module) => ({
    default: module.InvestmentOpportunity,
  })),
);
const Contact = lazy(() =>
  import('@/sections/Contact').then((module) => ({ default: module.Contact })),
);

export function App() {
  const { scrollTo } = useLenis();

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-warm-ivory text-espresso-brown">
        <Navbar onNavigate={scrollTo} />

        <main>
          <Hero />

          <Suspense fallback={<div className="min-h-[40vh] bg-warm-ivory" aria-hidden="true" />}>
            <OurStory />
            <Opportunity />
            <CafeExperience />
            <Menu />
            <BusinessModel />
            <FinancialProjections />
            <InvestmentOpportunity />
            <Contact />
          </Suspense>
        </main>

        <Footer onNavigate={scrollTo} />
      </div>
    </MotionConfig>
  );
}

export default App;
