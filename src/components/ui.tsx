import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { cn } from "../utils/cn";

export function MLabel({ children, dark, ember, className }: { children: ReactNode; dark?: boolean; ember?: boolean; className?: string }) {
  return (
    <p className={cn("mlabel flex items-center gap-2", dark && "on-dark", ember && "ember", className)}>
      <span className="ember-dot" />
      {children}
    </p>
  );
}

export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      // Keep the page readable while IntersectionObserver starts up (or if a
      // browser never sends an in-view callback). The entrance motion is only
      // decorative; it must never make navigation look like a blank page.
      initial={{ opacity: 1, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, delay, ease: [0.21, 0.47, 0.32, 0.98] }}
    >
      {children}
    </motion.div>
  );
}

export function SectionHead({ label, title, dark, children }: { label: string; title: ReactNode; dark?: boolean; children?: ReactNode }) {
  return (
    <Reveal className="mb-10 md:mb-14">
      <MLabel dark={dark}>{label}</MLabel>
      <h2
        className={cn(
          "font-display mt-4 text-3xl md:text-5xl font-bold tracking-tight leading-[1.05]",
          dark ? "text-white" : "text-ink"
        )}
      >
        {title}
      </h2>
      {children && <p className={cn("mt-4 max-w-2xl text-base md:text-lg", dark ? "text-muted-dark" : "text-muted")}>{children}</p>}
    </Reveal>
  );
}

export function Italic({ children }: { children: ReactNode }) {
  return <em className="font-serifit font-semibold italic text-ember">{children}</em>;
}
