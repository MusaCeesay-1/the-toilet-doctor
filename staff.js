const $ = (selector) => document.querySelector(selector);
const api = "https://dbtrenqrcnbjsuauuxyj.supabase.co";
const apikey = "sb_publishable_nI54nfMJM2mLq63yVxV_HQ_FLHsxsFr";
const login = $("#login"),
  dashboard = $("#dashboard"),
  message = $("#message");
let activation = new URLSearchParams(location.hash.slice(1)).get("activate");
if (activation) {
  history.replaceState(null, "", location.pathname);
  $("#login h2").textContent = "Set your password";
  login.password.autocomplete = "new-password";
  login.password.minLength = 12;
  $("#login button").textContent = "Activate staff access";
  message.textContent =
    "Use the email address that received the invitation. Choose a new staff password of at least 12 characters.";
}
let token = "",
  rows = [],
  timer,
  expiry,
  generation = 0,
  busy = false;
const today = () => new Date().toISOString().slice(0, 16);
const stamp = (value) =>
  new Date(value).toISOString().slice(0, 16).replace("T", " ");
function signOut(reason) {
  const old = token;
  document.title = "Staff sign in";
  token = "";
  generation++;
  clearInterval(timer);
  clearTimeout(expiry);
  rows = [];
  busy = false;
  $("#visits").replaceChildren();
  $("#counts").textContent = "";
  login.hidden = false;
  dashboard.hidden = true;
  $("#logout").hidden = true;
  login.reset();
  message.textContent = reason;
  if (old)
    fetch(api + "/auth/v1/logout?scope=local", {
      method: "POST",
      headers: { apikey, Authorization: "Bearer " + old },
    }).catch(() => {});
}
$("#logout").onclick = () => signOut("Signed out.");
async function request(path, options = {}) {
  const key = token;
  const response = await fetch(api + path, {
    ...options,
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
    headers: {
      apikey,
      "Content-Type": "application/json",
      ...(key ? { Authorization: "Bearer " + key } : {}),
      ...options.headers,
    },
  });
  if (key !== token) throw Error("Session changed.");
  if (!response.ok) {
    if (response.status === 429)
      throw Error("Too many attempts. Wait a few minutes before trying again.");
    if (path.startsWith("/auth/v1/token")) {
      if ([400, 401, 403].includes(response.status))
        throw Error(
          "Sign-in failed. Check your invited email and staff password. If this is your first visit, open the setup link in your invitation email.",
        );
      throw Error(
        "Sign-in is temporarily unavailable. Please try again later.",
      );
    }
    if (response.status === 401 && key) {
      signOut("Session expired. Sign in again.");
      throw Error("Session expired. Sign in again.");
    }
    if (options.method === "PATCH") {
      if (response.status === 409)
        throw Error("That start time is taken. Choose another time.");
      if (response.status === 400)
        throw Error("Check the details and visit time.");
    }
    throw Error("Unable to continue. Check access and try again.");
  }
  return response.status === 204 ? null : response.json();
}
login.onsubmit = async (event) => {
  event.preventDefault();
  const email = login.email.value.trim(),
    password = login.password.value;
  $("#login button").disabled = true;
  try {
    if (activation) {
      if (new TextEncoder().encode(password).length > 72)
        throw Error("Choose a shorter password (at most 72 bytes).");
      const result = await fetch(api + "/functions/v1/activate-staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: activation, password, email }),
      });
      if (result.status === 403)
        throw Error(
          "Check that you entered the email that received this invitation. If it matches, reopen the latest setup link or ask for a new invitation.",
        );
      if (result.status !== 201)
        throw Error(
          "We couldn’t verify activation. Try signing in if you already set your password, or ask for a new invitation.",
        );
      activation = null;
      login.reset();
      login.email.value = email;
      login.password.autocomplete = "current-password";
      login.password.removeAttribute("minlength");
      login.password.focus();
      $("#login h2").textContent = "Staff sign in";
      $("#login button").textContent = "Sign in";
      message.textContent =
        "Account activated. Sign in with your new password.";
      return;
    }
    const session = await request("/auth/v1/token?grant_type=password", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    token = session.access_token;
    if (
      !(await request("/rest/v1/rpc/is_booking_staff", {
        method: "POST",
        body: "{}",
      }))
    )
      throw Error("This account has no staff access.");
    login.reset();
    login.hidden = true;
    dashboard.hidden = false;
    $("#logout").hidden = false;
    expiry = setTimeout(
      () => signOut("Session ended. Please sign in again."),
      Math.min(3600, session.expires_in) * 1000,
    );
    timer = setInterval(() => refresh(false), 30000);
    await refresh(true);
  } catch (e) {
    const reason =
      e instanceof TypeError || e.name === "TimeoutError"
        ? "Couldn’t reach the staff service. Check your connection and try again."
        : e.message;
    if (token) signOut(reason);
    else message.textContent = reason;
    message.scrollIntoView({ block: "nearest" });
  } finally {
    $("#login button").disabled = false;
  }
};
const alerts = $("#alerts");
if ("Notification" in window) {
  alerts.hidden = Notification.permission === "granted";
  alerts.onclick = async () => {
    alerts.hidden = (await Notification.requestPermission()) === "granted";
    if (!alerts.hidden)
      message.textContent =
        "Allow notifications in browser settings to receive alerts.";
  };
}
async function refresh(force) {
  if (!token || busy) return;
  const seq = ++generation;
  try {
    const next = await request(
      "/rest/v1/booking_requests?select=id,created_at,status,preferred_date,confirmed_at,customer_name,service,area,details,phone,customer_email&order=created_at.desc",
    );
    if (seq !== generation) return;
    const added = next.filter(
      (row) =>
        row.status === "pending" && !rows.some((prev) => prev.id === row.id),
    ).length;
    const changed = JSON.stringify(rows) !== JSON.stringify(next);
    rows = next;
    if (
      added &&
      !force &&
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      try {
        new Notification("The Toilet Doctor", {
          body: "New visit request received.",
        });
      } catch {}
    }
    if (
      force ||
      changed ||
      rows.some(
        (r) =>
          r.status === "confirmed" &&
          Date.parse(r.confirmed_at) <= Date.now() &&
          document.querySelector('article[data-id="' + r.id + '"] .complete')
            ?.hidden,
      )
    )
      render();
    message.textContent =
      (added && !force ? "New visit request received. " : "") +
      "Updated " +
      today().slice(11) +
      " GMT · Checks every 30 seconds while open.";
  } catch (e) {
    if (token && seq === generation)
      message.textContent =
        "Refresh failed. Displayed requests may be outdated.";
  }
}
$("#refresh").onclick = () => refresh(true);
$("#filter").onchange = render;
function render() {
  const times = new Map(
    Array.from(document.querySelectorAll("article"), (a) => [
      a.dataset.id,
      a.querySelector("input").value,
    ]),
  );
  const visible = rows.filter(
    (row) => !$("#filter").value || row.status === $("#filter").value,
  );
  $("#counts").textContent =
    rows.filter((row) => row.status === "pending").length +
    " pending · " +
    rows.filter((row) => row.status === "confirmed").length +
    " confirmed";
  document.title =
    "(" +
    rows.filter((row) => row.status === "pending").length +
    ") Visit requests";
  const visits = $("#visits");
  visits.replaceChildren();
  if (!visible.length) visits.textContent = "No matching requests.";
  for (const row of visible) {
    const a = $("#card").content.firstElementChild.cloneNode(true);
    const el = (s) => a.querySelector(s);
    a.dataset.id = row.id;
    el("strong").textContent = row.status;
    el(".meta span").textContent = "#" + row.id.slice(0, 8).toUpperCase();
    el("h2").textContent = row.service;
    el(".info").textContent = row.customer_name + " · " + row.area;
    el(".notes").textContent = row.details;
    el(".phone").href = "tel:" + row.phone;
    el(".phone").textContent = row.phone;
    el(".when").textContent = row.confirmed_at
      ? "Visit time · " + stamp(row.confirmed_at) + " GMT"
      : "Preferred date · " + row.preferred_date;
    if (row.status === "confirmed" && row.customer_email) {
      const mail = document.createElement("a");
      mail.textContent = "Draft email confirmation";
      const ref = row.id.slice(0, 8).toUpperCase();
      mail.href =
        "mailto:" +
        encodeURIComponent(row.customer_email).replace("%40", "@") +
        "?subject=" +
        encodeURIComponent("The Toilet Doctor visit confirmed [" + ref + "]") +
        "&body=" +
        encodeURIComponent(
          "Your visit with The Toilet Doctor is confirmed for " +
            stamp(row.confirmed_at) +
            " GMT (The Gambia). Your reference is " +
            ref +
            ". For changes, call +220 877000451 or +220 833998241.",
        );
      el(".when").after(mail);
    }
    el(".schedule").hidden = row.status !== "pending";
    const time = el("input");
    time.min = today();
    time.value = times.get(row.id) ?? row.preferred_date + "T10:00";
    el(".schedule").onsubmit = (e) => {
      e.preventDefault();
      if (
        confirm(
          "Confirm the agreed visit at " +
            time.value.replace("T", " ") +
            " GMT?" +
            (row.customer_email
              ? " A confirmation will be queued for " + row.customer_email + "."
              : ""),
        )
      )
        save(row, { status: "confirmed", confirmed_at: time.value + ":00Z" });
    };
    el(".cancel").hidden = !["pending", "confirmed"].includes(row.status);
    el(".cancel").onclick = () => {
      if (confirm("Cancel this request? Please contact the customer directly."))
        save(row, { status: "cancelled" });
    };
    el(".complete").hidden =
      row.status !== "confirmed" || Date.parse(row.confirmed_at) > Date.now();
    el(".complete").onclick = () => save(row, { status: "completed" });
    visits.append(a);
  }
}
async function save(row, values) {
  if (busy || !token) return;
  busy = true;
  generation++;
  dashboard.inert = true;
  try {
    const result = await request(
      "/rest/v1/booking_requests?id=eq." +
        row.id +
        "&status=eq." +
        row.status +
        "&select=id",
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify(values),
      },
    );
    if (!result.length)
      throw Error("Request changed. Refresh and check its current status.");
    busy = false;
    await refresh(true);
  } catch (e) {
    message.textContent = e.message;
    message.scrollIntoView({ block: "center" });
  } finally {
    busy = false;
    dashboard.inert = false;
  }
}
