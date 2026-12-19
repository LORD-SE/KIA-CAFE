import { BRAND_META, NAV_ITEMS } from '@/lib/constants';

export interface FooterProps {
  onNavigate?: (href: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-espresso-brown/12 bg-sand-beige/40 text-espresso-brown">
      <div className="kia-container flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-display text-sm font-black uppercase tracking-tight">
            {BRAND_META.name}
          </p>
          <p className="mt-1 font-body text-sm text-roasted-cocoa">
            {BRAND_META.fullName} — Project architecture foundation
          </p>
        </div>

        <nav aria-label="Footer navigation">
          <ul className="flex flex-wrap items-center gap-6">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={(event) => {
                    if (onNavigate) {
                      event.preventDefault();
                      onNavigate(item.href);
                    }
                  }}
                  className="font-body text-sm text-espresso-brown transition-colors hover:text-caramel"
                >
                  {item.label}
                  {item.externalArrow ? ' ↗' : ''}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
