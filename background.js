// Chrome / Edge Side Panel behavior
if (typeof chrome !== "undefined" && chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
  chrome.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch(function(err) { console.error(err); });
}

// Firefox Sidebar Action toggle on toolbar click
if (typeof browser !== "undefined" && browser.sidebarAction) {
  browser.action.onClicked.addListener(function() {
    browser.sidebarAction.toggle();
  });
}
