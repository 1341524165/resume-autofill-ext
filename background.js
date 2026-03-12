// Open the side panel when the extension icon is clicked
chrome.action.onClicked.addListener((tab) => {
    chrome.sidePanel.open({ windowId: tab.windowId });
});

// Automatically enable the side panel for all URLs
chrome.sidePanel.setOptions({
    enabled: true
});
