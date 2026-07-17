"use client";

import { useState, useRef, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AnimatePresence } from "framer-motion";
import { CheckCircle } from "iconoir-react";
import Script from "next/script";

import { useAvailability } from "@/hooks/useAvailability";
import { getBookingPrice } from "@/actions/rooms";
import { BookingConfirmation } from "./BookingConfirmation";

import { StepDateRoom } from "./steps/StepDateRoom";
import { StepGuestInfo } from "./steps/StepGuestInfo";
import { StepReview } from "./steps/StepReview";

// Zod validation schema for Guest Details (Step 2)
const guestFormSchema = z.object({
  firstName: z.string()
    .min(1, "First name is required")
    .regex(/^[a-zA-Z\s-]+$/, "First name can only contain letters, spaces, and hyphens"),
  lastName: z.string()
    .min(1, "Last name is required")
    .regex(/^[a-zA-Z\s-]+$/, "Last name can only contain letters, spaces, and hyphens"),
  email: z.email("Invalid email address"),
  phone: z.string()
    .min(1, "Phone number is required")
    .regex(/^\+?[0-9]{8,15}$/, "Phone number must contain 8 to 15 digits, optionally starting with +"),
  idCardNumber: z.string().optional(),
});

type GuestFormValues = z.infer<typeof guestFormSchema>;

interface PricingBreakdown {
  totalPrice: number;
  breakdown: Array<{
    date: string;
    price: number;
    ruleType: string;
  }>;
}

interface SuccessData {
  bookingRef: string;
  roomTypeName: string;
  checkInDate: string;
  checkOutDate: string;
  totalPrice: number;
  guestName: string;
  guestEmail: string;
}

interface TurnstileInstance {
  render: (node: HTMLDivElement, options: { sitekey: string; callback: (token: string) => void }) => string;
  reset: () => void;
  remove: (id: string) => void;
}

interface BookingFormProps {
  taxRate: number;
  taxName: string;
  termsAndConditions: string;
  hotelName: string;
  currencySymbol: string;
  currencyLocale: string;
}

const STEPS_LABEL = [
  { num: 1, label: "Select Room" },
  { num: 2, label: "Your Info" },
  { num: 3, label: "Review" },
];

function BookingStepsProgress({ currentStep }: { currentStep: number }) {
  return (
    <div className="flex items-center justify-center flex-wrap gap-4 border-b border-border/30 pb-6">
      {STEPS_LABEL.map((s, idx) => (
        <div key={s.num} className="flex items-center gap-2">
          <div
            className={`size-7 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
              currentStep === s.num
                ? "bg-primary text-foreground ring-4 ring-primary/20"
                : currentStep > s.num
                ? "bg-success text-foreground"
                : "bg-surface text-muted border border-border/40"
            }`}
          >
            {currentStep > s.num ? <CheckCircle className="size-4" /> : s.num}
          </div>
          <span
            className={`text-xs uppercase tracking-wider font-semibold hidden sm:inline ${
              currentStep === s.num ? "text-secondary font-bold" : "text-muted"
            }`}
          >
            {s.label}
          </span>
          {idx < STEPS_LABEL.length - 1 && (
            <div className="hidden sm:block w-12 h-[1px] bg-border/40 mx-2" />
          )}
        </div>
      ))}
    </div>
  );
}

