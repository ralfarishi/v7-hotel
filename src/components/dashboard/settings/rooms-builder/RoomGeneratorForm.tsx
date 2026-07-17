"use client";

import { InfoCircle, Plus, Trash, Refresh, Eye } from "iconoir-react";
import { Button } from "@/components/ui/button";
import type { RoomTypeRow } from "./types";

type RoomGeneratorFormProps = {
  roomTypes: RoomTypeRow[];
  isSubmitting: boolean;
  onGenerate: (e: React.FormEvent) => void;
  // Quick Generator fields
  floor: number;
  setFloor: (v: number) => void;
  generationType: "range" | "list";
  setGenerationType: (v: "range" | "list") => void;
  startRoom: string;
  setStartRoom: (v: string) => void;
  endRoom: string;
  setEndRoom: (v: string) => void;
  roomList: string;
  setRoomList: (v: string) => void;
  parity: "all" | "odd" | "even" | "auto_parity";
  setParity: (v: "all" | "odd" | "even" | "auto_parity") => void;
  roomTypeId: string;
  setRoomTypeId: (v: string) => void;

  // Wizard Generator fields
  generatorMode: "single" | "wizard";
  setGeneratorMode: (v: "single" | "wizard") => void;
  startFloor: number;
  setStartFloor: (v: number) => void;
  endFloor: number;
  setEndFloor: (v: number) => void;
  roomsPerFloor: number;
  setRoomsPerFloor: (v: number) => void;
  numberingStyle: "standard" | "padded";
  setNumberingStyle: (v: "standard" | "padded") => void;
  mixedTypes: boolean;
  setMixedTypes: (v: boolean) => void;
  blocks: Array<{ id: string; roomTypeId: string; count: number }>;
  setBlocks: (blocks: Array<{ id: string; roomTypeId: string; count: number }>) => void;
  onPreview: () => void;
  isPreviewMode: boolean;
  onCancelPreview: () => void;
};

export function RoomGeneratorForm({
  roomTypes,
  isSubmitting,
  onGenerate,
  floor,
  setFloor,
  generationType,
  setGenerationType,
  startRoom,
  setStartRoom,
  endRoom,
  setEndRoom,
  roomList,
  setRoomList,
  parity,
  setParity,
  roomTypeId,
  setRoomTypeId,
  generatorMode,
  setGeneratorMode,
  startFloor,
  setStartFloor,
  endFloor,
  setEndFloor,
  roomsPerFloor,
  setRoomsPerFloor,
  numberingStyle,
  setNumberingStyle,
  mixedTypes,
  setMixedTypes,
  blocks,
  setBlocks,
  onPreview,
  isPreviewMode,
  onCancelPreview,
}: RoomGeneratorFormProps) {
  const blockSum = blocks.reduce((acc, b) => acc + b.count, 0);

  const handleAddBlock = () => {
    setBlocks([...blocks, { id: crypto.randomUUID(), roomTypeId: roomTypes[0]?.id || "", count: 1 }]);
  };

  const handleRemoveBlock = (idx: number) => {
    setBlocks(blocks.filter((_, i) => i !== idx));
  };

  const handleBlockChange = (idx: number, field: "roomTypeId" | "count", val: any) => {
    const copy = [...blocks];
    if (field === "roomTypeId") {
      copy[idx].roomTypeId = val as string;
    } else {
      copy[idx].count = Math.max(1, Number(val));
    }
    setBlocks(copy);
  };

  return (
    <div className="bg-foreground border border-border/60 p-6 rounded-card shadow-card flex flex-col gap-5 lg:sticky lg:top-6">
      <h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2">
        Smart Room Generator
      </h3>

      {/* Generator Mode Selector */}
      <div className="grid grid-cols-2 gap-2 p-1 bg-background border border-border/40 rounded-input">
        <button
          type="button"
          onClick={() => {
            setGeneratorMode("single");
            onCancelPreview();
          }}
          className={`py-1.5 text-[10px] font-bold uppercase tracking-wider rounded transition-all cursor-pointer ${
            generatorMode === "single"
              ? "bg-foreground text-secondary shadow-sm"
              : "text-muted hover:text-secondary"
          }`}
        >
          Quick Floor
        </button>
        <button
          type="button"
          onClick={() => {
            setGeneratorMode("wizard");
            onCancelPreview();
          }}
          className={`py-1.5 text-[10px] font-bold uppercase tracking-wider rounded transition-all cursor-pointer ${
            generatorMode === "wizard"
              ? "bg-foreground text-secondary shadow-sm"
              : "text-muted hover:text-secondary"
          }`}
        >
          Multi-Floor Wizard
        </button>
      </div>

      {generatorMode === "single" ? (
        <QuickFloorGenerator
          roomTypes={roomTypes}
          isSubmitting={isSubmitting}
          onGenerate={onGenerate}
          floor={floor}
          setFloor={setFloor}
          generationType={generationType}
          setGenerationType={setGenerationType}
          startRoom={startRoom}
          setStartRoom={setStartRoom}
          endRoom={endRoom}
          setEndRoom={setEndRoom}
          roomList={roomList}
          setRoomList={setRoomList}
          parity={parity}
          setParity={setParity}
          roomTypeId={roomTypeId}
          setRoomTypeId={setRoomTypeId}
        />
      ) : (
        <WizardGenerator
          roomTypes={roomTypes}
          isSubmitting={isSubmitting}
          onPreview={onPreview}
          isPreviewMode={isPreviewMode}
          startFloor={startFloor}
          setStartFloor={setStartFloor}
          endFloor={endFloor}
          setEndFloor={setEndFloor}
          roomsPerFloor={roomsPerFloor}
          setRoomsPerFloor={setRoomsPerFloor}
          numberingStyle={numberingStyle}
          setNumberingStyle={setNumberingStyle}
          mixedTypes={mixedTypes}
          setMixedTypes={setMixedTypes}
          blocks={blocks}
          setBlocks={setBlocks}
          handleAddBlock={handleAddBlock}
          handleRemoveBlock={handleRemoveBlock}
          handleBlockChange={handleBlockChange}
          blockSum={blockSum}
          roomTypeId={roomTypeId}
          setRoomTypeId={setRoomTypeId}
          parity={parity}
          setParity={setParity}
        />
      )}
    </div>
  );
}

