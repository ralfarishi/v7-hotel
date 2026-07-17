"use client";

import { useRef } from "react";
import { searchGuests, getGuestIdCardNumber } from "@/actions/guests";
import { WalkInState, WalkInAction, validateWalkInField } from "./walkInReducer";

interface WalkInGuestProfileProps {
  state: WalkInState;
  dispatch: React.Dispatch<WalkInAction>;
  selectedGuestIdRef: React.MutableRefObject<string | null>;
}

export function WalkInGuestProfile({ state, dispatch, selectedGuestIdRef }: WalkInGuestProfileProps) {
  const isSearchingRef = useRef(false);

  const handleValidateField = (field: string, value: string) => {
    const err = validateWalkInField(field, value);
    dispatch({ type: "SET_FIELD_ERROR", field, error: err });
    return !err;
  };

  const handleBlur = (field: string, value: string) => () => {
    handleValidateField(field, value);
  };

  const handleInputChange = (field: "firstName" | "lastName" | "phone", setterType: WalkInAction["type"]) => (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value;
    if (field === "firstName" || field === "lastName") {
      val = val.replace(/[^a-zA-Z\s-]/g, "");
    } else if (field === "phone") {
      val = val.replace(/[^0-9+]/g, "");
    }
    dispatch({ type: setterType as any, payload: val });
    handleValidateField(field, val);
  };

  const handleSearchGuests = async (query: string) => {
    if (query.trim().length < 2) {
      dispatch({ type: "SET_SUGGESTIONS", payload: [] });
      dispatch({ type: "SET_SHOW_SUGGESTIONS", payload: false });
      return;
    }
    isSearchingRef.current = true;
    try {
      const res = await searchGuests(query);
      if (res && "data" in res && Array.isArray(res.data)) {
        dispatch({ type: "SET_SUGGESTIONS", payload: res.data as any });
        dispatch({ type: "SET_SHOW_SUGGESTIONS", payload: res.data.length > 0 });
      } else {
        dispatch({ type: "SET_SUGGESTIONS", payload: [] });
        dispatch({ type: "SET_SHOW_SUGGESTIONS", payload: false });
      }
    } catch (err) {
      console.error("Error searching guests:", err);
    } finally {
      isSearchingRef.current = false;
    }
  };

  const handleSelectGuest = async (sug: WalkInState["suggestions"][0]) => {
    dispatch({ type: "SELECT_GUEST", payload: sug });
    selectedGuestIdRef.current = sug.id;

    try {
      const res = await getGuestIdCardNumber(sug.id);
      if (res && "data" in res && res.data.idCardNumber) {
        dispatch({ type: "SET_ID_CARD_NUMBER", payload: res.data.idCardNumber });
      } else {
        dispatch({ type: "SET_ID_CARD_NUMBER", payload: "" });
      }
    } catch (err) {
      console.error("Failed to decrypt card number", err);
    }

    dispatch({ type: "SET_SHOW_SUGGESTIONS", payload: false });
    dispatch({ type: "SET_ACTIVE_SUGGESTION_FIELD", payload: null });
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    dispatch({ type: "SET_EMAIL", payload: val });
    handleValidateField("email", val);
    selectedGuestIdRef.current = null;
    dispatch({ type: "SET_ACTIVE_SUGGESTION_FIELD", payload: "email" });
    handleSearchGuests(val);
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^0-9+]/g, "");
    dispatch({ type: "SET_PHONE", payload: val });
    handleValidateField("phone", val);
    selectedGuestIdRef.current = null;
    dispatch({ type: "SET_ACTIVE_SUGGESTION_FIELD", payload: "phone" });
    handleSearchGuests(val);
  };

  const handleBlurWithSuggestions = (field: string, value: string) => () => {
    handleValidateField(field, value);
    setTimeout(() => {
      dispatch({ type: "SET_SHOW_SUGGESTIONS", payload: false });
      dispatch({ type: "SET_ACTIVE_SUGGESTION_FIELD", payload: null });
    }, 250);
  };

  return (
    <div className="flex flex-col gap-4">
      <h5 className="text-[10px] uppercase font-bold text-muted tracking-widest border-b border-border/10 pb-1">
        Guest Profile
      </h5>
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-2jtt1j" className="text-xs uppercase tracking-widest text-muted font-bold flex justify-between">
            <span>First Name</span>
            <span className="text-[9px] text-muted normal-case font-medium">Max 50</span>
          </label>
          <input id="field-2jtt1j"
            type="text"
            value={state.firstName}
            onChange={handleInputChange("firstName", "SET_FIRST_NAME")}
            onBlur={handleBlur("firstName", state.firstName)}
            maxLength={50}
            className={`bg-background border rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary transition-colors ${
              state.errors.firstName ? "border-danger" : "border-border/70"
            }`}
            placeholder="Enter first name"
            required
          />
          {state.errors.firstName && (
            <span className="text-[10px] text-danger font-semibold">{state.errors.firstName}</span>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="field-5j9acm" className="text-xs uppercase tracking-widest text-muted font-bold flex justify-between">
            <span>Last Name</span>
            <span className="text-[9px] text-muted normal-case font-medium">Max 50</span>
          </label>
          <input id="field-5j9acm"
            type="text"
            value={state.lastName}
            onChange={handleInputChange("lastName", "SET_LAST_NAME")}
            onBlur={handleBlur("lastName", state.lastName)}
            maxLength={50}
            className={`bg-background border rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary transition-colors ${
              state.errors.lastName ? "border-danger" : "border-border/70"
            }`}
            placeholder="Enter last name"
            required
          />
          {state.errors.lastName && (
            <span className="text-[10px] text-danger font-semibold">{state.errors.lastName}</span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5 relative">
          <label htmlFor="field-5gy3m4" className="text-xs uppercase tracking-widest text-muted font-bold flex justify-between">
            <span>Email Address</span>
            <span className="text-[9px] text-muted normal-case font-medium">Max 100</span>
          </label>
          <input id="field-5gy3m4"
            type="email"
            value={state.email}
            onChange={handleEmailChange}
            onBlur={handleBlurWithSuggestions("email", state.email)}
            maxLength={100}
            className={`bg-background border rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary transition-colors ${
              state.errors.email ? "border-danger" : "border-border/70"
            }`}
            placeholder="guest@example.com"
            required
          />
          {state.errors.email && (
            <span className="text-[10px] text-danger font-semibold">{state.errors.email}</span>
          )}
          {state.showSuggestions && state.activeSuggestionField === "email" && state.suggestions.length > 0 && (
            <div className="absolute top-[58px] left-0 right-0 bg-foreground border border-border/80 rounded-card shadow-modal z-50 max-h-48 overflow-y-auto">
              {state.suggestions.map((sug) => (
                <button
                  key={sug.id}
                  type="button"
                  onMouseDown={() => handleSelectGuest(sug)}
                  className="w-full text-left px-3 py-2 text-xs hover:bg-surface/50 text-secondary border-b border-border/10 last:border-0 cursor-pointer flex flex-col"
                >
                  <span className="font-semibold">{sug.firstName} {sug.lastName}</span>
                  <span className="text-[10px] text-muted">{sug.email} | {sug.phone}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1.5 relative">
          <label htmlFor="field-g4gw0g" className="text-xs uppercase tracking-widest text-muted font-bold flex justify-between">
            <span>Phone Number</span>
            <span className="text-[9px] text-muted normal-case font-medium">Max 20</span>
          </label>
          <input id="field-g4gw0g"
            type="tel"
            pattern="^\+?[0-9\s-]+$"
            value={state.phone}
            onChange={handlePhoneChange}
            onBlur={handleBlurWithSuggestions("phone", state.phone)}
            maxLength={20}
            className={`bg-background border rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary transition-colors ${
              state.errors.phone ? "border-danger" : "border-border/70"
            }`}
            placeholder="0812XXXXXXXX"
            required
          />
          {state.errors.phone && (
            <span className="text-[10px] text-danger font-semibold">{state.errors.phone}</span>
          )}
          {state.showSuggestions && state.activeSuggestionField === "phone" && state.suggestions.length > 0 && (
            <div className="absolute top-[58px] left-0 right-0 bg-foreground border border-border/80 rounded-card shadow-modal z-50 max-h-48 overflow-y-auto">
              {state.suggestions.map((sug) => (
                <button
                  key={sug.id}
                  type="button"
                  onMouseDown={() => handleSelectGuest(sug)}
                  className="w-full text-left px-3 py-2 text-xs hover:bg-surface/50 text-secondary border-b border-border/10 last:border-0 cursor-pointer flex flex-col"
                >
                  <span className="font-semibold">{sug.firstName} {sug.lastName}</span>
                  <span className="text-[10px] text-muted">{sug.email} | {sug.phone}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="field-y77t2s" className="text-xs uppercase tracking-widest text-muted font-bold flex justify-between">
          <span>ID Card Number (Optional)</span>
          <span className="text-[9px] text-muted normal-case font-medium">Max 30</span>
        </label>
        <input id="field-y77t2s"
          type="text"
          value={state.idCardNumber}
          onChange={(e) => dispatch({ type: "SET_ID_CARD_NUMBER", payload: e.target.value })}
          maxLength={30}
          className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
          placeholder="KTP / Passport ID (stored encrypted)"
        />
      </div>
    </div>
  );
}