export function BookingForm({ taxRate, taxName, termsAndConditions, hotelName, currencySymbol, currencyLocale }: BookingFormProps) {
  const searchParams = useSearchParams();

  // Step state: 1 = Date & Room Selection, 2 = Guest Info, 3 = Review & Submit, 4 = Success
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  
  // Date & Room States
  const [checkIn, setCheckIn] = useState(() => searchParams.get("checkIn") || "");
  const [checkOut, setCheckOut] = useState(() => searchParams.get("checkOut") || "");
  const [capacity, setCapacity] = useState(() => searchParams.get("capacity") || "2");
  const [selectedRoomType, setSelectedRoomType] = useState<{
    id: string;
    name: string;
    basePrice: number;
  } | null>(null);

  // Pricing & Breakdown states (fetched on Step 3)
  const [pricingBreakdown, setPricingBreakdown] = useState<PricingBreakdown | null>(null);
  const [isPricingLoading, setIsPricingLoading] = useState(false);

  // Turnstile state
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successData, setSuccessData] = useState<SuccessData | null>(null);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  const widgetIdRef = useRef<string | null>(null);
  const [isTurnstileLoaded, setIsTurnstileLoaded] = useState(() => {
    return typeof window !== "undefined" && !!(window as unknown as { turnstile: unknown }).turnstile;
  });

  const [todayString] = useState(() => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().split("T")[0]);

  const isDateRangeInvalid = !checkIn || !checkOut || checkIn < todayString || checkOut <= checkIn;

  // React Hook Form for Step 2
  const {
    register,
    handleSubmit,
    formState: { errors },
    getValues,
  } = useForm<GuestFormValues>({
    resolver: zodResolver(guestFormSchema),
    mode: "onChange",
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      idCardNumber: "",
    },
  });

  const { data: availableRooms, isLoading: isAvailabilityLoading } =
    useAvailability(checkIn, checkOut);

  const goToReviewStep = () => {
    if (selectedRoomType && checkIn && checkOut) {
      setIsPricingLoading(true);
      setSubmitError("");
      getBookingPrice(selectedRoomType.id, checkIn, checkOut)
        .then((res) => {
          if ("data" in res) {
            setPricingBreakdown(res.data as unknown as PricingBreakdown);
            setStep(3);
          } else {
            setSubmitError(res.error.message);
          }
        })
        .catch(() => {
          setSubmitError("Failed to calculate pricing.");
        })
        .finally(() => setIsPricingLoading(false));
    } else {
      setStep(3);
    }
  };

  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";
  const isE2E = typeof window !== "undefined" && (!!navigator.webdriver || siteKey === "1x00000000000000000000AA");
  const isTurnstileConfigured = !!(siteKey && !siteKey.includes("<your-") && !siteKey.includes("placeholder")) && !isE2E;

  const turnstileContainerRef = useCallback((node: HTMLDivElement | null) => {
    if (!isTurnstileConfigured || !isTurnstileLoaded) {
      return;
    }
    const turnstile = (window as unknown as { turnstile: TurnstileInstance }).turnstile;
    if (!turnstile) {
      return;
    }

    if (node) {
      if (node.childElementCount === 0) {
        try {
          const id = turnstile.render(node, {
            sitekey: siteKey,
            callback: (token: string) => {
              setTurnstileToken(token);
              setSubmitError("");
            },
          });
          widgetIdRef.current = id;
        } catch (err) {
          console.error("Turnstile rendering failed:", err);
        }
      }
    } else {
      if (widgetIdRef.current) {
        try {
          turnstile.remove(widgetIdRef.current);
        } catch {
          // ignore
        }
        widgetIdRef.current = null;
      }
    }
  }, [isTurnstileConfigured, siteKey, isTurnstileLoaded]);

  const onSubmitBooking = async () => {
    if (!turnstileToken) {
      setSubmitError("Please complete the CAPTCHA verification.");
      return;
    }
    if (!selectedRoomType) return;

    setIsSubmitting(true);
    setSubmitError("");

    try {
      const guestData = getValues();
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          turnstileToken,
          guest: {
            firstName: guestData.firstName,
            lastName: guestData.lastName,
            email: guestData.email,
            phone: guestData.phone,
            idCardNumber: guestData.idCardNumber || undefined,
          },
          booking: {
            roomTypeId: selectedRoomType.id,
            checkInDate: new Date(checkIn).toISOString(),
            checkOutDate: new Date(checkOut).toISOString(),
          },
        }),
      });

      const resData = await response.json();

      if (!response.ok) {
        throw new Error(resData.error?.message || "Failed to submit reservation.");
      }

      setSuccessData({
        bookingRef: resData.data.bookingRef,
        roomTypeName: selectedRoomType.name,
        checkInDate: checkIn,
        checkOutDate: checkOut,
        totalPrice: resData.data.totalPrice,
        guestName: `${guestData.firstName} ${guestData.lastName}`,
        guestEmail: guestData.email,
      });

      setStep(4);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred. Please try again.";
      setSubmitError(message);
      const turnstile = (window as unknown as { turnstile?: TurnstileInstance }).turnstile;
      if (turnstile) turnstile.reset();
      setTurnstileToken(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const nextStep = () => {
    if (step === 1) {
      if (!selectedRoomType) {
        setSubmitError("Please select a room type.");
        return;
      }
      setSubmitError("");
      setStep(2);
    }
  };

  const prevStep = () => {
    setSubmitError("");
    setStep((prev) => {
      if (prev === 2) return 1;
      if (prev === 3) return 2;
      if (prev === 4) return 3;
      return 1;
    });
  };

  if (step === 4 && successData) {
    return <BookingConfirmation booking={successData} taxRate={taxRate} taxName={taxName} hotelName={hotelName} currencySymbol={currencySymbol} currencyLocale={currencyLocale} />;
  }

  return (
    <div data-testid="booking-form" className="w-full max-w-4xl mx-auto bg-foreground border border-border/70 rounded-card shadow-modal overflow-hidden p-6 md:p-10 flex flex-col gap-8">
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        async
        defer
        onLoad={() => setIsTurnstileLoaded(true)}
      />

      <BookingStepsProgress currentStep={step} />

      <AnimatePresence mode="wait">
        {step === 1 && (
          <StepDateRoom
            checkIn={checkIn}
            setCheckIn={setCheckIn}
            checkOut={checkOut}
            setCheckOut={setCheckOut}
            capacity={capacity}
            setCapacity={setCapacity}
            selectedRoomType={selectedRoomType}
            setSelectedRoomType={setSelectedRoomType}
            availableRooms={availableRooms}
            isAvailabilityLoading={isAvailabilityLoading}
            todayString={todayString}
            isDateRangeInvalid={isDateRangeInvalid}
            submitError={submitError}
            nextStep={nextStep}
          />
        )}

        {step === 2 && (
          <StepGuestInfo
            register={register}
            handleSubmit={handleSubmit}
            errors={errors}
            goToReviewStep={goToReviewStep}
            prevStep={prevStep}
          />
        )}

        {step === 3 && (
          <StepReview
            checkIn={checkIn}
            checkOut={checkOut}
            selectedRoomType={selectedRoomType}
            pricingBreakdown={pricingBreakdown}
            isPricingLoading={isPricingLoading}
            getValues={getValues}
            isTurnstileConfigured={isTurnstileConfigured}
            turnstileContainerRef={turnstileContainerRef}
            turnstileToken={turnstileToken}
            setTurnstileToken={setTurnstileToken}
            submitError={submitError}
            setSubmitError={setSubmitError}
            isSubmitting={isSubmitting}
            prevStep={() => setStep(2)}
            onSubmitBooking={onSubmitBooking}
            taxRate={taxRate}
            taxName={taxName}
            termsAndConditions={termsAndConditions}
            agreedToTerms={agreedToTerms}
            setAgreedToTerms={setAgreedToTerms}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
