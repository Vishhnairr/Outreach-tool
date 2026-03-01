const STORAGE_KEY = "outreach-mvp";

const CADENCES = {
  consulting: {
    coffee_chat: [
      { type: "follow_up", label: "Follow up on cold outreach", offsetDays: 7, stage: "Awaiting reply" },
      { type: "thank_you", label: "Send thank-you note", offsetDays: 0, stage: "Post-call", requiresCall: true },
      { type: "ask_for_intros", label: "Ask for two intros", offsetDays: 6, stage: "Warm follow-up", requiresCall: true },
      { type: "warm_check_in", label: "Reconnect with update", offsetDays: 42, stage: "Long-term nurture" }
    ],
    referral: [
      { type: "follow_up", label: "Follow up on referral request", offsetDays: 5, stage: "Awaiting reply" },
      { type: "warm_check_in", label: "Share recruiting update", offsetDays: 30, stage: "Keep warm" }
    ]
  },
  swe: {
    coffee_chat: [
      { type: "follow_up", label: "Follow up on outreach", offsetDays: 6, stage: "Awaiting reply" },
      { type: "thank_you", label: "Send thank-you note", offsetDays: 0, stage: "Post-call", requiresCall: true },
      { type: "ask_for_intros", label: "Ask for team pointers", offsetDays: 9, stage: "Warm follow-up", requiresCall: true },
      { type: "warm_check_in", label: "Check in with project update", offsetDays: 35, stage: "Long-term nurture" }
    ],
    referral: [
      { type: "follow_up", label: "Follow up on referral ask", offsetDays: 4, stage: "Awaiting reply" },
      { type: "warm_check_in", label: "Share application update", offsetDays: 21, stage: "Keep warm" }
    ]
  },
  other: {
    coffee_chat: [
      { type: "follow_up", label: "Follow up on outreach", offsetDays: 7, stage: "Awaiting reply" },
      { type: "thank_you", label: "Send thank-you note", offsetDays: 0, stage: "Post-call", requiresCall: true },
      { type: "warm_check_in", label: "Reconnect with an update", offsetDays: 30, stage: "Long-term nurture" }
    ],
    referral: [{ type: "follow_up", label: "Follow up on request", offsetDays: 5, stage: "Awaiting reply" }]
  }
};

const DEFAULT_PROFILE = {
  goal: "internship",
  track: "consulting",
  startDate: isoDate(offsetDate(new Date(), -14)),
  voice: "Warm, concise, direct, and grateful. I want to sound prepared, not salesy."
};

const SEED_STATE = {
  profile: DEFAULT_PROFILE,
  contacts: [
    createSeedContact({
      name: "Maya Patel",
      company: "McKinsey",
      title: "Business Analyst",
      channel: "linkedin",
      intent: "coffee_chat",
      url: "https://www.linkedin.com/in/maya-patel/",
      notes: "Met through Purdue Consulting Club alum list.",
      createdOffset: -8,
      lastInteraction: { type: "message_sent", offset: -8, summary: "Sent cold outreach asking for a 15-minute coffee chat." }
    }),
    createSeedContact({
      name: "Jordan Lee",
      company: "Amazon",
      title: "SDE Intern",
      channel: "email",
      intent: "coffee_chat",
      url: "mailto:jordan@example.com",
      notes: "Talked after hackathon. Wants to hear about distributed systems project.",
      createdOffset: -3,
      lastInteraction: { type: "call_completed", offset: -1, summary: "Coffee chat about team matching and intern process." }
    }),
    createSeedContact({
      name: "Elena Garcia",
      company: "Bain",
      title: "Associate Consultant",
      channel: "linkedin",
      intent: "referral",
      url: "https://www.linkedin.com/in/elena-garcia/",
      notes: "Replied positively. Mentioned office recruiting timelines.",
      createdOffset: -4,
      lastInteraction: { type: "reply_received", offset: -2, summary: "Asked for resume before discussing referral." }
    }),
    createSeedContact({
      name: "Samir Rao",
      company: "Capital One",
      title: "Product Analyst",
      channel: "linkedin",
      intent: "learn_role",
      url: "https://www.linkedin.com/in/samir-rao/",
      notes: "Target company for PM internship track.",
      createdOffset: -1,
      lastInteraction: { type: "message_sent", offset: -1, summary: "Reached out with note on product internship path." }
    })
  ]
};

