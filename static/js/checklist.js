/* Appendix mastery checklist: remember ticked items in this browser. */
(function () {
  "use strict";
  const KEY = "jz.checklist.v1";
  let state = {};
  try { state = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { /* ignore */ }
  document.querySelectorAll("input.tick").forEach((box, i) => {
    const id = "c" + i + ":" + box.parentElement.textContent.trim().slice(0, 40);
    box.checked = !!state[id];
    box.addEventListener("change", () => {
      if (box.checked) state[id] = 1; else delete state[id];
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
    });
  });
})();
