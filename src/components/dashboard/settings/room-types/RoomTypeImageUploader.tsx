"use client";

import Image from "next/image";
import { Xmark, CloudUpload, WarningTriangle } from "iconoir-react";
import type { ImageItem } from "./types";

type RoomTypeImageUploaderProps = {
  images: ImageItem[];
  isDragging: boolean;
  uploadProgress: string;
  uploadError: string;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveImage: (index: number) => void;
};

export function RoomTypeImageUploader({
  images,
  isDragging,
  uploadProgress,
  uploadError,
  fileInputRef,
  onDragOver,
  onDragLeave,
  onDrop,
  onFileChange,
  onRemoveImage,
}: RoomTypeImageUploaderProps) {
  return (
    <div className="flex flex-col gap-3 border-t border-border/20 pt-4">
      <label htmlFor="room-gallery-input" className="text-xs uppercase tracking-widest text-muted font-bold">Room Gallery Images</label>

      {/* Image Previews */}
      {images.length > 0 && (
        <div className="flex flex-wrap gap-3 mb-2 animate-fadeIn">
          {images.map((img, idx) => {
            const srcUrl = img.type === "existing" ? img.url : img.previewUrl;
            return (
              <div key={srcUrl} className="relative w-24 h-24 rounded border border-border/70 overflow-hidden bg-surface group">
                <Image src={srcUrl} alt={`room-img-${idx}`} fill sizes="96px" className="object-cover" />
                <button
                  type="button"
                  onClick={() => onRemoveImage(idx)}
                  className="absolute top-1 right-1 bg-danger text-foreground p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow-sm"
                  title="Remove image"
                >
                  <Xmark className="size-3" />
                </button>
                {img.type === "new" && (
                  <span className="absolute bottom-1 left-1 right-1 bg-primary/80 text-foreground text-[8px] font-bold text-center uppercase tracking-wider py-0.5 rounded-sm">
                    Pending
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Upload Dragzone */}
      <button
        id="room-gallery-input"
        type="button"
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-card p-8 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all duration-300 group ${
          isDragging
            ? "border-primary bg-background/95 scale-[1.02] shadow-md ring-2 ring-primary/20"
            : "border-border/60 bg-background/20 hover:bg-background/80 hover:border-primary/45 hover:-translate-y-0.5 hover:shadow-sm active:translate-y-0"
        }`}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={onFileChange}
          accept="image/*"
          aria-label="Upload room images"
          className="hidden"
        />
        <CloudUpload
          className={`size-9 text-primary/60 transition-all duration-300 group-hover:text-primary ${
            isDragging ? "scale-120 text-primary animate-bounce" : "group-hover:scale-110"
          }`}
        />
        <span
          className={`text-xs font-bold transition-all duration-300 ${
            isDragging ? "text-primary scale-105" : "text-secondary group-hover:text-primary"
          }`}
        >
          {isDragging ? "Drop your room image here!" : "Drag & drop room image here, or click to browse"}
        </span>
        <span className="text-[10px] text-muted group-hover:text-muted/80 transition-colors">
          Supports PNG, JPG, WEBP (max 5MB)
        </span>
      </button>

      {uploadProgress && (
        <div className="text-[10px] text-primary font-semibold animate-pulse mt-1">
          {uploadProgress}
        </div>
      )}

      {uploadError && (
        <div className="text-[11px] text-danger font-semibold bg-[#F9EBEB] border border-danger/10 px-3 py-2 rounded-badge flex gap-1.5 items-start mt-1">
          <WarningTriangle className="size-3.5 shrink-0 mt-0.5" />
          <span>{uploadError}</span>
        </div>
      )}
    </div>
  );
}
