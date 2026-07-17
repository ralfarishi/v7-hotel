import {
	InfoCircle,
	Server,
	CheckCircle,
	WarningTriangle,
} from "iconoir-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { InstallWizardState, InstallWizardAction } from "./installWizardReducer";
import { Dispatch } from "react";

interface StepProps {
	state: InstallWizardState;
	dispatch: Dispatch<InstallWizardAction>;
	isDev?: boolean;
}

export function WelcomeStep({ state, dispatch }: StepProps) {

	return (
		<div className="flex flex-col gap-4">
			<p className="text-xs text-secondary leading-relaxed">
				Welcome to the <b>v7 Hotel</b> Setup Wizard. This installer will bootstrap your
				database tables, enable Row Level Security (RLS) rules, install necessary triggers,
				and seed demo rooms so you can begin using the system immediately.
			</p>
			<div className={`p-4 rounded-card border flex items-start gap-3 mt-2 shadow-xs transition-colors ${
				state.dbConnectionStatus === "error" ? "bg-danger/10 border-danger/30" : "bg-surface/50 border-border/50"
			}`}>
				{state.dbConnectionStatus === "checking" ? (
					<div className="size-5 border-2 border-primary border-t-transparent rounded-full animate-spin shrink-0 mt-0.5" />
				) : state.dbConnectionStatus === "error" ? (
					<WarningTriangle className="size-5 text-danger mt-0.5 shrink-0" />
				) : (
					<Server className="size-5 text-success mt-0.5 shrink-0" />
				)}
				<div className="flex flex-col gap-1 text-xs">
					<span className="font-semibold text-secondary">
						{state.dbConnectionStatus === "checking" ? "Checking Database Connection..." : 
						 state.dbConnectionStatus === "error" ? "Connection Failed" : 
						 "Database Connected Successfully"}
					</span>
					<p className="text-muted leading-relaxed">
						{state.dbConnectionStatus === "error" 
							? state.dbConnectionError || "Failed to reach the database."
							: "The system verified your direct connection to the database. Make sure your Supabase/Postgres credentials are properly defined before proceeding."}
					</p>
				</div>
			</div>
		</div>
	);
}

export function LicensingStep({ state, dispatch, isDev }: StepProps) {
	return (
		<div className="flex flex-col gap-4">
			<p className="text-xs text-secondary leading-relaxed">
				If you purchased this software commercially, enter your license key (Envato purchase
				code) below to verify registration.
			</p>
			<div className="flex flex-col gap-1.5">
				<label htmlFor="field-fljnoq" className="text-[10px] uppercase tracking-wider text-muted font-bold">
					Purchase Code / License Key
				</label>
				<input id="field-fljnoq"
					type="text"
					value={state.purchaseCode}
					onChange={(e) => {
						dispatch({ type: "SET_FIELD", field: "purchaseCode", value: e.target.value });
						dispatch({ type: "CLEAR_FIELD_ERRORS" });
					}}
					placeholder="e.g. 1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d"
					className={`bg-background border rounded-input px-3 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:border-primary ${
						state.fieldErrors.purchaseCode ? "border-danger text-danger" : "border-border/70 text-secondary"
					}`}
					required
				/>
				{state.fieldErrors.purchaseCode && (
					<span className="text-[10px] text-danger font-semibold mt-0.5">{state.fieldErrors.purchaseCode}</span>
				)}
				<span className="text-[10px] text-muted leading-relaxed mt-1 flex items-start gap-1">
					<InfoCircle className="size-3 text-primary shrink-0 mt-0.5" />
					<div className="flex flex-col gap-1.5 text-[10px] text-muted">
						{isDev ? (
							<>
								<span>Dev Mode: Simulate license checking locally.</span>
								<div className="flex flex-col gap-1 mt-1 pl-1 border-l-2 border-primary/20">
									<span>
										Valid License Code:{" "}
										<code className="bg-surface border border-border/40 px-1.5 py-0.5 rounded font-mono text-[9px] text-primary select-all">
											V7-HTL-8F9G2D-7B5K3M-X9P2Q1
										</code>
									</span>
									<span>
										Invalid License Code:{" "}
										<code className="bg-surface border border-border/40 px-1.5 py-0.5 rounded font-mono text-[9px] text-danger select-all">
											INVALID-LICENSE-DEMO
										</code>
									</span>
								</div>
							</>
						) : (
							<span>
								Verification is bypassed in production if Envato token is not configured on
								server.
							</span>
						)}
					</div>
				</span>
			</div>
		</div>
	);
}

