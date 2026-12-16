// Keeps the last page errors where a screenshot run can read them (window.__errors), so a
// broken scene is caught by the tool that photographs it, not only by an eye.
window.__errors = [];
window.addEventListener('error', (event) => {
  window.__errors.push(String(event.message ?? event.error));
});
window.addEventListener('unhandledrejection', (event) => {
  window.__errors.push(String(event.reason));
});
