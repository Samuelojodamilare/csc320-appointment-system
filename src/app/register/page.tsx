import Link from "next/link";
import { redirect } from "next/navigation";
import { registerAction } from "@/app/actions";
import Shell from "@/components/Shell";
import { Flash, type SearchParams } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { LIMITS } from "@/lib/validation";

export default async function RegisterPage({ searchParams }: { searchParams: SearchParams }) {
  if (await getCurrentUser()) redirect("/dashboard");
  const sp = await searchParams;
  return (
    <Shell user={null}>
      <div className="auth-wrap">
        <div className="card">
          <h1>Create an account</h1>
          <p className="muted">Sign up as a client to book appointments.</p>
          <Flash sp={sp} />
          <form action={registerAction}>
            <label htmlFor="full_name">Full name</label>
            <input id="full_name" name="full_name" required minLength={LIMITS.nameMin} maxLength={LIMITS.name} />
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" required maxLength={LIMITS.email} />
            <label htmlFor="phone">Phone number (optional)</label>
            <input id="phone" name="phone" type="tel" placeholder="08012345678" />
            <label htmlFor="password">Password (at least {LIMITS.passwordMin} characters)</label>
            <input id="password" name="password" type="password" required minLength={LIMITS.passwordMin} maxLength={LIMITS.password} />
            <label htmlFor="confirm">Confirm password</label>
            <input id="confirm" name="confirm" type="password" required minLength={LIMITS.passwordMin} maxLength={LIMITS.password} />
            <button className="btn btn-block" type="submit">
              Create account
            </button>
          </form>
          <p className="small muted" style={{ marginTop: 14 }}>
            Already registered? <Link href="/login">Log in</Link>
          </p>
        </div>
      </div>
    </Shell>
  );
}
