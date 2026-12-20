import { useState, useRef, type FormEvent } from "react";

const endpoint =
  "https://dbtrenqrcnbjsuauuxyj.supabase.co/rest/v1/booking_requests";
const publishableKey = "sb_publishable_nI54nfMJM2mLq63yVxV_HQ_FLHsxsFr";

function dateLimit(days: number) {
  const now = new Date();
  now.setUTCDate(now.getUTCDate() + days);
  return now.toISOString().slice(0, 10);
}

export function Booking({
  service,
  area,
  details,
  onBack,
}: {
  service: string;
  area: string;
  details: string;
  onBack: () => void;
}) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState("");
  const requestId = useRef("");
  const busy = useRef(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const form = new FormData(event.currentTarget);
    const phone = String(form.get("phone")).replace(/[\s()-]/g, "");
    const customer_name = String(form.get("customer")).trim();
    const location = String(form.get("area")).trim();
    if (!customer_name || !location || !/^\+?\d{7,15}$/.test(phone)) {
      setError("Enter your name, area and a phone number with 7 to 15 digits.");
      return;
    }
    busy.current = true;
    setSending(true);
    setError("");
    try {
      requestId.current ||= crypto.randomUUID();
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          apikey: publishableKey,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          id: requestId.current,
          customer_name,
          customer_email: String(form.get("email") || "").trim() || null,
          phone,
          area: location,
          details: String(form.get("details")).trim(),
          service: form.get("service"),
          preferred_date: form.get("date"),
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (response.status === 201) {
        setReceipt(requestId.current.slice(0, 8).toUpperCase());
      } else if (response.status === 409) {
        setError(
          "A request with this reference already exists. Call us to check reference " +
            requestId.current.slice(0, 8).toUpperCase() +
            ".",
        );
      } else if (response.status === 429) {
        setError(
          "We’re receiving many requests. Try again in a minute or call us.",
        );
      } else if (response.status === 400 || response.status === 403) {
        setError(
          "Check your details and choose a date within the next 90 days. If this continues, use WhatsApp.",
        );
      } else throw Error("Unavailable");
    } catch {
      setError(
        "We couldn’t verify receipt. Retry here or call us before submitting a new request.",
      );
    } finally {
      busy.current = false;
      setSending(false);
    }
  }
  if (receipt)
    return (
      <div className="receipt" role="status">
        <p className="eyebrow">Pending confirmation</p>
        <h3>Request received</h3>
        <p>
          Reference <strong>{receipt}</strong>
        </p>
        <p>
          Your visit is pending. Please wait for the plumber to confirm the date
          and time before making plans.
        </p>
        <button
          className="button button-primary"
          onClick={() =>
            document
              .querySelector<HTMLDialogElement>("#whatsapp-dialog")
              ?.close()
          }
        >
          Done
        </button>
      </div>
    );
  return (
    <form className="booking" onSubmit={submit}>
      <fieldset disabled={sending}>
        <legend>Request a visit</legend>
        <p>
          Choose a preferred date in The Gambia. The plumber will need to
          confirm the visit.
        </p>
        <div className="booking-grid">
          <label>
            Service
            <select name="service" defaultValue={service}>
              {[
                "Not sure yet",
                ...Array.from(
                  document.querySelectorAll(".service-card h3"),
                  (el) => el.textContent,
                ),
              ].map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label>
            Preferred date
            <input
              type="date"
              name="date"
              required
              min={dateLimit(0)}
              max={dateLimit(90)}
            />
          </label>
          <label>
            Name
            <input
              name="customer"
              required
              autoComplete="name"
              maxLength={80}
            />
          </label>
          <label>
            Phone
            <input
              type="tel"
              name="phone"
              required
              autoComplete="tel"
              maxLength={24}
            />
          </label>
          <label>
            Your area
            <input
              name="area"
              required
              defaultValue={area}
              maxLength={80}
              placeholder="Area or landmark"
            />
          </label>
          <label>
            Confirmation email (optional)
            <input
              type="email"
              autoComplete="email"
              name="email"
              maxLength={254}
              placeholder="For confirmed visits"
            />
          </label>
          <label>
            Job details (optional)
            <textarea
              name="details"
              defaultValue={details}
              maxLength={500}
              rows={2}
            />
          </label>
        </div>
        <p className="privacy">
          Submitting saves your details with The Toilet Doctor so the team can
          contact you about this job. Your optional email is for visit
          confirmations. Agree on a time directly with the plumber.
        </p>
        {error && (
          <p className="booking-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="button button-primary">
          {sending ? "Sending…" : "Submit visit request"}
        </button>
        <button
          type="button"
          className="button button-outline"
          onClick={onBack}
        >
          Back to WhatsApp
        </button>
      </fieldset>
    </form>
  );
}
