import Link from "next/link";
import { notFound } from "next/navigation";
import Shell from "@/components/Shell";
import { Flash, typedValues, type SearchParams } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { one } from "@/lib/db";
import type { Service } from "@/lib/types";
import ServiceForm from "../ServiceForm";
import "../../provider-pages.css";

export default async function EditServicePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SearchParams }) {
  const user = await requireUser(["provider"]);
  const { id } = await params;
  const sp = await searchParams;
  // Another provider's service is "not found", not "not allowed", so its existence is not revealed.
  const service = one<Service>("SELECT * FROM services WHERE id = ? AND provider_id = ?", Number(id) || 0, user.id);
  if (!service) notFound();
  return (
    <Shell user={user}>
      <Link href="/provider/services" className="small">
        ← Back to services
      </Link>
      <h1>Edit service</h1>
      <Flash sp={sp} />
      <ServiceForm service={{ ...service }} typed={await typedValues(sp)} />
    </Shell>
  );
}
