(function () {
  "use strict";

  function initNotebookFlip(opts) {
    var el = document.getElementById(opts.el);
    if (!el || !window.St || !window.St.PageFlip) return null;

    var pageCount = opts.pageCount;
    var startPage = opts.startPage || 1;
    var basePath = opts.basePath;
    var pages = [];
    for (var i = 0; i < pageCount; i++) {
      var pageNum = ((startPage - 1 + i) % pageCount) + 1;
      var num = ("00" + pageNum).slice(-3);
      pages.push(basePath + "page-" + num + ".jpg");
    }

    var pageFlip = new St.PageFlip(el, {
      width: opts.width || 350,
      height: opts.height || 541,
      size: "stretch",
      minWidth: opts.minWidth || 180,
      maxWidth: opts.maxWidth || 500,
      minHeight: opts.minHeight || 278,
      maxHeight: opts.maxHeight || 772,
      showCover: false,
      // usePortrait:false forces the two-page "open book" spread at every
      // width instead of collapsing to a single page when the container
      // is narrow (the library's default portrait-fallback behavior).
      usePortrait: opts.usePortrait !== undefined ? opts.usePortrait : true,
      maxShadowOpacity: 0.4,
      drawShadow: true,
      flippingTime: 700
    });

    pageFlip.loadFromImages(pages);
    sharpenCanvas(pageFlip);

    var counter = opts.counterId ? document.getElementById(opts.counterId) : null;
    function updateCount() {
      if (!counter) return;
      counter.textContent = (pageFlip.getCurrentPageIndex() + 1) + " / " + pageCount;
    }
    updateCount();
    pageFlip.on("flip", updateCount);

    var prevBtn = opts.prevId ? document.getElementById(opts.prevId) : null;
    var nextBtn = opts.nextId ? document.getElementById(opts.nextId) : null;
    if (prevBtn) prevBtn.addEventListener("click", function () { pageFlip.flipPrev(); });
    if (nextBtn) nextBtn.addEventListener("click", function () { pageFlip.flipNext(); });

    return pageFlip;
  }

  // The library sizes its canvas's drawing buffer to match its CSS pixel
  // size 1:1, with no regard for the screen's device pixel ratio. On any
  // HiDPI/scaled display (Retina, or Windows at 125%/150% scaling) that
  // makes the pages look soft, since a canvas pixel then covers more than
  // one physical screen pixel. This wraps the library's own canvas-resize
  // routine so the backing buffer always matches devicePixelRatio while
  // the on-screen (CSS) size is left exactly as the library intended.
  function sharpenCanvas(pageFlip) {
    var ui = pageFlip.getUI && pageFlip.getUI();
    if (!ui || typeof ui.resizeCanvas !== "function") return;

    var originalResize = ui.resizeCanvas.bind(ui);
    ui.resizeCanvas = function () {
      originalResize();
      var canvas = ui.getCanvas();
      var dpr = window.devicePixelRatio || 1;
      var cssWidth = canvas.width;
      var cssHeight = canvas.height;
      if (!cssWidth || !cssHeight) return;
      // Canvas CSS size stays governed by the library's own "width:100%;
      // height:100%" rule (so it keeps resizing responsively) - only the
      // backing pixel buffer grows, and the drawing transform compensates
      // so logical (CSS-pixel) coordinates still land in the right place.
      canvas.width = Math.round(cssWidth * dpr);
      canvas.height = Math.round(cssHeight * dpr);
      var ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    ui.resizeCanvas();
  }

  window.initNotebookFlip = initNotebookFlip;
})();
