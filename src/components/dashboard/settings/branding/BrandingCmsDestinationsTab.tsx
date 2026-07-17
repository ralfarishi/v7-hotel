import { UploaderInput } from "./BrandingLogosTab";

interface BrandingCmsDestinationsTabProps {
  destinations: Array<{ title: string; category: string; distance: string; imageUrl: string }>;
  handleDestinationChange: (index: number, field: string, val: string) => void;
  uploading: string | null;
  handleFileUpload: (e: React.ChangeEvent<HTMLInputElement>, targetKey: string) => Promise<void>;
  handleClearUpload: (key: string) => void;
}

export function BrandingCmsDestinationsTab({
  destinations, handleDestinationChange, uploading, handleFileUpload, handleClearUpload
}: BrandingCmsDestinationsTabProps) {
  return (
    <div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
      <h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2">
        Neighborhood & Destinations
      </h3>
      <div className="flex flex-col gap-4">
        {destinations.map((d, idx) => {
          const uniqueKey = d.title ? `${d.title}-${idx}` : `destination-${idx}`;
          return (
          <div key={uniqueKey} className="bg-background p-4 rounded-card border border-border/40 flex flex-col gap-3">
            <h4 className="text-[10px] font-bold text-muted uppercase tracking-wider">Destination {idx + 1}</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`field-d-title-${idx}`} className="text-[9px] uppercase tracking-wider text-muted font-bold">Title</label>
                <input id={`field-d-title-${idx}`}
                  type="text"
                  value={d.title}
                  onChange={(e) => handleDestinationChange(idx, "title", e.target.value)}
                  className="bg-foreground border border-border/60 rounded-input px-2.5 py-1.5 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`field-d-cat-${idx}`} className="text-[9px] uppercase tracking-wider text-muted font-bold">Category</label>
                <input id={`field-d-cat-${idx}`}
                  type="text"
                  value={d.category}
                  onChange={(e) => handleDestinationChange(idx, "category", e.target.value)}
                  className="bg-foreground border border-border/60 rounded-input px-2.5 py-1.5 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`field-d-dist-${idx}`} className="text-[9px] uppercase tracking-wider text-muted font-bold">Distance</label>
                <input id={`field-d-dist-${idx}`}
                  type="text"
                  value={d.distance}
                  onChange={(e) => handleDestinationChange(idx, "distance", e.target.value)}
                  className="bg-foreground border border-border/60 rounded-input px-2.5 py-1.5 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
                  required
                />
              </div>
              <div className="sm:col-span-3">
                <UploaderInput 
                  label={`Image (Destination ${idx + 1})`} 
                  value={d.imageUrl || ""} 
                  uploadKey={`cms_destination_img_${idx}`} 
                  uploadingKey={uploading} 
                  onUploadEvent={handleFileUpload} 
                  onClear={() => handleClearUpload(`cms_destination_img_${idx}`)} 
                />
              </div>
            </div>
          </div>
          );
        })}
      </div>
    </div>
  );
}
