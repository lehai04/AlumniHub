"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
export function ServicesRedirect() {
  const router = useRouter();
  useEffect(() => {
    const hash = window.location.hash;
    router.replace(
      `/alumni-card${["#benefits", "#library"].includes(hash) ? hash : "#services"}`,
    );
  }, [router]);
  return null;
}
