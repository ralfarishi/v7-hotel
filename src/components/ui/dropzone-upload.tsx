"use client";

import { useState, useRef, useCallback } from "react";
import Image from "next/image";
import { CloudUpload, WarningTriangle, Trash } from "iconoir-react";

interface DropzoneUploadProps {
  label: string;
  value: string;
  onUpload: (file: File) => Promise<void>;
  onClear: () => void;
  isUploading: boolean;
  className?: string;
}

export function DropzoneUpload({
  label,
  value,
  onUpload,
  onClear,
  isUploading,
  className = "",
}: DropzoneUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSelectFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Invalid file type. Please select an image file (PNG, JPG, WEBP, ICO).");
      return;
    }

    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      setError("File is too large. Maximum size allowed is 5MB.");
      return;
    }

    setError("");
    try {
      await onUpload(file);
    } catch (err: any) {
      setError(err.message || "Failed to upload image.");
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      handleSelectFile(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      handleSelectFile(file);
    }
  };

  return (
    <div className={`flex flex-col gap-2 p-4 rounded-card bg-foreground border border-border/40 ${className}`}>
      <span className="text-[10px] uppercase tracking-wider text-muted font-bold">{label}</span>

      {/* Main Dropzone / Preview Area */}
      <div className="flex flex-col gap-3">
        {value && (
          /* Thumbnail preview */
          <div className="flex flex-wrap gap-3 mb-1 animate-fadeIn">
            <div className="relative w-24 h-24 rounded border border-border/70 overflow-hidden bg-surface group/preview shadow-sm">
              <Image src={value} alt={label} fill sizes="96px" className="object-cover" />
              <button
                type="button"
                onClick={onClear}
                className="absolute top-1 right-1 bg-danger text-foreground p-1 rounded-full opacity-0 group-hover/preview:opacity-100 transition-opacity cursor-pointer shadow-sm"
                title="Remove image"
                disabled={isUploading}
              >
                <Trash className="size-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Empty / Dropzone state */}
        <button
          type="button"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-card p-6 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all duration-300 group ${
            isDragging
              ? "border-primary bg-background/95 scale-[1.01] ring-2 ring-primary/15 shadow-sm"
              : "border-border/60 bg-background/10 hover:bg-background/40 hover:border-primary/45"
          }`}
        >
          <CloudUpload
            className={`size-8 text-primary/60 transition-all duration-300 group-hover:text-primary ${
              isDragging ? "scale-110 text-primary animate-pulse" : "group-hover:scale-105"
            }`}
          />
          <span
            className={`text-xs font-bold transition-all duration-300 ${
              isDragging ? "text-primary" : "text-secondary group-hover:text-primary"
            }`}
          >
            {value ? "Drag & drop to replace, or click to browse" : "Drag & drop image here, or click to browse"}
          </span>
          <span className="text-[9px] text-muted group-hover:text-muted/80 transition-colors">
            Supports PNG, JPG, WEBP, ICO (max 5MB)
          </span>
        </button>

        {/* Input file tag hidden */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="image/*"
          aria-label={label}
          className="hidden"
          disabled={isUploading}
        />

        {/* Loading status */}
        {isUploading && (
          <div className="text-[10px] text-primary font-semibold flex items-center gap-1.5 animate-pulse mt-0.5">
            <div className="size-2 bg-primary rounded-full animate-ping" />
            <span>Uploading your image to Supabase...</span>
          </div>
        )}

        {/* Errors */}
        {error && (
          <div className="text-[11px] text-danger font-semibold bg-danger/10 border border-danger/10 px-3 py-2 rounded-badge flex gap-1.5 items-start mt-0.5">
            <WarningTriangle className="size-3.5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </div>
  );
}
