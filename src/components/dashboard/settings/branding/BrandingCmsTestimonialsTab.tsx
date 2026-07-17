import { Plus, Trash } from "iconoir-react";

interface BrandingCmsTestimonialsTabProps {
  testimonials: Array<{ quote: string; name: string; origin: string; stars: number }>;
  handleAddTestimonial: () => void;
  handleRemoveTestimonial: (index: number) => void;
  handleTestimonialChange: (index: number, field: string, val: string | number) => void;
}

export function BrandingCmsTestimonialsTab({
  testimonials, handleAddTestimonial, handleRemoveTestimonial, handleTestimonialChange
}: BrandingCmsTestimonialsTabProps) {
  return (
    <div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
      <div className="flex items-center justify-between border-b border-border/20 pb-2">
        <h3 className="text-xs uppercase tracking-widest text-primary font-bold">
          Guest Voices & Reviews
        </h3>
        <button
          type="button"
          onClick={handleAddTestimonial}
          className="flex items-center gap-1 text-[10px] uppercase tracking-wider font-bold text-primary hover:text-primary-hover border border-border/30 hover:bg-surface/20 px-3 py-1.5 rounded-input"
        >
          <Plus className="size-3" /> Add Voice
        </button>
      </div>

      <div className="flex flex-col gap-4">
        {testimonials.map((t, idx) => {
          const uniqueKey = t.name ? `${t.name}-${idx}` : `testimonial-${idx}`;
          return (
          <div key={uniqueKey} className="bg-background p-4 rounded-card border border-border/40 flex flex-col gap-3 relative">
            <button
              type="button"
              onClick={() => handleRemoveTestimonial(idx)}
              className="absolute top-4 right-4 text-danger hover:text-danger/80"
              title="Remove Testimonial"
            >
              <Trash className="size-4" />
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`field-t-name-${idx}`} className="text-[9px] uppercase tracking-wider text-muted font-bold">Guest Name</label>
                <input id={`field-t-name-${idx}`}
                  type="text"
                  value={t.name}
                  onChange={(e) => handleTestimonialChange(idx, "name", e.target.value)}
                  className="bg-foreground border border-border/60 rounded-input px-2.5 py-1.5 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`field-t-origin-${idx}`} className="text-[9px] uppercase tracking-wider text-muted font-bold">Origin Location</label>
                <input id={`field-t-origin-${idx}`}
                  type="text"
                  value={t.origin}
                  onChange={(e) => handleTestimonialChange(idx, "origin", e.target.value)}
                  className="bg-foreground border border-border/60 rounded-input px-2.5 py-1.5 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
                  required
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`field-t-stars-${idx}`} className="text-[9px] uppercase tracking-wider text-muted font-bold">Star Rating</label>
                <select id={`field-t-stars-${idx}`}
                  value={t.stars}
                  onChange={(e) => handleTestimonialChange(idx, "stars", parseInt(e.target.value))}
                  className="bg-foreground border border-border/60 rounded-input px-2.5 py-1.5 text-xs font-semibold text-secondary focus-visible:outline-none"
                >
                  <option value={5}>5 Stars</option>
                  <option value={4}>4 Stars</option>
                  <option value={3}>3 Stars</option>
                  <option value={2}>2 Stars</option>
                  <option value={1}>1 Star</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-3">
                <label htmlFor={`field-t-quote-${idx}`} className="text-[9px] uppercase tracking-wider text-muted font-bold">Guest Quote / Review Text</label>
                <textarea id={`field-t-quote-${idx}`}
                  value={t.quote}
                  onChange={(e) => handleTestimonialChange(idx, "quote", e.target.value)}
                  className="bg-foreground border border-border/60 rounded-input px-2.5 py-1.5 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary h-16"
                  required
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
