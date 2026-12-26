import { saveSettingsAction } from "@/app/actions";
import Shell from "@/components/Shell";
import { Flash, type SearchParams } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { DEFAULT_SETTINGS, SETTING_LABELS, getSettings } from "@/lib/settings";

export default async function SettingsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser(["admin"]);
  const sp = await searchParams;
  const settings = getSettings();
  return (
    <Shell user={user}>
      <h1>System settings</h1>
      <p className="muted">Booking rules that apply to everyone.</p>
      <Flash sp={sp} />
      <div className="card" style={{ maxWidth: 640 }}>
        <form action={saveSettingsAction}>
          {Object.keys(DEFAULT_SETTINGS).map((key) => (
            <div key={key}>
              <label htmlFor={key}>{SETTING_LABELS[key]}</label>
              <input id={key} name={key} defaultValue={settings[key]} required />
            </div>
          ))}
          <button className="btn" type="submit" style={{ marginTop: 16 }}>
            Save settings
          </button>
        </form>
      </div>
    </Shell>
  );
}
