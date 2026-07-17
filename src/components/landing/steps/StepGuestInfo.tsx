"use client";

import { LazyMotion, domAnimation, m } from "framer-motion";
import { UserPlus } from "iconoir-react";
import { UseFormRegister, UseFormHandleSubmit, FieldErrors } from "react-hook-form";
import { Button } from "@/components/ui/button";

interface GuestFormValues {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  idCardNumber?: string;
}

interface StepGuestInfoProps {
  register: UseFormRegister<GuestFormValues>;
  handleSubmit: UseFormHandleSubmit<GuestFormValues>;
  errors: FieldErrors<GuestFormValues>;
  goToReviewStep: () => void;
  prevStep: () => void;
}

export function StepGuestInfo({
  register,
  handleSubmit,
  errors,
  goToReviewStep,
  prevStep,
}: StepGuestInfoProps) {
  return (
    <LazyMotion features={domAnimation}>
    <m.div
      key="step2"
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 16 }}
      className="flex flex-col gap-6"
    >
      <h2 className="font-display text-h2 text-secondary font-semibold flex items-center gap-2">
        <UserPlus className="size-6 text-primary" /> Guest Information
      </h2>

      <form onSubmit={handleSubmit(goToReviewStep)} className="flex flex-col gap-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="field-gieesr" className="text-xs uppercase tracking-widest text-muted font-bold flex justify-between">
              <span>First Name</span>
              <span className="text-[10px] text-muted normal-case font-medium">Max 50 chars</span>
            </label>
            <input id="field-gieesr"
              {...register("firstName", {
                onChange: (e) => {
                  e.target.value = e.target.value.replace(/[^a-zA-Z\s-]/g, "");
                }
              })}
              maxLength={50}
              data-testid="input-first-name"
              className={`bg-background border rounded-input px-3 py-2.5 text-sm text-secondary font-medium focus-visible:outline-none focus-visible:border-primary transition-colors ${
                errors.firstName ? "border-danger" : "border-border/70"
              }`}
              placeholder="Enter first name"
            />
            {errors.firstName && <span className="text-xs text-danger">{errors.firstName.message}</span>}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="field-soa1gv" className="text-xs uppercase tracking-widest text-muted font-bold flex justify-between">
              <span>Last Name</span>
              <span className="text-[10px] text-muted normal-case font-medium">Max 50 chars</span>
            </label>
            <input id="field-soa1gv"
              {...register("lastName", {
                onChange: (e) => {
                  e.target.value = e.target.value.replace(/[^a-zA-Z\s-]/g, "");
                }
              })}
              maxLength={50}
              data-testid="input-last-name"
              className={`bg-background border rounded-input px-3 py-2.5 text-sm text-secondary font-medium focus-visible:outline-none focus-visible:border-primary transition-colors ${
                errors.lastName ? "border-danger" : "border-border/70"
              }`}
              placeholder="Enter last name"
            />
            {errors.lastName && <span className="text-xs text-danger">{errors.lastName.message}</span>}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="field-0d8yjj" className="text-xs uppercase tracking-widest text-muted font-bold flex justify-between">
              <span>Email Address</span>
              <span className="text-[10px] text-muted normal-case font-medium">Max 100 chars</span>
            </label>
            <input id="field-0d8yjj"
              type="email"
              {...register("email")}
              maxLength={100}
              data-testid="input-email"
              className={`bg-background border rounded-input px-3 py-2.5 text-sm text-secondary font-medium focus-visible:outline-none focus-visible:border-primary transition-colors ${
                errors.email ? "border-danger" : "border-border/70"
              }`}
              placeholder="e.g. guest@example.com"
            />
            {errors.email && <span className="text-xs text-danger">{errors.email.message}</span>}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="field-04y1ah" className="text-xs uppercase tracking-widest text-muted font-bold flex justify-between">
              <span>Phone Number</span>
              <span className="text-[10px] text-muted normal-case font-medium">Max 20 chars</span>
            </label>
            <input id="field-04y1ah"
              type="tel"
              pattern="^\+?[0-9\s-]+$"
              {...register("phone", {
                onChange: (e) => {
                  e.target.value = e.target.value.replace(/[^0-9+]/g, "");
                }
              })}
              maxLength={20}
              data-testid="input-phone"
              className={`bg-background border rounded-input px-3 py-2.5 text-sm text-secondary font-medium focus-visible:outline-none focus-visible:border-primary transition-colors ${
                errors.phone ? "border-danger" : "border-border/70"
              }`}
              placeholder="e.g. 081234567890"
            />
            {errors.phone && <span className="text-xs text-danger">{errors.phone.message}</span>}
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label htmlFor="field-vinohd" className="text-xs uppercase tracking-widest text-muted font-bold flex justify-between items-center">
              <span>ID Card Number <span className="text-[10px] text-muted tracking-normal font-medium normal-case">(Encrypted via Supabase Vault)</span></span>
              <span className="text-[10px] text-muted normal-case font-medium">Max 30 chars</span>
            </label>
            <input id="field-vinohd"
              {...register("idCardNumber")}
              maxLength={30}
              className="bg-background border border-border/70 rounded-input px-3 py-2.5 text-sm text-secondary font-medium focus-visible:outline-none focus-visible:border-primary"
              placeholder="KTP / Passport ID Card Number (optional)"
            />
          </div>
        </div>

        <div className="flex justify-between border-t border-border/30 pt-6 mt-4">
          <Button type="button" variant="outline" onClick={prevStep}>
            Back
          </Button>
          <Button type="submit" data-testid="btn-continue-step">
            Continue
          </Button>
        </div>
      </form>
    </m.div>
    </LazyMotion>
  );
}