function QuickFloorGenerator({
  roomTypes,
  isSubmitting,
  onGenerate,
  floor,
  setFloor,
  generationType,
  setGenerationType,
  startRoom,
  setStartRoom,
  endRoom,
  setEndRoom,
  roomList,
  setRoomList,
  parity,
  setParity,
  roomTypeId,
  setRoomTypeId,
}: any) {
  return (
    <form onSubmit={onGenerate} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="field-floor" className="text-xs uppercase tracking-widest text-muted font-bold">
          Floor
        </label>
        <input
          id="field-floor"
          type="number"
          required
          min={1}
          value={floor}
          onChange={(e) => setFloor(Number(e.target.value))}
          className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="field-roomtype" className="text-xs uppercase tracking-widest text-muted font-bold">
          Room Type
        </label>
        <select
          id="field-roomtype"
          value={roomTypeId}
          onChange={(e) => setRoomTypeId(e.target.value)}
          className="bg-background border border-border/70 rounded-input px-3 h-9 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary w-full"
        >
          {roomTypes.length === 0 ? (
            <option value="">No Active Room Types Available</option>
          ) : (
            roomTypes.map((type: any) => (
              <option key={type.id} value={type.id}>
                {type.name} (Max: {type.capacity} Pax)
              </option>
            ))
          )}
        </select>
      </div>

      <fieldset className="flex flex-col gap-1.5 border-0 p-0 m-0">
        <legend className="text-xs uppercase tracking-widest text-muted font-bold mb-1.5">
          Generation Type
        </legend>
        <div className="grid grid-cols-2 gap-2 p-1 bg-background border border-border/40 rounded-input">
          <button
            type="button"
            onClick={() => setGenerationType("range")}
            className={`py-1.5 text-[10px] font-bold uppercase tracking-wider rounded transition-all cursor-pointer ${
              generationType === "range"
                ? "bg-foreground text-secondary shadow-sm"
                : "text-muted hover:text-secondary"
            }`}
          >
            Number Range
          </button>
          <button
            type="button"
            onClick={() => setGenerationType("list")}
            className={`py-1.5 text-[10px] font-bold uppercase tracking-wider rounded transition-all cursor-pointer ${
              generationType === "list"
                ? "bg-foreground text-secondary shadow-sm"
                : "text-muted hover:text-secondary"
            }`}
          >
            Custom List
          </button>
        </div>
      </fieldset>

      {generationType === "range" ? (
        <div className="grid grid-cols-2 gap-3 animate-fadeIn">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="field-start" className="text-xs uppercase tracking-widest text-muted font-bold">
              Start Number
            </label>
            <input
              id="field-start"
              type="number"
              required
              placeholder="e.g. 101"
              min={1}
              value={startRoom}
              onChange={(e) => setStartRoom(e.target.value)}
              className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="field-end" className="text-xs uppercase tracking-widest text-muted font-bold">
              End Number
            </label>
            <input
              id="field-end"
              type="number"
              required
              placeholder="e.g. 115"
              min={1}
              value={endRoom}
              onChange={(e) => setEndRoom(e.target.value)}
              className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
            />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5 animate-fadeIn">
          <label htmlFor="field-list" className="text-xs uppercase tracking-widest text-muted font-bold">
            Room Numbers
          </label>
          <textarea
            id="field-list"
            required
            placeholder="e.g. 101, 103, 107, 109"
            rows={2}
            value={roomList}
            onChange={(e) => setRoomList(e.target.value)}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary resize-none"
          />
          <span className="text-[10px] text-muted leading-tight">
            Separate multiple room numbers with a comma.
          </span>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="field-parity" className="text-xs uppercase tracking-widest text-muted font-bold">
          Smart Parity Rule
        </label>
        <select
          id="field-parity"
          value={parity}
          onChange={(e) => setParity(e.target.value as any)}
          className="bg-background border border-border/70 rounded-input px-3 h-9 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary w-full"
        >
          <option value="auto_parity">Auto Floor Parity (Recommended)</option>
          <option value="all">All Numbers (No Constraint)</option>
          <option value="odd">Odd Numbers Only</option>
          <option value="even">Even Numbers Only</option>
        </select>
      </div>

      <Button
        type="submit"
        variant="default"
        disabled={isSubmitting || roomTypes.length === 0}
        className="w-full h-10 font-bold uppercase tracking-wider text-xs flex items-center justify-center gap-1.5 mt-2 animate-fadeIn"
      >
        <Plus className="size-4" />
        {isSubmitting ? "Generating..." : "Generate Rooms"}
      </Button>
    </form>
  );
}

function WizardGenerator({
  roomTypes,
  isSubmitting,
  onPreview,
  isPreviewMode,
  startFloor,
  setStartFloor,
  endFloor,
  setEndFloor,
  roomsPerFloor,
  setRoomsPerFloor,
  numberingStyle,
  setNumberingStyle,
  mixedTypes,
  setMixedTypes,
  blocks,
  setBlocks,
  handleAddBlock,
  handleRemoveBlock,
  handleBlockChange,
  blockSum,
  roomTypeId,
  setRoomTypeId,
  parity,
  setParity,
}: any) {
  return (
    <div className="flex flex-col gap-4 animate-fadeIn">
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-startfloor" className="text-xs uppercase tracking-widest text-muted font-bold">
            Start Floor
          </label>
          <input
            id="field-startfloor"
            type="number"
            required
            min={1}
            value={startFloor}
            onChange={(e) => setStartFloor(Number(e.target.value))}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-endfloor" className="text-xs uppercase tracking-widest text-muted font-bold">
            End Floor
          </label>
          <input
            id="field-endfloor"
            type="number"
            required
            min={1}
            value={endFloor}
            onChange={(e) => setEndFloor(Number(e.target.value))}
            className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="field-roomsperfloor" className="text-xs uppercase tracking-widest text-muted font-bold">
          Rooms Per Floor
        </label>
        <input
          id="field-roomsperfloor"
          type="number"
          required
          min={1}
          max={100}
          value={roomsPerFloor}
          onChange={(e) => setRoomsPerFloor(Number(e.target.value))}
          className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-numstyle" className="text-xs uppercase tracking-widest text-muted font-bold">
            Numbering Style
          </label>
          <select
            id="field-numstyle"
            value={numberingStyle}
            onChange={(e) => setNumberingStyle(e.target.value as any)}
            className="bg-background border border-border/70 rounded-input px-3 h-9 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary w-full"
          >
            <option value="standard">Standard (101)</option>
            <option value="padded">Padded (1001)</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-wizardparity" className="text-xs uppercase tracking-widest text-muted font-bold">
            Smart Parity
          </label>
          <select
            id="field-wizardparity"
            value={parity}
            onChange={(e) => setParity(e.target.value as any)}
            className="bg-background border border-border/70 rounded-input px-3 h-9 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary w-full"
          >
            <option value="auto_parity">Auto Floor Parity</option>
            <option value="all">All Numbers</option>
            <option value="odd">Odd Only</option>
            <option value="even">Even Only</option>
          </select>
        </div>
      </div>

      {/* Mixed Types Toggle */}
      <div className="flex items-center gap-2 border-t border-border/15 pt-3 mt-1 select-none">
        <input
          id="field-mixedtypes"
          type="checkbox"
          checked={mixedTypes}
          onChange={(e) => setMixedTypes(e.target.checked)}
          className="accent-primary size-4 cursor-pointer"
        />
        <label htmlFor="field-mixedtypes" className="text-xs font-bold text-secondary uppercase tracking-widest cursor-pointer">
          Mixed Room Types
        </label>
      </div>

      {/* Sequential Block Builder */}
      {mixedTypes ? (
        <div className="flex flex-col gap-3 border-t border-border/15 pt-3 animate-fadeIn">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-muted font-bold">Sequential Blocks</span>
            <button
              type="button"
              onClick={handleAddBlock}
              className="text-[9px] uppercase tracking-wider font-bold text-primary hover:text-primary-hover flex items-center gap-0.5 cursor-pointer"
            >
              <Plus className="size-3" /> Add Block
            </button>
          </div>

          <div className="flex flex-col gap-2 max-h-40 overflow-y-auto pr-1">
            {blocks.map((block: any, idx: number) => (
              <div key={block.id} className="flex items-center gap-2 bg-background p-2 rounded border border-border/40 animate-fadeIn">
                <select
                  aria-label={`Block ${idx + 1} room type`}
                  value={block.roomTypeId}
                  onChange={(e) => handleBlockChange(idx, "roomTypeId", e.target.value)}
                  className="bg-foreground border border-border/50 rounded-input px-2 py-1 text-[10px] font-semibold text-secondary focus-visible:outline-none flex-1"
                >
                  {roomTypes.map((type: any) => (
                    <option key={type.id} value={type.id}>
                      {type.name}
                    </option>
                  ))}
                </select>
                <input
                  aria-label={`Block ${idx + 1} quantity`}
                  type="number"
                  min={1}
                  required
                  value={block.count}
                  onChange={(e) => handleBlockChange(idx, "count", e.target.value)}
                  className="bg-foreground border border-border/50 rounded-input px-2 py-1 text-[10px] font-semibold text-secondary focus-visible:outline-none w-14 text-center"
                  placeholder="Qty"
                />
                <button
                  type="button"
                  aria-label={`Remove block ${idx + 1}`}
                  disabled={blocks.length <= 1}
                  onClick={() => handleRemoveBlock(idx)}
                  className="text-danger disabled:opacity-30 p-1 hover:bg-danger/5 rounded cursor-pointer"
                >
                  <Trash className="size-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Status helper text */}
          <div className="text-[10px] text-muted flex items-start gap-1 bg-background/50 p-2.5 rounded border border-border/30">
            <InfoCircle className="size-3.5 text-primary shrink-0 mt-0.5" />
            <span>
              Block counts sum: <b>{blockSum}</b> / {roomsPerFloor} rooms per floor.
              Sequence repeats to fill remaining rooms.
            </span>
          </div>
        </div>
      ) : (
        // Fallback select if not mixed
        <div className="flex flex-col gap-1.5 animate-fadeIn">
          <label htmlFor="field-wizardtype" className="text-xs uppercase tracking-widest text-muted font-bold">
            Default Room Type
          </label>
          <select
            id="field-wizardtype"
            value={roomTypeId}
            onChange={(e) => setRoomTypeId(e.target.value)}
            className="bg-background border border-border/70 rounded-input px-3 h-9 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary w-full"
          >
            {roomTypes.map((type: any) => (
              <option key={type.id} value={type.id}>
                {type.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Trigger button */}
      <Button
        type="button"
        onClick={onPreview}
        disabled={isSubmitting || roomTypes.length === 0}
        className="w-full h-10 font-bold uppercase tracking-wider text-xs flex items-center justify-center gap-1.5 mt-2 bg-primary hover:bg-primary-hover text-foreground cursor-pointer"
      >
        {isPreviewMode ? <Refresh className="size-4 animate-spin-once" /> : <Eye className="size-4" />}
        {isPreviewMode ? "Update Preview" : "Preview Layout"}
      </Button>
    </div>
  );
}
