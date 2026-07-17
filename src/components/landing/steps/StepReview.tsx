"use client";

import { useState, useEffect } from "react";
import { LazyMotion, domAnimation, m, AnimatePresence } from "framer-motion";
import { InfoCircle, Xmark, CheckCircle } from "iconoir-react";
import { UseFormGetValues } from "react-hook-form";
import { format } from "date-fns";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";

const MARKDOWN_COMPONENTS = {
  ol: ({ node: _n, ...props }: any) => <ol className="list-decimal pl-5 space-y-1 mb-4" {...props} />,
  ul: ({ node: _n, ...props }: any) => <ul className="list-disc pl-5 space-y-1 mb-4" {...props} />,
  li: ({ node: _n, ...props }: any) => <li className="pl-1" {...props} />,
  h1: ({ node: _n, ...props }: any) => <h1 className="text-2xl font-bold mb-2 mt-4 text-secondary font-display" {...props} />,
  h2: ({ node: _n, ...props }: any) => <h2 className="text-xl font-bold mb-2 mt-4 text-secondary font-display" {...props} />,
  h3: ({ node: _n, ...props }: any) => <h3 className="text-lg font-bold mb-2 mt-3 text-secondary font-display" {...props} />,
  p: ({ node: _n, ...props }: any) => <p className="mb-4" {...props} />,
  a: ({ node: _n, ...props }: any) => <a className="text-primary hover:underline" {...props} />,
};

interface TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
  termsAndConditions: string;
}

function TermsModal({ isOpen, onClose, termsAndConditions }: TermsModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-secondary/60 backdrop-blur-sm"
          />
          <m.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="relative z-10 w-full max-w-2xl bg-foreground border border-border/60 rounded-card shadow-modal overflow-hidden flex flex-col max-h-[85vh]"
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-border/20 bg-surface/30">
              <h3 className="font-display text-h3 font-semibold text-secondary mt-0.5">
                Terms &amp; Conditions
              </h3>
              <button
                type="button"
                aria-label="Close terms and conditions"
                onClick={onClose}
                className="text-muted hover:text-secondary p-1 rounded-input transition-colors cursor-pointer"
              >
                <Xmark className="size-5" />
              </button>
            </div>
            <div className="px-6 py-5 overflow-y-auto custom-scrollbar">
              <div className="text-muted-foreground text-sm leading-relaxed">
                <ReactMarkdown components={MARKDOWN_COMPONENTS}>
                  {termsAndConditions}
                </ReactMarkdown>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-border/20 bg-surface/30 flex justify-end">
              <Button type="button" onClick={onClose}>
                Close
              </Button>
            </div>
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );
}

interface FolioStatementProps {
  pricingBreakdown: { totalPrice: number; breakdown: Array<{ date: string; price: number; ruleType: string }> };
  subtotal: number;
  tax: number;
  total: number;
  taxRate: number;
  taxName: string;
}

