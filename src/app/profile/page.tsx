import { KeyRound, Mail, ShieldCheck, UserRound } from "lucide-react";
import { changeNameAction, changePasswordAction } from "@/app/actions";
import Shell from "@/components/Shell";
import PasswordField from "@/components/PasswordField";
import SubmitButton from "@/components/SubmitButton";
import { Flash, typedValues, type SearchParams } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { initials } from "@/lib/initials";
import { LIMITS } from "@/lib/validation";
import "./profile.css";

export default async function ProfilePage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const sp = await searchParams;
  const typed = await typedValues(sp);
  return (
    <Shell user={user}>
      <div className="profile">
        <h1>My profile</h1>
        <Flash sp={sp} />
        <section className="card profile-who" aria-label="Your account">
          <span className="avatar avatar-large" aria-hidden>
            {initials(user.full_name)}
          </span>
          <div>
            <h2>{user.full_name}</h2>
            <p className="muted">{user.email}</p>
          </div>
          <span className="role-chip">{user.role}</span>
        </section>
        <section className="card" aria-labelledby="personal">
          <div className="section-title">
            <span className="hue-disc">
              <UserRound size={20} aria-hidden />
            </span>
            <h2 id="personal">Personal information</h2>
          </div>
          <form action={changeNameAction}>
            <label htmlFor="full_name">Full name</label>
            <input id="full_name" name="full_name" required minLength={LIMITS.nameMin} maxLength={LIMITS.name} autoComplete="name" defaultValue={typed.full_name ?? user.full_name} />
            <dl className="fixed">
              <div>
                <dt>
                  <Mail size={18} aria-hidden /> Email address
                </dt>
                <dd>{user.email}</dd>
              </div>
              <div>
                <dt>
                  <ShieldCheck size={18} aria-hidden /> Role
                </dt>
                <dd className="role">{user.role}</dd>
              </div>
            </dl>
            <p className="hint">Your email address and role cannot be changed here.</p>
            <SubmitButton>Save name</SubmitButton>
          </form>
        </section>
        <section className="card" aria-labelledby="password-title">
          <div className="section-title">
            <span className="hue-disc hue-periwinkle">
              <KeyRound size={20} aria-hidden />
            </span>
            <h2 id="password-title">Change password</h2>
          </div>
          <form action={changePasswordAction}>
            <PasswordField id="current" label="Current password" name="current" required maxLength={LIMITS.password} autoComplete="current-password" />
            <div className="pair">
              <div>
                <PasswordField id="password" label="New password" name="password" required minLength={LIMITS.passwordMin} maxLength={LIMITS.password} autoComplete="new-password" aria-describedby="password-hint" />
              </div>
              <div>
                <PasswordField id="confirm" label="Confirm new password" name="confirm" required minLength={LIMITS.passwordMin} maxLength={LIMITS.password} autoComplete="new-password" />
              </div>
            </div>
            <p className="hint" id="password-hint">
              At least {LIMITS.passwordMin} characters. Other devices signed in to your account will be logged out.
            </p>
            <SubmitButton>Change password</SubmitButton>
          </form>
        </section>
      </div>
    </Shell>
  );
}
