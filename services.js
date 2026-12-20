const carousel = document.querySelector(".carousel");
const photo = document.querySelector(".visual img");
const caption = carousel.querySelector("span");
const services = Array.from(
  document.querySelectorAll(".service-card"),
  (card, index) => ({
    request: card.querySelector(".request").href,
    title: card.querySelector("h3").textContent,
    src: index === 0 ? photo.src : card.querySelector("img").src,
  }),
);
const heroRequest = document.querySelector(
  ".hero-actions [data-whatsapp-number]",
);
let current = null;

function showService(index) {
  const initial = current === null;
  current = (index + services.length) % services.length;
  const service = services[current];
  if (!initial) {
    heroRequest.href = service.request;
    photo.src = service.src;
  }
  const position = String(current + 1).padStart(2, "0");
  caption.textContent =
    position +
    " / " +
    String(services.length).padStart(2, "0") +
    "　" +
    service.title;
  if (!initial && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    photo.animate(
      [
        { opacity: 0.6, transform: "scale(1.03)" },
        { opacity: 1, transform: "none" },
      ],
      400,
    );
  }
}

const [previous, next] = carousel.querySelectorAll("button");
previous.addEventListener("click", () => showService(current - 1));
next.addEventListener("click", () => showService(current + 1));
const visual = document.querySelector(".visual");
let start;
visual.addEventListener("pointerdown", (event) => {
  if (
    event.isPrimary &&
    event.pointerType === "touch" &&
    !event.target.closest("button")
  ) {
    start = event;
  }
});
visual.addEventListener("pointercancel", () => {
  start = null;
});
visual.addEventListener("pointerup", (event) => {
  if (start?.pointerId !== event.pointerId) return;
  const dx = event.clientX - start.clientX;
  const dy = event.clientY - start.clientY;
  start = null;
  if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.5)) {
    showService(current + (dx < 0 ? 1 : -1));
  }
});
const quick = document.querySelector(".quick-contact");
if ("IntersectionObserver" in window) {
  const hero = document.querySelector(".hero-actions");
  const contact = document.querySelector("#contact");
  const update = () => {
    const bounds = contact.getBoundingClientRect();
    quick.hidden =
      hero.getBoundingClientRect().bottom > 0 ||
      (bounds.top < innerHeight - 80 && bounds.bottom > 0);
  };
  const observer = new IntersectionObserver(update, {
    rootMargin: "0px 0px -80px",
  });
  observer.observe(hero);
  observer.observe(contact);
}
showService(0);
carousel.hidden = false;