let state = loadState();
let selectedContactId = state.contacts[0]?.id || null;

const metricsRoot = document.getElementById("metrics");
const checklistRoot = document.getElementById("checklist-grid");
const todayFeedRoot = document.getElementById("today-feed");
const scoreboardRoot = document.getElementById("scoreboard");
const pipelineRoot = document.getElementById("pipeline-board");
const contactListRoot = document.getElementById("contact-list");
const contactDetailRoot = document.getElementById("contact-detail");
const assistantRoot = document.getElementById("assistant-panel");
const progressFill = document.getElementById("hero-progress-fill");
const completionLabel = document.getElementById("completion-label");
const contactDialog = document.getElementById("contact-dialog");

document.getElementById("open-add-contact").addEventListener("click", () => contactDialog.showModal());
document.getElementById("contact-form").addEventListener("submit", handleContactSubmit);
document.getElementById("import-json").addEventListener("click", importCaptures);

document.querySelectorAll(".topnav-link").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelector(button.dataset.section ? `#${button.dataset.section}` : "#dashboard")?.scrollIntoView({ behavior: "smooth" });
    document.querySelectorAll(".topnav-link").forEach((entry) => entry.classList.remove("is-active"));
    button.classList.add("is-active");
  });
});

render();

function render() {
  renderChecklist();
  renderMetrics();
  renderTodayFeed();
  renderScoreboard();
  renderPipeline();
  renderContacts();
  renderAssistant();
  persistState();
}

function renderChecklist() {
  const checklist = buildChecklist(state);
  const completed = checklist.filter((item) => item.done).length;
  const pct = Math.round((completed / checklist.length) * 100);

  completionLabel.textContent = `${completed}/${checklist.length} complete`;
  progressFill.style.width = `${pct}%`;
  checklistRoot.innerHTML = checklist
    .map(
      (item) => `
        <div class="check-item">
          <div class="check-item__icon">${item.done ? "✓" : item.order}</div>
          <div>
            <strong>${item.title}</strong>
            <p>${item.body}</p>
          </div>
        </div>
      `
    )
    .join("");
}

function renderMetrics() {
  const tasks = getTodayTasks(state);
  const interactions = state.contacts.flatMap((contact) => contact.interactions);
  const replies = interactions.filter((item) => item.type === "reply_received").length;
  const calls = interactions.filter((item) => item.type === "call_completed").length;
  const referrals = interactions.filter((item) => item.type === "intro_request_sent").length;

  const stats = [
    { value: tasks.length, label: "Actions due", hint: "What to do today" },
    { value: replies, label: "Replies logged", hint: "Early outcome signal" },
    { value: calls, label: "Chats booked", hint: "Coffee chats completed" },
    { value: referrals, label: "Referral asks", hint: "Signals warm momentum" }
  ];

  metricsRoot.innerHTML = stats
    .map(
      (stat) => `
        <article class="stat-card">
          <strong>${stat.value}</strong>
          <h3>${stat.label}</h3>
          <p>${stat.hint}</p>
        </article>
      `
    )
    .join("");
}

