export interface InstallWizardState {
	step: number;
	purchaseCode: string;
	fullName: string;
	email: string;
	password: string;
	confirmPassword: string;
	hotelName: string;
	currency: string;
	timezone: string;
	demoSeed: boolean;
	installing: boolean;
	warnings: string[];
	error: { message: string; detail?: string } | null;
	success: boolean;
	verifyingLicense: boolean;
	fieldErrors: Record<string, string>;
	dbConnectionStatus: "idle" | "checking" | "success" | "error";
	dbConnectionError: string | null;
}

export type InstallWizardAction =
	| { type: "NEXT_STEP" }
	| { type: "PREV_STEP" }
	| { type: "SET_FIELD"; field: keyof InstallWizardState; value: any }
	| { type: "SET_ERROR"; error: { message: string; detail?: string } | null }
	| { type: "INSTALL_START" }
	| { type: "INSTALL_SUCCESS"; warnings?: string[] }
	| { type: "INSTALL_ERROR"; error: { message: string; detail?: string } }
	| { type: "VERIFY_LICENSE_START" }
	| { type: "VERIFY_LICENSE_END" }
	| { type: "SET_FIELD_ERROR"; field: string; error: string }
	| { type: "CLEAR_FIELD_ERRORS" }
	| { type: "SET_DB_STATUS"; status: "idle" | "checking" | "success" | "error"; error?: string | null };

export const initialState: InstallWizardState = {
	step: 1,
	purchaseCode: "",
	fullName: "",
	email: "",
	password: "",
	confirmPassword: "",
	hotelName: "v7 Hotel",
	currency: "IDR",
	timezone: "Asia/Jakarta",
	demoSeed: true,
	installing: false,
	warnings: [],
	error: null,
	success: false,
	verifyingLicense: false,
	fieldErrors: {},
	dbConnectionStatus: "idle",
	dbConnectionError: null,
};

export function installWizardReducer(
	state: InstallWizardState,
	action: InstallWizardAction
): InstallWizardState {
	switch (action.type) {
		case "NEXT_STEP":
			return { ...state, step: state.step + 1 };
		case "PREV_STEP":
			return { ...state, step: state.step - 1, error: null };
		case "SET_FIELD":
			return { ...state, [action.field]: action.value };
		case "SET_ERROR":
			return { ...state, error: action.error };
		case "INSTALL_START":
			return { ...state, installing: true, error: null, warnings: [] };
		case "INSTALL_SUCCESS":
			return { ...state, installing: false, success: true, warnings: action.warnings || [] };
		case "INSTALL_ERROR":
			return { ...state, installing: false, error: action.error };
		case "VERIFY_LICENSE_START":
			return { ...state, verifyingLicense: true, error: null };
		case "VERIFY_LICENSE_END":
			return { ...state, verifyingLicense: false };
		case "SET_FIELD_ERROR":
			return { ...state, fieldErrors: { ...state.fieldErrors, [action.field]: action.error } };
		case "CLEAR_FIELD_ERRORS":
			return { ...state, fieldErrors: {} };
		case "SET_DB_STATUS":
			return { ...state, dbConnectionStatus: action.status, dbConnectionError: action.error || null };
		default:
			return state;
	}
}
