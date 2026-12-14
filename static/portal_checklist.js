(() => {
  const STORAGE_CHECKS_KEY = "safeexit_portal_checklist_v1";
  const STORAGE_DRAFT_KEY = "safeexit_portal_incident_draft_v1";
  const FORBIDDEN_CHARS_REGEX = /[#\$@\^\*`'"~\|\!]/g;
  const MIN_INCIDENT_CHARS = 200;

  const modal = document.getElementById("portal-checklist-modal");
  const openBtn = document.getElementById("open-portal-checklist-btn");
  const closeBtn = document.getElementById("close-portal-checklist-btn");
  const doneBtn = document.getElementById("done-portal-checklist-btn");
  const resetBtn = document.getElementById("reset-portal-checklist-btn");
  const draftInput = document.getElementById("portal-draft-text");
  const charCounter = document.getElementById("portal-char-counter");
  const cleanBtn = document.getElementById("clean-portal-text-btn");
  const copyBtn = document.getElementById("copy-portal-text-btn");
  const statusEl = document.getElementById("portal-cleaner-status");

  if (!modal) return;

  const checkboxes = Array.from(
    modal.querySelectorAll('input[type="checkbox"][data-checklist-key]')
  );

  function loadCheckboxes() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_CHECKS_KEY) || "{}");
      checkboxes.forEach((cb) => {
        cb.checked = Boolean(saved[cb.dataset.checklistKey]);
      });
    } catch (_) {
      // Ignore storage read errors in restricted browser contexts
    }
  }

  function saveCheckboxes() {
    try {
      const state = {};
      checkboxes.forEach((cb) => {
        state[cb.dataset.checklistKey] = cb.checked;
      });
      localStorage.setItem(STORAGE_CHECKS_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage write errors
    }
  }

  function updateCounter() {
    if (!draftInput || !charCounter) return;
    const len = draftInput.value.length;
    const hasForbidden = FORBIDDEN_CHARS_REGEX.test(draftInput.value);
    FORBIDDEN_CHARS_REGEX.lastIndex = 0;

    charCounter.textContent = `${len} / ${MIN_INCIDENT_CHARS} min chars`;
    charCounter.classList.toggle("is-valid", len >= MIN_INCIDENT_CHARS && !hasForbidden);

    if (hasForbidden && statusEl) {
      statusEl.textContent = "Forbidden symbol detected (#$@^*`'\"~|!)";
    } else if (statusEl && statusEl.textContent.startsWith("Forbidden")) {
      statusEl.textContent = "";
    }

    try {
      localStorage.setItem(STORAGE_DRAFT_KEY, draftInput.value);
    } catch (_) {
      // Ignore storage write errors
    }
  }

  function openModal() {
    loadCheckboxes();
    if (draftInput) {
      try {
        draftInput.value = localStorage.getItem(STORAGE_DRAFT_KEY) || "";
      } catch (_) {
        // Ignore storage read errors
      }
      updateCounter();
    }
    modal.hidden = false;
    (closeBtn || doneBtn)?.focus();
  }

  function closeModal() {
    modal.hidden = true;
    openBtn?.focus();
  }

  openBtn?.addEventListener("click", openModal);
  closeBtn?.addEventListener("click", closeModal);
  doneBtn?.addEventListener("click", closeModal);

  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) {
      closeModal();
    }
  });

  checkboxes.forEach((cb) => cb.addEventListener("change", saveCheckboxes));

  resetBtn?.addEventListener("click", () => {
    checkboxes.forEach((cb) => {
      cb.checked = false;
    });
    saveCheckboxes();
    if (statusEl) statusEl.textContent = "Checklist cleared.";
  });

  draftInput?.addEventListener("input", updateCounter);

  cleanBtn?.addEventListener("click", () => {
    if (!draftInput) return;
    const before = draftInput.value;
    const cleaned = before.replace(FORBIDDEN_CHARS_REGEX, "").replace(/\s{2,}/g, " ").trim();
    draftInput.value = cleaned;
    updateCounter();
    if (statusEl) {
      statusEl.textContent =
        before === cleaned ? "No forbidden characters found." : "Removed forbidden characters.";
    }
  });

  copyBtn?.addEventListener("click", async () => {
    if (!draftInput || !draftInput.value) return;
    try {
      await navigator.clipboard.writeText(draftInput.value);
      if (statusEl) statusEl.textContent = "Copied to clipboard.";
    } catch (_) {
      draftInput.select();
      if (statusEl) statusEl.textContent = "Selected text — press Ctrl+C to copy.";
    }
  });

  window.SafeExitPortalChecklist = { open: openModal, close: closeModal };
})();