function renderTodayFeed() {
  const tasks = getTodayTasks(state).sort((a, b) => taskPriority(b) - taskPriority(a) || a.dueDate.localeCompare(b.dueDate));
  todayFeedRoot.innerHTML = tasks
    .map(
      (task) => `
        <article class="task-card">
          <div class="task-header">
            <div>
              <div class="task-title">${task.contact.name} · ${task.label}</div>
              <p class="task-meta">${task.contact.company} · ${task.stage} · ${taskDueLabel(task.dueDate)}</p>
            </div>
            <span class="pill">${labelIntent(task.contact.intent)}</span>
          </div>
          <p class="task-meta">${taskContext(task)}</p>
          <div class="task-actions">
            <button class="task-button" data-draft-toggle="${task.id}">Generate draft</button>
            <button class="task-button task-button--primary" data-task-complete="${task.contact.id}|${task.id}">Mark done</button>
          </div>
          <div class="draft-box" id="draft-${task.id}">${draftForTask(task, state.profile)}</div>
        </article>
      `
    )
    .join("");

  todayFeedRoot.querySelectorAll("[data-draft-toggle]").forEach((button) => {
    button.addEventListener("click", () => document.getElementById(`draft-${button.dataset.draftToggle}`).classList.toggle("is-visible"));
  });

  todayFeedRoot.querySelectorAll("[data-task-complete]").forEach((button) => {
    button.addEventListener("click", () => {
      const [contactId, taskId] = button.dataset.taskComplete.split("|");
      completeTask(contactId, taskId);
    });
  });
}

function renderScoreboard() {
  const totalContacts = state.contacts.length;
  const noResponse = state.contacts.filter((contact) => !contact.interactions.some((item) => item.type === "reply_received")).length;
  const withCalls = state.contacts.filter((contact) => contact.interactions.some((item) => item.type === "call_completed")).length;
  const warm = state.contacts.filter((contact) => getPipelineStage(contact) === "Keep warm").length;

  scoreboardRoot.innerHTML = [
    ["Contacts captured", totalContacts],
    ["Still waiting on first reply", noResponse],
    ["Coffee chats completed", withCalls],
    ["Warm check-ins in play", warm]
  ]
    .map(
      ([label, value]) => `
        <div class="score-row">
          <span>${label}</span>
          <span>${value}</span>
        </div>
      `
    )
    .join("");
}

function renderPipeline() {
  const columns = ["Awaiting reply", "Call booked", "Warm follow-up", "Keep warm"];
  pipelineRoot.innerHTML = columns
    .map((column) => {
      const contacts = state.contacts.filter((contact) => getPipelineStage(contact) === column);
      return `
        <div class="pipeline-column">
          <h3>${column}</h3>
          <div class="pipeline-column__list">
            ${
              contacts.length
                ? contacts
                    .map(
                      (contact) => `
                        <article class="pipeline-ticket">
                          <strong>${contact.name}</strong>
                          <p>${contact.company} · ${labelIntent(contact.intent)}</p>
                        </article>
                      `
                    )
                    .join("")
                : `<p>No contacts here yet.</p>`
            }
          </div>
        </div>
      `;
    })
    .join("");
}

function renderContacts() {
  const selected = state.contacts.find((contact) => contact.id === selectedContactId) || state.contacts[0];
  selectedContactId = selected?.id || null;

  contactListRoot.innerHTML = state.contacts
    .map(
      (contact) => `
        <article class="contact-card ${contact.id === selectedContactId ? "is-active" : ""}" data-contact-id="${contact.id}">
          <div class="contact-tags">
            <span class="pill">${contact.channel}</span>
            <span class="pill">${labelIntent(contact.intent)}</span>
          </div>
          <h3>${contact.name}</h3>
          <p class="contact-meta">${contact.company} · ${contact.title}</p>
          <p class="contact-meta">${contact.notes}</p>
        </article>
      `
    )
    .join("");

  contactListRoot.querySelectorAll("[data-contact-id]").forEach((card) => {
    card.addEventListener("click", () => {
      selectedContactId = card.dataset.contactId;
      renderContacts();
      renderAssistant();
    });
  });

  if (!selected) {
    contactDetailRoot.innerHTML = `<div class="contact-panel"><p>No contact selected.</p></div>`;
    return;
  }

  const tasks = getTasksForContact(selected, state.profile);
  const timeline = [...selected.interactions].sort((a, b) => b.at.localeCompare(a.at));
  contactDetailRoot.innerHTML = `
    <div class="contact-panel">
      <div class="contact-row">
        <div>
          <h3>${selected.name}</h3>
          <p class="contact-meta">${selected.company} · ${selected.title}</p>
        </div>
        <span class="pill">${getPipelineStage(selected)}</span>
      </div>
      <p>${selected.notes}</p>
      <div class="template-row">
        <span class="template-pill">Thank-you template</span>
        <span class="template-pill">Follow-up template</span>
        <span class="template-pill">Referral ask</span>
        <span class="template-pill">Coffee chat prep</span>
      </div>
    </div>
    <div class="contact-panel">
      <h3>Next actions</h3>
      <div class="timeline">
        ${
          tasks.length
            ? tasks
                .map(
                  (task) => `
                    <div class="timeline-entry">
                      <div>
                        <strong>${task.label}</strong>
                        <p>${prettyDate(task.dueDate)} · ${task.stage}</p>
                      </div>
                      <button class="mini-button" data-inline-complete="${selected.id}|${task.id}">Done</button>
                    </div>
                  `
                )
                .join("")
            : `<p>No scheduled tasks.</p>`
        }
      </div>
    </div>
    <div class="contact-panel">
      <h3>Timeline</h3>
      <div class="timeline">
        ${timeline
          .map(
            (entry) => `
              <div class="timeline-entry">
                <div>
                  <strong>${labelInteraction(entry.type)}</strong>
                  <p>${prettyDate(entry.at)} · ${entry.summary}</p>
                </div>
              </div>
            `
          )
          .join("")}
      </div>
    </div>
  `;

  contactDetailRoot.querySelectorAll("[data-inline-complete]").forEach((button) => {
    button.addEventListener("click", () => {
      const [contactId, taskId] = button.dataset.inlineComplete.split("|");
      completeTask(contactId, taskId);
    });
  });
}

