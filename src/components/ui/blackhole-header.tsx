"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { BlackHole } from "@/components/ui/black-hole/BlackHole";

interface BlackHoleHeaderProps {
  children: React.ReactNode;
}

export function BlackHoleHeader({ children }: BlackHoleHeaderProps) {
  const { scrollY } = useScroll();
  const shaderOpacity = useTransform(scrollY, [0, 500], [1, 0]);

  return (
    <section className="relative min-h-screen w-full overflow-hidden bg-black">
      {/* Black hole background — fades out on scroll */}
      <motion.div
        style={{ opacity: shaderOpacity }}
        className="pointer-events-none absolute inset-0"
      >
        <BlackHole center={[0.45, 0.3]} className="h-full w-full" />
      </motion.div>

      {/* Overlay: darkens left half for text legibility, keeps the black hole vibrant */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(to right, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.55) 30%, rgba(0,0,0,0.15) 55%, rgba(0,0,0,0) 75%)",
        }}
      />

      {/* Bottom fade — blends into the rest of the page */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-40"
        style={{
          background:
            "linear-gradient(to bottom, transparent, var(--color-surface))",
        }}
      />

      {/* Content */}
      <div className="relative z-10 flex min-h-screen w-full items-center justify-center px-6">
        {children}
      </div>
    </section>
  );
}