export function AdminUserStep({ state, dispatch }: StepProps) {
	return (
		<div className="flex flex-col gap-4">
			<p className="text-xs text-secondary leading-relaxed">
				Configure the master administrator account. This user will have full operational
				access to the PMS dashboard.
			</p>
			<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
				<div className="flex flex-col gap-1.5 sm:col-span-2">
					<label htmlFor="field-q1kaq6" className={`text-[10px] uppercase tracking-wider font-bold ${state.fieldErrors.fullName ? 'text-danger' : 'text-muted'}`}>
						Admin Full Name
					</label>
					<input id="field-q1kaq6"
						type="text"
						value={state.fullName}
						onChange={(e) => {
							dispatch({ type: "SET_FIELD", field: "fullName", value: e.target.value });
							if (state.fieldErrors.fullName) dispatch({ type: "SET_FIELD_ERROR", field: "fullName", error: "" });
						}}
						placeholder="e.g. John Doe"
						className={`bg-background border rounded-input px-3 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:border-primary ${state.fieldErrors.fullName ? 'border-danger text-danger' : 'border-border/70 text-secondary'}`}
						required
					/>
					{state.fieldErrors.fullName && <span className="text-[10px] text-danger font-semibold">{state.fieldErrors.fullName}</span>}
				</div>
				<div className="flex flex-col gap-1.5 sm:col-span-2">
					<label htmlFor="field-m1115a" className={`text-[10px] uppercase tracking-wider font-bold ${state.fieldErrors.email ? 'text-danger' : 'text-muted'}`}>
						Admin Email Address
					</label>
					<input id="field-m1115a"
						type="email"
						value={state.email}
						onChange={(e) => {
							dispatch({ type: "SET_FIELD", field: "email", value: e.target.value });
							if (state.fieldErrors.email) dispatch({ type: "SET_FIELD_ERROR", field: "email", error: "" });
						}}
						placeholder="e.g. admin@v7hotel.com"
						className={`bg-background border rounded-input px-3 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:border-primary ${state.fieldErrors.email ? 'border-danger text-danger' : 'border-border/70 text-secondary'}`}
						required
					/>
					{state.fieldErrors.email && <span className="text-[10px] text-danger font-semibold">{state.fieldErrors.email}</span>}
				</div>
				<div className="flex flex-col gap-1.5">
					<label htmlFor="field-gcda5u" className={`text-[10px] uppercase tracking-wider font-bold ${state.fieldErrors.password ? 'text-danger' : 'text-muted'}`}>
						Password
					</label>
					<input id="field-gcda5u"
						type="password"
						value={state.password}
						onChange={(e) => {
							dispatch({ type: "SET_FIELD", field: "password", value: e.target.value });
							if (state.fieldErrors.password) dispatch({ type: "SET_FIELD_ERROR", field: "password", error: "" });
						}}
						placeholder="Minimum 8 characters"
						className={`bg-background border rounded-input px-3 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:border-primary ${state.fieldErrors.password ? 'border-danger text-danger' : 'border-border/70 text-secondary'}`}
						required
					/>
					{state.fieldErrors.password && <span className="text-[10px] text-danger font-semibold">{state.fieldErrors.password}</span>}
				</div>
				<div className="flex flex-col gap-1.5">
					<label htmlFor="field-6d4tjl" className={`text-[10px] uppercase tracking-wider font-bold ${state.fieldErrors.confirmPassword ? 'text-danger' : 'text-muted'}`}>
						Confirm Password
					</label>
					<input id="field-6d4tjl"
						type="password"
						value={state.confirmPassword}
						onChange={(e) => {
							dispatch({ type: "SET_FIELD", field: "confirmPassword", value: e.target.value });
							if (state.fieldErrors.confirmPassword) dispatch({ type: "SET_FIELD_ERROR", field: "confirmPassword", error: "" });
						}}
						placeholder="Confirm password"
						className={`bg-background border rounded-input px-3 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:border-primary ${state.fieldErrors.confirmPassword ? 'border-danger text-danger' : 'border-border/70 text-secondary'}`}
						required
					/>
					{state.fieldErrors.confirmPassword && <span className="text-[10px] text-danger font-semibold">{state.fieldErrors.confirmPassword}</span>}
				</div>
			</div>
		</div>
	);
}

export function ExecutionStep({ state, dispatch }: StepProps) {
	return (
		<div className="flex flex-col gap-4">
			<p className="text-xs text-secondary leading-relaxed">
				You are ready to begin the installation. Boostrapping the database and configuring the
				schema takes approximately 5-15 seconds.
			</p>
			<label className="flex items-start gap-3 text-xs text-secondary font-semibold cursor-pointer select-none bg-surface/50 p-4 border border-border/50 rounded-card mt-2 shadow-xs">
				<input
					type="checkbox"
					checked={state.demoSeed}
					onChange={(e) => dispatch({ type: "SET_FIELD", field: "demoSeed", value: e.target.checked })}
					className="size-4 accent-primary rounded border-border mt-0.5"
				/>
				<div className="flex flex-col gap-0.5">
					<span>Seed system default parameters & demo rooms</span>
					<p className="text-[10px] text-muted font-normal leading-relaxed mt-0.5">
						Populates the database with standard settings (timezone, currency, default pricing
						overrides, Deluxe/Suite room templates) to get up and running quickly.
					</p>
				</div>
			</label>

			{state.installing && (
				<div className="flex flex-col items-center justify-center p-6 border border-border/40 bg-surface/20 rounded-card text-center gap-3">
					<div className="size-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
					<span className="text-xs font-semibold text-secondary">
						Migrating database schema & creating admin profile...
					</span>
					<span className="text-[10px] text-muted">
						Please do not refresh or close this browser window.
					</span>
				</div>
			)}
		</div>
	);
}

