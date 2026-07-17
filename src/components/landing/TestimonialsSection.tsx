"use client";

import { useRef, useMemo } from "react";
import Link from "next/link";
import { LazyMotion, domAnimation, m } from "framer-motion";
import { StarSolid, NavArrowLeft, NavArrowRight } from "iconoir-react";

const TESTIMONIALS = [
  {
    quote:
      "An utterly tranquil escape. The attention to detail is extraordinary — from the scent of fresh frangipani each morning to the evening turndown ritual. We left reluctantly.",
    name: "Amelia R.",
    origin: "London, UK",
    stars: 5,
  },
  {
    quote:
      "v7 Hotel redefined what a boutique stay means for us. The room felt like a private sanctuary — thoughtfully designed, impeccably maintained, and deeply personal.",
    name: "Marco V.",
    origin: "Milan, Italy",
    stars: 5,
  },
  {
    quote:
      "Every element of our stay was curated with intention and quiet confidence. The team anticipated our needs before we voiced them. We return every year without question.",
    name: "Hana T.",
    origin: "Tokyo, Japan",
    stars: 5,
  },
  {
    quote:
      "A masterclass in hospitality. The seamless integration of local culture with world-class amenities makes this property entirely unforgettable.",
    name: "Sarah L.",
    origin: "Sydney, Australia",
    stars: 5,
  },
];

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.14, delayChildren: 0.1 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 32 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
  },
};

const headingVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
  },
};

function getInitials(name: string) {
  if (!name) return "?";
  const parts = name.split(" ");
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

/**
 * Testimonials section — Features a horizontal scroll-snap carousel
 * with custom desktop and mobile navigation controls.
 */
export function TestimonialsSection({ settings }: { settings?: any }) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const parsedTestimonials = settings?.cms_testimonials
    ? (() => {
        try {
          const arr = JSON.parse(settings.cms_testimonials);
          return Array.isArray(arr) && arr.length > 0 ? arr : null;
        } catch {
          return null;
        }
      })()
    : null;

  const rawList = parsedTestimonials || TESTIMONIALS;
  const list = useMemo(() => rawList.map((item: any, i: number) => ({ ...item, _stableId: `testimonial-${i}` })), [rawList]);

  if (list.length === 0) return null;

  const scrollLeft = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: -420, behavior: "smooth" });
    }
  };

  const scrollRight = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: 420, behavior: "smooth" });
    }
  };

  return (
    <LazyMotion features={domAnimation}>
    <section className="py-24 w-full bg-secondary overflow-hidden">
      <div className="max-w-7xl mx-auto flex flex-col gap-12 px-6">
        {/* Section heading with custom controls next to it */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <m.div
            className="flex flex-col gap-3"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
            variants={headingVariants}
          >
            <span className="text-xs uppercase tracking-[0.3em] font-semibold text-muted">
              Guest Voices
            </span>
            <h2 className="font-display text-h1 text-foreground font-semibold">
              What Our Guests Say
            </h2>
            <p className="text-sm text-muted max-w-md leading-relaxed mt-1">
              Moments remembered by those who have experienced the quiet luxury of {settings?.hotel_name || "v7 Hotel"}.
            </p>
          </m.div>

          {/* Desktop Controls */}
          <m.div 
            className="hidden md:flex items-center gap-3"
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <button 
              type="button"
              onClick={scrollLeft}
              className="size-12 rounded-full border border-primary/20 flex items-center justify-center text-primary hover:bg-primary hover:text-foreground transition-all cursor-pointer"
              aria-label="Previous testimonials"
            >
              <NavArrowLeft className="size-5" />
            </button>
            <button 
              type="button"
              onClick={scrollRight}
              className="size-12 rounded-full border border-primary/20 flex items-center justify-center text-primary hover:bg-primary hover:text-foreground transition-all cursor-pointer"
              aria-label="Next testimonials"
            >
              <NavArrowRight className="size-5" />
            </button>
          </m.div>
        </div>

        {/* Carousel Container */}
        <m.div
          ref={scrollRef}
          className="flex gap-6 overflow-x-auto snap-x snap-mandatory pb-8 -mx-6 px-6 md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          variants={containerVariants}
        >
          {list.map((item: any) => {
            const name = item.name || item.author || "";
            const origin = item.origin || item.stayDate || "";
            const stars = item.stars ?? 5;
            const quote = item.quote || "";

            return (
              <m.article
                key={item._stableId}
                variants={cardVariants}
                className="snap-start shrink-0 w-[85vw] md:w-[420px] bg-foreground/5 border border-foreground/10 rounded-card p-8 flex flex-col justify-between gap-8 h-full"
              >
                <div>
                  <div className="flex items-center gap-1 mb-6">
                    {Array.from({ length: stars }).map((_, i) => (
                      <StarSolid key={`star-${i}`} className="size-4 text-warning" />
                    ))}
                  </div>
                  <p className="font-display text-lg text-foreground/90 leading-relaxed italic">
                    &ldquo;{quote}&rdquo;
                  </p>
                </div>

                <div className="flex items-center gap-4 border-t border-foreground/10 pt-6">
                  <div className="size-10 rounded-full bg-primary/20 text-primary flex items-center justify-center text-sm font-bold uppercase select-none shrink-0">
                    {getInitials(name)}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {name}
                    </p>
                    <p className="text-xs text-muted uppercase tracking-wider mt-0.5">
                      {origin}
                    </p>
                  </div>
                </div>
              </m.article>
            );
          })}
        </m.div>
        
        {/* Mobile controls */}
        <div className="flex md:hidden items-center justify-center gap-4 mt-2">
            <button 
              type="button"
              onClick={scrollLeft}
              className="size-10 rounded-full border border-primary/20 flex items-center justify-center text-primary active:bg-primary active:text-foreground transition-all cursor-pointer"
              aria-label="Previous testimonials"
            >
              <NavArrowLeft className="size-4" />
            </button>
            <button 
              type="button"
              onClick={scrollRight}
              className="size-10 rounded-full border border-primary/20 flex items-center justify-center text-primary active:bg-primary active:text-foreground transition-all cursor-pointer"
              aria-label="Next testimonials"
            >
              <NavArrowRight className="size-4" />
            </button>
        </div>

        {/* CTA */}
        <m.div
          className="text-center mt-6"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <p className="text-sm text-muted mb-4">
            Ready to write your own story?
          </p>
          <Link href="/booking">
            <button type="button" className="bg-primary hover:bg-primary-hover text-foreground text-sm font-semibold uppercase tracking-wider px-8 py-3.5 rounded-input transition-all duration-150 cursor-pointer">
              Reserve Your Stay
            </button>
          </Link>
        </m.div>
      </div>
    </section>
    </LazyMotion>
  );
}
