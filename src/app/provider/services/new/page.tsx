import Link from "next/link";
import Shell from "@/components/Shell";
import { Flash, typedValues, type SearchParams } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import ServiceForm from "../ServiceForm";
import "../../provider-pages.css";

export default async function NewServicePage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser(["provider"]);
  const sp = await searchParams;
  return (
    <Shell user={user}>
      <Link href="/provider/services" className="small">
        ← Back to services
      </Link>
      <h1>Add a service</h1>
      <Flash sp={sp} />
      <ServiceForm typed={await typedValues(sp)} />
    </Shell>
  );
}