export function SuccessStep({ state }: StepProps) {
	return (
		<div className="flex flex-col gap-5 animate-fadeIn">
			<div className="bg-success text-foreground p-4 rounded-card text-xs font-bold flex items-start gap-2.5 shadow-sm">
				<CheckCircle className="size-5 shrink-0 text-foreground" />
				<div className="flex flex-col gap-1">
					<span className="font-bold">Installation Completed</span>
					<span>v7 Hotel has been installed successfully.</span>
				</div>
			</div>

			<p className="text-xs text-secondary leading-relaxed">
				The database structure is configured, RLS security policies are active, and the
				administrator profile has been created.
			</p>

			{state.warnings.length > 0 && (
				<div className="bg-warning text-foreground p-4 rounded-card flex flex-col gap-2 shadow-sm">
					<span className="text-[10px] uppercase tracking-widest font-bold flex items-center gap-1.5 text-foreground">
						<WarningTriangle className="size-4 text-foreground" /> Non-Fatal Installation
						Warnings
					</span>
					<ul className="list-disc pl-5 text-[11px] text-foreground/90 leading-relaxed flex flex-col gap-1.5 font-medium">
						{state.warnings.map((w) => (
							<li key={w}>{w}</li>
						))}
					</ul>
				</div>
			)}

			<Link href="/login" className="w-full mt-2">
				<Button className="w-full h-11 text-xs font-bold uppercase tracking-wider">
					Sign In to Dashboard
				</Button>
			</Link>
		</div>
	);
}

export function ConfigurationStep({ state, dispatch }: StepProps) {
	return (
		<div className="flex flex-col gap-4">
			<p className="text-xs text-secondary leading-relaxed">
				Configure the basic properties of your hotel. These settings will be applied
				globally across the system.
			</p>
			<div className="flex flex-col gap-1.5">
				<label htmlFor="field-hotel-name" className={`text-[10px] uppercase tracking-wider font-bold ${state.fieldErrors.hotelName ? 'text-danger' : 'text-muted'}`}>
					Hotel Name
				</label>
				<input id="field-hotel-name"
					type="text"
					value={state.hotelName}
					onChange={(e) => {
						dispatch({ type: "SET_FIELD", field: "hotelName", value: e.target.value });
						if (state.fieldErrors.hotelName) dispatch({ type: "SET_FIELD_ERROR", field: "hotelName", error: "" });
					}}
					placeholder="e.g. v7 Boutique Hotel"
					className={`bg-background border rounded-input px-3 py-2 text-xs font-semibold focus-visible:outline-none focus-visible:border-primary ${state.fieldErrors.hotelName ? 'border-danger text-danger' : 'border-border/70 text-secondary'}`}
					required
				/>
				{state.fieldErrors.hotelName && <span className="text-[10px] text-danger font-semibold">{state.fieldErrors.hotelName}</span>}
			</div>
			<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
				<div className="flex flex-col gap-1.5">
					<label htmlFor="field-currency" className="text-[10px] uppercase tracking-wider text-muted font-bold">
						Primary Currency
					</label>
					<select id="field-currency"
						value={state.currency}
						onChange={(e) => dispatch({ type: "SET_FIELD", field: "currency", value: e.target.value })}
						className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
					>
						<option value="IDR">IDR (Indonesian Rupiah)</option>
						<option value="USD">USD (US Dollar)</option>
						<option value="EUR">EUR (Euro)</option>
						<option value="GBP">GBP (British Pound)</option>
						<option value="SGD">SGD (Singapore Dollar)</option>
						<option value="AUD">AUD (Australian Dollar)</option>
					</select>
				</div>
				<div className="flex flex-col gap-1.5">
					<label htmlFor="field-timezone" className="text-[10px] uppercase tracking-wider text-muted font-bold">
						System Timezone
					</label>
					<select id="field-timezone"
						value={state.timezone}
						onChange={(e) => dispatch({ type: "SET_FIELD", field: "timezone", value: e.target.value })}
						className="bg-background border border-border/70 rounded-input px-3 py-2 text-xs font-semibold text-secondary focus-visible:outline-none focus-visible:border-primary"
					>
						<option value="Asia/Jakarta">Asia/Jakarta (WIB)</option>
						<option value="Asia/Makassar">Asia/Makassar (WITA)</option>
						<option value="Asia/Jayapura">Asia/Jayapura (WIT)</option>
						<option value="UTC">UTC</option>
						<option value="America/New_York">America/New_York (EST)</option>
						<option value="Europe/London">Europe/London (GMT)</option>
					</select>
				</div>
			</div>
		</div>
	);
}