function renderAssistant() {
  const contact = state.contacts.find((entry) => entry.id === selectedContactId) || state.contacts[0];
  const nextTask = contact ? getTasksForContact(contact, state.profile)[0] : null;
  const draft = nextTask ? draftForTask({ ...nextTask, contact }, state.profile) : "Select a contact to see AI guidance.";

  assistantRoot.innerHTML = `
    <div class="assistant-stack">
      <div class="assistant-card">
        <div class="assistant-header">
          <div>
            <p class="eyebrow">Draft message</p>
            <h3>${contact ? `${contact.name}` : "No contact selected"}</h3>
          </div>
          ${nextTask ? `<span class="pill">${nextTask.label}</span>` : ""}
        </div>
        <p>${draft}</p>
      </div>
      <div class="assistant-card">
        <p class="eyebrow">Why this works</p>
        <p>${assistantReason(contact, nextTask, state.profile)}</p>
      </div>
    </div>
  `;
}

function completeTask(contactId, taskId) {
  const contact = state.contacts.find((entry) => entry.id === contactId);
  if (!contact) return;
  const task = getTasksForContact(contact, state.profile).find((entry) => entry.id === taskId);
  if (!task) return;

  contact.completedTaskIds = [...new Set([...(contact.completedTaskIds || []), task.id])];
  contact.interactions.unshift({
    id: crypto.randomUUID(),
    type: interactionTypeForTask(task.type),
    at: isoDate(new Date()),
    summary: `${task.label} completed from Outreach.`
  });
  render();
}

function handleContactSubmit(event) {
  event.preventDefault();
  const form = new FormData(event.target);
  const contact = buildContactFromInput(Object.fromEntries(form.entries()));
  state.contacts.unshift(contact);
  selectedContactId = contact.id;
  contactDialog.close();
  event.target.reset();
  render();
}

function importCaptures() {
  const raw = document.getElementById("import-text").value.trim();
  if (!raw) return;

  try {
    const parsed = JSON.parse(raw);
    parsed.map((entry) => buildContactFromInput(entry)).forEach((contact) => state.contacts.unshift(contact));
    selectedContactId = state.contacts[0]?.id || null;
    document.getElementById("import-text").value = "";
    render();
  } catch (error) {
    window.alert(`Import failed: ${error.message}`);
  }
}

