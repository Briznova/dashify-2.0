"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { authService } from "@/services";
import styles from "./change-password-form.module.css";

export function ChangePasswordForm({ onCancel }: { onCancel: () => void }) {
  const currentPasswordRef = useRef<HTMLInputElement>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    currentPasswordRef.current?.focus();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (newPassword !== confirmation) {
      setError("New passwords do not match.");
      return;
    }
    setPending(true);
    try {
      await authService.changePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmation("");
      setSuccess(true);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Could not change your password.",
      );
    } finally {
      setPending(false);
    }
  }

  if (success) {
    return (
      <div className={styles.success} role="status">
        <p>Password changed. Your other sessions have been signed out.</p>
        <button className={styles.secondaryButton} type="button" onClick={onCancel}>
          Done
        </button>
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <strong className={styles.title}>Change password</strong>
      <label>
        Current password
        <input
          ref={currentPasswordRef}
          type="password"
          autoComplete="current-password"
          required
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
        />
      </label>
      <label>
        New password
        <input
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={1024}
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
        />
      </label>
      <small>Use at least 12 characters. Passphrases are welcome.</small>
      <label>
        Confirm new password
        <input
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={1024}
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
        />
      </label>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.actions}>
        <button className={styles.primaryButton} type="submit" disabled={pending}>
          {pending ? "Changing…" : "Change password"}
        </button>
        <button className={styles.secondaryButton} type="button" onClick={onCancel} disabled={pending}>
          Cancel
        </button>
      </div>
    </form>
  );
}
