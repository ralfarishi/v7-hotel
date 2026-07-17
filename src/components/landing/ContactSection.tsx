"use client";

import { useReducer } from "react";
import { LazyMotion, domAnimation, m, AnimatePresence } from "framer-motion";
import { Mail, Phone, MapPin, Send, CheckCircle, WarningTriangle } from "iconoir-react";

type ContactSectionProps = {
  settings?: any;
};

/** Extracts the map src URL from a raw embed string — hoisted to module scope (no local state). */
const getMapUrl = (embedString: string): string => {
  if (!embedString) return "";
  if (embedString.startsWith("http")) return embedString;
  const match = embedString.match(/src="([^"]+)"/);
  return match ? match[1] : "";
};

type ContactState = {
  name: string;
  email: string;
  message: string;
  isSubmitting: boolean;
  success: boolean;
  error: string;
};

type ContactAction =
  | { type: "SET_NAME"; value: string }
  | { type: "SET_EMAIL"; value: string }
  | { type: "SET_MESSAGE"; value: string }
  | { type: "SET_SUBMITTING"; value: boolean }
  | { type: "SET_SUCCESS" }
  | { type: "SET_ERROR"; value: string }
  | { type: "RESET_SUCCESS" };

const initialContactState: ContactState = {
  name: "",
  email: "",
  message: "",
  isSubmitting: false,
  success: false,
  error: "",
};

const contactReducer = (state: ContactState, action: ContactAction): ContactState => {
  switch (action.type) {
    case "SET_NAME": return { ...state, name: action.value };
    case "SET_EMAIL": return { ...state, email: action.value };
    case "SET_MESSAGE": return { ...state, message: action.value };
    case "SET_SUBMITTING": return { ...state, isSubmitting: action.value };
    case "SET_SUCCESS": return { ...state, isSubmitting: false, success: true, name: "", email: "", message: "" };
    case "SET_ERROR": return { ...state, error: action.value };
    case "RESET_SUCCESS": return { ...state, success: false };
    default: return state;
  }
};

