import { HelpCircle } from "iconoir-react";

const ColorInput = ({ label, value, onChange }: { label: string; value: string; onChange: (val: string) => void }) => (
  <div className="flex flex-col gap-1.5 bg-background p-3 rounded-card border border-border/40">
    <span className="text-[10px] uppercase tracking-wider text-muted font-bold">{label}</span>
    <div className="flex items-center gap-2">
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={`${label} color picker`}
        className="size-8 rounded-full border border-border/40 cursor-pointer overflow-hidden"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={`${label} hex value`}
        className="bg-transparent border-0 p-0 text-xs font-semibold text-secondary uppercase tracking-widest focus:ring-0 focus:outline-none w-20"
      />
    </div>
  </div>
);

interface BrandingThemeTabProps {
  primaryColor: string;
  setPrimaryColor: (v: string) => void;
  secondaryColor: string;
  setSecondaryColor: (v: string) => void;
  accentColor: string;
  setAccentColor: (v: string) => void;
  backgroundColor: string;
  setBackgroundColor: (v: string) => void;
  surfaceColor: string;
  setSurfaceColor: (v: string) => void;
  foregroundColor: string;
  setForegroundColor: (v: string) => void;
  mutedColor: string;
  setMutedColor: (v: string) => void;
  borderColor: string;
  setBorderColor: (v: string) => void;
  hotelName: string;
  hero: {
    overline: string;
    headline: string;
    subheadline: string;
    primaryCtaText: string;
    secondaryCtaText: string;
  };
}

export function BrandingThemeTab({
  primaryColor, setPrimaryColor,
  secondaryColor, setSecondaryColor,
  accentColor, setAccentColor,
  backgroundColor, setBackgroundColor,
  surfaceColor, setSurfaceColor,
  foregroundColor, setForegroundColor,
  mutedColor, setMutedColor,
  borderColor, setBorderColor,
  hotelName, hero
}: BrandingThemeTabProps) {
  return (
    <div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
      <div>
        <h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2 flex items-center justify-between">
          <span>Dynamic Color Theme Engine</span>
          <span className="text-[10px] text-muted normal-case font-normal flex items-center gap-1">
            <HelpCircle className="size-3" /> Adjust color pickers to preview live color changes immediately.
          </span>
        </h3>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <ColorInput label="Primary Color" value={primaryColor} onChange={setPrimaryColor} />
        <ColorInput label="Secondary Color" value={secondaryColor} onChange={setSecondaryColor} />
        <ColorInput label="Accent Color" value={accentColor} onChange={setAccentColor} />
        <ColorInput label="Background Color" value={backgroundColor} onChange={setBackgroundColor} />
        <ColorInput label="Surface Color" value={surfaceColor} onChange={setSurfaceColor} />
        <ColorInput label="Foreground Color" value={foregroundColor} onChange={setForegroundColor} />
        <ColorInput label="Muted Color" value={mutedColor} onChange={setMutedColor} />
        <ColorInput label="Border Color" value={borderColor} onChange={setBorderColor} />
      </div>

      <div className="border-t border-border/20 pt-6 mt-2 flex flex-col gap-3">
        <h4 className="text-[10px] uppercase tracking-wider text-muted font-bold">
          Landing Page Preview Mockup (Live Colors)
        </h4>
        <div 
          className="border border-border/60 rounded-card overflow-hidden shadow-card max-w-2xl w-full h-[320px] flex flex-col"
          style={{ backgroundColor: backgroundColor }}
        >
          <div className="h-6 bg-surface border-b border-border/30 px-3 flex items-center gap-1.5 shrink-0">
            <div className="size-2 rounded-full bg-danger/40" />
            <div className="size-2 rounded-full bg-warning/40" />
            <div className="size-2 rounded-full bg-success/40" />
            <div className="h-3.5 bg-background border border-border/20 rounded-input flex-1 max-w-sm mx-auto text-[8px] flex items-center justify-center text-muted font-mono truncate px-2">
              v7hotel.com/rooms
            </div>
          </div>
          <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">
            <div className="h-10 px-4 flex items-center justify-between border-b" style={{ borderColor: `${borderColor}30` }}>
              <span className="font-display font-bold text-xs uppercase tracking-widest" style={{ color: secondaryColor }}>
                {hotelName || "v7 Hotel"}
              </span>
              <div className="flex items-center gap-3">
                <span className="text-[9px] font-semibold" style={{ color: mutedColor }}>Rooms</span>
                <span className="text-[9px] font-semibold" style={{ color: mutedColor }}>Experience</span>
                <button type="button" className="px-2.5 py-1 text-[8px] font-bold uppercase tracking-wider rounded-input" style={{ backgroundColor: primaryColor, color: foregroundColor }}>
                  Book Now
                </button>
              </div>
            </div>
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 gap-2.5">
              <span className="text-[9px] uppercase tracking-widest font-bold" style={{ color: accentColor }}>
                {hero.overline || "Boutique Experience"}
              </span>
              <h2 className="font-display text-lg font-bold leading-tight max-w-sm" style={{ color: secondaryColor }}>
                {hero.headline || "A Sanctuary of Refined Comfort"}
              </h2>
              <p className="text-[10px] max-w-xs leading-normal" style={{ color: mutedColor }}>
                {hero.subheadline || "Experience personalized luxury in the heart of the historic district."}
              </p>
              <div className="flex gap-2.5 mt-1">
                <button type="button" className="px-3.5 py-1.5 text-[9px] font-bold uppercase tracking-wider rounded-input" style={{ backgroundColor: primaryColor, color: foregroundColor }}>
                  {hero.primaryCtaText || "Explore Rooms"}
                </button>
                <button type="button" className="px-3.5 py-1.5 text-[9px] font-bold uppercase tracking-wider rounded-input border" style={{ borderColor: borderColor, color: secondaryColor }}>
                  {hero.secondaryCtaText || "Our Story"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
