"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuthSession } from "@/hooks/use-auth";
import { useAcademicYears, useClassrooms } from "@/hooks/use-school-data";
import { PageHeading } from "@/components/ui/page-heading";
import { Panel } from "@/components/ui/panel";
import { ResourceState } from "@/components/ui/resource-state";
import { DropdownSelect } from "@/components/ui/dropdown-select";
import { schoolService } from "@/services";
import type { StudentAdmissionInput, StudentGuardianInput } from "@/types/school";
import styles from "./student-record.module.css";

const blankGuardian = (isPrimary: boolean): StudentGuardianInput => ({
  firstName: "", relationship: "GUARDIAN", phone: "", isPrimary,
});
const relationships = ["FATHER", "MOTHER", "GUARDIAN", "GRANDPARENT", "OTHER"] as const;
const genders = ["MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY"] as const;

export function StudentAdmissionForm() {
  const { session, isLoading, error, refresh } = useAuthSession();
  if (isLoading || error) return <ResourceState isLoading={isLoading} error={error} onRetry={refresh} />;
  if (!session?.activeSchool || !session.permissionKeys.includes("students.create") || !session.permissionKeys.includes("academic_structure.read")) {
    return <p role="alert">Student creation and academic structure permissions are required.</p>;
  }
  return <AdmissionForm key={session.activeSchool.id} />;
}