function buildChecklist(currentState) {
  const tasks = getTodayTasks(currentState);
  const interactions = currentState.contacts.flatMap((contact) => contact.interactions);
  return [
    { order: 1, title: "Choose your recruiting track", body: `${labelTrack(currentState.profile.track)} selected for ${labelGoal(currentState.profile.goal)} recruiting.`, done: Boolean(currentState.profile.track) },
    { order: 2, title: "Add at least five contacts", body: `${currentState.contacts.length} captured so far.`, done: currentState.contacts.length >= 5 },
    { order: 3, title: "Complete three actions from Today", body: `${interactions.length} interaction logs created so far.`, done: interactions.length >= 6 },
    { order: 4, title: "Book your first coffee chat", body: "Calls unlock thank-you notes, intro asks, and warm follow-ups.", done: interactions.some((entry) => entry.type === "call_completed") },
    { order: 5, title: "Import extension captures", body: "Sync LinkedIn and Gmail outreach into the CRM.", done: currentState.contacts.some((contact) => contact.url) && tasks.length > 0 }
  ];
}

function getTodayTasks(currentState) {
  return currentState.contacts.flatMap((contact) => getTasksForContact(contact, currentState.profile).map((task) => ({ ...task, contact })));
}

function getTasksForContact(contact, profile) {
  const track = profile?.track || "other";
  const cadence = CADENCES[track]?.[contact.intent] || CADENCES.other[contact.intent] || CADENCES.other.coffee_chat;
  const anchorDate = anchorForContact(contact);
  const callExists = contact.interactions.some((entry) => entry.type === "call_completed");

  return cadence
    .filter((step) => !step.requiresCall || callExists)
    .map((step) => ({
      id: `${contact.id}-${step.type}-${step.offsetDays}`,
      type: step.type,
      label: step.label,
      stage: step.stage,
      dueDate: isoDate(offsetDate(new Date(anchorDate), step.offsetDays))
    }))
    .filter((task) => !(contact.completedTaskIds || []).includes(task.id))
    .filter((task) => task.dueDate <= isoDate(offsetDate(new Date(), 14)));
}

function getPipelineStage(contact) {
  if (contact.interactions.some((entry) => entry.type === "call_completed")) {
    return contact.interactions.some((entry) => entry.type === "intro_request_sent") ? "Keep warm" : "Warm follow-up";
  }
  if (contact.interactions.some((entry) => entry.type === "reply_received")) {
    return "Call booked";
  }
  return "Awaiting reply";
}

function anchorForContact(contact) {
  const call = contact.interactions.find((entry) => entry.type === "call_completed");
  const reply = contact.interactions.find((entry) => entry.type === "reply_received");
  return call?.at || reply?.at || contact.createdAt;
}

function draftForTask(task, profile) {
  const intro = `Hi ${task.contact.name.split(" ")[0]},`;
  const track = labelTrack(profile.track);
  const goal = labelGoal(profile.goal);
  const drafts = {
    follow_up: `${intro}\n\nWanted to follow up on my earlier note. I’m currently recruiting for ${goal.toLowerCase()} ${track} roles and would still really value 15 minutes to learn about your path at ${task.contact.company}.\n\nBest,\n[Your name]`,
    thank_you: `${intro}\n\nThanks again for taking the time to speak with me. Your perspective on ${task.contact.company} and how to navigate recruiting gave me a much clearer next step.\n\nI really appreciated it and will keep you posted.\n\nBest,\n[Your name]`,
    ask_for_intros: `${intro}\n\nI took your advice seriously and it’s already helping. If it feels appropriate, would you be open to pointing me toward one or two additional people I should learn from as I continue recruiting?\n\nThanks again,\n[Your name]`,
    warm_check_in: `${intro}\n\nQuick update since we last spoke: I recently [insert update], and your earlier advice has been genuinely helpful.\n\nIf there’s anything new I should be paying attention to at ${task.contact.company}, I’d love to hear it.\n\nBest,\n[Your name]`
  };
  return drafts[task.type] || `${intro}\n\nFollowing up with a quick note and thanks.\n\nBest,\n[Your name]`;
}

