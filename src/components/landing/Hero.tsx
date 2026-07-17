"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useMemo } from "react";
import { LazyMotion, domAnimation, m, useScroll, useTransform } from "framer-motion";
import { NavArrowDown } from "iconoir-react";

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.3,
    },
  },
};

const wordVariants = {
  hidden: { opacity: 0, y: 40, filter: "blur(4px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
  },
};

/**
 * Hero component for the public landing page.
 * - Full-bleed background image with subtle parallax on scroll (PRD §3.7)
 * - Headline animates word-by-word on load
 * - Dark overlay ensures WCAG AA text contrast
 */
export function Hero({ settings }: { settings?: any }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });

  const cmsHero = settings?.cms_hero_section
    ? (() => {
        try {
          return JSON.parse(settings.cms_hero_section);
        } catch {
          return null;
        }
      })()
    : null;

  const headline = cmsHero?.headline || "A Sanctuary of Quiet Elegance";
  const overline = cmsHero?.overline || `Welcome to ${settings?.hotel_name || "v7 Hotel"} · Seminyak, Bali`;
  const subheadline = cmsHero?.subheadline || "Indulge in a boutique experience where Indonesian heritage meets modern refinement. Every detail crafted for those who seek more than comfort.";
  const primaryCtaText = cmsHero?.primaryCtaText || "Book a Stay";
  const primaryCtaUrl = cmsHero?.primaryCtaUrl || "/booking";
  const secondaryCtaText = cmsHero?.secondaryCtaText || "Explore Rooms";
  const secondaryCtaUrl = cmsHero?.secondaryCtaUrl || "/rooms";
  const bgImageUrl = cmsHero?.bgImageUrl || "/images/landing/hero-bg.png";

  const wordObjects = useMemo(() => headline.split(" ").map((w: string, i: number) => ({ id: `word-${i}`, text: w })), [headline]);

  // Subtle 15% parallax depth on the background image
  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "15%"]);
  // Fade out content as user scrolls down
  const contentOpacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);
  const contentY = useTransform(scrollYProgress, [0, 0.5], ["0%", "8%"]);

  return (
    <LazyMotion features={domAnimation}>
    <section
      ref={ref}
      className="relative min-h-screen flex items-center justify-center overflow-hidden"
    >
      {/* Parallax Background */}
      <m.div
        style={{ y: bgY }}
        animate={{ scale: [1.05, 1.15] }}
        transition={{ duration: 20, ease: "linear", repeat: Infinity, repeatType: "reverse" }}
        className="absolute inset-0 will-change-transform"
      >
        <Image
          src={bgImageUrl}
          alt={`${settings?.hotel_name || "v7 Hotel"} — boutique hotel banner`}
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
      </m.div>

      {/* Dark overlay for text contrast */}
      <div className="absolute inset-0 bg-secondary/55 pointer-events-none" />

      {/* Warm vignette at bottom */}
      <div className="absolute bottom-0 left-0 right-0 h-40 bg-secondary/30 pointer-events-none" style={{ maskImage: "linear-gradient(to top, black, transparent)" }} />

      {/* Hero content */}
      <m.div
        style={{ opacity: contentOpacity, y: contentY }}
        className="relative z-10 max-w-5xl mx-auto px-6 text-center flex flex-col items-center gap-8"
      >
        <m.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="flex flex-col items-center gap-6"
        >
          {/* Overline */}
          <m.span
            variants={itemVariants}
            className="text-xs uppercase tracking-[0.3em] font-bold text-foreground bg-primary/25 border border-primary/50 px-5 py-1.5 rounded-full backdrop-blur-xs shadow-card"
          >
            {overline}
          </m.span>

          {/* Headline — word by word */}
          <h1 className="font-display leading-[1.05] tracking-tight text-foreground" style={{ fontSize: "clamp(2.75rem, 7vw, 5rem)" }}>
            {wordObjects.map((w: { id: string, text: string }) => (
              <m.span
                key={w.id}
                variants={wordVariants}
                className="inline-block mr-[0.25em]"
              >
                {w.text}
              </m.span>
            ))}
          </h1>

          {/* Sub-headline */}
          <m.p
            variants={itemVariants}
            className="text-body-lg text-foreground/75 max-w-xl leading-relaxed"
          >
            {subheadline}
          </m.p>

          {/* CTAs */}
          <m.div
            variants={itemVariants}
            className="flex flex-wrap gap-4 justify-center mt-2"
          >
            <Link href={primaryCtaUrl}>
              <button
                type="button"
                data-testid="cta-book-now"
                className="bg-primary hover:bg-primary-hover text-foreground text-sm font-semibold uppercase tracking-wider px-8 py-3.5 rounded-input transition-all duration-150 cursor-pointer"
              >
                {primaryCtaText}
              </button>
            </Link>
            <Link href={secondaryCtaUrl}>
              <button type="button" className="border border-foreground/40 hover:border-foreground/80 text-foreground text-sm font-semibold uppercase tracking-wider px-8 py-3.5 rounded-input backdrop-blur-sm transition-all duration-150 cursor-pointer">
                {secondaryCtaText}
              </button>
            </Link>
          </m.div>

          {/* Stats bar */}
          <m.div
            variants={itemVariants}
            className="flex items-center gap-8 mt-4 border-t border-foreground/15 pt-6"
          >
            {[
              { value: "24", label: "Curated Rooms" },
              { value: "Est. 2020", label: "Boutique Hotel" },
              { value: "5★", label: "Guest Rating" },
            ].map(({ value, label }) => (
              <div key={label} className="flex flex-col items-center gap-1 text-center">
                <span className="font-display text-2xl font-semibold text-foreground">{value}</span>
                <span className="text-[10px] uppercase tracking-widest text-foreground/55">{label}</span>
              </div>
            ))}
          </m.div>
        </m.div>
      </m.div>

      {/* Scroll indicator */}
      <m.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.8, duration: 0.6 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-2"
      >
        <span className="text-[10px] uppercase tracking-[0.3em] text-foreground/50">Discover</span>
        <m.div
          animate={{ y: [0, 6, 0] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
        >
          <NavArrowDown className="size-5 text-foreground/40" />
        </m.div>
      </m.div>
    </section>
    </LazyMotion>
  );
}
