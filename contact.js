const whatsappDialog = document.querySelector("#whatsapp-dialog");

if (typeof whatsappDialog?.showModal === "function") {
  enableWhatsappDialog(whatsappDialog);
}

function enableWhatsappDialog(dialog) {
  const numberField = dialog.querySelector(".whatsapp-number");
  const continueLink = dialog.querySelector(".whatsapp-continue");
  const copyButton = dialog.querySelector("#copy-whatsapp");
  const copyStatus = dialog.querySelector(".copy-status");
  let opener;

  document.querySelectorAll("a[data-whatsapp-number]").forEach((link) => {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
        return;
      }

      event.preventDefault();
      opener = link;
      numberField.value = link.dataset.whatsappNumber;
      continueLink.href = link.href;
      copyStatus.textContent = "";
      dialog.dispatchEvent(
        new CustomEvent("request-open", {
          detail: { online: link.hasAttribute("data-booking") },
        }),
      );
      dialog.scrollTop = 0;
      dialog.showModal();
    });
  });

  copyButton.addEventListener("click", async () => {
    const number = numberField.value;
    try {
      await navigator.clipboard.writeText(number);
      if (dialog.open && numberField.value === number) {
        copyStatus.textContent = "Number copied.";
      }
    } catch {
      if (dialog.open && numberField.value === number) {
        numberField.focus();
        numberField.select();
        copyStatus.textContent =
          "The number is selected. Copy it using your device.";
      }
    }
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });

  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    if (opener) continueLink.href = opener.href;
    opener?.focus({ preventScroll: true });
  });
}
