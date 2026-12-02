import type { Metadata } from "next";
import { ClassroomCreatePage } from "@/components/school-dashboard";

export const metadata: Metadata = { title: "Create class and section" };

export default function NewClassPage() {
  return <ClassroomCreatePage />;
}
