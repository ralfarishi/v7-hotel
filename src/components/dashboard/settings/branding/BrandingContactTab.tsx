interface BrandingContactTabProps {
  phone: string;
  setPhone: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  address: string;
  setAddress: (v: string) => void;
  mapsEmbed: string;
  setMapsEmbed: (v: string) => void;
}

/** Extracts the embed src URL from a full <iframe> string, or returns the string as-is if it's already a URL. */
const extractMapSrc = (input: string): string => {
  const trimmed = input.trim();
  if (!trimmed) return "";
  // If it looks like an iframe tag, extract the src attribute
  const match = trimmed.match(/src="([^"]+)"/);
  if (match) return match[1];
  // Otherwise assume it's already a plain URL
  return trimmed;
};

export function BrandingContactTab({
  phone, setPhone,
  email, setEmail,
  address, setAddress,
  mapsEmbed, setMapsEmbed
}: BrandingContactTabProps) {
  const handleMapsChange = (raw: string) => {
    setMapsEmbed(extractMapSrc(raw));
  };

  return (
    <div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
      <h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2">
        Contact details & Integrations
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-phone" className="text-[10px] uppercase tracking-wider text-muted font-bold">Contact Telephone</label>
          <input id="field-phone"
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-email" className="text-[10px] uppercase tracking-wider text-muted font-bold">Contact Email</label>
          <input id="field-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="field-address" className="text-[10px] uppercase tracking-wider text-muted font-bold">Physical Address</label>
          <input id="field-address"
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
            required
          />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="field-maps" className="text-[10px] uppercase tracking-wider text-muted font-bold">
            Google Maps Embed
          </label>
          <p className="text-[10px] text-muted -mt-0.5">
            Paste the full <code className="bg-surface px-1 py-0.5 rounded text-primary">&lt;iframe&gt;</code> code from Google Maps "Share → Embed a map", or just the <code className="bg-surface px-1 py-0.5 rounded text-primary">src</code> URL. The URL will be extracted automatically.
          </p>
          <textarea
            id="field-maps"
            rows={3}
            value={mapsEmbed}
            onChange={(e) => handleMapsChange(e.target.value)}
            placeholder={`Paste either:\n<iframe src="https://www.google.com/maps/embed?pb=..." ...></iframe>\nor just the URL: https://www.google.com/maps/embed?pb=...`}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary resize-none font-mono"
          />
          {mapsEmbed && (
            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] text-muted uppercase tracking-wider font-bold">Stored URL</span>
              <p className="text-[10px] text-secondary font-mono break-all bg-surface/40 border border-border/30 rounded-input px-2 py-1.5 leading-relaxed">
                {mapsEmbed}
              </p>
              <span className="text-[10px] text-muted uppercase tracking-wider font-bold mt-1">Live Preview</span>
              <div className="rounded-input overflow-hidden border border-border/40 bg-surface/20">
              <iframe
                  src={mapsEmbed}
                  width="100%"
                  height="220"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  title="Google Maps Preview"
                  sandbox="allow-scripts"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

