"use client";

import {
  DropdownSelect,
  type DropdownSelectOption,
} from "@/components/ui/dropdown-select";
import type { TeacherAcademicYear } from "@/types/school";
import styles from "./teacher-academic-year-selector.module.css";

export function TeacherAcademicYearSelector({
  years,
  selectedYearId,
  onChange,
  disabled = false,
}: {
  years: TeacherAcademicYear[];
  selectedYearId: string;
  onChange: (yearId: string) => void;
  disabled?: boolean;
}) {
  const options: DropdownSelectOption[] = years.map((year) => ({
    value: year.id,
    label:
      year.status === "ACTIVE"
        ? `${year.name} · Current`
        : `${year.name} · ${year.status.toLowerCase()} (read-only)`,
  }));

  return (
    <DropdownSelect
      label="Academic year"
      value={selectedYearId}
      options={options}
      onChange={onChange}
      disabled={disabled || years.length === 0}
      emptyLabel="No academic years configured"
      className={styles.selector}
    />
  );
}
