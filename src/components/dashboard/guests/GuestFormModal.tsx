"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LazyMotion, domAnimation, m } from "framer-motion";
import { Xmark } from "iconoir-react";
import { Button } from "@/components/ui/button";
import { createGuest, updateGuest } from "@/actions/guests";
import { GuestFormFields } from "./GuestFormFields";

type Guest = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  idCardNumber: string | null;
  idCardPhotoUrl: string | null;
  createdAt: string;
};

export type GuestFormData = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  idCardNumber: string;
};

const EMPTY_FORM: GuestFormData = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  idCardNumber: "",
};

export function GuestFormModal({
  guest,
  onClose,
  onSuccess,
}: {
  guest: Guest | null;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const isEdit = !!guest;
  const [form, setForm] = useState<GuestFormData>(
    guest
      ? {
          firstName: guest.firstName,
          lastName: guest.lastName,
          email: guest.email,
          phone: guest.phone,
          idCardNumber: "",
        }
      : EMPTY_FORM
  );
  const [errors, setErrors] = useState<Partial<GuestFormData>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async () => {
      if (isEdit && guest) {
        return updateGuest({
          id: guest.id,
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email,
          phone: form.phone,
          ...(form.idCardNumber ? { idCardNumber: form.idCardNumber } : {}),
        });
      }
      return createGuest(form);
    },
    onSuccess: (res) => {
      if (!res || "error" in res) {
        setServerError((res as { error: { message: string } })?.error?.message ?? "Unexpected error.");
        return;
      }
      queryClient.invalidateQueries({ queryKey: ["guests"] });
      onSuccess();
      onClose();
    },
    onError: () => {
      setServerError("An unexpected error occurred. Please try again.");
    },
  });

  const validate = (): boolean => {
    const next: Partial<GuestFormData> = {};
    const nameRegex = /^[a-zA-Z\s-]+$/;
    const phoneRegex = /^\+?[0-9]{8,15}$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!form.firstName.trim()) {
      next.firstName = "First name is required";
    } else if (!nameRegex.test(form.firstName)) {
      next.firstName = "First name can only contain letters, spaces, and hyphens";
    }

    if (!form.lastName.trim()) {
      next.lastName = "Last name is required";
    } else if (!nameRegex.test(form.lastName)) {
      next.lastName = "Last name can only contain letters, spaces, and hyphens";
    }

    if (!form.email.trim()) {
      next.email = "Email is required";
    } else if (!emailRegex.test(form.email)) {
      next.email = "Valid email address is required";
    }

    if (!form.phone.trim()) {
      next.phone = "Phone number is required";
    } else if (!phoneRegex.test(form.phone)) {
      next.phone = "Phone number must contain 8 to 15 digits, optionally starting with +";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const validateField = (field: keyof GuestFormData, value: string) => {
    const nameRegex = /^[a-zA-Z\s-]+$/;
    const phoneRegex = /^\+?[0-9]{8,15}$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    let err: string | undefined = undefined;

    if (field === "firstName") {
      if (!value.trim()) err = "First name is required";
      else if (!nameRegex.test(value)) err = "First name can only contain letters, spaces, and hyphens";
    } else if (field === "lastName") {
      if (!value.trim()) err = "Last name is required";
      else if (!nameRegex.test(value)) err = "Last name can only contain letters, spaces, and hyphens";
    } else if (field === "email") {
      if (!value.trim()) err = "Email is required";
      else if (!emailRegex.test(value)) err = "Valid email address is required";
    } else if (field === "phone") {
      if (!value.trim()) err = "Phone number is required";
      else if (!phoneRegex.test(value)) err = "Phone number must contain 8 to 15 digits, optionally starting with +";
    }

    setErrors((prev) => ({ ...prev, [field]: err }));
  };

  const handleBlur = (field: keyof GuestFormData) => () => {
    validateField(field, form[field]);
  };

  const handleSubmit = () => {
    if (!validate()) return;
    setServerError(null);
    mutation.mutate();
  };

  const set = (field: keyof GuestFormData) => (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value;
    if (field === "firstName" || field === "lastName") {
      val = val.replace(/[^a-zA-Z\s-]/g, "");
    } else if (field === "phone") {
      val = val.replace(/[^0-9+]/g, "");
    }
    setForm((prev) => ({ ...prev, [field]: val }));
    validateField(field, val);
  };

  return (
    <LazyMotion features={domAnimation}>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-secondary/40 backdrop-blur-sm"
        />

        {/* Modal */}
        <m.div
          initial={{ opacity: 0, scale: 0.96, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="relative z-10 w-full max-w-lg bg-foreground border border-border/60 rounded-card shadow-modal"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-5 border-b border-border/30">
            <div>
              <span className="text-xs uppercase tracking-widest text-muted font-bold">
                {isEdit ? "Edit Guest" : "New Guest"}
              </span>
              <h2 className="font-display text-h3 text-secondary font-semibold mt-0.5">
                {isEdit ? `${guest.firstName} ${guest.lastName}` : "Register Guest"}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="text-muted hover:text-secondary transition-colors cursor-pointer p-1 rounded-input"
              aria-label="Close modal"
            >
              <Xmark className="size-5" />
            </button>
          </div>

          {/* Body */}
          <GuestFormFields
            form={form}
            errors={errors}
            set={set}
            handleBlur={handleBlur}
            isEdit={isEdit}
            serverError={serverError}
          />

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border/30">
            <Button variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={handleSubmit}
              disabled={mutation.isPending}
              className="min-w-[120px]"
            >
              {mutation.isPending
                ? isEdit
                  ? "Saving..."
                  : "Creating..."
                : isEdit
                ? "Save Changes"
                : "Create Guest"}
            </Button>
          </div>
        </m.div>
      </div>
    </LazyMotion>
  );
}
