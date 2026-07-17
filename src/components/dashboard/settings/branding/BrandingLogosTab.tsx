import { DropzoneUpload } from "@/components/ui/dropzone-upload";

export const UploaderInput = ({
  label, value, uploadKey, uploadingKey, onUploadEvent, onClear,
}: {
  label: string;
  value: string;
  uploadKey: string;
  uploadingKey: string | null;
  onUploadEvent: (e: React.ChangeEvent<HTMLInputElement>, targetKey: string) => Promise<void>;
  onClear: () => void;
}) => {
  const handleUpload = async (file: File) => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(file);
    const input = document.createElement("input");
    input.type = "file";
    input.files = dataTransfer.files;
    const event = { target: input } as unknown as React.ChangeEvent<HTMLInputElement>;
    await onUploadEvent(event, uploadKey);
  };
  return (
    <DropzoneUpload
      label={label}
      value={value}
      onUpload={handleUpload}
      onClear={onClear}
      isUploading={uploadingKey === uploadKey}
    />
  );
};

interface BrandingLogosTabProps {
  logoUrl: string | null;
  invoiceLogoUrl: string | null;
  uploading: string | null;
  handleFileUpload: (e: React.ChangeEvent<HTMLInputElement>, targetKey: string) => Promise<void>;
  handleClearUpload: (key: string) => void;
}

export function BrandingLogosTab({
  logoUrl, invoiceLogoUrl, uploading, handleFileUpload, handleClearUpload
}: BrandingLogosTabProps) {
  return (
    <div className="bg-foreground border border-border/60 p-6 rounded-card flex flex-col gap-4">
      <h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2">
        Logo Assets & Graphics
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <UploaderInput label="Primary Brand Logo (Navbar)" value={logoUrl || ""} uploadKey="logo" uploadingKey={uploading} onUploadEvent={handleFileUpload} onClear={() => handleClearUpload("logo")} />
        <UploaderInput label="Invoice Branding Logo (PDF)" value={invoiceLogoUrl || ""} uploadKey="invoice_logo" uploadingKey={uploading} onUploadEvent={handleFileUpload} onClear={() => handleClearUpload("invoice_logo")} />
      </div>
    </div>
  );
}