function assistantReason(contact, task, profile) {
  if (!contact || !task) {
    return "The coach will use contact notes, recruiting track, and stage in cadence to explain the best next move.";
  }
  return `This suggestion fits ${contact.name}'s current stage (${task.stage}) and keeps momentum aligned with ${labelTrack(profile.track)} recruiting. The goal is to reduce anxiety by turning the next step into a concrete action with timing and message guidance.`;
}

function taskContext(task) {
  const last = task.contact.interactions[0];
  return last ? `Last touch: ${labelInteraction(last.type).toLowerCase()} on ${prettyDate(last.at)}.` : "No interactions logged yet.";
}

function taskPriority(task) {
  return { Overdue: 5, Today: 4, Tomorrow: 3, Upcoming: 1 }[taskDueLabel(task.dueDate)] || 0;
}

function taskDueLabel(dateString) {
  const today = stripTime(new Date());
  const date = stripTime(new Date(dateString));
  const diff = Math.round((date - today) / 86400000);
  if (diff < 0) return "Overdue";
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  return "Upcoming";
}

function buildContactFromInput(input) {
  return {
    id: crypto.randomUUID(),
    name: input.name || "Unknown contact",
    company: input.company || "Unknown company",
    title: input.title || "Unknown title",
    channel: (input.channel || "linkedin").toLowerCase(),
    intent: normalizeIntent(input.intent),
    url: input.url || "",
    notes: input.notes || "Imported into Outreach.",
    createdAt: isoDate(new Date()),
    completedTaskIds: [],
    interactions: [
      {
        id: crypto.randomUUID(),
        type: "message_sent",
        at: isoDate(new Date()),
        summary: `Added to Outreach with intent: ${labelIntent(normalizeIntent(input.intent))}.`
      }
    ]
  };
}

function createSeedContact({ name, company, title, channel, intent, url, notes, createdOffset, lastInteraction }) {
  return {
    id: crypto.randomUUID(),
    name,
    company,
    title,
    channel,
    intent,
    url,
    notes,
    createdAt: isoDate(offsetDate(new Date(), createdOffset)),
    completedTaskIds: [],
    interactions: [
      {
        id: crypto.randomUUID(),
        type: lastInteraction.type,
        at: isoDate(offsetDate(new Date(), lastInteraction.offset)),
        summary: lastInteraction.summary
      },
      {
        id: crypto.randomUUID(),
        type: "message_sent",
        at: isoDate(offsetDate(new Date(), createdOffset)),
        summary: `Initial outreach via ${channel}.`
      }
    ]
  };
}

function loadState() {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return structuredClone(SEED_STATE);
  try {
    return JSON.parse(raw);
  } catch {
    return structuredClone(SEED_STATE);
  }
}

function persistState() {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function normalizeIntent(intent) {
  return ["coffee_chat", "learn_role", "referral", "casing"].includes(intent) ? intent : "coffee_chat";
}

function interactionTypeForTask(taskType) {
  return {
    follow_up: "follow_up_sent",
    thank_you: "thank_you_sent",
    ask_for_intros: "intro_request_sent",
    warm_check_in: "check_in_sent"
  }[taskType] || "note_added";
}

function labelIntent(intent) {
  return {
    coffee_chat: "Coffee chat",
    learn_role: "Learn role",
    referral: "Referral ask",
    casing: "Case prep"
  }[intent] || "Networking";
}

function labelInteraction(type) {
  return {
    message_sent: "Message sent",
    reply_received: "Reply received",
    call_completed: "Coffee chat completed",
    follow_up_sent: "Follow-up sent",
    thank_you_sent: "Thank-you sent",
    intro_request_sent: "Referral / intro ask sent",
    check_in_sent: "Warm check-in sent",
    note_added: "Note added"
  }[type] || type;
}

function labelGoal(goal) {
  return goal === "full_time" ? "Full-time" : "Internship";
}

function labelTrack(track) {
  return {
    consulting: "Consulting / IB",
    swe: "SWE / PM",
    other: "Other"
  }[track] || "Other";
}

function isoDate(date) {
  return date.toISOString().slice(0, 10);
}

function prettyDate(dateString) {
  return new Date(dateString).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function offsetDate(date, days) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function stripTime(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}
