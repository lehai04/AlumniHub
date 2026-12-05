import { cache } from "react";
import { readBackend, readSession } from "./ket-noi-may-chu";

export type AlumniProfile = {
  full_name: string;
  faculty: string;
  email?: string;
  phone?: string;
  occupation?: string;
  workplace?: string;
  identifier_type?: "mssv" | "cccd";
  identifier?: string;
  cohort?: string;
  created_at: string;
  code: string | null;
  issued_at: string | null;
  revoked_at?: string | null;
  roles: ("ambassador" | "engagement")[];
};
export const readMyAlumniProfile = cache(
  async (): Promise<AlumniProfile | null> => {
    const { account } = await readSession();
    if (!account || account.id.startsWith("local:")) return null;
    const response = await readBackend("/api/applications/mine", true);
    if (response.ok) return response.json();
    if (response.status === 404) return null;
    throw new Error("Card profile unavailable");
  },
);
export function alumniCardType(profile: AlumniProfile) {
  return profile.roles.includes("ambassador")
    ? "ambassador"
    : profile.roles.includes("engagement")
      ? "engagement"
      : "member";
}
export const alumniCardImages = {
  member: "/assets/alumni-cards/lac-bird/member-background.png",
  engagement: "/assets/alumni-cards/lac-bird/engagement-background.png",
  ambassador: "/assets/alumni-cards/lac-bird/ambassador-background.png",
} as const;
