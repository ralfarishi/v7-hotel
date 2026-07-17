import { Nav } from "@/components/landing/Nav";
import { getSettings } from "@/lib/settings";
import Link from "next/link";

export default async function LandingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getSettings();

  return (
    <div className="flex flex-col min-h-screen bg-background print:bg-white">
      <div className="print:hidden">
        <Nav settings={settings} />
      </div>
      <main className="flex-1 flex flex-col print:m-0 print:p-0">{children}</main>
      
      {/* Footer */}
      <footer className="print:hidden bg-secondary text-foreground py-16 border-t border-border/20 mt-auto">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-12">
          <div className="flex flex-col gap-4">
            <span className="font-display text-h3 font-semibold uppercase tracking-widest text-foreground">
              {settings.hotel_name || "v7 Hotel"}
            </span>
            <p className="text-xs text-muted leading-relaxed">
              {settings.seo_meta_description || "A premium boutique sanctuary designed with a modern, warm minimalist aesthetic."}
            </p>
          </div>
          <div>
            <h4 className="text-xs uppercase tracking-widest font-bold mb-4 text-foreground/80">Explore</h4>
            <ul className="flex flex-col gap-2.5 text-xs text-muted">
              <li><Link href="/rooms" className="hover:text-foreground transition-colors">Rooms & Suites</Link></li>
              <li><Link href="/booking" className="hover:text-foreground transition-colors">Book a Stay</Link></li>
              <li><Link href="/#amenities" className="hover:text-foreground transition-colors">Amenities</Link></li>
              <li><Link href="/#dining" className="hover:text-foreground transition-colors">Dining</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs uppercase tracking-widest font-bold mb-4 text-foreground/80">Contact Us</h4>
            <ul className="flex flex-col gap-2.5 text-xs text-muted">
              <li className="whitespace-pre-line">{settings.contact_address || "Jl. Sunset Road No. 7,\nSeminyak, Bali, Indonesia"}</li>
              <li>{settings.contact_email || "hello@v7hotel.com"}</li>
              <li>{settings.contact_phone || "+628123456789"}</li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs uppercase tracking-widest font-bold mb-4 text-foreground/80">Operations</h4>
            <ul className="flex flex-col gap-2.5 text-xs text-muted">
              <li><Link href="/login" className="hover:text-foreground transition-colors">Staff Portal</Link></li>
              <li><Link href="/#privacy" className="hover:text-foreground transition-colors">Privacy Policy</Link></li>
              <li><Link href="/#terms" className="hover:text-foreground transition-colors">Terms of Service</Link></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 border-t border-border/10 pt-8 mt-12 flex flex-col sm:flex-row items-center justify-between text-[10px] text-muted tracking-wider uppercase">
          <span suppressHydrationWarning>&copy; {new Date().getFullYear()} {settings.hotel_name || "v7 Hotel"}. All rights reserved.</span>
          <span className="mt-2 sm:mt-0">Designed for modern hospitality</span>
        </div>
      </footer>
    </div>
  );
}
