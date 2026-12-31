// A tiny "browser" for workflow tests: keeps its cookies, reads pages
// and submits the same HTML forms a person would, without JavaScript.
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const toText = (html) => decode(html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<!-- -->/g, "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ");

export class Browser {
  cookie = ""; // the session cookie
  notice = ""; // the one-time message cookie
  constructor(base) {
    this.base = base;
  }
  #keepCookie(res) {
    for (const c of res.headers.getSetCookie()) {
      const pair = c.split(";")[0];
      if (pair.startsWith("oasms_session")) this.cookie = pair.endsWith("=") ? "" : pair;
      if (pair.startsWith("oasms_notice")) this.notice = pair;
    }
  }
  get #cookies() {
    return [this.cookie, this.notice].filter(Boolean).join("; ");
  }
  async #read(res) {
    this.status = res.status;
    this.html = await res.text();
    this.text = toText(this.html);
    return this;
  }
  /** Opens a page and follows redirects; this.url is where it ended up. */
  async get(url) {
    for (let i = 0; ; i++) {
      const res = await fetch(this.base + url, { headers: { cookie: this.#cookies }, redirect: "manual" });
      this.#keepCookie(res);
      this.url = url;
      if (res.status < 300 || res.status >= 400 || i >= 5) return this.#read(res);
      url = res.headers.get("location").replace(this.base, "");
    }
  }
  /** Finds the form on the current page that contains the given text or markup. */
  form(marker) {
    const form = [...this.html.matchAll(/<form[^>]*>([\s\S]*?)<\/form>/g)].map((m) => m[1]).find((f) => toText(f).includes(marker) || f.includes(marker));
    if (!form) throw new Error(`No form containing "${marker}" on ${this.url} (status ${this.status})`);
    return { url: this.url, form };
  }
  /** The form inside the table row that contains the given text. */
  rowForm(marker) {
    const row = [...this.html.matchAll(/<tr>[\s\S]*?<\/tr>/g)].map((m) => m[0]).find((r) => toText(r).includes(marker) && r.includes("<form"));
    if (!row) throw new Error(`No row containing "${marker}" on ${this.url}`);
    return { url: this.url, form: row };
  }
  /** Submits a form (a marker, or one captured earlier with form()) and follows the redirect. */
  async submit(target, fields = {}) {
    const { url, form } = typeof target === "string" ? this.form(target) : target;
    const body = new FormData();
    for (const [input] of form.matchAll(/<input[^>]*type="hidden"[^>]*>/g)) {
      const name = input.match(/name="([^"]*)"/)?.[1];
      if (name) body.set(decode(name), decode(input.match(/value="([^"]*)"/)?.[1] ?? ""));
    }
    for (const [k, v] of Object.entries(fields)) body.set(k, String(v));
    const res = await fetch(this.base + url, { method: "POST", body, headers: { cookie: this.#cookies, origin: this.base }, redirect: "manual" });
    this.#keepCookie(res);
    const next = res.headers.get("location");
    this.url = url;
    return next ? this.get(next.replace(this.base, "")) : this.#read(res);
  }
  async login(email, password = "password123") {
    await this.get("/login");
    return this.submit('name="password"', { email, password });
  }
  /** Bookable start times shown on the current page. */
  slots() {
    return [...this.html.matchAll(/name="time"[^>]*value="([^"]+)"/g)].map((m) => m[1]);
  }
  /** Chooses a time on the booking page, which opens the review step. */
  pickTime(time) {
    return this.get(`${this.url}&time=${time}`);
  }
  /** Current values of a form's visible text inputs. */
  values(marker) {
    return Object.fromEntries([...this.form(marker).form.matchAll(/<input[^>]*name="([a-z_]+)"[^>]*value="([^"]*)"/g)].map((m) => [m[1], decode(m[2])]));
  }
}
