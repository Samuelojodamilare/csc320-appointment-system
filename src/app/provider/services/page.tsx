import { BriefcaseBusiness, Clock, Eye, EyeOff, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { toggleServiceAction } from "@/app/actions";
import SectionBoundary from "@/components/SectionBoundary";
import ServiceIcon, { serviceHue } from "@/components/ServiceIcon";
import Shell from "@/components/Shell";
import SubmitButton from "@/components/SubmitButton";
import { Flash, type SearchParams } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import type { Service } from "@/lib/types";
import "../provider-pages.css";

export default async function ServicesPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser(["provider"]);
  const sp = await searchParams;
  return (
    <Shell user={user}>
      <div className="page-head">
        <div>
          <h1>Services</h1>
          <p className="muted">What clients can book with you. Hidden services keep their existing appointments.</p>
        </div>
        <Link href="/provider/services/new" className="btn">
          <Plus size={18} aria-hidden />
          Add service
        </Link>
      </div>
      <Flash sp={sp} />
      <SectionBoundary what="your services" loading={<div className="bone bone-services" role="status" aria-label="Loading your services" />}>
        <ServiceList providerId={user.id} />
      </SectionBoundary>
    </Shell>
  );
}

async function ServiceList({ providerId }: { providerId: number }) {
  const services = all<Service>("SELECT * FROM services WHERE provider_id = ? ORDER BY is_active DESC, name", providerId);
  if (services.length === 0) {
    return (
      <div className="card empty-note">
        <span className="hue-disc">
          <BriefcaseBusiness size={22} aria-hidden />
        </span>
        <h2>No services yet</h2>
        <p>Add the first thing clients can book with you, such as a consultation.</p>
        <Link href="/provider/services/new" className="btn">
          Add a service
        </Link>
      </div>
    );
  }
  return (
    <ul className="service-list">
      {services.map((s) => {
        const look = { ...s, specialty: null };
        return (
          <li key={s.id} className={`card ${serviceHue(look)} ${s.is_active ? "" : "is-hidden"}`}>
            <div className="service-top">
              <span className="hue-disc">
                <ServiceIcon service={look} size={22} />
              </span>
              <span className={`badge badge-${s.is_active ? "on" : "off"}`}>{s.is_active ? "Offered" : "Hidden"}</span>
            </div>
            <h2>{s.name}</h2>
            <p className="service-length">
              <Clock size={16} aria-hidden />
              {s.duration_minutes} minutes
            </p>
            <p className="service-text">{s.description || "No description yet."}</p>
            <div className="service-actions">
              <Link href={`/provider/services/${s.id}`} className="btn btn-outline" aria-label={`Edit ${s.name}`}>
                <Pencil size={16} aria-hidden />
                Edit
              </Link>
              <form action={toggleServiceAction}>
                <input type="hidden" name="id" value={s.id} />
                <SubmitButton className="btn btn-outline">
                  {s.is_active ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
                  {s.is_active ? "Hide" : "Offer again"}
                  <span className="sr-only"> {s.name}</span>
                </SubmitButton>
              </form>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
