chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(["captures"], ({ captures }) => {
    if (!captures) {
      chrome.storage.local.set({ captures: [] });
    }
  });
});
