"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Image from "next/image";
import { LazyMotion, domAnimation, m } from "framer-motion";
import { WarningTriangle, LogIn } from "iconoir-react";

const containerVariants = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: { 
    opacity: 1, 
    scale: 1,
    transition: { 
      duration: 0.4, 
      ease: [0.16, 1, 0.3, 1] as any, // easeOutExpo
      staggerChildren: 0.1 
    } 
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { duration: 0.3, ease: "easeOut" as any }
  }
};

/**
 * Login page — Supabase email/password auth.
 * Styled with Minimalist Premium floating glass card layout.
 */
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Basic validation
    if (!email.trim() || !password.trim()) {
      setError("Email and password are required.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        setError("Invalid email or password. Please try again.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-6 bg-background overflow-hidden">
      {/* Background Image & Overlay */}
      <div className="absolute inset-0 z-0">
        <Image
          src="/images/login_bg.png"
          alt="Hotel backdrop"
          fill
          priority
          sizes="100vw"
          className="object-cover transition-transform duration-[20s] ease-linear hover:scale-105"
        />
        {/* Soft, dark gradient overlay for depth and legibility */}
        <div className="absolute inset-0 bg-linear-to-b from-[#3B2314]/70 via-background/80 to-[#1A1009]/95 mix-blend-multiply" />
        <div className="absolute inset-0 backdrop-blur-xs" />
      </div>

      {/* Floating Login Card */}
      <LazyMotion features={domAnimation}>
        <m.div 
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="relative z-10 w-full max-w-md bg-foreground/95 backdrop-blur-xl rounded-2xl border border-white/20 shadow-2xl p-8 md:p-10 flex flex-col gap-8"
          data-testid="login-card"
        >
          {/* Header */}
          <m.div variants={itemVariants} className="flex flex-col items-center text-center gap-3">
            <div className="size-12 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20 mb-2">
               <span className="font-display font-bold text-xl text-primary">H</span>
            </div>
            <h1 className="font-display text-h2 text-secondary font-semibold">
              Staff Sign In
            </h1>
            <p className="text-sm text-muted">
              Enter your credentials to access the PMS dashboard.
            </p>
          </m.div>

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
            {/* Email */}
            <m.div variants={itemVariants} className="flex flex-col gap-2">
              <label
                htmlFor="input-email"
                className="text-xs uppercase tracking-widest font-bold text-secondary"
              >
                Email Address
              </label>
              <input
                id="input-email"
                data-testid="input-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@hotel.com"
                className="
                  h-12 px-4 rounded-xl border border-border/75 bg-background/50
                  text-sm text-secondary font-medium placeholder:text-muted/60
                  focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary
                  focus:bg-background transition-all duration-200
                "
              />
            </m.div>

            {/* Password */}
            <m.div variants={itemVariants} className="flex flex-col gap-2">
              <label
                htmlFor="input-password"
                className="text-xs uppercase tracking-widest font-bold text-secondary"
              >
                Password
              </label>
              <input
                id="input-password"
                data-testid="input-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="
                  h-12 px-4 rounded-xl border border-border/75 bg-background/50
                  text-sm text-secondary font-medium placeholder:text-muted/60
                  focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary
                  focus:bg-background transition-all duration-200
                "
              />
            </m.div>

            {/* Error message */}
            {error && (
              <m.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                data-testid="login-error"
                role="alert"
                className="flex items-center gap-2 text-xs text-danger font-semibold p-3.5 bg-danger/10 border border-danger/20 rounded-xl"
              >
                <WarningTriangle className="size-4 shrink-0" />
                {error}
              </m.div>
            )}

            {/* Submit Button */}
            <m.button
              variants={itemVariants}
              type="submit"
              data-testid="btn-login"
              disabled={loading}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="
                flex items-center justify-center gap-2 h-12 rounded-xl bg-primary text-foreground text-sm font-semibold
                cursor-pointer transition-colors duration-200 shadow-md
                hover:bg-primary-hover active:bg-primary
                disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none
                focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2
                focus:ring-offset-foreground mt-2
              "
            >
              {loading ? (
                 <div className="size-4 border-2 border-foreground/30 border-t-foreground rounded-full animate-spin" />
              ) : (
                 <>Sign In <LogIn className="size-4" /></>
              )}
            </m.button>
          </form>
        </m.div>
      </LazyMotion>
    </div>
  );
}