export function ContactSection({ settings }: ContactSectionProps) {
  const [state, dispatch] = useReducer(contactReducer, initialContactState);
  const { name, email, message, isSubmitting, success, error } = state;

  const getValue = (key: string) => {
    if (Array.isArray(settings)) {
      return settings.find((s: any) => s.key === key)?.value || "";
    }
    return settings?.[key] || "";
  };

  const phone = getValue("contact_phone") || "+62 812-3456-7890";
  const emailAddr = getValue("contact_email") || "stay@v7hotel.com";
  const address = getValue("contact_address") || "Jl. Sunset Road No. 7, Seminyak, Bali, Indonesia";
  const mapsEmbed = getValue("contact_maps_embed");
  const hotelName = getValue("hotel_name") || "v7 Hotel";

  const mapUrl = getMapUrl(mapsEmbed);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    dispatch({ type: "SET_ERROR", value: "" });

    if (!name.trim()) {
      dispatch({ type: "SET_ERROR", value: "Please enter your name." });
      return;
    }
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      dispatch({ type: "SET_ERROR", value: "Please enter a valid email address." });
      return;
    }
    if (!message.trim()) {
      dispatch({ type: "SET_ERROR", value: "Please write your message." });
      return;
    }

    dispatch({ type: "SET_SUBMITTING", value: true });

    // Simulate sending message
    setTimeout(() => {
      dispatch({ type: "SET_SUCCESS" });
    }, 1200);
  };

  return (
    <LazyMotion features={domAnimation}>
    <section className="py-24 px-6 w-full bg-background" id="contact">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
        {/* Left Column: Info & Form */}
        <div className="lg:col-span-7 flex flex-col gap-10">
          <div className="flex flex-col gap-3">
            <span className="text-xs uppercase tracking-[0.3em] font-semibold text-primary">
              Connect With Us
            </span>
            <h2 className="font-display text-h1 text-secondary font-semibold">
              Begin Your Journey
            </h2>
            <p className="text-sm text-muted max-w-lg leading-relaxed">
              Have questions about reservations, private events, or services? Our team is dedicated to curating your perfect stay. Reach out, and we will get back to you shortly.
            </p>
          </div>

          {/* Quick info list */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="flex flex-col gap-2 p-4 bg-surface/30 border border-border/20 rounded-card">
              <Phone className="size-5 text-primary shrink-0" />
              <span className="text-[10px] uppercase tracking-wider text-muted font-bold">Call Us</span>
              <a href={`tel:${phone}`} className="text-xs font-semibold text-secondary hover:text-primary transition-colors truncate">
                {phone}
              </a>
            </div>
            <div className="flex flex-col gap-2 p-4 bg-surface/30 border border-border/20 rounded-card">
              <Mail className="size-5 text-primary shrink-0" />
              <span className="text-[10px] uppercase tracking-wider text-muted font-bold">Email Us</span>
              <a href={`mailto:${emailAddr}`} className="text-xs font-semibold text-secondary hover:text-primary transition-colors truncate">
                {emailAddr}
              </a>
            </div>
            <div className="flex flex-col gap-2 p-4 bg-surface/30 border border-border/20 rounded-card">
              <MapPin className="size-5 text-primary shrink-0" />
              <span className="text-[10px] uppercase tracking-wider text-muted font-bold">Visit Us</span>
              <span className="text-xs font-semibold text-secondary line-clamp-2">
                {address}
              </span>
            </div>
          </div>

          {/* Contact Form */}
          <div className="bg-foreground border border-border/40 p-6 sm:p-8 rounded-card shadow-sm">
            <h3 className="text-sm uppercase tracking-widest text-secondary font-bold border-b border-border/20 pb-3 mb-6">
              Send a Message
            </h3>

            <AnimatePresence mode="wait">
              {success ? (
                <m.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="flex flex-col items-center justify-center text-center p-8 bg-success/10 border border-success/30 rounded-card gap-3"
                >
                  <CheckCircle className="size-10 text-success" />
                  <h4 className="font-display text-h3 text-secondary font-bold">Message Received</h4>
                  <p className="text-xs text-muted max-w-xs leading-relaxed">
                    Thank you for reaching out. A guest relations officer from {hotelName} will reply to your email shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => dispatch({ type: "RESET_SUCCESS" })}
                    className="mt-2 text-xs font-bold uppercase tracking-wider text-primary hover:underline"
                  >
                    Send another message
                  </button>
                </m.div>
              ) : (
                <m.form
                  key="form"
                  onSubmit={handleSubmit}
                  className="flex flex-col gap-4"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="field-ojhvv9" className="text-[10px] uppercase tracking-wider text-muted font-bold">Your Name</label>
                      <input id="field-ojhvv9"
                        type="text"
                        value={name}
                        onChange={(e) => dispatch({ type: "SET_NAME", value: e.target.value })}
                        placeholder="e.g. Julian Stark"
                        className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary w-full"
                        disabled={isSubmitting}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="field-ufnm3j" className="text-[10px] uppercase tracking-wider text-muted font-bold">Email Address</label>
                      <input id="field-ufnm3j"
                        type="email"
                        value={email}
                        onChange={(e) => dispatch({ type: "SET_EMAIL", value: e.target.value })}
                        placeholder="e.g. julian@example.com"
                        className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary w-full"
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="field-cgmnqm" className="text-[10px] uppercase tracking-wider text-muted font-bold">Message / Inquiry</label>
                    <textarea id="field-cgmnqm"
                      value={message}
                      onChange={(e) => dispatch({ type: "SET_MESSAGE", value: e.target.value })}
                      placeholder="How can we assist you with your upcoming boutique stay?"
                      rows={4}
                      className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary resize-none w-full"
                      disabled={isSubmitting}
                    />
                  </div>

                  {error && (
                    <div className="text-[11px] text-danger font-semibold bg-danger/10 border border-danger/15 px-3 py-2 rounded-badge flex gap-1.5 items-start">
                      <WarningTriangle className="size-3.5 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="flex justify-end mt-2">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full sm:w-auto px-6 py-2.5 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-foreground text-xs font-bold uppercase tracking-widest rounded-input transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                    >
                      {isSubmitting ? (
                        <span>Sending Inquiry...</span>
                      ) : (
                        <>
                          <Send className="size-3.5" />
                          <span>Send Inquiry</span>
                        </>
                      )}
                    </button>
                  </div>
                </m.form>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right Column: Google Map Embed */}
        <div className="lg:col-span-5 min-h-[380px] lg:h-full w-full rounded-card border border-border/50 overflow-hidden bg-surface shadow-sm relative group">
          {mapUrl ? (
            <iframe
              src={mapUrl}
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen={true}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              sandbox="allow-scripts allow-popups"
              title={`${hotelName} Map Location`}
              className="w-full h-full grayscale hover:grayscale-0 transition-all duration-700"
            />
          ) : (
            /* fallback map visual */
            <div className="w-full h-full flex flex-col items-center justify-center text-center p-6 bg-surface/40 gap-4">
              <m.div
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: [0.16, 1, 0.3, 1] }}
                className="size-12 rounded-full bg-primary/10 flex items-center justify-center text-primary"
              >
                <MapPin className="size-6" />
              </m.div>
              <div className="flex flex-col gap-1">
                <h4 className="font-display text-base font-bold text-secondary">Location Not Configured</h4>
                <p className="text-xs text-muted max-w-xs leading-relaxed">
                  The Google Maps iframe is not set. You can configure this setting in the Admin Dashboard under Branding & CMS.
                </p>
              </div>
              <span className="text-[10px] text-muted/60 font-mono px-3 py-1 bg-surface border border-border/20 rounded-badge">
                {address}
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
    </LazyMotion>
  );
}
