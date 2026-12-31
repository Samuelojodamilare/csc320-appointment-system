import Link from "next/link";
import { redirect } from "next/navigation";
import { registerAction } from "@/app/actions";
import Shell from "@/components/Shell";
import SubmitButton from "@/components/SubmitButton";
import { Flash, param, typedValues, type SearchParams } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { safeReturnPath, withReturnPath } from "@/lib/return-path";
import { LIMITS } from "@/lib/validation";

export default async function RegisterPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const next = safeReturnPath(param(sp, "next"));
  if (await getCurrentUser()) redirect(next ?? "/dashboard");
  const typed = await typedValues(sp);
  return (
    <Shell user={null}>
      <div className="auth-wrap">
        <div className="card">
          <h1>Create an account</h1>
          <p className="muted">{next ? "Create a client account to continue with your booking." : "Sign up as a client to book appointments."}</p>
          <Flash sp={sp} />
          <form action={registerAction}>
            {next && <input type="hidden" name="next" value={next} />}
            <label htmlFor="full_name">Full name</label>
            <input id="full_name" name="full_name" required minLength={LIMITS.nameMin} maxLength={LIMITS.name} autoComplete="name" defaultValue={typed.full_name} />
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" required maxLength={LIMITS.email} autoComplete="email" defaultValue={typed.email} />
            <label htmlFor="phone">Phone number (optional)</label>
            <input id="phone" name="phone" type="tel" placeholder="08012345678" autoComplete="tel" defaultValue={typed.phone} />
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" required minLength={LIMITS.passwordMin} maxLength={LIMITS.password} autoComplete="new-password" aria-describedby="password-hint" />
            <p className="hint" id="password-hint">
              At least {LIMITS.passwordMin} characters.
            </p>
            <label htmlFor="confirm">Confirm password</label>
            <input id="confirm" name="confirm" type="password" required minLength={LIMITS.passwordMin} maxLength={LIMITS.password} autoComplete="new-password" />
            <SubmitButton className="btn btn-block">Create account</SubmitButton>
          </form>
          <p className="small muted" style={{ marginTop: 14 }}>
            Already registered? <Link href={withReturnPath("/login", next)}>Log in</Link>
          </p>
        </div>
      </div>
    </Shell>
  );
}
