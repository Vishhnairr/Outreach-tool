(function injectCaptureButton() {
  if (document.getElementById("simplify-outreach-capture")) {
    return;
  }

  const button = document.createElement("button");
  button.id = "simplify-outreach-capture";
  button.textContent = "Add to Outreach Tracker";
  button.addEventListener("click", handleCapture);
  document.documentElement.appendChild(button);
})();

async function handleCapture() {
  const intent = window.prompt("What is your intent? coffee_chat, learn_role, referral, or casing", "coffee_chat");
  if (!intent) {
    return;
  }

  const payload = {
    id: crypto.randomUUID(),
    source: location.hostname.includes("linkedin") ? "linkedin" : "gmail",
    name: detectName(),
    company: detectCompany(),
    title: detectTitle(),
    channel: location.hostname.includes("linkedin") ? "linkedin" : "email",
    intent: normalizeIntent(intent),
    url: location.href,
    notes: "",
    capturedAt: new Date().toISOString()
  };

  const { captures = [] } = await chrome.storage.local.get(["captures"]);
  captures.unshift(payload);
  await chrome.storage.local.set({ captures });
  window.alert(`Saved ${payload.name} to the capture queue.`);
}

function detectName() {
  const selectors = [
    "h1",
    "[data-anonymize='person-name']",
    ".profile-topcard-person-entity__name",
    "span[email]"
  ];
  return readFirst(selectors) || document.title.split("|")[0].trim() || "Unknown contact";
}

function detectCompany() {
  const selectors = [
    ".text-body-medium",
    ".pv-text-details__left-panel div:nth-child(2)",
    "[data-anonymize='job-title']"
  ];
  return readFirst(selectors)?.split(" at ").pop()?.trim() || "Unknown company";
}

function detectTitle() {
  const selectors = [
    ".text-body-medium",
    ".pv-text-details__left-panel div:nth-child(2)",
    "[data-anonymize='job-title']"
  ];
  return readFirst(selectors) || "Unknown title";
}

function readFirst(selectors) {
  for (const selector of selectors) {
    const node = document.querySelector(selector);
    const text = node?.textContent?.trim();
    if (text) {
      return text.replace(/\s+/g, " ");
    }
  }
  return "";
}

function normalizeIntent(intent) {
  return ["coffee_chat", "learn_role", "referral", "casing"].includes(intent) ? intent : "coffee_chat";
}
