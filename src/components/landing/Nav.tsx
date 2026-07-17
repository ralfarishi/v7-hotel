"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, Xmark } from "iconoir-react";
import { LazyMotion, domAnimation, m } from "framer-motion";

/**
 * Navigation header for the public landing page.
 * - Transparent at top of page on home page (over hero image)
 * - Transitions to frosted glass (blur backdrop + shadow) after scrolling 80px or on non-home pages
 * - Per PRD §3.7 animation choreography
 */
export function Nav({ settings }: { settings?: any }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 80);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen]);

  const isHome = pathname === "/";
  const showSolid = !isHome || isScrolled;
  const logoUrl = settings?.logo_url;
  const hotelName = settings?.hotel_name || "v7 Hotel";

  return (
    <>
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          showSolid
            ? "bg-background/90 backdrop-blur-md shadow-nav border-b border-border/40 py-3"
            : "bg-transparent py-5"
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center">
            {logoUrl ? (
              <div className="relative h-8 w-32">
                <Image
                  src={logoUrl}
                  alt={hotelName}
                  fill
                  priority
                  sizes="128px"
                  className="object-contain object-left"
                />
              </div>
            ) : (
              <div className="flex flex-col">
                <span
                  className={`font-display text-h3 font-semibold uppercase tracking-widest transition-colors duration-300 ${
                    showSolid ? "text-secondary" : "text-foreground"
                  }`}
                >
                  {hotelName}
                </span>
                <span
                  className={`text-xs uppercase tracking-widest -mt-1 transition-colors duration-300 ${
                    showSolid ? "text-muted" : "text-foreground/60"
                  }`}
                >
                  Boutique Stay
                </span>
              </div>
            )}
          </Link>

          {/* Desktop Links */}
          <div className="hidden md:flex items-center gap-8">
            {["Rooms", "Reservations"].map((label) => (
              <Link
                key={label}
                href={label === "Rooms" ? "/rooms" : "/booking"}
                className={`text-sm font-medium uppercase tracking-wider transition-colors duration-300 ${
                  showSolid
                    ? "text-secondary hover:text-primary"
                    : "text-foreground/80 hover:text-foreground"
                }`}
              >
                {label}
              </Link>
            ))}
            <Link href="/booking">
              <LazyMotion features={domAnimation}>
              <m.button
                type="button"
                data-testid="cta-book-now"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`text-sm font-semibold uppercase tracking-wider px-5 py-2 rounded-input transition-all duration-150 cursor-pointer ${
                  showSolid
                    ? "bg-primary hover:bg-primary-hover text-foreground"
                    : "border border-foreground/50 hover:border-foreground text-foreground hover:bg-foreground/10"
                }`}
              >
                Book a Room
              </m.button>
              </LazyMotion>
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className={`md:hidden p-2 transition-colors duration-300 relative z-50 ${
              showSolid || isMobileMenuOpen ? "text-secondary" : "text-foreground"
            }`}
            aria-label="Toggle Menu"
          >
            {isMobileMenuOpen ? (
              <Xmark className="size-6" />
            ) : (
              <Menu className="size-6" />
            )}
          </button>
        </div>

        {/* Mobile Menu Drawer */}
        <LazyMotion features={domAnimation}>
          {isMobileMenuOpen && (
            <m.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="md:hidden absolute inset-x-0 top-full bg-background/95 backdrop-blur-xl border-b border-border/40 shadow-modal p-8 flex flex-col gap-6 z-40"
            >
              <Link
                href="/rooms"
                onClick={() => setIsMobileMenuOpen(false)}
                className="text-lg font-display font-semibold uppercase tracking-widest text-secondary hover:text-primary transition-colors py-3 border-b border-border/20 flex items-center justify-between"
              >
                <span>Rooms</span>
              </Link>
              <Link
                href="/booking"
                onClick={() => setIsMobileMenuOpen(false)}
                className="text-lg font-display font-semibold uppercase tracking-widest text-secondary hover:text-primary transition-colors py-3 border-b border-border/20 flex items-center justify-between"
              >
                <span>Reservations</span>
              </Link>
              <Link href="/booking" onClick={() => setIsMobileMenuOpen(false)} className="mt-4">
                <m.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full bg-primary hover:bg-primary-hover text-foreground shadow-md text-sm font-semibold uppercase tracking-wider py-4 rounded-input transition-all duration-150 cursor-pointer"
                >
                  Book a Room
                </m.button>
              </Link>
            </m.div>
          )}
        </LazyMotion>
      </nav>

      {/* Mobile Menu Backdrop Overlay */}
      <LazyMotion features={domAnimation}>
        {isMobileMenuOpen && (
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden fixed inset-0 bg-background/60 backdrop-blur-sm z-40"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        )}
      </LazyMotion>

      {/* Mobile Sticky Bottom CTA - Moved OUTSIDE nav to fix backdrop-blur containing block issue */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 p-4 z-40 pointer-events-none">
        <Link href="/booking" className="pointer-events-auto block">
          <LazyMotion features={domAnimation}>
            <m.button
              type="button"
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 1, duration: 0.5, ease: "easeOut" }}
              whileTap={{ scale: 0.98 }}
              className="w-full bg-primary text-foreground shadow-2xl text-sm font-bold uppercase tracking-widest py-4 rounded-full flex items-center justify-center gap-2"
            >
              Book Now
            </m.button>
          </LazyMotion>
        </Link>
      </div>
    </>
  );
}
