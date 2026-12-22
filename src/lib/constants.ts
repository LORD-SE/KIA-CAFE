export const BRAND_COLORS = {
  warmIvory: '#F5E9D0',
  espressoBrown: '#3B2118',
  caramel: '#A66A3F',
  sandBeige: '#D9BD91',
  roastedCocoa: '#70452F',
  creamWhite: '#FFF9EF',
} as const;

export const SECTION_IDS = {
  hero: 'hero',
  ourStory: 'our-story',
  aboutUs: 'about-us',
  opportunity: 'opportunity',
  cafeExperience: 'cafe-experience',
  menu: 'menu',
  businessModel: 'business-model',
  financialProjections: 'financial-projections',
  investmentOpportunity: 'investment-opportunity',
  contact: 'contact',
} as const;

export type SectionId = (typeof SECTION_IDS)[keyof typeof SECTION_IDS];

export interface NavItem {
  label: string;
  href: `#${SectionId}`;
  /** Scene IDs that highlight this navigation item as active */
  sectionIds: readonly SectionId[];
  externalArrow?: boolean;
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    label: 'About',
    href: `#${SECTION_IDS.aboutUs}`,
    sectionIds: [SECTION_IDS.aboutUs, SECTION_IDS.opportunity],
  },
  {
    label: 'Experience',
    href: `#${SECTION_IDS.cafeExperience}`,
    sectionIds: [SECTION_IDS.cafeExperience],
  },
  {
    label: 'Invest',
    href: `#${SECTION_IDS.investmentOpportunity}`,
    sectionIds: [SECTION_IDS.investmentOpportunity],
  },
  {
    label: 'Contact',
    href: `#${SECTION_IDS.contact}`,
    sectionIds: [SECTION_IDS.contact],
    externalArrow: true,
  },
] as const;

export const BRAND_META = {
  name: 'KIA Café',
  fullName: 'The Kids in Africa Café',
} as const;
