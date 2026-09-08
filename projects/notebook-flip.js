(function () {
  "use strict";

  if (!window.initNotebookFlip) return;

  initNotebookFlip({
    el: "notebook-flip",
    basePath: "../images/notebooks/pages/",
    pageCount: 78,
    startPage: 8,
    usePortrait: false,
    width: 246,
    height: 380,
    minWidth: 150,
    maxWidth: 246,
    minHeight: 232,
    maxHeight: 380,
    counterId: "notebook-flip-count",
    prevId: "notebook-flip-prev",
    nextId: "notebook-flip-next"
  });
})();
