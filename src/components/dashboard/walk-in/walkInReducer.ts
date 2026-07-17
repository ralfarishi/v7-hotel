export interface WalkInState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  idCardNumber: string;
  suggestions: Array<{
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  }>;
  showSuggestions: boolean;
  activeSuggestionField: "email" | "phone" | null;
  selectedRoomTypeId: string;
  checkOutDate: string;
  error: string;
  errors: Record<string, string>;
}

export type WalkInAction =
  | { type: "SET_FIRST_NAME"; payload: string }
  | { type: "SET_LAST_NAME"; payload: string }
  | { type: "SET_EMAIL"; payload: string }
  | { type: "SET_PHONE"; payload: string }
  | { type: "SET_ID_CARD_NUMBER"; payload: string }
  | { type: "SET_SUGGESTIONS"; payload: WalkInState["suggestions"] }
  | { type: "SET_SHOW_SUGGESTIONS"; payload: boolean }
  | { type: "SET_ACTIVE_SUGGESTION_FIELD"; payload: "email" | "phone" | null }
  | { type: "SET_SELECTED_ROOM_TYPE_ID"; payload: string }
  | { type: "SET_CHECK_OUT_DATE"; payload: string }
  | { type: "SET_ERROR"; payload: string }
  | { type: "SET_FIELD_ERROR"; field: string; error: string }
  | { type: "SELECT_GUEST"; payload: { firstName: string; lastName: string; email: string; phone: string } };

export const initialWalkInState: WalkInState = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  idCardNumber: "",
  suggestions: [],
  showSuggestions: false,
  activeSuggestionField: null,
  selectedRoomTypeId: "",
  checkOutDate: "",
  error: "",
  errors: {},
};

export function walkInReducer(state: WalkInState, action: WalkInAction): WalkInState {
  switch (action.type) {
    case "SET_FIRST_NAME": return { ...state, firstName: action.payload };
    case "SET_LAST_NAME": return { ...state, lastName: action.payload };
    case "SET_EMAIL": return { ...state, email: action.payload };
    case "SET_PHONE": return { ...state, phone: action.payload };
    case "SET_ID_CARD_NUMBER": return { ...state, idCardNumber: action.payload };
    case "SET_SUGGESTIONS": return { ...state, suggestions: action.payload };
    case "SET_SHOW_SUGGESTIONS": return { ...state, showSuggestions: action.payload };
    case "SET_ACTIVE_SUGGESTION_FIELD": return { ...state, activeSuggestionField: action.payload };
    case "SET_SELECTED_ROOM_TYPE_ID": return { ...state, selectedRoomTypeId: action.payload };
    case "SET_CHECK_OUT_DATE": return { ...state, checkOutDate: action.payload };
    case "SET_ERROR": return { ...state, error: action.payload };
    case "SET_FIELD_ERROR": return { ...state, errors: { ...state.errors, [action.field]: action.error } };
    case "SELECT_GUEST":
      return {
        ...state,
        firstName: action.payload.firstName,
        lastName: action.payload.lastName,
        email: action.payload.email,
        phone: action.payload.phone,
        errors: {
          ...state.errors,
          firstName: "",
          lastName: "",
          email: "",
          phone: "",
        },
      };
    default:
      return state;
  }
}

export function validateWalkInField(field: string, value: string): string {
  const nameRegex = /^[a-zA-Z\s-]+$/;
  const phoneRegex = /^\+?[0-9]{8,15}$/;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  let err = "";

  if (field === "firstName") {
    if (!value.trim()) err = "First name is required.";
    else if (!nameRegex.test(value)) err = "First name can only contain letters, spaces, and hyphens.";
  } else if (field === "lastName") {
    if (!value.trim()) err = "Last name is required.";
    else if (!nameRegex.test(value)) err = "Last name can only contain letters, spaces, and hyphens.";
  } else if (field === "email") {
    if (!value.trim()) err = "Email is required.";
    else if (!emailRegex.test(value)) err = "Valid email address is required.";
  } else if (field === "phone") {
    if (!value.trim()) err = "Phone number is required.";
    else if (!phoneRegex.test(value)) err = "Phone number must contain 8 to 15 digits, optionally starting with +.";
  }

  return err;
}
