import { MotionConfig } from 'motion/react';
import {
  Footer,
  Navbar,
  ScenePanel,
  SceneProgressIndicator,
  SceneScrollerProvider,
  useSceneScroll,
  type SceneDefinition,
} from '@/components';
import { SECTION_IDS } from '@/lib/constants';
import {
  AboutUs,
  BusinessModel,
  CafeExperience,
  Contact,
  FinancialProjections,
  Hero,
  InvestmentOpportunity,
  Menu,
  Opportunity,
} from '@/sections';

const SITE_SCENES: readonly SceneDefinition[] = [
  { id: SECTION_IDS.hero, label: 'Hero', tone: 'light' },
  { id: SECTION_IDS.aboutUs, label: 'About Us', tone: 'light' },
  { id: SECTION_IDS.opportunity, label: 'Opportunity', tone: 'light' },
  { id: SECTION_IDS.cafeExperience, label: 'Café Experience', tone: 'light' },
  { id: SECTION_IDS.menu, label: 'Menu', tone: 'light' },
  { id: SECTION_IDS.businessModel, label: 'Business Model', tone: 'light' },
  { id: SECTION_IDS.financialProjections, label: 'Financial Projections', tone: 'dark' },
  { id: SECTION_IDS.investmentOpportunity, label: 'Investment Opportunity', tone: 'light' },
  { id: SECTION_IDS.contact, label: 'Contact', tone: 'light' },
] as const;

function SceneAppShell() {
  const { activeIndex, activeId, isSceneMode, goToScene } = useSceneScroll();

  return (
    <div className="min-h-screen bg-warm-ivory text-espresso-brown">
      <Navbar
        onNavigate={goToScene}
        scrolled={isSceneMode ? activeIndex > 0 : undefined}
        activeId={isSceneMode ? activeId : undefined}
      />
      <SceneProgressIndicator />

      <main className="relative">
        <ScenePanel id={SECTION_IDS.hero}>
          <Hero />
        </ScenePanel>

        <ScenePanel id={SECTION_IDS.aboutUs}>
          <AboutUs />
        </ScenePanel>

        <ScenePanel id={SECTION_IDS.opportunity}>
          <Opportunity />
        </ScenePanel>

        <ScenePanel id={SECTION_IDS.cafeExperience}>
          <CafeExperience />
        </ScenePanel>

        <ScenePanel id={SECTION_IDS.menu}>
          <Menu />
        </ScenePanel>

        <ScenePanel id={SECTION_IDS.businessModel}>
          <BusinessModel />
        </ScenePanel>

        <ScenePanel id={SECTION_IDS.financialProjections}>
          <FinancialProjections />
        </ScenePanel>

        <ScenePanel id={SECTION_IDS.investmentOpportunity}>
          <InvestmentOpportunity />
        </ScenePanel>

        <ScenePanel id={SECTION_IDS.contact}>
          <div className="flex h-full min-h-[100dvh] flex-col justify-between bg-warm-ivory">
            <Contact />
            <Footer onNavigate={goToScene} />
          </div>
        </ScenePanel>
      </main>
    </div>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <SceneScrollerProvider scenes={SITE_SCENES}>
        <SceneAppShell />
      </SceneScrollerProvider>
    </MotionConfig>
  );
}

export default App;
