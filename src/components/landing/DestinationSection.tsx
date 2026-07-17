"use client";

import { LazyMotion, domAnimation, m } from "framer-motion";
import Image from "next/image";
import { MapPin } from "iconoir-react";

const DEFAULT_EXPERIENCES = [
  {
    title: "Seminyak Beach",
    category: "Nature & Leisure",
    distance: "5 min walk",
    imageUrl: "/images/landing/seminyak-beach.png",
  },
  {
    title: "Boutique Shopping",
    category: "Lifestyle",
    distance: "10 min walk",
    imageUrl: "/images/landing/shopping.png",
  },
  {
    title: "Local Cuisine",
    category: "Gastronomy",
    distance: "2 min walk",
    imageUrl: "/images/landing/cuisine.png",
  },
];

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.15 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
  },
};

const parseJsonSafe = <T,>(str: string | undefined, fallback: T): T => {
  if (!str) return fallback;
  try { 
    const parsed = JSON.parse(str);
    if (Array.isArray(parsed) && parsed.length === 0) return fallback;
    return parsed as T;
  } catch { 
    return fallback; 
  }
};

export function DestinationSection({ settings }: { settings?: Record<string, any> }) {
  
  const cmsDestinationsStr = settings?.cms_destinations;
  const experiences = parseJsonSafe(cmsDestinationsStr, DEFAULT_EXPERIENCES);

  return (
    <LazyMotion features={domAnimation}>
      <section className="py-24 px-6 w-full bg-background overflow-hidden relative">
        <div className="max-w-7xl mx-auto flex flex-col gap-16">
          <m.div
            className="flex flex-col md:flex-row md:items-end justify-between gap-8"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            variants={containerVariants}
          >
            <div className="flex flex-col gap-3 max-w-xl">
              <m.span variants={itemVariants} className="text-xs uppercase tracking-[0.3em] font-semibold text-muted">
                The Destination
              </m.span>
              <m.h2 variants={itemVariants} className="font-display text-h1 text-secondary font-semibold">
                Explore the Neighborhood
              </m.h2>
              <m.p variants={itemVariants} className="text-body text-muted leading-relaxed mt-2">
                Situated in the vibrant heart of the city, {settings?.hotel_name || "v7 Hotel"} offers immediate access to world-class dining, hidden boutique shops, and breathtaking cultural landmarks.
              </m.p>
            </div>
          </m.div>

          <m.div
            className="grid grid-cols-1 md:grid-cols-3 gap-6"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            variants={containerVariants}
          >
            {experiences.slice(0, 3).map((exp) => (
              <m.div
                key={exp.title}
                variants={itemVariants}
                whileHover="hover"
                className="group relative h-[400px] w-full rounded-2xl overflow-hidden cursor-pointer shadow-card"
              >
                {/* Background Image with slight scale on hover */}
                <m.div
                  className="absolute inset-0 w-full h-full"
                  variants={{
                    hover: { scale: 1.05, transition: { duration: 0.4, ease: "easeOut" } },
                  }}
                >
                  <div className="absolute inset-0 bg-secondary/20 group-hover:bg-transparent transition-colors duration-500 z-10" />
                  {/* Using a placeholder background color to fallback gracefully if image is missing */}
                  <div className="absolute inset-0 bg-surface/50" />
                  <Image
                    src={exp.imageUrl}
                    alt={exp.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition-opacity duration-300"
                    onError={(e) => {
                      // Simple fallback if image doesn't exist
                      (e.target as HTMLImageElement).style.opacity = '0';
                    }}
                  />
                </m.div>

                {/* Content Overlay */}
                <div className="absolute inset-0 z-20 flex flex-col justify-end p-6 bg-linear-to-t from-[#1A1009]/90 via-[#1A1009]/30 to-transparent">
                  <span className="text-[10px] uppercase tracking-widest text-foreground/80 font-bold mb-1">
                    {exp.category}
                  </span>
                  <h3 className="font-display text-h3 text-foreground font-semibold mb-2">
                    {exp.title}
                  </h3>
                  <div className="flex items-center gap-1.5 text-xs text-foreground/70 font-medium">
                    <MapPin className="size-3.5" />
                    <span>{exp.distance}</span>
                  </div>
                </div>
              </m.div>
            ))}
          </m.div>
        </div>
      </section>
    </LazyMotion>
  );
}
