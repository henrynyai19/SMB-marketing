const form = document.querySelector("#brief");
const fields = {
  businessName: document.querySelector("#businessName"),
  businessType: document.querySelector("#businessType"),
  audience: document.querySelector("#audience"),
  offer: document.querySelector("#offer"),
  goal: document.querySelector("#goal"),
  budget: document.querySelector("#budget"),
  tone: document.querySelector("#tone"),
  timeline: document.querySelector("#timeline")
};

const STORAGE_KEY = "marketpilot-campaigns";

const state = {
  campaign: null,
  saved: readSavedCampaigns()
};

const channelPlaybooks = {
  Instagram: {
    format: "Carousel + story poll",
    action: "Tap to save the offer"
  },
  Facebook: {
    format: "Neighborhood post",
    action: "Comment or message to claim"
  },
  Email: {
    format: "Short newsletter",
    action: "Book or buy from the button"
  },
  "Google Business": {
    format: "Update post",
    action: "Call, directions, or website tap"
  },
  LinkedIn: {
    format: "Founder note",
    action: "Reply for a consult"
  },
  WhatsApp: {
    format: "Broadcast message",
    action: "Reply with a keyword"
  }
};

const toneWords = {
  Warm: ["welcoming", "easy", "familiar"],
  Bold: ["sharp", "direct", "standout"],
  Expert: ["trusted", "clear", "proven"],
  Playful: ["fresh", "bright", "fun"],
  Premium: ["polished", "select", "elevated"]
};

const goalAngles = {
  "Increase foot traffic": "turn nearby attention into same-week visits",
  "Generate leads": "convert interest into qualified conversations",
  "Grow repeat purchases": "bring past customers back with a timely reason",
  "Launch a new service": "make the new offer feel clear, useful, and easy to try",
  "Build brand awareness": "increase recall with consistent, audience-specific proof"
};

function getChannels() {
  return Array.from(document.querySelectorAll("fieldset input:checked")).map((input) => input.value);
}

function readSavedCampaigns() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    return [];
  }
}

function writeSavedCampaigns(campaigns) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(campaigns));
  } catch (error) {
    showToast("Campaign saved for this session");
  }
}

function readBrief() {
  return {
    businessName: fields.businessName.value.trim() || "Your business",
    businessType: fields.businessType.value,
    audience: fields.audience.value.trim() || "local customers",
    offer: fields.offer.value.trim() || "limited-time offer",
    goal: fields.goal.value,
    budget: fields.budget.value,
    tone: fields.tone.value,
    timeline: fields.timeline.value,
    channels: getChannels()
  };
}

function hashText(text) {
  return Array.from(text).reduce((sum, char) => sum + char.charCodeAt(0), 0);
}

function choose(list, seed) {
  return list[Math.abs(seed) % list.length];
}

function generateCampaign(brief) {
  const seed = hashText(Object.values(brief).join("|"));
  const words = toneWords[brief.tone];
  const promise = choose([
    "save time before the day gets noisy",
    "get a better result without adding more admin",
    "make the next visit feel like the obvious choice",
    "solve the small problem customers keep postponing",
    "upgrade the routine they already have"
  ], seed);
  const proof = choose([
    "local convenience",
    "visible results",
    "limited availability",
    "friendly service",
    "repeat customer value"
  ], seed + 2);
  const urgency = choose([
    "this week",
    "before Friday",
    "while spots are open",
    "for the next few days",
    "through the launch window"
  ], seed + 5);
  const score = Math.min(96, 66 + brief.channels.length * 4 + (brief.offer.length > 10 ? 8 : 0));

  const hook = `${brief.audience} can ${promise} with ${brief.businessName}.`;
  const offerCopy = `${brief.offer} framed around ${proof}, with a ${words[0]} reason to act ${urgency}.`;
  const cta = choose([
    "Claim your spot today",
    "Message us to book",
    "See the offer now",
    "Reserve before it closes",
    "Try it this week"
  ], seed + 8);

  const title = choose([
    "Local demand sprint",
    "Neighborhood conversion push",
    "Repeat revenue lift",
    "Trust-first launch",
    "High-intent awareness run"
  ], seed + brief.channels.length);

  const summary = `${brief.businessName} should use a ${brief.tone.toLowerCase()} campaign to ${goalAngles[brief.goal]}. Lead with the ${brief.offer}, make the benefit concrete for ${brief.audience}, and keep every channel pointed to one action: ${cta.toLowerCase()}.`;

  return {
    id: Date.now(),
    createdAt: new Date().toLocaleString(),
    brief,
    score,
    title,
    summary,
    hook,
    offerCopy,
    cta,
    tags: [brief.goal, brief.budget + " budget", brief.timeline, proof],
    copy: buildCopy(brief, { hook, offerCopy, cta, seed }),
    calendar: buildCalendar(brief, seed),
    metrics: buildMetrics(brief, score),
    insights: buildInsights(brief, proof, urgency)
  };
}

