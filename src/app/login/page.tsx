import Link from "next/link";
import { redirect } from "next/navigation";
import { loginAction } from "@/app/actions";
import Shell from "@/components/Shell";
import { Flash, type SearchParams } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { isDemoMode } from "@/lib/config";

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  if (await getCurrentUser()) redirect("/dashboard");
  const sp = await searchParams;
  return (
    <Shell user={null}>
      <div className="auth-wrap">
        <div className="card">
          <h1>Log in</h1>
          <p className="muted">Welcome back. Enter your email and password.</p>
          <Flash sp={sp} />
          <form action={loginAction}>
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" required autoComplete="email" />
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" required autoComplete="current-password" />
            <button className="btn btn-block" type="submit">
              Log in
            </button>
          </form>
          <p className="small muted" style={{ marginTop: 14 }}>
            New here? <Link href="/register">Create an account</Link>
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
