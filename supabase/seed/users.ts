import { createClient } from "@supabase/supabase-js";
import { db } from "@/db";
import { profiles } from "@/db/schema";

/**
 * User/auth seed — creates Supabase Auth accounts and matching profile rows.
 * Uses the SERVICE ROLE key so accounts are created with email_confirmed = true
 * (no email confirmation link required).
 *
 * Run: pnpm db:seed:users
 *
 * Accounts created:
 *   admin@v7hotel.com         → role: admin
 *   receptionist@v7hotel.com  → role: receptionist
 *   housekeeper@v7hotel.com   → role: housekeeping
 *
 * These emails + passwords must match .env.local E2E_* vars for Playwright tests.
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
	console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.");
	process.exit(1);
}

// Admin client — bypasses RLS and skips email confirmation
const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
	auth: { autoRefreshToken: false, persistSession: false },
});

type UserSeed = {
	email: string;
	password: string;
	fullName: string;
	role: "admin" | "receptionist" | "housekeeping";
};

const getSeedPassword = (envKey: string): string => {
	return process.env[envKey] || "password123";
};

const SEED_USERS: UserSeed[] = [
	{
		email: process.env.E2E_ADMIN_EMAIL || "admin@v7hotel.com",
		password: getSeedPassword("E2E_ADMIN_PASSWORD"),
		fullName: "God Mode",
		role: "admin",
	},
	{
		email: process.env.E2E_RECEPTIONIST_EMAIL || "receptionist@v7hotel.com",
		password: getSeedPassword("E2E_RECEPTIONIST_PASSWORD"),
		fullName: "Receptionist User",
		role: "receptionist",
	},
	{
		email: process.env.E2E_HK_EMAIL || "housekeeper@v7hotel.com",
		password: getSeedPassword("E2E_HK_PASSWORD"),
		fullName: "Housekeeping Staff",
		role: "housekeeping",
	},
];

const upsertUser = async (user: UserSeed): Promise<void> => {
	console.log(`  Processing ${user.email} (${user.role})...`);

	// Check if user already exists by listing users and finding by email
	const { data: listData, error: listError } = await supabaseAdmin.auth.admin.listUsers({
		perPage: 1000,
	});

	if (listError) {
		throw new Error(`Failed to list users: ${listError.message}`);
	}

	const existing = listData.users.find((u) => u.email === user.email);

	let userId: string;

	if (existing) {
		console.log(`    Already exists (id: ${existing.id}), skipping auth creation.`);
		userId = existing.id;
	} else {
		// Create with admin API — email is auto-confirmed, no verification email sent
		const { data, error } = await supabaseAdmin.auth.admin.createUser({
			email: user.email,
			password: user.password,
			email_confirm: true, // skip email confirmation flow
			user_metadata: { full_name: user.fullName },
		});

		if (error) {
			throw new Error(`Failed to create user ${user.email}: ${error.message}`);
		}

		userId = data.user.id;
		console.log(`    Created auth user (id: ${userId}).`);
	}

	// Upsert the profiles row (role assignment)
	await db
		.insert(profiles)
		.values({
			id: userId,
			fullName: user.fullName,
			role: user.role,
		})
		.onConflictDoUpdate({
			target: profiles.id,
			set: {
				fullName: user.fullName,
				role: user.role,
			},
		});

	console.log(`    Profile upserted with role "${user.role}".`);
};

const main = async () => {
	console.log("Starting user seed...");
	console.log(`Target: ${SUPABASE_URL}`);
	console.log(`Users to seed: ${SEED_USERS.length}`);
	console.log("");

	for (const user of SEED_USERS) {
		await upsertUser(user);
	}

	console.log("");
	console.log("User seed complete.");
	console.log("You can now log in with any of these accounts in the dashboard.");
};

main()
	.then(() => process.exit(0))
	.catch((err) => {
		console.error("User seeding failed:", err);
		process.exit(1);
	});
