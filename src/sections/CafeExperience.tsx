import { SandwichAssembly, useSceneState } from '@/components';
import { SECTION_IDS } from '@/lib/constants';

export function CafeExperience() {
  const { isSceneMode, isActive } = useSceneState(SECTION_IDS.cafeExperience);

  return (
    <section
      id={SECTION_IDS.cafeExperience}
      aria-label="Café Experience"
      className="relative isolate h-[100dvh] w-full overflow-hidden bg-sand-beige"
    >
      <SandwichAssembly
        isInView={isSceneMode ? isActive : undefined}
        startDelay={isSceneMode ? 0.42 : 0}
        className="h-full w-full"
      />
    </section>
  );
}
