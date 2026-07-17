"use client";

import { Lock } from "iconoir-react";
import type { GuestFormData } from "./GuestFormModal";

type Props = {
  form: GuestFormData;
  errors: Partial<GuestFormData>;
  set: (field: keyof GuestFormData) => (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleBlur: (field: keyof GuestFormData) => () => void;
  isEdit: boolean;
  serverError: string | null;
};

export function GuestFormFields({ form, errors, set, handleBlur, isEdit, serverError }: Props) {
  return (
    <div className="px-6 py-5 flex flex-col gap-4">
      {serverError && (
        <div className="bg-[#F9EBEB] border border-danger/20 text-danger text-sm px-4 py-3 rounded-input font-medium">
          {serverError}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        {/* First Name */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-a9et6h" className="text-xs font-semibold text-muted uppercase tracking-wider">
            First Name <span className="text-danger">*</span>
          </label>
          <input id="field-a9et6h"
            type="text"
            value={form.firstName}
            onChange={set("firstName")}
            onBlur={handleBlur("firstName")}
            placeholder="John"
            className={`bg-background border rounded-input px-3 py-2 text-sm text-secondary placeholder:text-muted/60 focus-visible:outline-none focus-visible:border-primary transition-colors ${
              errors.firstName ? "border-danger" : "border-border/70"
            }`}
          />
          {errors.firstName && (
            <span className="text-xs text-danger">{errors.firstName}</span>
          )}
        </div>

        {/* Last Name */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-ikeann" className="text-xs font-semibold text-muted uppercase tracking-wider">
            Last Name <span className="text-danger">*</span>
          </label>
          <input id="field-ikeann"
            type="text"
            value={form.lastName}
            onChange={set("lastName")}
            onBlur={handleBlur("lastName")}
            placeholder="Doe"
            className={`bg-background border rounded-input px-3 py-2 text-sm text-secondary placeholder:text-muted/60 focus-visible:outline-none focus-visible:border-primary transition-colors ${
              errors.lastName ? "border-danger" : "border-border/70"
            }`}
          />
          {errors.lastName && (
            <span className="text-xs text-danger">{errors.lastName}</span>
          )}
        </div>
      </div>

      {/* Email */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="field-sxryb9" className="text-xs font-semibold text-muted uppercase tracking-wider">
          Email Address <span className="text-danger">*</span>
        </label>
        <input id="field-sxryb9"
          type="email"
          value={form.email}
          onChange={set("email")}
          onBlur={handleBlur("email")}
          placeholder="john@example.com"
          className={`bg-background border rounded-input px-3 py-2 text-sm text-secondary placeholder:text-muted/60 focus-visible:outline-none focus-visible:border-primary transition-colors ${
            errors.email ? "border-danger" : "border-border/70"
          }`}
        />
        {errors.email && (
          <span className="text-xs text-danger">{errors.email}</span>
        )}
      </div>

      {/* Phone */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="field-higxlt" className="text-xs font-semibold text-muted uppercase tracking-wider">
          Phone Number <span className="text-danger">*</span>
        </label>
        <input id="field-higxlt"
          type="tel"
          value={form.phone}
          onChange={set("phone")}
          onBlur={handleBlur("phone")}
          placeholder="+1 (555) 000-0000"
          className={`bg-background border rounded-input px-3 py-2 text-sm text-secondary placeholder:text-muted/60 focus-visible:outline-none focus-visible:border-primary transition-colors ${
            errors.phone ? "border-danger" : "border-border/70"
          }`}
        />
        {errors.phone && (
          <span className="text-xs text-danger">{errors.phone}</span>
        )}
      </div>

      {/* ID Card Number (PII) */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="field-5tdpbe" className="text-xs font-semibold text-muted uppercase tracking-wider flex items-center gap-1.5">
          <Lock className="size-3 text-primary" />
          ID Card Number
          <span className="text-[10px] font-normal normal-case tracking-normal text-muted">
            (encrypted — optional)
          </span>
        </label>
        <input id="field-5tdpbe"
          type="text"
          value={form.idCardNumber}
          onChange={set("idCardNumber")}
          placeholder={isEdit ? "Leave blank to keep existing" : "A1234567"}
          className="bg-background border border-border/70 rounded-input px-3 py-2 text-sm text-secondary placeholder:text-muted/60 focus-visible:outline-none focus-visible:border-primary transition-colors"
        />
        <span className="text-[11px] text-muted">
          Stored encrypted via Supabase Vault. Access is logged.
        </span>
      </div>
    </div>
  );
}
