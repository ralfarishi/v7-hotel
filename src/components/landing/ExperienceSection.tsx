"use client";

import Image from "next/image";
import { useRef } from "react";
import { LazyMotion, domAnimation, m, useScroll, useTransform } from "framer-motion";

const fadeUp = {
  hidden: { opacity: 0, y: 32 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
  },
};

const STATS = [
  { value: "Est. 2020", label: "Founded" },
  { value: "24", label: "Curated Rooms" },
  { value: "Seminyak", label: "Bali, Indonesia" },
];

/**
 * Experience section — editorial 2-column layout replacing the empty Philosophy section.
 * Left: storytelling copy with pull-quote, stat row.
 * Right: hotel interior image with subtle scroll parallax bob.
 */
export function ExperienceSection({ settings }: { settings?: any }) {
  const imgRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: imgRef,
    offset: ["start end", "end start"],
  });
  const imgY = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);

  const cmsPhilosophy = settings?.cms_philosophy_section
    ? (() => {
        try {
          return JSON.parse(settings.cms_philosophy_section);
        } catch {
          return null;
        }
      })()
    : null;

  const overline = cmsPhilosophy?.overline || "The Philosophy";
  const title = cmsPhilosophy?.title || "A bespoke stay crafted to harmonise comfort with premium hospitality";
  const quote = cmsPhilosophy?.quote || "Designed to capture the warmth of Indonesian heritage — not as decoration, but as a way of life.";
  const paragraph1 = cmsPhilosophy?.paragraph1 || "Every detail at v7 Hotel is thoughtfully considered — from the hand-selected rattan furnishings to the locally sourced linens. Our warm colour palette and bespoke amenities create a peaceful sanctuary away from the rhythm of daily life.";
  const paragraph2 = cmsPhilosophy?.paragraph2 || "Located in the vibrant heart of Seminyak, Bali, we blend modern architectural sensibility with authentic Indonesian craftsmanship to deliver a stay that lingers long in memory.";
  const imageUrl = cmsPhilosophy?.imageUrl || "/images/landing/experience-interior.png";
  const imageBadge = cmsPhilosophy?.imageBadge || "Seminyak, Bali";

  const stats = [
    { value: "Est. 2020", label: "Founded" },
    { value: "24", label: "Curated Rooms" },
    { value: imageBadge, label: "Location" },
  ];

  return (
    <LazyMotion features={domAnimation}>
    <section className="py-24 px-6 w-full border-y border-border/30 bg-surface/15">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
        {/* Left — editorial copy */}
        <m.div
          className="flex flex-col gap-8"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.15 } },
          }}
        >
          <m.span
            variants={fadeUp}
            className="text-xs uppercase tracking-[0.3em] font-semibold text-muted"
          >
            {overline}
          </m.span>

          <m.h2
            variants={fadeUp}
            className="font-display text-h1 text-secondary font-semibold leading-tight"
          >
            {title}
          </m.h2>

          {/* Pull quote */}
          <m.blockquote
            variants={fadeUp}
            className="border-l-2 border-primary/40 pl-5 py-1"
          >
            <p className="font-display text-h3 text-secondary/70 italic leading-snug">
              &ldquo;{quote}&rdquo;
            </p>
          </m.blockquote>

          <m.p
            variants={fadeUp}
            className="text-sm text-muted leading-relaxed"
          >
            {paragraph1}
          </m.p>

          <m.p
            variants={fadeUp}
            className="text-sm text-muted leading-relaxed"
          >
            {paragraph2}
          </m.p>

          {/* Stats */}
          <m.div
            variants={fadeUp}
            className="flex items-center gap-8 border-t border-border/40 pt-6"
          >
            {stats.map(({ value, label }) => (
              <div key={label} className="flex flex-col gap-0.5">
                <span className="font-display text-h3 font-semibold text-secondary">
                  {value}
                </span>
                <span className="text-[11px] uppercase tracking-widest text-muted">
                  {label}
                </span>
              </div>
            ))}
          </m.div>
        </m.div>

        {/* Right — image with parallax bob */}
        <m.div
          ref={imgRef}
          initial={{ opacity: 0, x: 24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="relative aspect-[4/5] rounded-card overflow-hidden shadow-modal"
        >
          <m.div style={{ y: imgY }} className="absolute inset-0 scale-110">
            <Image
              src={imageUrl}
              alt={`${settings?.hotel_name || "v7 Hotel"} — philosophy interior banner`}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-center"
            />
          </m.div>

          {/* Overlay badge */}
          <div className="absolute bottom-5 left-5 bg-secondary/80 backdrop-blur-sm text-foreground px-4 py-2.5 rounded-card">
            <span className="font-display text-sm italic text-foreground/90">
              {imageBadge}
            </span>
          </div>
        </m.div>
      </div>
    </section>
    </LazyMotion>
  );
}
