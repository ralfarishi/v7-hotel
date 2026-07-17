import { UploaderInput } from "./BrandingLogosTab";

interface BrandingSeoTabProps {
  seoTitle: string;
  setSeoTitle: (v: string) => void;
  seoDescription: string;
  setSeoDescription: (v: string) => void;
  seoKeywords: string;
  setSeoKeywords: (v: string) => void;
  seoFavicon: string | null;
  seoShareImage: string | null;
  headScripts: string;
  setHeadScripts: (v: string) => void;
  bodyScripts: string;
  setBodyScripts: (v: string) => void;
  uploading: string | null;
  handleFileUpload: (e: React.ChangeEvent<HTMLInputElement>, targetKey: string) => Promise<void>;
  handleClearUpload: (key: string) => void;
}

export function BrandingSeoTab({
  seoTitle, setSeoTitle,
  seoDescription, setSeoDescription,
  seoKeywords, setSeoKeywords,
  seoFavicon, seoShareImage,
  headScripts, setHeadScripts,
  bodyScripts, setBodyScripts,
  uploading, handleFileUpload, handleClearUpload
}: BrandingSeoTabProps) {
  return (
    <div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
      <h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2">
        SEO Parameters & Code Injection
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="field-seo-title" className="text-[10px] uppercase tracking-wider text-muted font-bold">Meta Title</label>
          <input id="field-seo-title"
            type="text"
            value={seoTitle}
            onChange={(e) => setSeoTitle(e.target.value)}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="field-seo-desc" className="text-[10px] uppercase tracking-wider text-muted font-bold">Meta Description</label>
          <textarea id="field-seo-desc"
            value={seoDescription}
            onChange={(e) => setSeoDescription(e.target.value)}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary h-20"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="field-seo-key" className="text-[10px] uppercase tracking-wider text-muted font-bold">Meta Keywords (comma separated)</label>
          <input id="field-seo-key"
            type="text"
            value={seoKeywords}
            onChange={(e) => setSeoKeywords(e.target.value)}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          />
        </div>
        <UploaderInput label="Favicon Icon (.ico/.png)" value={seoFavicon || ""} uploadKey="seo_favicon" uploadingKey={uploading} onUploadEvent={handleFileUpload} onClear={() => handleClearUpload("seo_favicon")} />
        <UploaderInput label="SEO Social Share Image (OG Image)" value={seoShareImage || ""} uploadKey="seo_share" uploadingKey={uploading} onUploadEvent={handleFileUpload} onClear={() => handleClearUpload("seo_share")} />

        <div className="flex flex-col gap-1.5 sm:col-span-2 border-t border-border/30 pt-4 mt-2">
          <label htmlFor="field-head" className="text-[10px] uppercase tracking-wider text-primary font-bold">Head Script Injector</label>
          <textarea id="field-head"
            value={headScripts}
            onChange={(e) => setHeadScripts(e.target.value)}
            placeholder="e.g. Google Tag Manager or tracking scripts"
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-mono text-secondary focus-visible:outline-none focus-visible:border-primary h-20"
          />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="field-body" className="text-[10px] uppercase tracking-wider text-primary font-bold">Body Script Injector</label>
          <textarea id="field-body"
            value={bodyScripts}
            onChange={(e) => setBodyScripts(e.target.value)}
            placeholder="e.g. Customer Support live chat widgets"
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-mono text-secondary focus-visible:outline-none focus-visible:border-primary h-20"
          />
        </div>
      </div>
    </div>
  );
}
