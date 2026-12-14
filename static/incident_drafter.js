(() => {
  "use strict";

  const BLANK_LINE = "________________________________________";
  const SHORT_LINE = "________________________";

  function buildModalMarkup() {
    const backdrop = document.createElement("div");
    backdrop.id = "incident-drafter-modal";
    backdrop.className = "se-drafter-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-labelledby", "drafter-modal-title");
    backdrop.hidden = true;

    backdrop.innerHTML = `
      <div class="se-drafter-card">
        <div class="se-drafter-header">
          <div>
            <span class="se-drafter-pill">100% Offline • Bank &amp; Office Helper</span>
            <h2 id="drafter-modal-title" class="se-drafter-title">Draft an Email or Letter</h2>
            <p class="se-drafter-subtitle">Fill only what you know. Blank lines are left at the top for the receiver so you can write or type them in later.</p>
          </div>
          <button type="button" id="se-drafter-close-btn" class="se-drafter-close" aria-label="Close drafter">&times;</button>
        </div>

        <div class="se-drafter-body">
          <section class="se-drafter-section">
            <h3>1. Format &amp; Tone</h3>
            <p class="se-drafter-hint">Receiver details are intentionally left blank in the draft for you to fill in before sending or handing it over.</p>
            <div class="se-drafter-grid">
              <div class="se-drafter-field">
                <label for="se-draft-type">What would you like to draft?</label>
                <select id="se-draft-type">
                  <option value="email">Formal Email</option>
                  <option value="letter">Formal Letter (to print or hand in)</option>
                </select>
              </div>
              <div class="se-drafter-field">
                <label for="se-draft-audience">General purpose</label>
                <select id="se-draft-audience">
                  <option value="bank">Bank / Payment Wallet / Card Issuer</option>
                  <option value="office">Cybercrime Office / Nodal Officer / Employer</option>
                  <option value="custom">Other Recipient</option>
                </select>
              </div>
              <div class="se-drafter-field">
                <label for="se-draft-tone">Preferred tone</label>
                <select id="se-draft-tone">
                  <option value="calm">Calm &amp; straightforward</option>
                  <option value="urgent">Firm &amp; urgent (hold / dispute request)</option>
                  <option value="brief">Brief summary</option>
                </select>
              </div>
            </div>
          </section>

          <section class="se-drafter-section">
            <h3>2. Your Details (Optional)</h3>
            <div class="se-drafter-grid">
              <div class="se-drafter-field">
                <label for="se-sender-name">Your Full Name</label>
                <input id="se-sender-name" type="text" placeholder="Leave blank if you prefer to sign by hand">
              </div>
              <div class="se-drafter-field">
                <label for="se-sender-phone">Phone Number</label>
                <input id="se-sender-phone" type="tel" placeholder="Optional">
              </div>
              <div class="se-drafter-field">
                <label for="se-sender-email">Email Address</label>
                <input id="se-sender-email" type="email" placeholder="Optional">
              </div>
              <div class="se-drafter-field">
                <label for="se-sender-ref">Last 4 digits of Account / Card or Employee ID</label>
                <input id="se-sender-ref" type="text" placeholder="Optional (do not enter PIN or OTP)">
              </div>
            </div>
          </section>

          <section class="se-drafter-section">
            <h3>3. What Happened</h3>
            <div class="se-drafter-grid">
              <div class="se-drafter-field">
                <label for="se-incident-date">Date of Incident</label>
                <input id="se-incident-date" type="date">
              </div>
              <div class="se-drafter-field">
                <label for="se-incident-time">Approximate Time</label>
                <input id="se-incident-time" type="text" placeholder="e.g., around 11:30 AM">
              </div>
              <div class="se-drafter-field is-full">
                <label for="se-incident-summary">Clear summary in your own words</label>
                <textarea id="se-incident-summary" rows="3" placeholder="Example: I received a call asking me to install a screen-sharing app. I have since stopped remote access and am reporting it promptly."></textarea>
              </div>
            </div>
            <div class="se-drafter-checks" aria-label="Current steps taken">
              <label><input type="checkbox" data-draft-status="Stopped remote-access software on my computer"> Stopped remote access</label>
              <label><input type="checkbox" data-draft-status="Disconnected from the internet and began updating account passwords"> Disconnected internet / updating passwords</label>
              <label><input type="checkbox" data-draft-status="Initiated reporting through 1930 / cybercrime.gov.in"> Contacted 1930 or cybercrime.gov.in</label>
              <label><input type="checkbox" data-draft-status="Awaiting written acknowledgment from the concerned office"> Waiting on bank / office reply</label>
            </div>
          </section>

          <section class="se-drafter-section">
            <h3>4. Financial Details (If Money Was Involved)</h3>
            <div class="se-drafter-field" style="max-width: 260px;">
              <label for="se-money-involved">Was money or a payment involved?</label>
              <select id="se-money-involved">
                <option value="yes">Yes</option>
                <option value="no">No</option>
                <option value="unsure">Not sure yet</option>
              </select>
            </div>
            <div id="se-money-fields" class="se-drafter-money-box">
              <div class="se-drafter-grid">
                <div class="se-drafter-field">
                  <label for="se-money-amount">Amount Involved (INR ₹)</label>
                  <input id="se-money-amount" type="text" placeholder="e.g., 15,000">
                </div>
                <div class="se-drafter-field">
                  <label for="se-money-utr">Transaction / UTR / Reference ID</label>
                  <input id="se-money-utr" type="text" placeholder="Optional">
                </div>
                <div class="se-drafter-field">
                  <label for="se-money-date">Date of Transaction</label>
                  <input id="se-money-date" type="date">
                </div>
                <div class="se-drafter-field">
                  <label for="se-money-bank">Bank / Wallet / App / Merchant Name</label>
                  <input id="se-money-bank" type="text" placeholder="Optional">
                </div>
              </div>
              <div class="se-drafter-checks" aria-label="Requested actions">
                <label><input type="checkbox" data-draft-action="Mark the reported transaction(s) as unauthorized / disputed" checked> Mark transaction as disputed</label>
                <label><input type="checkbox" data-draft-action="Temporarily freeze or protect the affected account, UPI, or card" checked> Freeze / protect affected account or card</label>
                <label><input type="checkbox" data-draft-action="Share a written acknowledgment and complaint reference number" checked> Provide written acknowledgment / reference no.</label>
              </div>
            </div>
          </section>

          <section class="se-drafter-section">
            <h3>5. Proof of the Incident</h3>
            <div class="se-drafter-checks" aria-label="Evidence ready to attach">
              <label><input type="checkbox" data-draft-proof="Screenshots of messages, call logs, or screen activity"> Screenshots of messages / calls / screens</label>
              <label><input type="checkbox" data-draft-proof="Bank statement or SMS/email transaction alerts"> Bank statement or SMS/email alerts</label>
              <label><input type="checkbox" data-draft-proof="Transaction / UTR receipt"> Transaction / UTR receipt</label>
              <label><input type="checkbox" data-draft-proof="SafeExit local computer check summary"> SafeExit local scan summary</label>
              <label><input type="checkbox" data-draft-proof="Copy of complainant identity proof (if requested)"> Identity proof copy (if requested)</label>
            </div>
          </section>

          <section class="se-drafter-output-wrap">
            <div class="se-drafter-output-top">
              <label for="se-draft-preview">Ready-to-Use Draft (editable before copying or downloading)</label>
              <button type="button" id="se-regenerate-draft-btn" class="se-btn se-btn-subtle">Refresh Draft</button>
            </div>
            <textarea id="se-draft-preview" rows="15"></textarea>
          </section>
        </div>

        <div class="se-drafter-footer">
          <span id="se-drafter-status" class="se-drafter-status" role="status" aria-live="polite"></span>
          <div class="se-drafter-actions">
            <button type="button" id="se-copy-draft-btn" class="se-btn se-btn-secondary">Copy Draft</button>
            <button type="button" id="se-download-draft-btn" class="se-btn se-btn-primary">Download .txt</button>
          </div>
        </div>
      </div>
    `;

    return backdrop;
  }

  function valOrLine(input, fallback = SHORT_LINE) {
    const value = input ? input.value.trim() : "";
    return value || fallback;
  }

  function generateDraftText(modal) {
    const draftType = modal.querySelector("#se-draft-type").value;
    const audience = modal.querySelector("#se-draft-audience").value;
    const tone = modal.querySelector("#se-draft-tone").value;

    const senderName = valOrLine(modal.querySelector("#se-sender-name"));
    const senderPhone = valOrLine(modal.querySelector("#se-sender-phone"));
    const senderEmail = valOrLine(modal.querySelector("#se-sender-email"));
    const senderRef = modal.querySelector("#se-sender-ref").value.trim();

    const incDate = valOrLine(modal.querySelector("#se-incident-date"), "____-__-__");
    const incTime = modal.querySelector("#se-incident-time").value.trim();
    const whenText = incTime ? `${incDate} at approximately ${incTime}` : incDate;
    const summary =
      modal.querySelector("#se-incident-summary").value.trim() ||
      "I experienced a suspected scam / unauthorized remote-access incident and am submitting these details promptly for assistance and record.";

    const statuses = Array.from(modal.querySelectorAll("[data-draft-status]:checked")).map(
      el => `- ${el.dataset.draftStatus}`
    );

    const moneyMode = modal.querySelector("#se-money-involved").value;
    const amount = valOrLine(modal.querySelector("#se-money-amount"), "____________");
    const utr = valOrLine(modal.querySelector("#se-money-utr"), "____________________");
    const txnDate = valOrLine(modal.querySelector("#se-money-date"), "____-__-__");
    const bankName = valOrLine(modal.querySelector("#se-money-bank"), "____________________");

    const actions =
      moneyMode === "yes"
        ? Array.from(modal.querySelectorAll("[data-draft-action]:checked")).map(
            el => `- ${el.dataset.draftAction}`
          )
        : [
            "- Record this incident report against my profile/reference for protection",
            "- Share a written acknowledgment and complaint reference number"
          ];

    const proofs = Array.from(modal.querySelectorAll("[data-draft-proof]:checked")).map(
      el => `- ${el.dataset.draftProof}`
    );

    const lines = [];
    const today = new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric"
    });

    if (draftType === "email") {
      lines.push(`To: ${BLANK_LINE}`);
      lines.push(`Subject: ${BLANK_LINE}`);
      lines.push("");
    } else {
      lines.push(`Date: ${today}`);
      lines.push("");
      lines.push("To,");
      lines.push(BLANK_LINE);
      lines.push(BLANK_LINE);
      lines.push(BLANK_LINE);
      lines.push("");
      lines.push(`Subject: ${BLANK_LINE}`);
      lines.push("");
    }

    lines.push("Respected Sir / Madam,");
    lines.push("");

    if (tone === "urgent") {
      lines.push(
        `I am writing urgently to report a suspected scam / unauthorized access incident that occurred on ${whenText}, and to request immediate protective action.`
      );
    } else if (tone === "brief") {
      lines.push(
        `I am submitting a brief written record of a suspected scam incident dated ${whenText} for your review and reference.`
      );
    } else {
      lines.push(
        `I am writing to share details of a suspected scam / unauthorized access incident that took place on ${whenText}, so that it can be documented and reviewed.`
      );
    }

    lines.push("");
    lines.push("Summary of What Happened:");
    lines.push(summary);

    if (statuses.length) {
      lines.push("");
      lines.push("Steps Taken So Far:");
      lines.push(...statuses);
    }

    if (moneyMode === "yes") {
      lines.push("");
      lines.push("Financial Details:");
      lines.push(`- Bank / Wallet / App / Merchant: ${bankName}`);
      lines.push(`- Amount Involved (INR): Rs. ${amount}`);
      lines.push(`- Transaction / UTR / Reference ID: ${utr}`);
      lines.push(`- Date of Transaction: ${txnDate}`);
    } else if (moneyMode === "unsure") {
      lines.push("");
      lines.push(
        "Financial Impact: I am currently verifying my statements and will share any affected transaction references as soon as confirmed."
      );
    }

    if (actions.length) {
      lines.push("");
      lines.push(
        audience === "bank"
          ? "Requested Assistance from the Bank / Payment Provider:"
          : "Requested Assistance:"
      );
      lines.push(...actions);
    }

    lines.push("");
    if (proofs.length) {
      lines.push("Supporting Documents / Proof Attached:");
      lines.push(...proofs);
    } else {
      lines.push(`Supporting Documents / Proof Attached: ${SHORT_LINE}`);
    }

    lines.push("");
    lines.push("Thank you for your time and support.");
    lines.push("");
    lines.push("Sincerely,");
    lines.push(`Name: ${senderName}`);
    lines.push(`Phone: ${senderPhone}`);
    lines.push(`Email: ${senderEmail}`);
    if (senderRef) {
      lines.push(`Account / Card (last 4) or Reference ID: ${senderRef}`);
    }

    return lines.join("\n");
  }

  function init() {
    if (document.getElementById("incident-drafter-modal")) return;

    const modal = buildModalMarkup();
    document.body.append(modal);

    const preview = modal.querySelector("#se-draft-preview");
    const statusEl = modal.querySelector("#se-drafter-status");
    const moneySelect = modal.querySelector("#se-money-involved");
    const moneyBox = modal.querySelector("#se-money-fields");

    function refreshPreview() {
      moneyBox.hidden = moneySelect.value !== "yes";
      preview.value = generateDraftText(modal);
    }

    const triggerBtn = document.createElement("button");
    triggerBtn.type = "button";
    triggerBtn.id = "open-incident-drafter-btn";
    triggerBtn.className = "se-btn se-btn-secondary se-drafter-trigger";
    triggerBtn.setAttribute("aria-haspopup", "dialog");
    triggerBtn.setAttribute("aria-controls", "incident-drafter-modal");
    triggerBtn.textContent = "Draft Email / Letter";

    const reportBtn = document.querySelector("#report-button");
    if (reportBtn && reportBtn.parentElement) {
      reportBtn.insertAdjacentElement("beforebegin", triggerBtn);
    }

    function openModal() {
      refreshPreview();
      statusEl.textContent = "";
      modal.hidden = false;
      modal.querySelector("#se-drafter-close-btn")?.focus();
    }

    function closeModal() {
      modal.hidden = true;
      triggerBtn.focus();
    }

    triggerBtn.addEventListener("click", openModal);
    modal.querySelector("#se-drafter-close-btn").addEventListener("click", closeModal);
    modal.addEventListener("click", event => {
      if (event.target === modal) closeModal();
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && !modal.hidden) closeModal();
    });

    modal
      .querySelectorAll("input, select, textarea:not(#se-draft-preview)")
      .forEach(field => {
        field.addEventListener("input", refreshPreview);
        field.addEventListener("change", refreshPreview);
      });

    modal.querySelector("#se-regenerate-draft-btn").addEventListener("click", () => {
      refreshPreview();
      statusEl.textContent = "Draft updated.";
    });

    modal.querySelector("#se-copy-draft-btn").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(preview.value);
        statusEl.textContent = "Copied draft to clipboard.";
      } catch (_) {
        preview.select();
        statusEl.textContent = "Selected draft — press Ctrl+C to copy.";
      }
    });

    modal.querySelector("#se-download-draft-btn").addEventListener("click", () => {
      const kind = modal.querySelector("#se-draft-type").value;
      const blob = new Blob([preview.value], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `SafeExit-${kind}-draft.txt`;
      document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      statusEl.textContent = `Downloaded SafeExit-${kind}-draft.txt.`;
    });

    window.SafeExitIncidentDrafter = { open: openModal, close: closeModal };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();