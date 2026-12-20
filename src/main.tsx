import { Booking } from "./Booking";
import { createRoot } from "react-dom/client";
import { useLayoutEffect, useState } from "react";
import { requestUrl } from "./request";
import "./request.css";

const services = Array.from(
  document.querySelectorAll(".service-card"),
  (card) => ({
    name: card.querySelector("h3")!.textContent,
    intro: new URL(
      card.querySelector<HTMLAnchorElement>(".request")!.href,
    ).searchParams.get("text")!,
  }),
);
const dialog = document.querySelector<HTMLDialogElement>("#whatsapp-dialog")!;
const link = dialog.querySelector<HTMLAnchorElement>(".whatsapp-continue")!;
const root = createRoot(dialog.querySelector("#job-details")!);

function JobDetails({ base, online }: { base: string; online: boolean }) {
  const [booking, setBooking] = useState(online);
  const [service, setService] = useState(
    new URL(base).searchParams.get("text") || "",
  );
  const [timing, setTiming] = useState("");
  const [area, setArea] = useState("");
  const [details, setDetails] = useState("");
  const recipient = new URL(base);
  recipient.searchParams.set(
    "text",
    service || "Hello, could I get a quote for a plumbing job?",
  );
  const draft = requestUrl(recipient.href, area, details, timing);
  useLayoutEffect(() => {
    link.href = draft;
  }, [draft]);
  useLayoutEffect(() => {
    dialog.scrollTop = 0;
    dialog
      .querySelector<HTMLButtonElement>(".dialog-close")
      ?.focus({ preventScroll: true });
  }, [booking]);
  if (booking)
    return (
      <Booking
        service={
          services.find((item) => item.intro === service)?.name ||
          "Not sure yet"
        }
        area={area}
        details={details}
        onBack={() => setBooking(false)}
      />
    );
  return (
    <div className="job-fields">
      <button
        className="book-switch button button-outline"
        type="button"
        onClick={() => setBooking(true)}
      >
        Request a visit online →
      </button>
      <label>
        Service
        <select
          value={service}
          onChange={(event) => setService(event.target.value)}
        >
          <option value="">Not sure yet</option>
          {services.map((item) => (
            <option key={item.name} value={item.intro}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Preferred timing
        <select
          value={timing}
          onChange={(event) => setTiming(event.target.value)}
        >
          <option value="">Flexible</option>
          <option>As soon as possible</option>
          <option>Today</option>
          <option>This week</option>
          <option>Next week</option>
        </select>
      </label>
      <label>
        Your area <small>(optional)</small>
        <input
          value={area}
          maxLength={80}
          onChange={(event) => setArea(event.target.value)}
          placeholder="Area or landmark"
        />
      </label>
      <label>
        Job details <small>(optional)</small>
        <textarea
          rows={2}
          maxLength={500}
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          placeholder="What needs fixing or fitting?"
        />
      </label>
      <details className="draft">
        <summary>Preview message</summary>
        <p>{new URL(draft).searchParams.get("text")}</p>
      </details>
    </div>
  );
}
let session = 0;
dialog.addEventListener("request-open", (event) =>
  root.render(
    <JobDetails
      online={Boolean((event as CustomEvent).detail?.online)}
      key={++session}
      base={link.href}
    />,
  ),
);
dialog.addEventListener("close", () => {
  if (!dialog.open) root.render(null);
});
