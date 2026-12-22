import { useState, type MouseEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import kiaLogo from '@/assets/logos/kia-logo.png';
import { useScrolled } from '@/hooks/useScrolled';
import { EDITORIAL_EASE } from '@/lib/animations';
import { BRAND_META, NAV_ITEMS, SECTION_IDS, type SectionId } from '@/lib/constants';
import { cn } from '@/lib/utils';

export interface NavbarProps {
  onNavigate?: (href: string) => void;
  /** Optional scene-mode override so the navbar shifts to Sand Beige once past Hero */
  scrolled?: boolean;
  /** Currently active section ID so matching nav items highlight cleanly */
  activeId?: SectionId;
}

export function Navbar({ onNavigate, scrolled, activeId }: NavbarProps) {
  const windowScrolled = useScrolled(48);
  const isScrolled = scrolled ?? windowScrolled;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isItemActive = (item: (typeof NAV_ITEMS)[number]) =>
    activeId !== undefined && item.sectionIds.includes(activeId);

  const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (onNavigate) {
      event.preventDefault();
      onNavigate(href);
    }
    setMobileMenuOpen(false);
  };

  return (
    <motion.header
      initial={{ opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1.15, ease: EDITORIAL_EASE }}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 sm:pt-[max(1rem,env(safe-area-inset-top))] md:px-8 md:pt-[max(1.25rem,env(safe-area-inset-top))]"
    >
      <div className="pointer-events-auto mx-auto max-w-[1520px]">
        <nav
          aria-label="Primary navigation"
          className={cn(
            'flex items-center justify-between rounded-full border py-1.5 pl-3.5 pr-2 transition-all duration-500 ease-out sm:py-2 sm:pl-4 sm:pr-2.5 md:py-2.5 md:pl-7 md:pr-3',
            isScrolled
              ? 'border-espresso-brown/12 bg-sand-beige text-espresso-brown shadow-[0_12px_32px_-14px_rgba(59,33,24,0.28)]'
              : 'border-cream-white/50 bg-warm-ivory/25 text-espresso-brown backdrop-blur-[6px] shadow-[0_1px_0_0_rgba(255,249,239,0.35)_inset]',
          )}
        >
          {/* Brand logo + thin vertical rule matching the editorial navbar */}
          <a
            href={`#${SECTION_IDS.hero}`}
            onClick={(event) => handleLinkClick(event, `#${SECTION_IDS.hero}`)}
            className="flex shrink-0 items-center gap-4 focus-visible:rounded-full md:gap-6"
            aria-label={`${BRAND_META.fullName} home`}
          >
            <img
              src={kiaLogo}
              alt={BRAND_META.fullName}
              className="h-9 w-auto object-contain select-none md:h-11"
            />
            <span
              className={cn(
                'h-6 w-px transition-colors duration-300 md:h-8',
                isScrolled ? 'bg-espresso-brown/50' : 'bg-espresso-brown/75',
              )}
              aria-hidden="true"
            />
          </a>

          {/* Wide-screen navigation links — dark espresso pill tracks the active section */}
          <ul className="hidden items-center gap-2 md:flex lg:gap-4">
            {NAV_ITEMS.map((item) => {
              const active = isItemActive(item);
              return (
                <li key={item.href}>
                  <a
                    href={item.href}
                    onClick={(event) => handleLinkClick(event, item.href)}
                    aria-current={active ? 'true' : undefined}
                    className={cn(
                      'group relative inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 font-body text-[13px] font-medium uppercase tracking-[0.06em] transition-colors duration-200 lg:px-7 lg:py-3 lg:text-[14px]',
                      active
                        ? 'text-cream-white'
                        : 'text-espresso-brown hover:text-roasted-cocoa',
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="navbar-active-pill"
                        transition={{ duration: 0.42, ease: EDITORIAL_EASE }}
                        className="absolute inset-0 rounded-full bg-espresso-brown"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                    {item.externalArrow && (
                      <ArrowUpRight
                        className="relative z-10 h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 lg:h-4 lg:w-4"
                        aria-hidden="true"
                      />
                    )}
                  </a>
                </li>
              );
            })}
          </ul>

          {/* Mobile 3-dash menu toggle */}
          <button
            type="button"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-espresso-brown transition-colors hover:bg-espresso-brown/10 md:hidden"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-panel"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </nav>

        {/* Mobile navigation drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              id="mobile-navigation-panel"
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
              className="mt-3 overflow-hidden rounded-3xl border border-espresso-brown/12 bg-sand-beige p-4 shadow-[0_18px_40px_-16px_rgba(59,33,24,0.28)] md:hidden"
            >
              <ul className="flex flex-col gap-1">
                {NAV_ITEMS.map((item) => {
                  const active = isItemActive(item);
                  return (
                    <li key={item.href}>
                      <a
                        href={item.href}
                        onClick={(event) => handleLinkClick(event, item.href)}
                        aria-current={active ? 'true' : undefined}
                        className={cn(
                          'flex items-center justify-between rounded-2xl px-4 py-3 font-body text-sm font-medium uppercase tracking-[0.06em] transition-colors',
                          active
                            ? 'bg-espresso-brown text-cream-white'
                            : 'text-espresso-brown hover:bg-warm-ivory/60',
                        )}
                      >
                        <span>{item.label}</span>
                        {item.externalArrow && (
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        )}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.header>
  );
}
