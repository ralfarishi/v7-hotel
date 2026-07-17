"use client";

import dynamic from "next/dynamic";

export const AvailabilityCheckerWrapper = dynamic(
  () => import("./AvailabilityChecker").then((mod) => mod.AvailabilityChecker),
  { ssr: false }
);
