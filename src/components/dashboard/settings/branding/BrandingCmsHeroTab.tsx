import { UploaderInput } from "./BrandingLogosTab";

interface BrandingCmsHeroTabProps {
  hero: {
    overline: string;
    headline: string;
    subheadline: string;
    primaryCtaText: string;
    primaryCtaUrl: string;
    secondaryCtaText: string;
    secondaryCtaUrl: string;
    bgImageUrl: string;
  };
  setHero: (v: any) => void;
  uploading: string | null;
  handleFileUpload: (e: React.ChangeEvent<HTMLInputElement>, targetKey: string) => Promise<void>;
  handleClearUpload: (key: string) => void;
}

export function BrandingCmsHeroTab({
  hero, setHero, uploading, handleFileUpload, handleClearUpload
}: BrandingCmsHeroTabProps) {
  return (
    <div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
      <h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2">
        Landing Page Hero Content
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-hero-over" className="text-[10px] uppercase tracking-wider text-muted font-bold">Section Overline</label>
          <input id="field-hero-over"
            type="text"
            value={hero.overline}
            onChange={(e) => setHero({ ...hero, overline: e.target.value })}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-hero-head" className="text-[10px] uppercase tracking-wider text-muted font-bold">Headline Title</label>
          <input id="field-hero-head"
            type="text"
            value={hero.headline}
            onChange={(e) => setHero({ ...hero, headline: e.target.value })}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="field-hero-sub" className="text-[10px] uppercase tracking-wider text-muted font-bold">Sub-headline text</label>
          <textarea id="field-hero-sub"
            value={hero.subheadline}
            onChange={(e) => setHero({ ...hero, subheadline: e.target.value })}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary h-20"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-hero-p-text" className="text-[10px] uppercase tracking-wider text-muted font-bold">Primary Action Text</label>
          <input id="field-hero-p-text"
            type="text"
            value={hero.primaryCtaText}
            onChange={(e) => setHero({ ...hero, primaryCtaText: e.target.value })}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-hero-p-link" className="text-[10px] uppercase tracking-wider text-muted font-bold">Primary Action Link (URL)</label>
          <input id="field-hero-p-link"
            type="text"
            value={hero.primaryCtaUrl}
            onChange={(e) => setHero({ ...hero, primaryCtaUrl: e.target.value })}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-hero-s-text" className="text-[10px] uppercase tracking-wider text-muted font-bold">Secondary Action Text</label>
          <input id="field-hero-s-text"
            type="text"
            value={hero.secondaryCtaText}
            onChange={(e) => setHero({ ...hero, secondaryCtaText: e.target.value })}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-hero-s-link" className="text-[10px] uppercase tracking-wider text-muted font-bold">Secondary Action Link (URL)</label>
          <input id="field-hero-s-link"
            type="text"
            value={hero.secondaryCtaUrl}
            onChange={(e) => setHero({ ...hero, secondaryCtaUrl: e.target.value })}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
            required
          />
        </div>
        <div className="sm:col-span-2">
          <UploaderInput label="Hero Background Image" value={hero.bgImageUrl || ""} uploadKey="cms_hero_bg" uploadingKey={uploading} onUploadEvent={handleFileUpload} onClear={() => handleClearUpload("cms_hero_bg")} />
        </div>
      </div>
    </div>
  );
}
