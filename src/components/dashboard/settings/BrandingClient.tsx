"use client";
import { BrandingThemeTab } from './branding/BrandingThemeTab';
import { BrandingLogosTab } from './branding/BrandingLogosTab';
import { BrandingContactTab } from './branding/BrandingContactTab';
import { BrandingSeoTab } from './branding/BrandingSeoTab';
import { BrandingCmsHeroTab } from './branding/BrandingCmsHeroTab';
import { BrandingCmsPhilosophyTab } from './branding/BrandingCmsPhilosophyTab';
import { BrandingCmsTestimonialsTab } from './branding/BrandingCmsTestimonialsTab';
import { BrandingCmsDestinationsTab } from './branding/BrandingCmsDestinationsTab';

import { useState } from "react";
import { InfoCircle, Upload, Plus, Trash, HelpCircle, Palette, MediaImage, MapPin, Globe, Home, Journal, ChatBubble } from "iconoir-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { DropzoneUpload } from "@/components/ui/dropzone-upload";

type HotelSettingRow = {
  key: string;
  value: string;
  description: string | null;
};

interface BrandingClientProps {
  settings: HotelSettingRow[];
  onSave: (updatedSettings: Record<string, string>) => Promise<unknown>;
  isSaving: boolean;
}

const SIDEBAR_TABS = [
  { id: "theme", label: "Branding Theme", icon: Palette },
  { id: "logos", label: "Logo & Graphics", icon: MediaImage },
  { id: "contact", label: "Contact Details", icon: MapPin },
  { id: "seo", label: "SEO & Scripts", icon: Globe },
  { id: "cms_hero", label: "CMS Hero", icon: Home },
  { id: "cms_philosophy", label: "CMS Philosophy", icon: Journal },
  { id: "cms_testimonials", label: "CMS Testimonials", icon: ChatBubble },
  { id: "cms_destinations", label: "CMS Destinations", icon: MapPin },
] as const;

const parseJsonSafe = <T,>(str: string, fallback: T): T => {
  if (!str) return fallback;
  try {
    const parsed = JSON.parse(str);
    if (Array.isArray(parsed) && parsed.length === 0) return fallback;
    return parsed as T;
  } catch {
    return fallback;
  }
};

const DEFAULT_HERO = {
  overline: "Welcome to v7 Hotel · Seminyak, Bali",
  headline: "A Sanctuary of Quiet Elegance",
  subheadline: "Indulge in a boutique experience where Indonesian heritage meets modern refinement.",
  primaryCtaText: "Book a Stay",
  primaryCtaUrl: "/booking",
  secondaryCtaText: "Explore Rooms",
  secondaryCtaUrl: "/rooms",
  bgImageUrl: "/images/landing/hero-bg.png",
};

const DEFAULT_PHILOSOPHY = {
  overline: "The Philosophy",
  title: "A bespoke stay crafted to harmonise comfort with premium hospitality",
  quote: "Designed to capture the warmth of Indonesian heritage — not as decoration, but as a way of life.",
  paragraph1: "Every detail at v7 Hotel is thoughtfully considered — from the hand-selected rattan furnishings to the locally sourced linens.",
  paragraph2: "Located in the vibrant heart of Seminyak, Bali, we blend modern architectural sensibility.",
  imageUrl: "/images/landing/experience-interior.png",
  imageBadge: "Seminyak, Bali",
};

const DEFAULT_TESTIMONIALS = [
  {
    quote: "An utterly tranquil escape. The attention to detail is extraordinary — from the scent of fresh frangipani each morning to the evening turndown ritual. We left reluctantly.",
    name: "Amelia R.",
    origin: "London, UK",
    stars: 5,
  },
  {
    quote: "v7 Hotel redefined what a boutique stay means for us. The room felt like a private sanctuary — thoughtfully designed, impeccably maintained, and deeply personal.",
    name: "Marco V.",
    origin: "Milan, Italy",
    stars: 5,
  },
  {
    quote: "Every element of our stay was curated with intention and quiet confidence. The team anticipated our needs before we voiced them. We return every year without question.",
    name: "Hana T.",
    origin: "Tokyo, Japan",
    stars: 5,
  },
];

