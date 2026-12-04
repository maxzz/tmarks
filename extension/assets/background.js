// The toolbar button opens Tmarks in a tab, the same as opening the app's web address.
chrome.action.onClicked.addListener(() => {
    chrome.tabs.create({ url: chrome.runtime.getURL("index.html") });
});
