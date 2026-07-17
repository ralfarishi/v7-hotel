"use client";

import { useReducer } from "react";
import { WarningTriangle, NavArrowRight } from "iconoir-react";
import { Button } from "@/components/ui/button";
import { runDatabaseSetup } from "@/actions/install";
import { initialState, installWizardReducer } from "./installWizardReducer";
import {
	WelcomeStep,
	LicensingStep,
	AdminUserStep,
	ConfigurationStep,
	ExecutionStep,
	SuccessStep,
} from "./InstallWizardSteps";

/** Step labels — hoisted to module scope (pure static). */
const STEP_LABELS = ["Welcome", "Licensing", "Admin Account", "Configuration", "Finish"] as const;

interface InstallWizardClientProps {
	isDev: boolean;
	initialDbStatus: "idle" | "checking" | "success" | "error";
	initialDbError: string | null;
}

export function InstallWizardClient({ isDev, initialDbStatus, initialDbError }: InstallWizardClientProps) {
	const [state, dispatch] = useReducer(installWizardReducer, {
		...initialState,
		dbConnectionStatus: initialDbStatus,
		dbConnectionError: initialDbError,
	});
	const {
		step,
		purchaseCode,
		fullName,
		email,
		password,
		confirmPassword,
		hotelName,
		currency,
		timezone,
		demoSeed,
		installing,
		error,
		success,
		verifyingLicense,
	} = state;

	const handleNext = async () => {
		dispatch({ type: "CLEAR_FIELD_ERRORS" });
		let hasError = false;

		if (step === 2) {
			if (!purchaseCode.trim()) {
				dispatch({ type: "SET_FIELD_ERROR", field: "purchaseCode", error: "Please enter your Envato Purchase Code." });
				return;
			}

			dispatch({ type: "VERIFY_LICENSE_START" });

			// Simulate license verification network latency (800ms)
			await new Promise((resolve) => setTimeout(resolve, 800));

			const cleanedCode = purchaseCode.trim();
			const isValid =
				cleanedCode === "V7-HTL-8F9G2D-7B5K3M-X9P2Q1" ||
				(!isDev && cleanedCode !== "INVALID-LICENSE-DEMO");

			if (!isValid) {
				dispatch({ type: "SET_FIELD_ERROR", field: "purchaseCode", error: "Invalid purchase code." });
				dispatch({
					type: "SET_ERROR",
					error: {
						message: "The purchase code you entered is invalid or could not be found. Please check your purchase receipt.",
						detail: "Error: LICENSE_VERIFICATION_FAILED (403)",
					}
				});
				dispatch({ type: "VERIFY_LICENSE_END" });
				return;
			}

			dispatch({ type: "VERIFY_LICENSE_END" });
			dispatch({ type: "SET_ERROR", error: null });
		}

		if (step === 3) {
			if (!fullName.trim()) {
				dispatch({ type: "SET_FIELD_ERROR", field: "fullName", error: "Full Name is required." });
				hasError = true;
			}
			if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email)) {
				dispatch({ type: "SET_FIELD_ERROR", field: "email", error: "A valid Email is required." });
				hasError = true;
			}
			if (password.length < 8) {
				dispatch({ type: "SET_FIELD_ERROR", field: "password", error: "Password must be at least 8 characters long." });
				hasError = true;
			}
			if (password !== confirmPassword) {
				dispatch({ type: "SET_FIELD_ERROR", field: "confirmPassword", error: "Passwords do not match." });
				hasError = true;
			}
			if (hasError) return;
			dispatch({ type: "SET_ERROR", error: null });
		}

		if (step === 4) {
			if (!hotelName.trim()) {
				dispatch({ type: "SET_FIELD_ERROR", field: "hotelName", error: "Hotel Name is required." });
				return;
			}
			dispatch({ type: "SET_ERROR", error: null });
		}
		dispatch({ type: "NEXT_STEP" });
	};

	const handleBack = () => {
		dispatch({ type: "PREV_STEP" });
	};

	const handleInstall = async () => {
		dispatch({ type: "INSTALL_START" });

		try {
			// License checked at Step 2

			const res = await runDatabaseSetup({
				fullName,
				email,
				password,
				hotelName,
				currency,
				timezone,
				demoSeed,
			});

			if (!res.success) {
				dispatch({
					type: "INSTALL_ERROR",
					error: {
						message: res.error?.message || "An unexpected error occurred during database setup.",
						detail: res.error?.detail,
					}
				});
			} else {
				dispatch({ type: "INSTALL_SUCCESS", warnings: res.warnings });
			}
		} catch (err: any) {
			dispatch({
				type: "INSTALL_ERROR",
				error: {
					message: err.message || "A network or system error occurred.",
				}
			});
		}
	};

	const stepLabels = STEP_LABELS;

	return (
		<div className="w-full max-w-lg bg-foreground border border-border/60 rounded-card shadow-modal overflow-hidden">
			{/* Top Header */}
			<div className="bg-primary p-6 text-foreground">
				<h2 className="font-display text-h2 font-semibold text-foreground">v7 Hotel Installer</h2>
				<p className="text-xs text-foreground/80 mt-1">
					Boutique PMS & Booking Engine Setup Wizard
				</p>
			</div>

			{/* Premium Progress Bar Stepper */}
			{!success && (
				<div className="flex flex-col border-b border-border/20 px-6 py-4 bg-surface/15 gap-2.5">
					<div className="flex justify-between items-end">
						<span className="text-xs font-bold text-secondary uppercase tracking-widest">
							Step {step} of {stepLabels.length}: <span className="text-primary">{stepLabels[step - 1]}</span>
						</span>
						<span className="text-[10px] text-muted font-bold">
							{Math.round((step / stepLabels.length) * 100)}%
						</span>
					</div>
					<div className="w-full h-1.5 bg-border/40 rounded-full overflow-hidden">
						<div
							className="h-full bg-primary transition-all duration-500 ease-out"
							style={{ width: `${(step / stepLabels.length) * 100}%` }}
						/>
					</div>
				</div>
			)}

			{/* Content Form Area */}
			<div className="p-6 flex flex-col gap-4 min-h-64">
				{error && (
					<div className="p-4 rounded-card bg-danger text-foreground text-xs font-semibold flex items-start gap-2.5 shadow-sm animate-fadeIn">
						<WarningTriangle className="size-4 shrink-0 mt-0.5 text-foreground" />
						<div className="flex flex-col gap-1">
							<span className="font-bold">Execution Denied</span>
							<span>{error.message}</span>
							{error.detail && (
								<span className="text-[10px] text-foreground/80 font-normal font-mono mt-1 leading-normal">
									{error.detail}
								</span>
							)}
						</div>
					</div>
				)}

				{/* STEP 1: Welcome & Prereqs */}
				{step === 1 && !success && <WelcomeStep state={state} dispatch={dispatch} />}

				{/* STEP 2: Licensing */}
				{step === 2 && !success && <LicensingStep state={state} dispatch={dispatch} isDev={isDev} />}

				{/* STEP 3: Admin User */}
				{step === 3 && !success && <AdminUserStep state={state} dispatch={dispatch} />}

				{/* STEP 4: Configuration */}
				{step === 4 && !success && <ConfigurationStep state={state} dispatch={dispatch} />}

				{/* STEP 5: Execution */}
				{step === 5 && !success && <ExecutionStep state={state} dispatch={dispatch} />}

				{/* SUCCESS STATE SCREEN */}
				{success && <SuccessStep state={state} dispatch={dispatch} />}
			</div>

			{/* Stepper Navigation Buttons */}
			{!success && (
				<div className="px-6 py-4 border-t border-border/20 bg-surface/10 flex justify-between">
					<Button
						variant="outline"
						onClick={handleBack}
						disabled={step === 1 || installing || verifyingLicense}
						className="px-6"
					>
						Back
					</Button>

					{step < 5 ? (
						<Button onClick={handleNext} disabled={installing || verifyingLicense} className="px-6">
							{verifyingLicense ? "Verifying..." : "Next"}
						</Button>
					) : (
						<Button onClick={handleInstall} disabled={installing} className="px-8">
							{installing ? "Installing..." : "Begin Install"}
						</Button>
					)}
				</div>
			)}
		</div>
	);
}
