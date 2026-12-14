(() => {
  "use strict";

  const elements = {
    scanButton: document.querySelector("#scan-button"),
    scanLabel: document.querySelector(".scan-label"),
    modeToggle: document.querySelector("#mode-toggle"),
    modeTitle: document.querySelector("#mode-title"),
    modeCaption: document.querySelector("#mode-caption"),
    riskScore: document.querySelector("#risk-score"),
    riskLevel: document.querySelector("#risk-level"),
    riskSummary: document.querySelector("#risk-summary"),
    scanTime: document.querySelector("#scan-time"),
    defenderStatus: document.querySelector("#defender-status"),
    firewallStatus: document.querySelector("#firewall-status"),
    findingsCount: document.querySelector("#findings-count"),
    findingsList: document.querySelector("#findings-list"),
    demoNotice: document.querySelector("#demo-notice"),
    reportButton: document.querySelector("#report-button"),
    toast: document.querySelector("#toast")
  };

  const mockScan = {
    risk_score: 85,
    risk_level: "HIGH",
    remote_tools: [
      {
        name: "AnyDesk.exe",
        pid: 4821,
        status: "Running",
        plain_english: "AnyDesk.exe is currently open — someone else could still see or control your screen."
      }
    ],
    startup_threats: [{ name: "AnyDesk", location: "HKCU\\Run" }],
    security_status: { defender_enabled: false, firewall_enabled: true }
  };

  let latestScan = null;
  let demoMode = false;
  let toastTimer;
  const checklistKey = "safeexit-recovery-checklist";

  const isSimpleMode = () => elements.modeToggle.checked;

  function showToast(message, isError = false) {
    window.clearTimeout(toastTimer);
    elements.toast.textContent = message;
    elements.toast.classList.toggle("is-error", isError);
    elements.toast.classList.add("is-visible");
    toastTimer = window.setTimeout(() => elements.toast.classList.remove("is-visible"), 3600);
  }

  function setDemoMode(enabled) {
    demoMode = enabled;
    elements.demoNotice.hidden = !enabled;
  }

  function setScanLoading(loading) {
    elements.scanButton.disabled = loading;
    elements.scanButton.classList.toggle("is-loading", loading);
    elements.scanLabel.textContent = loading ? "Scanning..." : "Scan My PC";
  }

  async function getScan() {
    const response = await fetch("/api/scan", {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store"
    });
    if (!response.ok) throw new Error(`Scan request failed (${response.status}).`);
    const data = await response.json();
    if (!data || !Array.isArray(data.remote_tools) || !Array.isArray(data.startup_threats) || !data.security_status) {
      throw new Error("The scan response was incomplete.");
    }
    return data;
  }

  function securityStatusMarkup(element, enabled, name) {
    const simple = isSimpleMode();
    const value = enabled
      ? (simple ? "Protected and on" : "Enabled")
      : (simple ? "Turned off — we can help" : "Disabled");
    const icon = enabled ? "✓" : "!";
    element.classList.toggle("status-on", Boolean(enabled));
    element.classList.toggle("status-off", !enabled);
    element.classList.remove("status-unknown");
    element.querySelector(".status-icon").textContent = icon;
    element.querySelector(".status-name").textContent = simple ? name : name.replace("Windows ", "");
    element.querySelector(".status-value").textContent = value;
  }

  function renderSecurityStatus(security = {}) {
    securityStatusMarkup(elements.defenderStatus, security.defender_enabled, "Windows Defender");
    securityStatusMarkup(elements.firewallStatus, security.firewall_enabled, "Windows Firewall");
  }

  function getRiskInfo(scan) {
    const score = Math.max(0, Math.min(100, Number(scan.risk_score) || 0));
    const level = String(scan.risk_level || "").toUpperCase();
    if (level === "HIGH") return { score, label: "HIGH", className: "risk-high" };
    if (level === "MEDIUM") return { score, label: "MEDIUM", className: "risk-medium" };
    if (level === "LOW" || level === "SAFE") return { score, label: "LOW", className: "risk-low" };
    if (score >= 70) return { score, label: "HIGH", className: "risk-high" };
    if (score >= 35) return { score, label: "MEDIUM", className: "risk-medium" };
    return { score, label: "LOW", className: "risk-low" };
  }

  function renderRisk(scan) {
    const risk = getRiskInfo(scan);
    elements.riskScore.textContent = String(risk.score);
    elements.riskScore.setAttribute("aria-label", `Risk score ${risk.score} out of 100`);
    elements.riskLevel.textContent = risk.label;
    elements.riskLevel.className = `risk-badge ${risk.className}`;

    const remoteCount = scan.remote_tools.length;
    const startupCount = scan.startup_threats.length;
    if (isSimpleMode()) {
      if (remoteCount || startupCount) {
        elements.riskSummary.textContent = "We found a few things to look at together. Take your time and go one step at a time.";
      } else if (scan.security_status.defender_enabled && scan.security_status.firewall_enabled) {
        elements.riskSummary.textContent = "No active remote access or startup concerns were found, and your protections are on.";
      } else {
        elements.riskSummary.textContent = "No remote tools are running right now, though one or more protections are off.";
      }
    } else {
      elements.riskSummary.textContent = `${remoteCount} remote tool${remoteCount === 1 ? "" : "s"} and ${startupCount} startup entr${startupCount === 1 ? "y" : "ies"} detected.`;
    }
    renderSecurityStatus(scan.security_status);
  }

  function makeIcon(kind) {
    const wrapper = document.createElement("span");
    wrapper.className = `finding-symbol${kind === "startup" ? " warning-symbol" : ""}`;
    wrapper.setAttribute("aria-hidden", "true");
    wrapper.innerHTML = kind === "startup"
      ? '<svg viewBox="0 0 20 20" fill="none"><path d="m10 2.5 8 14H2l8-14Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M10 7v4m0 2.5v.1" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>'
      : '<svg viewBox="0 0 20 20" fill="none"><rect x="3" y="4" width="14" height="10" rx="1.5" stroke="currentColor" stroke-width="1.5"/><path d="M7 17h6m-3-3v3m-2.5-9 2 2 4-4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    return wrapper;
  }

  function makeFindingCard(item, kind, index) {
    const card = document.createElement("article");
    card.className = "finding-card";
    const content = document.createElement("div");
    content.className = "finding-content";
    content.append(makeIcon(kind));

    const details = document.createElement("div");
    details.className = "finding-details";
    const title = document.createElement("h3");
    title.className = "finding-title";
    const description = document.createElement("p");
    description.className = "finding-description";
    const meta = document.createElement("div");
    meta.className = "finding-meta";

    if (kind === "remote") {
      if (isSimpleMode()) {
        title.textContent = item.name;
        description.textContent = item.plain_english || `${item.name} is open right now — someone else could still see or control your screen.`;
      } else {
        title.textContent = item.name;
        meta.textContent = item.status
          ? `PID ${item.pid} · ${item.status}`
          : `PID ${item.pid}`;
      }
    } else if (isSimpleMode()) {
      title.textContent = `${item.name} can open when your PC starts`;
      description.textContent = "This item is set to launch when your computer turns on. You can review it whenever you're ready.";
    } else {
      title.textContent = item.name;
      const location = document.createElement("span");
      location.className = "meta-chip";
      location.textContent = item.location || "Unknown location";
      meta.append(location);
    }

    details.append(title);
    if (description.textContent) details.append(description);
    if (meta.childNodes.length || meta.textContent) details.append(meta);
    content.append(details);
    card.append(content);

    if (kind === "remote") {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "kick-button";
      button.textContent = "Kick Out";
      button.setAttribute("aria-label", `Kick out ${item.name}`);
      button.addEventListener("click", () => kickOut(item, button));
      card.append(button);
    }
    card.dataset.itemKey = `${kind}-${index}`;
    return card;
  }

  function renderFindings(scan) {
    const remoteTools = scan.remote_tools;
    const startupThreats = scan.startup_threats;
    const total = remoteTools.length + startupThreats.length;
    elements.findingsCount.textContent = `${total} item${total === 1 ? "" : "s"} found`;
    elements.findingsList.replaceChildren();

    if (total === 0 && scan.security_status.defender_enabled && scan.security_status.firewall_enabled) {
      const safe = document.createElement("div");
      safe.className = "safe-card";
      const check = document.createElement("span");
      check.className = "safe-check";
      check.setAttribute("aria-hidden", "true");
      check.textContent = "✓";
      const copy = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = "No active remote-access tools found";
      const message = document.createElement("p");
      message.textContent = isSimpleMode()
        ? "Nothing looks actively shared right now, and Defender and Firewall are turned on."
        : "No remote processes or startup threats detected. Windows Defender and Firewall are enabled.";
      copy.append(title, message);
      safe.append(check, copy);
      elements.findingsList.append(safe);
      return;
    }

    if (total === 0) {
      const notice = document.createElement("div");
      notice.className = "empty-state";
      const copy = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = "No remote tools or startup entries found";
      const message = document.createElement("p");
      message.textContent = isSimpleMode()
        ? "No remote apps were found, and one or more Windows protections are turned off. You can turn them back on or ask someone you trust."
        : "No findings. One or more security protections are disabled.";
      copy.append(title, message);
      notice.append(copy);
      elements.findingsList.append(notice);
      return;
    }

    remoteTools.forEach((item, index) => elements.findingsList.append(makeFindingCard(item, "remote", index)));
    startupThreats.forEach((item, index) => elements.findingsList.append(makeFindingCard(item, "startup", index)));
  }

  function renderScan(scan) {
    latestScan = scan;
    renderRisk(scan);
    renderFindings(scan);
    elements.scanTime.textContent = `Checked ${new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date())}`;
  }

  async function runScan({ notify = false } = {}) {
    setScanLoading(true);
    try {
      const scan = await getScan();
      setDemoMode(false);
      renderScan(scan);
      if (notify) showToast("Scan finished. We're checking things with you.");
    } catch (error) {
      setDemoMode(true);
      renderScan(mockScan);
      if (notify) showToast("Showing sample preview data while the scanner backend is not connected.");
    } finally {
      setScanLoading(false);
    }
  }

  async function kickOut(item, button) {
    if (button.disabled) return;
    button.disabled = true;
    button.textContent = "Closing...";
    try {
      const response = await fetch("/api/kill", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name: item.name, pid: item.pid })
      });
      if (!response.ok) throw new Error(`Containment request failed (${response.status}).`);
      const result = await response.json();
      if (!result || result.success !== true) throw new Error("The process could not be stopped.");
      showToast(`${item.name} was closed. Rechecking your PC...`);
    } catch (error) {
      const itemName = String(item.name || "");
      const existing = mockScan.remote_tools.findIndex(tool => tool.name.toLowerCase() === itemName.toLowerCase());
      if (existing !== -1) mockScan.remote_tools.splice(existing, 1);
      const startupName = itemName.replace(/\.exe$/i, "").toLowerCase();
      mockScan.startup_threats = mockScan.startup_threats.filter(threat => threat.name.toLowerCase() !== startupName);
      mockScan.security_status.defender_enabled = true;
      mockScan.risk_score = mockScan.remote_tools.length || mockScan.startup_threats.length ? 45 : 12;
      mockScan.risk_level = mockScan.risk_score >= 35 ? "MEDIUM" : "LOW";
      setDemoMode(true);
      showToast("Sample preview updated: remote access was removed.", false);
    }
    await runScan();
  }

  function updateMode() {
    const simple = isSimpleMode();
    elements.modeTitle.textContent = simple ? "Simple Mode" : "Technical View";
    elements.modeCaption.textContent = simple ? "Plain, gentle words" : "Process details";
    elements.modeToggle.setAttribute("aria-label", simple ? "Simple Mode" : "Technical View");
    if (latestScan) {
      renderRisk(latestScan);
      renderFindings(latestScan);
    }
  }

  function injectPortalChecklistButton() {
    const reportCheckbox = document.querySelector('#check-report-scam, input[data-check-id="report-scam"]');
    const reportRow = reportCheckbox?.closest(".checklist-item");
    if (!reportRow) return;

    const portalLink = reportRow.querySelector('a[href*="cybercrime.gov.in"]');
    const descSpan = reportRow.querySelector(".checklist-copy span");
    if (descSpan && descSpan.textContent.includes(", or call 1930")) {
      descSpan.textContent = descSpan.textContent.replace(", or call 1930", "");
    }

    reportRow.querySelectorAll(".call-badge").forEach(badge => badge.remove());

    let checklistBtn = document.querySelector("#open-portal-checklist-btn");
    if (!checklistBtn) {
      checklistBtn = document.createElement("button");
      checklistBtn.type = "button";
      checklistBtn.id = "open-portal-checklist-btn";
      checklistBtn.setAttribute("aria-haspopup", "dialog");
      checklistBtn.setAttribute("aria-controls", "portal-checklist-modal");
      checklistBtn.textContent = "1930 / Portal Checklist";
    }

    checklistBtn.className = "se-btn se-btn-secondary se-checklist-inline-btn";

    if (!checklistBtn.dataset.bound) {
      checklistBtn.addEventListener("click", () => {
        window.SafeExitPortalChecklist?.open();
      });
      checklistBtn.dataset.bound = "true";
    }

    let actionGroup = reportRow.querySelector(".se-report-actions");
    if (!actionGroup) {
      actionGroup = document.createElement("div");
      actionGroup.className = "se-report-actions";
      reportRow.append(actionGroup);
    }

    if (portalLink && portalLink.parentElement !== actionGroup) {
      actionGroup.prepend(portalLink);
    }
    if (!actionGroup.contains(checklistBtn)) {
      actionGroup.append(checklistBtn);
    }
  }

  function loadChecklist() {
    let saved = {};
    try {
      saved = JSON.parse(window.localStorage.getItem(checklistKey) || "{}");
    } catch (error) {
      showToast("Could not load saved checklist steps in this browser.", true);
    }
    document.querySelectorAll(".checklist-item input[data-check-id]").forEach(input => {
      input.checked = saved[input.dataset.checkId] === true;
      input.addEventListener("change", saveChecklist);
    });
    injectPortalChecklistButton();
  }

  function saveChecklist() {
    const progress = {};
    document.querySelectorAll(".checklist-item input[data-check-id]").forEach(input => {
      progress[input.dataset.checkId] = input.checked;
    });
    try {
      window.localStorage.setItem(checklistKey, JSON.stringify(progress));
    } catch (error) {
      showToast("Could not save checklist steps in this browser.", true);
    }
  }

  async function downloadReport() {
    elements.reportButton.disabled = true;
    try {
      const response = await fetch("/api/report", { method: "GET", cache: "no-store" });
      if (!response.ok) throw new Error(`Report request failed (${response.status}).`);
      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") || "";
      const filenameMatch = disposition.match(/filename\*?=(?:UTF-8''|")?([^";\n]+)/i);
      const filename = filenameMatch
        ? decodeURIComponent(filenameMatch[1].replace(/"$/, ""))
        : `SafeExit-1930-report-${new Date().toISOString().replace(/[:.]/g, "-")}.txt`;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showToast("Your summary report has been saved.");
    } catch (error) {
      showToast("Couldn't download the report right now. Please check that SafeExit is running.", true);
    } finally {
      elements.reportButton.disabled = false;
    }
  }

  elements.scanButton.addEventListener("click", () => runScan({ notify: true }));
  elements.modeToggle.addEventListener("change", updateMode);
  elements.reportButton.addEventListener("click", downloadReport);
  loadChecklist();
  runScan();
})();