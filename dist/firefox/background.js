// 1. Chrome / Edge Side Panel behavior
if (typeof chrome !== "undefined" && chrome.sidePanel?.setPanelBehavior) {
  chrome.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((err) => console.error(err));
}

// 2. Firefox Sidebar Action toggle (only if toggle is actually a function)
if (
  typeof browser !== "undefined" &&
  typeof browser.sidebarAction?.toggle === "function"
) {
  const actionApi = browser.action || browser.browserAction;
  actionApi?.onClicked.addListener(() => {
    browser.sidebarAction.toggle();
  });
}
