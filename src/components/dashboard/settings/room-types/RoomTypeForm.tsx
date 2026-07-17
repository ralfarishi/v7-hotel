"use client";

import { useState, useRef, useEffect } from "react";
import { WarningTriangle } from "iconoir-react";
import { Button } from "@/components/ui/button";
import { createRoomType, updateRoomType } from "@/actions/rooms";
import { createClient } from "@/lib/supabase/client";
import { RoomTypeRow, ImageItem } from "./types";
import { RoomTypeBasicFields } from "./RoomTypeBasicFields";
import { RoomTypeImageUploader } from "./RoomTypeImageUploader";

type RoomTypeFormProps = {
  editingType: RoomTypeRow | null;
  onClose: () => void;
  onSuccess: () => void;
};

export function RoomTypeForm({ editingType, onClose, onSuccess }: RoomTypeFormProps) {
  // Form states initialized on mount
  const [name, setName] = useState(editingType ? editingType.name : "");
  const [description, setDescription] = useState(editingType ? (editingType.description || "") : "");
  const [basePrice, setBasePrice] = useState<number>(editingType ? parseFloat(editingType.basePrice) : 500000);
  const [capacity, setCapacity] = useState<number>(editingType ? editingType.capacity : 2);
  const [amenitiesStr, setAmenitiesStr] = useState(
    editingType
      ? (editingType.amenities ? editingType.amenities.join(", ") : "")
      : "WiFi, AC, Smart TV, Mini Bar"
  );
  const [images, setImages] = useState<ImageItem[]>(
    editingType
      ? (editingType.imageUrls || []).map((url) => ({ type: "existing", url }))
      : []
  );
  const [isActive, setIsActive] = useState(editingType ? editingType.isActive : true);

  // Status/Error states
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // File Upload states
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");
  const [uploadError, setUploadError] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Revoke object URLs on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      images.forEach((img) => {
        if (img.type === "new") {
          URL.revokeObjectURL(img.previewUrl);
        }
      });
    };
  }, [images]);

  const handleSelectFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setUploadError("Invalid file type. Please select an image file (PNG, JPG, WEBP).");
      return;
    }

    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      setUploadError("File is too large. Maximum size allowed is 5MB.");
      return;
    }

    setUploadError("");
    const previewUrl = URL.createObjectURL(file);
    const newId = Math.random().toString(36).substring(2, 9);

    setImages((prev) => [
      ...prev,
      { type: "new", file, id: newId, previewUrl },
    ]);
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

  const handleRemoveImage = (indexToRemove: number) => {
    const targetImg = images[indexToRemove];
    if (targetImg.type === "new") {
      URL.revokeObjectURL(targetImg.previewUrl);
    }
    setImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const uploadNewFiles = async (newImages: { file: File }[]): Promise<string[]> => {
    const supabase = createClient();
    setUploadProgress(`Uploading ${newImages.length} image(s)...`);

    const uploadedUrls = await Promise.all(
      newImages.map(async ({ file }) => {
        const fileExt = file.name.split(".").pop();
        const fileName = `room_${Math.random().toString(36).substring(2, 10)}_${Date.now()}.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadErr } = await supabase.storage
          .from("room-images")
          .upload(filePath, file, {
            cacheControl: "3600",
            upsert: false,
          });

        if (uploadErr) {
          throw new Error(`Failed to upload ${file.name}: ${uploadErr.message}`);
        }

        const { data: { publicUrl } } = supabase.storage
          .from("room-images")
          .getPublicUrl(filePath);

        return publicUrl;
      })
    );

    return uploadedUrls;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setUploadError("");
    setIsSubmitting(true);

    const parsedAmenities = amenitiesStr
      .split(",")
      .map((a) => a.trim())
      .filter((a) => a.length > 0);

    try {
      // 1. Separate existing and new images
      const existingUrls = images
        .filter((img): img is { type: "existing"; url: string } => img.type === "existing")
        .map((img) => img.url);

      const newImageFiles = images
        .filter((img): img is { type: "new"; file: File; id: string; previewUrl: string } => img.type === "new");

      // 2. Upload new files if any
      let newUrls: string[] = [];
      if (newImageFiles.length > 0) {
        newUrls = await uploadNewFiles(newImageFiles);
      }

      // 3. Combine URLs
      let finalUrls = [...existingUrls, ...newUrls];

      // 4. Placeholder fallback if no images are uploaded
      if (finalUrls.length === 0) {
        const placeholderUrl = "https://placehold.co/600x400/E4DDD2/3B2314?text=No+Room+Image+Yet";
        finalUrls = [placeholderUrl];
      }

      // 5. Call DB Server Action
      if (editingType) {
        const res = await updateRoomType({
          id: editingType.id,
          name: name.trim(),
          description: description.trim() || null,
          basePrice,
          capacity,
          amenities: parsedAmenities,
          imageUrls: finalUrls,
          isActive,
        });

        if ("error" in res && res.error) {
          setError(res.error.message);
        } else {
          newImageFiles.forEach((img) => URL.revokeObjectURL(img.previewUrl));
          onSuccess();
        }
      } else {
        const res = await createRoomType({
          name: name.trim(),
          description: description.trim() || null,
          basePrice,
          capacity,
          amenities: parsedAmenities,
          imageUrls: finalUrls,
          isActive,
        });

        if ("error" in res && res.error) {
          setError(res.error.message);
        } else {
          newImageFiles.forEach((img) => URL.revokeObjectURL(img.previewUrl));
          onSuccess();
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An unexpected error occurred";
      setError(`${msg}. Make sure the Supabase "room-images" public bucket exists and has correct policies.`);
    } finally {
      setIsSubmitting(false);
      setUploadProgress("");
    }
  };

  return (
    <div className="bg-foreground border border-border/60 p-6 rounded-card shadow-card flex flex-col gap-5">
      <h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2">
        {editingType ? `Edit Room Type: ${editingType.name}` : "Create New Room Type"}
      </h3>

      {error && (
        <div className="bg-[#F9EBEB] border border-danger/25 text-danger p-4 rounded-card text-xs font-semibold flex items-center gap-2">
          <WarningTriangle className="size-4 shrink-0" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <RoomTypeBasicFields
          name={name}
          setName={setName}
          basePrice={basePrice}
          setBasePrice={setBasePrice}
          capacity={capacity}
          setCapacity={setCapacity}
          amenitiesStr={amenitiesStr}
          setAmenitiesStr={setAmenitiesStr}
          isActive={isActive}
          setIsActive={setIsActive}
          description={description}
          setDescription={setDescription}
        />

        <RoomTypeImageUploader
          images={images}
          isDragging={isDragging}
          uploadProgress={uploadProgress}
          uploadError={uploadError}
          fileInputRef={fileInputRef}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onFileChange={handleFileChange}
          onRemoveImage={handleRemoveImage}
        />

        {/* Form actions */}
        <div className="flex items-center justify-end gap-3 border-t border-border/20 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Dismiss
          </Button>
          <Button type="submit" variant="default" disabled={isSubmitting}>
            {isSubmitting ? "Processing..." : editingType ? "Update Details" : "Create Room Type"}
          </Button>
        </div>
      </form>
    </div>
  );
}