function AdmissionForm() {
  const router = useRouter();
  const years = useAcademicYears();
  const classrooms = useClassrooms();
  const [draft, setDraft] = useState<StudentAdmissionInput>({
    firstName: "", lastName: "", dateOfBirth: "", admissionDate: "",
    academicYearId: "", classId: "", sectionId: "",
    guardians: [blankGuardian(true)], emergencyContact: { kind: "PRIMARY_GUARDIAN" },
  });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const selectedClass = classrooms.data?.find((item) => item.id === draft.classId);
  const sections = selectedClass?.sections.filter((item) => item.isActive) ?? [];
  const primaryCount = draft.guardians.filter((guardian) => guardian.isPrimary).length;

  function changeGuardian(index: number, patch: Partial<StudentGuardianInput>) {
    setDraft((current) => ({ ...current, guardians: current.guardians.map((guardian, i) => i === index ? { ...guardian, ...patch } : guardian) }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (primaryCount !== 1) {
      setError("Choose exactly one primary guardian.");
      return;
    }
    if (draft.dateOfBirth > draft.admissionDate) {
      setError("Date of birth cannot be after admission date.");
      return;
    }
    setError(null);
    setPending(true);
    try {
      const student = await schoolService.admitStudent({
        ...draft,
        firstName: draft.firstName.trim(),
        middleName: draft.middleName?.trim() || undefined,
        lastName: draft.lastName.trim(),
        rollNumber: draft.rollNumber?.trim() || undefined,
        guardians: draft.guardians.map((guardian) => ({
          ...guardian, firstName: guardian.firstName.trim(),
          lastName: guardian.lastName?.trim() || undefined,
          phone: guardian.phone.trim(), email: guardian.email?.trim() || undefined,
        })),
      });
      router.push(`/dashboard/students/${student.id}`);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to create the student.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={styles.admissionPage}>
      <PageHeading eyebrow="STUDENT DIRECTORY" title="Add a student" description="Create a student, guardian contact, and initial placement." />
      <form className={styles.formCard} onSubmit={submit}>
        <Panel title="Student admission" description="Complete the student’s details, placement, and contact information.">
          <div className={styles.formSections}>
            <div className={styles.formSection}>
              <div className={styles.formSectionHeading}>
                <h3>Student details</h3>
                <p>The admission ID is generated when the student is saved.</p>
              </div>
              <div className={styles.formGrid}>
                <label>First name<input value={draft.firstName} onChange={(e) => setDraft({ ...draft, firstName: e.target.value })} maxLength={80} required /></label>
                <label>Middle name<input value={draft.middleName ?? ""} onChange={(e) => setDraft({ ...draft, middleName: e.target.value })} maxLength={80} /></label>
                <label>Last name<input value={draft.lastName} onChange={(e) => setDraft({ ...draft, lastName: e.target.value })} maxLength={80} required /></label>
                <label>Date of birth<input type="date" value={draft.dateOfBirth} onChange={(e) => setDraft({ ...draft, dateOfBirth: e.target.value })} required /></label>
                <DropdownSelect
                  label="Gender"
                  value={draft.gender ?? ""}
                  options={[
                    { value: "", label: "Not specified" },
                    ...genders.map((value) => ({
                      value,
                      label: value.replaceAll("_", " ").toLowerCase(),
                    })),
                  ]}
                  onChange={(value) => setDraft({ ...draft, gender: genders.find((item) => item === value) })}
                />
              </div>
            </div>
            <div className={styles.formSection}>
              <div className={styles.formSectionHeading}>
                <h3>Initial placement</h3>
                <p>The selected section must have available capacity.</p>
              </div>
              <div className={styles.formGrid}>
                <label>Admission date<input type="date" value={draft.admissionDate} onChange={(e) => setDraft({ ...draft, admissionDate: e.target.value })} required /></label>
                <DropdownSelect
                  label="Academic year"
                  value={draft.academicYearId}
                  options={[
                    { value: "", label: "Select an academic year" },
                    ...(years.data ?? []).map((year) => ({ value: year.id, label: year.name })),
                  ]}
                  onChange={(value) => setDraft({ ...draft, academicYearId: value })}
                  required
                />
                <DropdownSelect
                  label="Class"
                  value={draft.classId}
                  options={[
                    { value: "", label: "Select a class" },
                    ...(classrooms.data ?? [])
                      .filter((item) => item.isActive)
                      .map((item) => ({ value: item.id, label: item.name })),
                  ]}
                  onChange={(value) => setDraft({ ...draft, classId: value, sectionId: "" })}
                  required
                />
                <DropdownSelect
                  label="Section"
                  value={draft.sectionId}
                  options={[
                    { value: "", label: "Select a section" },
                    ...sections.map((item) => ({ value: item.id, label: item.name })),
                  ]}
                  onChange={(value) => setDraft({ ...draft, sectionId: value })}
                  required
                  disabled={!draft.classId}
                />
                <label>Roll number (optional)<input value={draft.rollNumber ?? ""} onChange={(e) => setDraft({ ...draft, rollNumber: e.target.value })} maxLength={40} /></label>
              </div>
              <ResourceState isLoading={years.isLoading} error={years.error} onRetry={years.refresh} />
              <ResourceState isLoading={classrooms.isLoading} error={classrooms.error} onRetry={classrooms.refresh} />
              {years.data?.length === 0 && <p className={styles.empty}>Create an academic year before adding students.</p>}
              {classrooms.data && !classrooms.data.some((item) => item.isActive && item.sections.some((section) => section.isActive)) && <p className={styles.empty}>Create an active class and section before adding students.</p>}
              {selectedClass && sections.length === 0 && <p className={styles.empty}>This class has no active sections.</p>}
            </div>
            <div className={styles.formSection}>
              <div className={styles.formSectionHeading}>
                <h3>Guardians</h3>
                <p>Add family contacts and mark exactly one as primary.</p>
              </div>
              {draft.guardians.map((guardian, index) => (
                <div className={`${styles.formGrid} ${styles.guardianFields}`} key={index}>
                  <label>Guardian {index + 1} first name<input value={guardian.firstName} onChange={(e) => changeGuardian(index, { firstName: e.target.value })} maxLength={80} required /></label>
                  <label>Guardian {index + 1} last name<input value={guardian.lastName ?? ""} onChange={(e) => changeGuardian(index, { lastName: e.target.value })} maxLength={80} /></label>
                  <DropdownSelect
                    label={`Guardian ${index + 1} relationship`}
                    value={guardian.relationship}
                    options={relationships.map((value) => ({
                      value,
                      label: value.toLowerCase(),
                    }))}
                    onChange={(value) => {
                      const relationship = relationships.find((item) => item === value);
                      if (relationship) changeGuardian(index, { relationship });
                    }}
                  />
                  <label>Guardian {index + 1} phone<input type="tel" value={guardian.phone} onChange={(e) => changeGuardian(index, { phone: e.target.value })} placeholder="International format" required /></label>
                  <label>Guardian {index + 1} email<input type="email" value={guardian.email ?? ""} onChange={(e) => changeGuardian(index, { email: e.target.value })} /></label>
                  <div className={styles.guardianActions}>
                    <label className={styles.guardianChoiceLabel}>
                      <input type="radio" name="primaryGuardian" checked={guardian.isPrimary} onChange={() => setDraft({ ...draft, guardians: draft.guardians.map((item, i) => ({ ...item, isPrimary: i === index })) })} />
                      <span className={styles.guardianChoiceCopy}>
                        <strong>Primary guardian</strong>
                        <small>Main family contact. You can choose them in Emergency contact.</small>
                      </span>
                    </label>
                    {draft.guardians.length > 1 && <button className={styles.removeGuardianButton} type="button" onClick={() => setDraft({ ...draft, guardians: draft.guardians.filter((_, i) => i !== index) })}>Remove guardian</button>}
                  </div>
                </div>
              ))}
              {draft.guardians.length < 5 && <button className={styles.addGuardianButton} type="button" onClick={() => setDraft({ ...draft, guardians: [...draft.guardians, blankGuardian(false)] })}>Add guardian</button>}
            </div>
            <div className={styles.formSection}>
              <div className={styles.formSectionHeading}>
                <h3>Emergency contact</h3>
              </div>
              <div className={styles.formGrid}>
                <DropdownSelect
                  label="Contact"
                  value={draft.emergencyContact.kind}
                  options={[
                    { value: "PRIMARY_GUARDIAN", label: "Use primary guardian" },
                    { value: "OTHER", label: "Separate contact" },
                  ]}
                  onChange={(value) => setDraft({
                    ...draft,
                    emergencyContact: value === "OTHER"
                      ? { kind: "OTHER", name: "", phone: "" }
                      : { kind: "PRIMARY_GUARDIAN" },
                  })}
                />
                {draft.emergencyContact.kind === "OTHER" && <>
                  <label>Emergency contact name<input value={draft.emergencyContact.name} onChange={(e) => setDraft({ ...draft, emergencyContact: { ...draft.emergencyContact, kind: "OTHER", name: e.target.value, phone: draft.emergencyContact.kind === "OTHER" ? draft.emergencyContact.phone : "" } })} maxLength={160} required /></label>
                  <label>Emergency contact phone<input type="tel" value={draft.emergencyContact.phone} onChange={(e) => setDraft({ ...draft, emergencyContact: { ...draft.emergencyContact, kind: "OTHER", name: draft.emergencyContact.kind === "OTHER" ? draft.emergencyContact.name : "", phone: e.target.value } })} placeholder="International format" required /></label>
                </>}
              </div>
            </div>
            <div className={styles.formSection}>
              <div className={styles.formSectionHeading}>
                <h3>Address <span>(optional)</span></h3>
              </div>
              <div className={styles.formGrid}>
                {([["line1", "Address line", 160], ["city", "City", 80], ["state", "State", 80], ["postalCode", "Postal code", 20]] as const).map(([field, label, max]) => (
                  <label key={field}>{label}<input maxLength={max} value={draft.address?.[field] ?? ""} onChange={(e) => setDraft({ ...draft, address: { ...draft.address, [field]: e.target.value } })} /></label>
                ))}
              </div>
            </div>
          </div>
        {error && <p className={styles.formError} role="alert">{error}</p>}
        <div className={styles.formActions}><Link href="/dashboard/students">Cancel</Link><button type="submit" disabled={pending || !years.data?.length || !classrooms.data || Boolean(years.error || classrooms.error)}>{pending ? "Creating…" : "Create student"}</button></div>
        </Panel>
      </form>
    </div>
  );
}
