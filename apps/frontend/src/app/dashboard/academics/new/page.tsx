import type { Metadata } from "next";
import { AcademicYearCreatePage } from "@/components/school-extras";

export const metadata: Metadata = { title: "Create academic year" };

export default function NewAcademicYearPage() {
  return <AcademicYearCreatePage />;
}
