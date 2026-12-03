"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChangePasswordForm } from "@/components/change-password-form";
import { useAuth, useAuthSession } from "@/hooks/use-auth";
import { isApiMode } from "@/services";
import { getRolePolicy, isCapabilityAvailable } from "@/lib/access-policy";
import { PageHeading } from "@/components/ui/page-heading";
import { Panel } from "@/components/ui/panel";
import { StatusBadge } from "@/components/ui/status-badge";
import { Icon } from "@/components/ui/icon";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import styles from "./user-profile.module.css";

function formatRole(role: string) {
  return role
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function getInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length > 1) {
    return `${words[0].charAt(0)}${words.at(-1)?.charAt(0) ?? ""}`.toUpperCase();
  }
  const namePart = words[0] ?? "U";
  return `${namePart.charAt(0)}${namePart.length > 1 ? namePart.at(-1) : ""}`.toUpperCase();
}

export function UserProfile() {
  const router = useRouter();
  const { session, isLoading, error, refresh } = useAuthSession();
  const {
    signOut,
    isPending: isSigningOut,
    error: signOutError,
  } = useAuth();
  const [passwordOpen, setPasswordOpen] = useState(false);

  async function handleSignOut() {
    if (await signOut()) router.replace("/auth/sign-in");
  }

  if (isLoading) {
    return <div className={styles.state} role="status">Loading your profile…</div>;
  }

  if (error) {
    return (
      <div className={styles.state} role="alert">
        <p>{error}</p>
        <button type="button" onClick={refresh}>Try again</button>
      </div>
    );
  }

  if (!session) {
    return <div className={styles.state}>Your account session is unavailable.</div>;
  }

  const { user } = session;
  const roleLabel = user.role ? formatRole(user.role) : "No active role";
  const scopeLabel = session.scope === "platform"
    ? "Platform workspace"
    : session.scope === "school-selection"
      ? "School selection"
      : "School workspace";
  const settingsAvailable = Boolean(
    user.role &&
      getRolePolicy(user.role)?.settingsEnabled &&
      isCapabilityAvailable(
        "settings",
        isApiMode ? session.permissionKeys : undefined,
      ),
  );

  return (
    <div className={styles.profilePage}>
      <PageHeading
        eyebrow="ACCOUNT"
        title="My profile"
        description="Review your account details, workspace access, and password security."
      />

      <Panel
        title="Account overview"
        description="Your profile, workspace access, and account controls."
        className={styles.profilePanel}
      >
        <div className={styles.profileStack}>
          <div className={styles.identity}>
            <span className={styles.avatar} aria-hidden="true">{getInitials(user.name)}</span>
            <div className={styles.identityText}>
              <span className={styles.identityLabel}>ACCOUNT PROFILE</span>
              <strong>{user.name}</strong>
              <span className={styles.emailLine}>
                <Icon name="mail" size={15} />
                {user.email}
              </span>
            </div>
            <StatusBadge variant="info">{roleLabel}</StatusBadge>
          </div>

          <div className={styles.group}>
            <div className={styles.sectionHeading}>
              <span className={styles.sectionIcon} aria-hidden="true">
                <Icon name="building" size={18} />
              </span>
              <div>
                <h3>Workspace access</h3>
                <p>Schools and roles available to your account.</p>
              </div>
            </div>
            <div className={styles.scopeRow}>
              <span className={styles.workspaceIcon} aria-hidden="true">
                <Icon name="building" size={19} />
              </span>
              <div className={styles.workspaceDetails}>
                <span className={styles.detailLabel}>Active workspace</span>
                <strong>{session.activeSchool?.name ?? user.schoolName ?? scopeLabel}</strong>
                <small>{scopeLabel}</small>
              </div>
              <StatusBadge variant="neutral">{roleLabel}</StatusBadge>
            </div>

            {session.memberships.length > 0 ? (
              <ul className={styles.memberships}>
                {session.memberships.map((membership) => (
                  <li key={membership.membershipId}>
                    <div className={styles.schoolMark} aria-hidden="true">
                      {getInitials(membership.school.name)}
                    </div>
                    <div className={styles.membershipText}>
                      <strong>{membership.school.name}</strong>
                      <span>
                        {membership.workspaceRoles.length > 0
                          ? membership.workspaceRoles.map(formatRole).join(" · ")
                          : "School member"}
                      </span>
                    </div>
                    {session.activeSchool?.id === membership.school.id && (
                      <StatusBadge variant="success">Current</StatusBadge>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.emptyMemberships}>
                No school memberships are linked to this account.
              </p>
            )}
          </div>

          <div className={styles.group}>
            <div className={styles.sectionHeading}>
              <span className={styles.sectionIcon} aria-hidden="true">
                <Icon name="lock" size={18} />
              </span>
              <div>
                <h3>Password &amp; security</h3>
                <p>Keep your account secure with a strong, unique password.</p>
              </div>
            </div>
            <div className={styles.securityControls}>
              <div className={styles.securityInfo}>
                <span className={styles.securityIcon} aria-hidden="true">
                  <Icon name="lock" size={17} />
                </span>
                <div>
                  <strong>Account password</strong>
                  <p>
                    {isApiMode
                      ? "Changing your password signs out your other active sessions."
                      : "Password management is unavailable in preview mode."}
                  </p>
                </div>
              </div>
              {isApiMode && (passwordOpen ? (
                <ChangePasswordForm onCancel={() => setPasswordOpen(false)} />
              ) : (
                <button
                  className={styles.actionButton}
                  type="button"
                  onClick={() => setPasswordOpen(true)}
                >
                  Change password
                </button>
              ))}
            </div>
          </div>

          <div className={styles.preferences}>
            <div className={styles.sectionHeading}>
              <span className={styles.sectionIcon} aria-hidden="true">
                <Icon name="settings" size={18} />
              </span>
              <div>
                <h3>Preferences &amp; account</h3>
                <p>Manage settings, appearance, and your sign-in session.</p>
              </div>
            </div>
            {settingsAvailable && (
              <Link
                className={styles.settingsLink}
                href="/dashboard/settings"
              >
                <span className={styles.preferenceIcon} aria-hidden="true">
                  <Icon name="settings" size={18} />
                </span>
                <span className={styles.preferenceText}>
                  <strong>Workspace settings</strong>
                  <small>Manage settings for your active workspace.</small>
                </span>
                <Icon name="arrowUpRight" size={16} />
              </Link>
            )}

            <div className={styles.appearanceRow}>
              <span className={styles.preferenceIcon} aria-hidden="true">
                <Icon name="sun" size={18} />
              </span>
              <span className={styles.preferenceText}>
                <strong>Appearance</strong>
                <small>Switch between light and dark mode.</small>
              </span>
              <ThemeToggle />
            </div>

            <div className={styles.accountFooter}>
              <div>
                <strong>Sign out</strong>
                <span>End your current session on this device.</span>
              </div>
              <button
                className={styles.signOutButton}
                type="button"
                onClick={handleSignOut}
                disabled={isSigningOut}
              >
                {isSigningOut ? "Signing out…" : "Sign out"}
              </button>
            </div>
            {signOutError && (
              <p className={styles.signOutError} role="alert">{signOutError}</p>
            )}
          </div>
        </div>
      </Panel>
    </div>
  );
}
