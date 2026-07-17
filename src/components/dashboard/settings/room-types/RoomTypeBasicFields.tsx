"use client";

type RoomTypeBasicFieldsProps = {
  name: string;
  setName: (v: string) => void;
  basePrice: number;
  setBasePrice: (v: number) => void;
  capacity: number;
  setCapacity: (v: number) => void;
  amenitiesStr: string;
  setAmenitiesStr: (v: string) => void;
  isActive: boolean;
  setIsActive: (v: boolean) => void;
  description: string;
  setDescription: (v: string) => void;
};

export function RoomTypeBasicFields({
  name,
  setName,
  basePrice,
  setBasePrice,
  capacity,
  setCapacity,
  amenitiesStr,
  setAmenitiesStr,
  isActive,
  setIsActive,
  description,
  setDescription,
}: RoomTypeBasicFieldsProps) {
  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-49ee30" className="text-xs uppercase tracking-widest text-muted font-bold">Name</label>
          <input id="field-49ee30"
            type="text"
            required
            placeholder="e.g. Deluxe Suite"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-7a34ab" className="text-xs uppercase tracking-widest text-muted font-bold">Base Price (Rp)</label>
          <input id="field-7a34ab"
            type="number"
            required
            min={0}
            value={basePrice}
            onChange={(e) => setBasePrice(Number(e.target.value))}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-440021" className="text-xs uppercase tracking-widest text-muted font-bold">Capacity (Guests)</label>
          <input id="field-440021"
            type="number"
            required
            min={1}
            value={capacity}
            onChange={(e) => setCapacity(Number(e.target.value))}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 flex flex-col gap-1.5">
          <label htmlFor="field-ebd423" className="text-xs uppercase tracking-widest text-muted font-bold">Amenities (comma-separated)</label>
          <input id="field-ebd423"
            type="text"
            placeholder="WiFi, AC, Mini Bar, Balcony"
            value={amenitiesStr}
            onChange={(e) => setAmenitiesStr(e.target.value)}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-2f56e9" className="text-xs uppercase tracking-widest text-muted font-bold">Active Status</label>
          <select id="field-2f56e9"
            value={isActive ? "true" : "false"}
            onChange={(e) => setIsActive(e.target.value === "true")}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          >
            <option value="true">Active (Visible)</option>
            <option value="false">Inactive (Hidden)</option>
          </select>
        </div>
      </div>

      {/* Description */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="field-b5a7ad" className="text-xs uppercase tracking-widest text-muted font-bold">Description</label>
        <textarea id="field-b5a7ad"
          placeholder="Short description of the room layout, views, and unique features..."
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary resize-none"
        />
      </div>
    </>
  );
}
