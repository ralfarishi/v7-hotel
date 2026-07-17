import { UploaderInput } from "./BrandingLogosTab";

interface BrandingCmsPhilosophyTabProps {
  philosophy: {
    overline: string;
    title: string;
    quote: string;
    paragraph1: string;
    paragraph2: string;
    imageUrl: string;
    imageBadge: string;
  };
  setPhilosophy: (v: any) => void;
  uploading: string | null;
  handleFileUpload: (e: React.ChangeEvent<HTMLInputElement>, targetKey: string) => Promise<void>;
  handleClearUpload: (key: string) => void;
}

export function BrandingCmsPhilosophyTab({
  philosophy, setPhilosophy, uploading, handleFileUpload, handleClearUpload
}: BrandingCmsPhilosophyTabProps) {
  return (
    <div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
      <h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2">
        Philosophy & Story Editorial Section
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-phil-over" className="text-[10px] uppercase tracking-wider text-muted font-bold">Overline Text</label>
          <input id="field-phil-over"
            type="text"
            value={philosophy.overline}
            onChange={(e) => setPhilosophy({ ...philosophy, overline: e.target.value })}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-phil-title" className="text-[10px] uppercase tracking-wider text-muted font-bold">Philosophy Heading Title</label>
          <input id="field-phil-title"
            type="text"
            value={philosophy.title}
            onChange={(e) => setPhilosophy({ ...philosophy, title: e.target.value })}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="field-phil-quote" className="text-[10px] uppercase tracking-wider text-muted font-bold">Quote / Highlight Paragraph</label>
          <textarea id="field-phil-quote"
            value={philosophy.quote}
            onChange={(e) => setPhilosophy({ ...philosophy, quote: e.target.value })}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary h-20"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="field-phil-p1" className="text-[10px] uppercase tracking-wider text-muted font-bold">Body Paragraph 1</label>
          <textarea id="field-phil-p1"
            value={philosophy.paragraph1}
            onChange={(e) => setPhilosophy({ ...philosophy, paragraph1: e.target.value })}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary h-24"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="field-phil-p2" className="text-[10px] uppercase tracking-wider text-muted font-bold">Body Paragraph 2</label>
          <textarea id="field-phil-p2"
            value={philosophy.paragraph2}
            onChange={(e) => setPhilosophy({ ...philosophy, paragraph2: e.target.value })}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary h-24"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-phil-badge" className="text-[10px] uppercase tracking-wider text-muted font-bold">Philosophy Image Location Badge</label>
          <input id="field-phil-badge"
            type="text"
            value={philosophy.imageBadge}
            onChange={(e) => setPhilosophy({ ...philosophy, imageBadge: e.target.value })}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
            required
          />
        </div>
        <div className="sm:col-span-2">
          <UploaderInput label="Philosophy Banner Image" value={philosophy.imageUrl || ""} uploadKey="cms_philosophy_img" uploadingKey={uploading} onUploadEvent={handleFileUpload} onClear={() => handleClearUpload("cms_philosophy_img")} />
        </div>
      </div>
    </div>
  );
}