function buildCopy(brief, core) {
  const channels = brief.channels.length ? brief.channels : ["Instagram"];
  return channels.map((channel, index) => {
    const playbook = channelPlaybooks[channel] || channelPlaybooks.Instagram;
    const opener = choose([
      `For ${brief.audience}: ${core.hook}`,
      `${brief.businessName} has a ${brief.offer} built for ${brief.audience}.`,
      `${brief.audience}, this one is for the part of your week that needs to be easier.`
    ], core.seed + index);
    return {
      channel,
      format: playbook.format,
      text: `${opener} ${core.offerCopy} ${core.cta}.`,
      action: playbook.action
    };
  });
}

function buildCalendar(brief, seed) {
  const days = Number.parseInt(brief.timeline, 10);
  const phases = [
    ["Day 1", "Launch the core offer with the strongest customer benefit."],
    ["Day 2", "Share proof: testimonial, before and after, review, or founder note."],
    ["Day 4", "Post a reminder with a clear deadline and simple next step."],
    ["Day 6", "Show the product, service, or result in use."],
    ["Day 9", "Retarget warm audiences with a tighter CTA."],
    ["Day 12", "Send a last-call message to the highest-intent channel."],
    ["Day 20", "Publish a customer story and repeat the offer angle."],
    ["Day 28", "Run a recap post with best result and next offer."]
  ];
  return phases
    .filter((_, index) => index < (days <= 7 ? 4 : days <= 14 ? 6 : 8))
    .map(([day, task], index) => ({
      day,
      channel: choose(brief.channels.length ? brief.channels : ["Instagram", "Email"], seed + index),
      task
    }));
}

function buildMetrics(brief, score) {
  const multiplier = brief.budget === "Aggressive" ? 1.45 : brief.budget === "Lean" ? 0.75 : 1;
  const channelCount = Math.max(1, brief.channels.length);
  return [
    {
      label: "Reach",
      value: Math.round((900 + score * 18) * multiplier * channelCount).toLocaleString(),
      note: "People exposed across selected channels"
    },
    {
      label: "Actions",
      value: Math.round((38 + score * 0.9) * multiplier).toLocaleString(),
      note: "Clicks, replies, bookings, calls, or store visits"
    },
    {
      label: "Follow-up pool",
      value: Math.round((16 + score * 0.35) * multiplier).toLocaleString(),
      note: "Warm contacts to retarget after launch"
    }
  ];
}

function buildInsights(brief, proof, urgency) {
  return [
    `${brief.audience} will respond faster when the message names the moment they need help with.`,
    `Use ${proof} as the proof point in the first two touchpoints.`,
    `Keep the deadline visible ${urgency}; vague urgency weakens the offer.`,
    `${brief.channels[0] || "Instagram"} should carry the visual story while ${brief.channels.includes("Email") ? "Email" : "the second channel"} handles conversion.`
  ];
}

function renderCampaign(campaign) {
  state.campaign = campaign;
  document.querySelector("[data-strategy-title]").textContent = campaign.title;
  document.querySelector("[data-strategy-summary]").textContent = campaign.summary;
  document.querySelector("[data-hook]").textContent = campaign.hook;
  document.querySelector("[data-offer-copy]").textContent = campaign.offerCopy;
  document.querySelector("[data-cta]").textContent = campaign.cta;
  document.querySelector("[data-health-score]").textContent = campaign.score;
  document.querySelector("[data-health-note]").textContent = campaign.score > 84 ? "Strong launch structure." : "Tighten channel focus for a stronger launch.";
  document.querySelector("[data-score-ring]").style.background = `conic-gradient(var(--coral) 0deg ${campaign.score * 3.6}deg, rgba(255,255,255,.16) ${campaign.score * 3.6}deg 360deg)`;

  document.querySelector("[data-tags]").innerHTML = campaign.tags.map((tag) => `<span>${escapeHtml(tag)}</span>`).join("");
  document.querySelector("[data-copy-grid]").innerHTML = campaign.copy.map((item) => `
    <article class="variant">
      <span class="channel-pill">${escapeHtml(item.channel)}</span>
      <h3>${escapeHtml(item.format)}</h3>
      <p>${escapeHtml(item.text)}</p>
      <p><strong>${escapeHtml(item.action)}</strong></p>
    </article>
  `).join("");
  document.querySelector("[data-calendar]").innerHTML = campaign.calendar.map((item) => `
    <article class="calendar-item">
      <strong>${escapeHtml(item.day)} | ${escapeHtml(item.channel)}</strong>
      <p>${escapeHtml(item.task)}</p>
    </article>
  `).join("");
  document.querySelector("[data-metrics]").innerHTML = campaign.metrics.map((metric) => `
    <article class="metric">
      <h3>${escapeHtml(metric.label)}</h3>
      <strong>${escapeHtml(metric.value)}</strong>
      <p>${escapeHtml(metric.note)}</p>
    </article>
  `).join("");
  document.querySelector("[data-insights]").innerHTML = campaign.insights.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
}

