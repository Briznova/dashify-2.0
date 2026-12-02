import type { Metadata } from "next";
import { UserProfile } from "@/components/user-profile";

export const metadata: Metadata = { title: "My profile" };

export default function ProfilePage() {
  return <UserProfile />;
}
