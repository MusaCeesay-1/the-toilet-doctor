const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if (!reduceMotion.matches) {
  revealOnScroll();
  enablePhotoTilt();
}

function revealOnScroll() {
  if (!("IntersectionObserver" in window)) {
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-revealing");
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.12 });

  document.querySelectorAll(".services h2, .service-card, .contact-layout").forEach((section) => {
    observer.observe(section);
  });
}

function enablePhotoTilt() {
  const pointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const frame = document.querySelector(".hero-visual");
  const photo = document.querySelector(".hero-photo-stage");

  if (!pointer.matches || !frame || !photo) {
    return;
  }

  frame.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || reduceMotion.matches) {
      return;
    }

    const bounds = frame.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    photo.style.setProperty("--photo-tilt-x", `${-y * 6}deg`);
    photo.style.setProperty("--photo-tilt-y", `${x * 6}deg`);
  });

  function resetTilt() {
    photo.style.removeProperty("--photo-tilt-x");
    photo.style.removeProperty("--photo-tilt-y");
  }

  frame.addEventListener("pointerleave", resetTilt);
  reduceMotion.addEventListener("change", resetTilt);
}