function renderSaved() {
  const list = document.querySelector("[data-saved-list]");
  if (!state.saved.length) {
    list.innerHTML = '<p class="empty-state">No saved campaigns yet.</p>';
    return;
  }

  list.innerHTML = state.saved.slice(0, 6).map((campaign) => `
    <article class="saved-item">
      <button type="button" data-load-campaign="${campaign.id}">${escapeHtml(campaign.brief.businessName)}</button>
      <p>${escapeHtml(campaign.title)} | ${escapeHtml(campaign.createdAt)}</p>
    </article>
  `).join("");
}

function saveCampaign() {
  if (!state.campaign) return;
  state.saved = [state.campaign, ...state.saved.filter((item) => item.id !== state.campaign.id)].slice(0, 12);
  writeSavedCampaigns(state.saved);
  renderSaved();
  showToast("Campaign saved");
}

function loadCampaign(id) {
  const campaign = state.saved.find((item) => String(item.id) === String(id));
  if (!campaign) return;
  Object.entries(campaign.brief).forEach(([key, value]) => {
    if (fields[key]) fields[key].value = value;
  });
  document.querySelectorAll("fieldset input").forEach((input) => {
    input.checked = campaign.brief.channels.includes(input.value);
  });
  renderCampaign(campaign);
  showToast("Campaign loaded");
}

function exportCampaign() {
  if (!state.campaign) return;
  const campaign = state.campaign;
  const lines = [
    `MarketPilot Campaign: ${campaign.brief.businessName}`,
    `Created: ${campaign.createdAt}`,
    "",
    `Strategy: ${campaign.title}`,
    campaign.summary,
    "",
    `Hook: ${campaign.hook}`,
    `Offer: ${campaign.offerCopy}`,
    `CTA: ${campaign.cta}`,
    "",
    "Channel drafts:",
    ...campaign.copy.map((item) => `- ${item.channel}: ${item.text}`),
    "",
    "Calendar:",
    ...campaign.calendar.map((item) => `- ${item.day} / ${item.channel}: ${item.task}`),
    "",
    "Targets:",
    ...campaign.metrics.map((metric) => `- ${metric.label}: ${metric.value} (${metric.note})`)
  ];
  writeClipboard(lines.join("\n"), "Brief copied to clipboard");
}

function copyCore(target) {
  if (!state.campaign) return;
  const value = state.campaign[target];
  if (!value) return;
  writeClipboard(value, "Copied");
}

function writeClipboard(value, message) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(value).then(() => showToast(message)).catch(() => fallbackCopy(value, message));
    return;
  }
  fallbackCopy(value, message);
}

function fallbackCopy(value, message) {
  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
  showToast(message);
}

function showToast(message) {
  const toast = document.querySelector("[data-toast]");
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 1900);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  renderCampaign(generateCampaign(readBrief()));
  showToast("Campaign generated");
});

document.querySelector("#saveCampaign").addEventListener("click", saveCampaign);
document.querySelector("#exportCampaign").addEventListener("click", exportCampaign);
document.querySelector("[data-saved-list]").addEventListener("click", (event) => {
  const button = event.target.closest("[data-load-campaign]");
  if (button) loadCampaign(button.dataset.loadCampaign);
});
document.querySelectorAll("[data-copy-target]").forEach((button) => {
  button.addEventListener("click", () => copyCore(button.dataset.copyTarget));
});
document.querySelectorAll("input, select, fieldset input").forEach((input) => {
  input.addEventListener("change", () => renderCampaign(generateCampaign(readBrief())));
});

renderCampaign(generateCampaign(readBrief()));
renderSaved();
