document.addEventListener("DOMContentLoaded", async () => {
  const captureList = document.getElementById("capture-list");
  const output = document.getElementById("json-output");
  const { captures = [] } = await chrome.storage.local.get(["captures"]);

  output.value = JSON.stringify(captures, null, 2);
  captureList.innerHTML = captures.length
    ? captures
        .map(
          (capture) => `
            <article class="capture-card">
              <strong>${capture.name}</strong>
              <p>${capture.company} · ${capture.title}</p>
              <p>${capture.channel} · ${capture.intent}</p>
            </article>
          `
        )
        .join("")
    : `<p class="muted">No captured contacts yet. Visit LinkedIn or Gmail and click the floating button.</p>`;

  document.getElementById("copy-json").addEventListener("click", async () => {
    await navigator.clipboard.writeText(output.value);
    window.close();
  });

  document.getElementById("clear-captures").addEventListener("click", async () => {
    await chrome.storage.local.set({ captures: [] });
    location.reload();
  });
});