function FolioStatement({ pricingBreakdown, subtotal, tax, total, taxRate, taxName }: FolioStatementProps) {
  return (
    <div className="md:col-span-5 bg-background border border-border/70 rounded-card p-6 shadow-card flex flex-col gap-5 relative">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-4/5 h-[2px] bg-primary/20" />
      
      <h3 className="text-xs uppercase tracking-[0.15em] text-secondary font-bold text-center border-b border-border/25 pb-3">
        Folio Statement
      </h3>

      <m.div 
        variants={{
          hidden: { opacity: 0 },
          show: { opacity: 1, transition: { staggerChildren: 0.08 } }
        }}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-3 max-h-[200px] overflow-y-auto pr-1"
      >
        {pricingBreakdown.breakdown.map((night) => (
          <m.div 
            key={night.date}
            variants={{
              hidden: { opacity: 0, y: 6 },
              show: { opacity: 1, y: 0 }
            }}
            className="flex justify-between text-xs border-b border-border/10 pb-2.5"
          >
            <span className="text-muted">
              {format(new Date(night.date), "MMM d")}
              {night.ruleType !== "base" && (
                <span className="text-[9px] uppercase font-bold tracking-wider text-accent ml-2 px-1 py-[1px] bg-accent/5 rounded-badge border border-accent/10">
                  {night.ruleType}
                </span>
              )}
            </span>
            <span className="font-medium text-secondary">
              Rp {night.price.toLocaleString("id-ID")}
            </span>
          </m.div>
        ))}
      </m.div>
      
      <div className="flex flex-col gap-2 border-t border-border/30 pt-3 mt-1">
        <div className="flex justify-between text-xs text-muted">
          <span>Room Subtotal</span>
          <span>Rp {subtotal.toLocaleString("id-ID")}</span>
        </div>
        <div className="flex justify-between text-xs text-muted border-b border-border/10 pb-2">
          <span>{taxName} ({taxRate}% Tax)</span>
          <span>Rp {tax.toLocaleString("id-ID")}</span>
        </div>
        
        <div className="flex justify-between items-end pt-3">
          <span className="text-sm font-bold text-secondary">Total Amount</span>
          <div className="text-right">
            <span className="text-primary font-display text-h3 font-semibold leading-none block">
              Rp {total.toLocaleString("id-ID")}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

interface GuestFormValues {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  idCardNumber?: string;
}

interface PricingBreakdown {
  totalPrice: number;
  breakdown: Array<{
    date: string;
    price: number;
    ruleType: string;
  }>;
}

interface StepReviewProps {
  checkIn: string;
  checkOut: string;
  selectedRoomType: { id: string; name: string; basePrice: number } | null;
  pricingBreakdown: PricingBreakdown | null;
  isPricingLoading: boolean;
  getValues: UseFormGetValues<GuestFormValues>;
  isTurnstileConfigured: boolean;
  turnstileContainerRef: (node: HTMLDivElement | null) => void;
  turnstileToken: string | null;
  setTurnstileToken: (val: string | null) => void;
  submitError: string;
  setSubmitError: (val: string) => void;
  isSubmitting: boolean;
  prevStep: () => void;
  onSubmitBooking: () => Promise<void>;
  taxRate: number;
  taxName: string;
  termsAndConditions: string;
  agreedToTerms: boolean;
  setAgreedToTerms: (val: boolean) => void;
}

export function StepReview({
  checkIn,
  checkOut,
  selectedRoomType,
  pricingBreakdown,
  isPricingLoading,
  getValues,
  isTurnstileConfigured,
  turnstileContainerRef,
  turnstileToken,
  setTurnstileToken,
  submitError,
  setSubmitError,
  isSubmitting,
  prevStep,
  onSubmitBooking,
  taxRate,
  taxName,
  termsAndConditions,
  agreedToTerms,
  setAgreedToTerms,
}: StepReviewProps) {
  const subtotal = pricingBreakdown?.totalPrice || 0;
  const tax = subtotal * (taxRate / 100);
  const total = subtotal + tax;
  
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [hasOpenedTerms, setHasOpenedTerms] = useState(false);

  useEffect(() => {
    if (isTermsOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isTermsOpen]);

  return (
    <LazyMotion features={domAnimation}>
    <m.div
      key="step3"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="flex flex-col gap-8"
    >
      <div className="flex flex-col gap-2">
        <span className="text-xs uppercase tracking-[0.2em] font-semibold text-accent">Step 3 of 3</span>
        <h2 className="font-display text-h2 text-secondary font-semibold">
          Review your reservation request
        </h2>
        <p className="text-sm text-muted">
          Please verify your reservation details and guest profile before final submission.
        </p>
      </div>

      {isPricingLoading ? (
        <div className="h-64 bg-surface/30 animate-pulse rounded-card border border-border/30" />
      ) : pricingBreakdown ? (
        <div className="flex flex-col gap-8">
          {/* Visual grid splits the summary and details */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            
            {/* Left Column: Guest & Stay Details Card (8 cols on desktop) */}
            <div className="md:col-span-7 flex flex-col gap-6">
              {/* Stay Summary Voucher */}
              <div className="bg-foreground border border-border/60 rounded-card p-6 shadow-card flex flex-col gap-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full -mr-8 -mt-8" />
                
                <div className="flex flex-col gap-4">
                  <h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2">
                    Stay Summary
                  </h3>
                  <div className="flex flex-col gap-3">
                    <div className="flex justify-between items-center text-sm border-b border-border/10 pb-2.5">
                      <span className="text-muted">Accommodation</span>
                      <span className="font-semibold text-secondary">{selectedRoomType?.name}</span>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 text-sm border-b border-border/10 pb-2.5">
                      <div>
                        <span className="text-xs text-muted block uppercase tracking-wider mb-1">Check-in</span>
                        <span className="font-semibold text-secondary">
                          {format(new Date(checkIn), "do MMMM yyyy")}
                        </span>
                      </div>
                      <div className="text-right border-l border-border/20 pl-4">
                        <span className="text-xs text-muted block uppercase tracking-wider mb-1">Check-out</span>
                        <span className="font-semibold text-secondary">
                          {format(new Date(checkOut), "do MMMM yyyy")}
                        </span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted">Length of Stay</span>
                      <span className="font-semibold text-secondary">{pricingBreakdown.breakdown.length} Nights</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Guest Profile Details */}
              <div className="bg-foreground border border-border/60 rounded-card p-6 shadow-card flex flex-col gap-4">
                <h3 className="text-xs uppercase tracking-widest text-primary font-bold border-b border-border/20 pb-2">
                  Guest Profile
                </h3>
                <div className="flex flex-col gap-3 text-sm">
                  <div className="flex justify-between border-b border-border/10 pb-2.5">
                    <span className="text-muted">Full Name</span>
                    <span className="font-semibold text-secondary">{getValues("firstName")} {getValues("lastName")}</span>
                  </div>
                  <div className="flex justify-between border-b border-border/10 pb-2.5">
                    <span className="text-muted">Email</span>
                    <span className="font-semibold text-secondary break-all">{getValues("email")}</span>
                  </div>
                  <div className="flex justify-between border-b border-border/10 pb-2.5">
                    <span className="text-muted">Phone Number</span>
                    <span className="font-semibold text-secondary">{getValues("phone")}</span>
                  </div>
                  {getValues("idCardNumber") && (
                    <div className="flex justify-between">
                      <span className="text-muted">ID Card / Passport</span>
                      <span className="font-semibold text-secondary/80 font-ref">••••••••••••{getValues("idCardNumber")?.slice(-4)}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Folio Statement Breakdown (5 cols on desktop) */}
            <FolioStatement
              pricingBreakdown={pricingBreakdown}
              subtotal={subtotal}
              tax={tax}
              total={total}
              taxRate={taxRate}
              taxName={taxName}
            />

          </div>

          {/* Cloudflare Turnstile Box */}
          {isTurnstileConfigured ? (
            <div className="flex flex-col items-center justify-center p-5 bg-background border border-border/50 rounded-card mt-2 shadow-sm">
              <div ref={turnstileContainerRef} className="my-2" />
              <span className="text-[10px] text-muted flex items-center gap-1.5 mt-2 font-medium">
                <InfoCircle className="size-3.5 text-primary" /> Securing reservation transaction via Cloudflare Turnstile CAPTCHA
              </span>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center p-5 bg-amber-500/5 border border-amber-500/10 rounded-card mt-2 gap-3 text-center shadow-sm">
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  id="dev-captcha"
                  checked={turnstileToken === "mock-dev-token"}
                  onChange={(e) => {
                    setTurnstileToken(e.target.checked ? "mock-dev-token" : null);
                    setSubmitError("");
                  }}
                  className="size-4.5 accent-primary cursor-pointer rounded-[4px] border-border/50"
                />
                <label htmlFor="dev-captcha" className="text-xs font-bold text-secondary cursor-pointer select-none">
                  I am not a robot (Development CAPTCHA Bypass)
                </label>
              </div>
              <span className="text-[9px] text-amber-700/80 font-bold uppercase tracking-wider">
                Turnstile sitekey is not configured. Captcha is running in simulated mode.
              </span>
            </div>
          )}

          {/* Terms & Conditions Box */}
          <div className="flex flex-col gap-3 mt-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-secondary">
              Terms & Conditions
            </h4>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsTermsOpen(true);
                setHasOpenedTerms(true);
              }}
              className={`w-full text-xs py-5 bg-surface/30 hover:bg-surface/60 justify-between items-center px-4 mt-1 border-border/40 ${hasOpenedTerms ? "text-success border-success/30 bg-success/5" : "text-secondary"}`}
            >
              <span>{hasOpenedTerms ? "Hotel Terms & Conditions Reviewed" : "View Hotel Terms & Conditions"}</span>
              {hasOpenedTerms ? <CheckCircle className="size-4 text-success" /> : <InfoCircle className="size-4 text-muted" />}
            </Button>
            
            <div className={`flex items-start gap-3 mt-2 transition-opacity ${!hasOpenedTerms ? "opacity-50 pointer-events-none" : "opacity-100"}`}>
              <input
                type="checkbox"
                id="agree-terms"
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
                className="size-4.5 accent-primary cursor-pointer rounded-[4px] border-border/50 mt-0.5"
              />
              <label htmlFor="agree-terms" className="text-sm font-medium text-secondary cursor-pointer leading-tight select-none">
                I have read and agree to the Terms & Conditions, and acknowledge that the booking policies will apply to this reservation.
              </label>
            </div>
          </div>
        </div>
      ) : null}

      {submitError && (
        <div className="bg-danger/10 border border-danger/20 text-danger text-xs font-semibold p-3.5 rounded-input uppercase tracking-wider">
          {submitError}
        </div>
      )}

      <div className="flex justify-between border-t border-border/30 pt-6 mt-2">
        <Button type="button" variant="outline" onClick={prevStep} disabled={isSubmitting}>
          Back
        </Button>
        <Button onClick={onSubmitBooking} data-testid="btn-submit-booking" disabled={isSubmitting || !turnstileToken || !agreedToTerms || !hasOpenedTerms}>
          {isSubmitting ? "Submitting..." : "Confirm Booking"}
        </Button>
      </div>

      <TermsModal
        isOpen={isTermsOpen}
        onClose={() => setIsTermsOpen(false)}
        termsAndConditions={termsAndConditions}
      />
    </m.div>
    </LazyMotion>
  );
}
