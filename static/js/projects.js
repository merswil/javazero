/* Project pages: "Done" checkboxes stored in the progress store. */
(function () {
  "use strict";
  const p = JZ.progress.get();
  document.querySelectorAll(".proj-card").forEach(card => {
    const id = card.dataset.id;
    const box = card.querySelector(".proj-done");
    box.checked = !!p.projects[id];
    card.classList.toggle("done", box.checked);
    box.addEventListener("change", () => {
      JZ.progress.setProject(id, box.checked);
      card.classList.toggle("done", box.checked);
    });
  });
})();