const DEFAULT_DESTINATIONS = [
  {
    title: "Seminyak Beach",
    category: "Nature & Recreation",
    distance: "5 min walk",
    imageUrl: "/images/landing/seminyak-beach.png",
  },
  {
    title: "Seminyak Village",
    category: "Shopping & Lifestyle",
    distance: "10 min walk",
    imageUrl: "/images/landing/shopping.png",
  },
  {
    title: "Eat Street (Jalan Oberoi)",
    category: "Culinary & Nightlife",
    distance: "15 min walk",
    imageUrl: "/images/landing/cuisine.png",
  },
];

export function BrandingClient({ settings, onSave, isSaving }: BrandingClientProps) {
  const getValue = (key: string) => settings.find((s) => s.key === key)?.value || "";

  // Dynamic CSS variables live state
  const [primaryColor, setPrimaryColor] = useState(() => getValue("theme_primary_color") || "#6B3F26");
  const [secondaryColor, setSecondaryColor] = useState(() => getValue("theme_secondary_color") || "#3B2314");
  const [accentColor, setAccentColor] = useState(() => getValue("theme_accent_color") || "#A0522D");
  const [backgroundColor, setBackgroundColor] = useState(() => getValue("theme_background_color") || "#F2EDE4");
  const [surfaceColor, setSurfaceColor] = useState(() => getValue("theme_surface_color") || "#E4DDD2");
  const [foregroundColor, setForegroundColor] = useState(() => getValue("theme_foreground_color") || "#FDFAF5");
  const [mutedColor, setMutedColor] = useState(() => getValue("theme_muted_color") || "#8A7060");
  const [borderColor, setBorderColor] = useState(() => getValue("theme_border_color") || "#D4C9BB");

  // Assets & Logos
  const [logoUrl, setLogoUrl] = useState(() => getValue("logo_url"));
  const [invoiceLogoUrl, setInvoiceLogoUrl] = useState(() => getValue("invoice_logo_url"));

  // Contact Details
  const [phone, setPhone] = useState(() => getValue("contact_phone"));
  const [email, setEmail] = useState(() => getValue("contact_email"));
  const [address, setAddress] = useState(() => getValue("contact_address"));
  const [mapsEmbed, setMapsEmbed] = useState(() => getValue("contact_maps_embed"));

  // Scripts
  const [headScripts, setHeadScripts] = useState(() => getValue("custom_head_scripts"));
  const [bodyScripts, setBodyScripts] = useState(() => getValue("custom_body_scripts"));

  // SEO
  const [seoTitle, setSeoTitle] = useState(() => getValue("seo_meta_title"));
  const [seoDescription, setSeoDescription] = useState(() => getValue("seo_meta_description"));
  const [seoKeywords, setSeoKeywords] = useState(() => getValue("seo_meta_keywords"));
  const [seoFavicon, setSeoFavicon] = useState(() => getValue("seo_favicon_url"));
  const [seoShareImage, setSeoShareImage] = useState(() => getValue("seo_meta_image"));

  // Editorial CMS state
  const [hero, setHero] = useState(() => parseJsonSafe(getValue("cms_hero_section"), DEFAULT_HERO));

  const [philosophy, setPhilosophy] = useState(() => parseJsonSafe(getValue("cms_philosophy_section"), DEFAULT_PHILOSOPHY));

  const [testimonials, setTestimonials] = useState<Array<{ quote: string; name: string; origin: string; stars: number }>>(() =>
    parseJsonSafe(getValue("cms_testimonials"), DEFAULT_TESTIMONIALS)
  );

  const [destinations, setDestinations] = useState<Array<{ title: string; category: string; distance: string; imageUrl: string }>>(() => {
    let parsed = parseJsonSafe(getValue("cms_destinations"), DEFAULT_DESTINATIONS);
    if (!Array.isArray(parsed)) parsed = DEFAULT_DESTINATIONS;
    
    // Enforce exactly 3 items
    while (parsed.length < 3) {
      parsed.push({ title: "", category: "", distance: "", imageUrl: "" });
    }
    return parsed.slice(0, 3);
  });

  const [activeSubTab, setActiveSubTab] = useState<"theme" | "logos" | "contact" | "seo" | "cms_hero" | "cms_philosophy" | "cms_testimonials" | "cms_destinations">("theme");
  const [uploading, setUploading] = useState<string | null>(null);
  const [status, setStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, targetKey: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(targetKey);
    setStatus(null);

    try {
      const supabase = createClient();
      const fileExt = file.name.split(".").pop();
      const fileName = `branding/${targetKey}-${Date.now()}.${fileExt}`;

      const { data, error } = await supabase.storage.from("room-images").upload(fileName, file, {
        cacheControl: "3600",
        upsert: true,
      });

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage.from("room-images").getPublicUrl(data.path);

      if (targetKey === "logo") setLogoUrl(publicUrl);
      else if (targetKey === "invoice_logo") setInvoiceLogoUrl(publicUrl);
      else if (targetKey === "seo_favicon") setSeoFavicon(publicUrl);
      else if (targetKey === "seo_share") setSeoShareImage(publicUrl);
      else if (targetKey === "cms_hero_bg") setHero({ ...hero, bgImageUrl: publicUrl });
      else if (targetKey === "cms_philosophy_img") setPhilosophy({ ...philosophy, imageUrl: publicUrl });
      else if (targetKey.startsWith("cms_destination_img_")) {
        const idx = parseInt(targetKey.split("_").pop() || "0");
        const copy = [...destinations];
        copy[idx].imageUrl = publicUrl;
        setDestinations(copy);
      }

      setStatus({ type: "success", text: "Image uploaded successfully." });
    } catch (err: any) {
      setStatus({ type: "error", text: err.message || "File upload failed." });
    } finally {
      setUploading(null);
    }
  };

  const handleTestimonialChange = (index: number, field: string, val: string | number) => {
    const copy = [...testimonials];
    copy[index] = { ...copy[index], [field]: val };
    setTestimonials(copy);
  };

  const handleDestinationChange = (index: number, field: string, val: string) => {
    const copy = [...destinations];
    copy[index] = { ...copy[index], [field]: val };
    setDestinations(copy);
  };

  const handleAddTestimonial = () => {
    setTestimonials([...testimonials, { quote: "", name: "", origin: "", stars: 5 }]);
  };

  const handleRemoveTestimonial = (index: number) => {
    setTestimonials(testimonials.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);

    const payload: Record<string, string> = {
      theme_primary_color: primaryColor,
      theme_secondary_color: secondaryColor,
      theme_accent_color: accentColor,
      theme_background_color: backgroundColor,
      theme_surface_color: surfaceColor,
      theme_foreground_color: foregroundColor,
      theme_muted_color: mutedColor,
      theme_border_color: borderColor,
      logo_url: logoUrl,
      invoice_logo_url: invoiceLogoUrl,
      contact_phone: phone,
      contact_email: email,
      contact_address: address,
      contact_maps_embed: mapsEmbed,
      custom_head_scripts: headScripts,
      custom_body_scripts: bodyScripts,
      seo_meta_title: seoTitle,
      seo_meta_description: seoDescription,
      seo_meta_keywords: seoKeywords,
      seo_favicon_url: seoFavicon,
      seo_meta_image: seoShareImage,
      cms_hero_section: JSON.stringify(hero),
      cms_philosophy_section: JSON.stringify(philosophy),
      cms_testimonials: JSON.stringify(testimonials),
      cms_destinations: JSON.stringify(destinations),
    };

    try {
      await onSave(payload);
      setStatus({ type: "success", text: "Branding and CMS settings saved successfully." });
    } catch (err: any) {
      setStatus({ type: "error", text: err.message || "Failed to save settings." });
    }
  };

  const handleClearUpload = (key: string) => {
    if (key === "logo") setLogoUrl("");
    else if (key === "invoice_logo") setInvoiceLogoUrl("");
    else if (key === "seo_favicon") setSeoFavicon("");
    else if (key === "seo_share") setSeoShareImage("");
    else if (key === "cms_hero_bg") setHero({ ...hero, bgImageUrl: "" });
    else if (key === "cms_philosophy_img") setPhilosophy({ ...philosophy, imageUrl: "" });
    else if (key.startsWith("cms_destination_img_")) {
      const idx = parseInt(key.split("_").pop() || "0");
      const copy = [...destinations];
      copy[idx].imageUrl = "";
      setDestinations(copy);
    }
  };

  const sidebarTabs = SIDEBAR_TABS;

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Real-time Dynamic CSS overrides (WOW factor live preview) */}
      <style dangerouslySetInnerHTML={{
        __html: `
          :root {
            --color-primary: ${primaryColor};
            --color-secondary: ${secondaryColor};
            --color-accent: ${accentColor};
            --color-background: ${backgroundColor};
            --color-surface: ${surfaceColor};
            --color-foreground: ${foregroundColor};
            --color-muted: ${mutedColor};
            --color-border: ${borderColor};
          }
        `
      }} />

      {/* Subtab Horizontal Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-border/20 pb-2 mb-2 w-full overflow-x-auto scrollbar-none">
        {sidebarTabs.map((t) => {
          const Icon = t.icon;
          const isActive = activeSubTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveSubTab(t.id)}
              className={`flex items-center gap-2.5 whitespace-nowrap px-4 py-2.5 text-[10px] font-bold uppercase tracking-widest border-b-2 transition-all cursor-pointer ${
                isActive
                  ? "border-primary text-secondary"
                  : "border-transparent text-muted hover:text-secondary"
              }`}
            >
              <Icon className="size-3.5 shrink-0" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Form Area */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-6 w-full">
         {status && (
          <div
            className={`p-4 rounded-card text-xs font-bold flex items-center gap-2 shadow-sm ${
              status.type === "success"
                ? "bg-success text-foreground"
                : "bg-danger text-foreground"
            }`}
          >
            <InfoCircle className="size-4 shrink-0 text-foreground" />
            {status.text}
          </div>
        )}

        {activeSubTab === "theme" && <BrandingThemeTab primaryColor={primaryColor} setPrimaryColor={setPrimaryColor} secondaryColor={secondaryColor} setSecondaryColor={setSecondaryColor} accentColor={accentColor} setAccentColor={setAccentColor} backgroundColor={backgroundColor} setBackgroundColor={setBackgroundColor} surfaceColor={surfaceColor} setSurfaceColor={setSurfaceColor} foregroundColor={foregroundColor} setForegroundColor={setForegroundColor} mutedColor={mutedColor} setMutedColor={setMutedColor} borderColor={borderColor} setBorderColor={setBorderColor} hotelName={getValue("hotel_name")} hero={hero} />}
        {activeSubTab === "logos" && <BrandingLogosTab logoUrl={logoUrl} invoiceLogoUrl={invoiceLogoUrl} uploading={uploading} handleFileUpload={handleFileUpload} handleClearUpload={handleClearUpload} />}
        {activeSubTab === "contact" && <BrandingContactTab phone={phone} setPhone={setPhone} email={email} setEmail={setEmail} address={address} setAddress={setAddress} mapsEmbed={mapsEmbed} setMapsEmbed={setMapsEmbed} />}
        {activeSubTab === "seo" && <BrandingSeoTab seoTitle={seoTitle} setSeoTitle={setSeoTitle} seoDescription={seoDescription} setSeoDescription={setSeoDescription} seoKeywords={seoKeywords} setSeoKeywords={setSeoKeywords} seoFavicon={seoFavicon} seoShareImage={seoShareImage} headScripts={headScripts} setHeadScripts={setHeadScripts} bodyScripts={bodyScripts} setBodyScripts={setBodyScripts} uploading={uploading} handleFileUpload={handleFileUpload} handleClearUpload={handleClearUpload} />}
        {activeSubTab === "cms_hero" && <BrandingCmsHeroTab hero={hero} setHero={setHero} uploading={uploading} handleFileUpload={handleFileUpload} handleClearUpload={handleClearUpload} />}
        {activeSubTab === "cms_philosophy" && <BrandingCmsPhilosophyTab philosophy={philosophy} setPhilosophy={setPhilosophy} uploading={uploading} handleFileUpload={handleFileUpload} handleClearUpload={handleClearUpload} />}
        {activeSubTab === "cms_testimonials" && <BrandingCmsTestimonialsTab testimonials={testimonials} handleAddTestimonial={handleAddTestimonial} handleRemoveTestimonial={handleRemoveTestimonial} handleTestimonialChange={handleTestimonialChange} />}
        {activeSubTab === "cms_destinations" && <BrandingCmsDestinationsTab destinations={destinations} handleDestinationChange={handleDestinationChange} uploading={uploading} handleFileUpload={handleFileUpload} handleClearUpload={handleClearUpload} />}
        {/* Actions Button */}
        <div className="flex justify-end border-t border-border/30 pt-6">
          <Button type="submit" disabled={isSaving} className="w-full sm:w-auto px-8">
            {isSaving ? "Saving Configuration..." : "Save Branding & CMS"}
          </Button>
        </div>
      </form>
    </div>
  );
}
