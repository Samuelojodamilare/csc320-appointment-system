import Link from "next/link";
import { redirect } from "next/navigation";
import { loginAction } from "@/app/actions";
import Shell from "@/components/Shell";
import SubmitButton from "@/components/SubmitButton";
import { Flash, param, typedValues, type SearchParams } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { isDemoMode } from "@/lib/config";
import { safeReturnPath, withReturnPath } from "@/lib/return-path";

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const next = safeReturnPath(param(sp, "next"));
  if (await getCurrentUser()) redirect(next ?? "/dashboard");
  const typed = await typedValues(sp);
  return (
    <Shell user={null}>
      <div className="auth-wrap">
        <div className="card">
          <h1>Log in</h1>
          <p className="muted">{next ? "Log in to continue with your booking." : "Welcome back. Enter your email and password."}</p>
          <Flash sp={sp} />
          <form action={loginAction}>
            {next && <input type="hidden" name="next" value={next} />}
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" required autoComplete="email" defaultValue={typed.email} />
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" required autoComplete="current-password" />
            <SubmitButton className="btn btn-block">Log in</SubmitButton>
          </form>
          <p className="small muted" style={{ marginTop: 14 }}>
            New here? <Link href={withReturnPath("/register", next)}>Create an account</Link>
          </p>
          {isDemoMode() && (
            <div className="demo-box">
              <strong>Demo accounts</strong> (password <code>password123</code>)
              <br />
              Client: <code>client@demo.test</code>
              <br />
              Provider: <code>dr.obi@demo.test</code>
              <br />
              Admin: <code>admin@demo.test</code>
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}
