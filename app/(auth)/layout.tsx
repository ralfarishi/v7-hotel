import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Staff Sign In",
  description: "Sign in to access the PMS dashboard.",
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children;
}
