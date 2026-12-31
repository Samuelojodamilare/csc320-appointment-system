import { redirect } from "next/navigation";
import Shell from "@/components/Shell";
import { Flash, param, type SearchParams } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import ClientDashboard from "./ClientDashboard";
import ProviderDashboard from "./ProviderDashboard";

export default async function Dashboard({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const sp = await searchParams;
  if (user.role === "admin") redirect("/admin");
  return (
    <Shell user={user}>
      {user.role === "client" ? (
        <ClientDashboard user={user} />
      ) : (
        <>
          <Flash sp={sp} />
          <ProviderDashboard user={user} day={param(sp, "day")} />
        </>
      )}
    </Shell>
  );
}
