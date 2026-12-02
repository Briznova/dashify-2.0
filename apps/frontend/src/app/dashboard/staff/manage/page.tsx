import type { Metadata } from "next";
import { StaffManagement } from "@/components/school-dashboard";

export const metadata: Metadata = { title: "Teacher setup" };

export default function StaffManagementPage() {
  return <StaffManagement />;
}
