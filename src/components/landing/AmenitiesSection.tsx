"use client";

import { LazyMotion, domAnimation, m } from "framer-motion";
import {
  Swimming,
  Yoga,
  Leaf,
  Bell,
} from "iconoir-react";

const AMENITIES = [
  {
    Icon: Swimming,
    title: "Private Pool Villas",
    description:
      "Each villa features its own secluded plunge pool, set amid lush tropical gardens for complete privacy.",
  },
  {
    Icon: Yoga,
    title: "Spa & Wellness",
    description:
      "Restore balance with our holistic treatments, drawing on centuries of Balinese healing traditions.",
  },
  {
    Icon: Leaf,
    title: "Culinary Journey",
    description:
      "Farm-to-table Indonesian cuisine crafted by our resident chef — fresh, seasonal, and deeply local.",
  },
  {
    Icon: Bell,
    title: "Bespoke Concierge",
    description:
      "24/7 personal concierge dedicated to curating every moment of your stay, from arrival to farewell.",
  },
];

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.12, delayChildren: 0.1 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 32 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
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

/**
 * Amenities section — bento-grid of 4 signature hotel features.
 * whileInView scroll-triggered stagger animation.
 */
export function AmenitiesSection() {
  return (
    <LazyMotion features={domAnimation}>
    <section className="py-24 px-6 w-full bg-surface/30">
      <div className="max-w-7xl mx-auto flex flex-col gap-14">
        {/* Section heading */}
        <m.div
          className="text-center flex flex-col gap-3"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          variants={headingVariants}
        >
          <span className="text-xs uppercase tracking-[0.3em] font-semibold text-muted">
            Signature Offerings
          </span>
          <h2 className="font-display text-h1 text-secondary font-semibold">
            The v7 Experience
          </h2>
          <p className="text-sm text-muted max-w-md mx-auto leading-relaxed">
            Thoughtfully curated amenities designed to transform every moment of your stay into a memory worth keeping.
          </p>
        </m.div>

        {/* Bento grid */}
        <m.div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          variants={containerVariants}
        >
          {AMENITIES.map(({ Icon, title, description }) => (
            <m.div
              key={title}
              variants={cardVariants}
              whileHover="hover"
              className="group bg-foreground border border-border/50 rounded-card p-8 flex flex-col gap-5 shadow-card hover:shadow-modal transition-shadow duration-300 overflow-hidden relative"
            >
              <div className="size-12 rounded-card bg-surface flex items-center justify-center shrink-0 relative z-10">
                <m.div
                  variants={{
                    hover: { scale: 1.2, rotate: 5, transition: { duration: 0.3 } }
                  }}
                >
                  <Icon className="size-6 text-primary" strokeWidth={1.5} />
                </m.div>
              </div>
              <div className="flex flex-col gap-2 relative z-10">
                <h3 className="font-display text-h3 text-secondary font-semibold group-hover:text-primary transition-colors duration-300">
                  {title}
                </h3>
                <p className="text-sm text-muted leading-relaxed">
                  {description}
                </p>
              </div>
              
              {/* Subtle background gradient that fades in on hover */}
              <m.div 
                className="absolute inset-0 bg-linear-to-br from-primary/5 to-transparent opacity-0 pointer-events-none"
                variants={{
                  hover: { opacity: 1, transition: { duration: 0.3 } }
                }}
              />
            </m.div>
          ))}
        </m.div>
      </div>
    </section>
    </LazyMotion>
  );
}
