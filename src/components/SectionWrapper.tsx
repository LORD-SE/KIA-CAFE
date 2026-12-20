import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { sectionFadeVariants } from '@/lib/animations';
import type { SectionId } from '@/lib/constants';
import { cn } from '@/lib/utils';

type SurfaceVariant = 'ivory' | 'sand' | 'cream' | 'espresso';

const SURFACE_CLASSES: Record<SurfaceVariant, string> = {
  ivory: 'bg-warm-ivory text-espresso-brown',
  sand: 'bg-sand-beige text-espresso-brown',
  cream: 'bg-cream-white text-espresso-brown',
  espresso: 'bg-espresso-brown text-warm-ivory',
};

export interface SectionWrapperProps {
  id: SectionId;
  surface?: SurfaceVariant;
  className?: string;
  containerClassName?: string;
  disableReveal?: boolean;
  ariaLabel?: string;
  children: ReactNode;
}

export function SectionWrapper({
  id,
  surface = 'ivory',
  className,
  containerClassName,
  disableReveal = false,
  ariaLabel,
  children,
}: SectionWrapperProps) {
  return (
    <section
      id={id}
      aria-label={ariaLabel}
      className={cn(
        'relative flex min-h-[100svh] flex-col justify-center scroll-mt-28 pt-[max(clamp(7rem,15dvh,10rem),calc(env(safe-area-inset-top)_+_5.6rem))] pb-[clamp(3.5rem,8dvh,6rem)] sm:pt-[max(clamp(8rem,16dvh,10.5rem),calc(env(safe-area-inset-top)_+_6.2rem))] lg:pt-[clamp(8.5rem,17dvh,11.5rem)]',
        SURFACE_CLASSES[surface],
        className,
      )}
    >
      {disableReveal ? (
        <div className={cn('kia-container', containerClassName)}>{children}</div>
      ) : (
        <motion.div
          className={cn('kia-container', containerClassName)}
          variants={sectionFadeVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
        >
          {children}
        </motion.div>
      )}
    </section>
  );
}
