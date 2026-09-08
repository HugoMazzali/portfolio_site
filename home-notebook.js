(function () {
  "use strict";

  var PAGE_COUNT = 78;
  var SPEED_SECONDS = 42;

  function buildMarquee() {
    var container = document.getElementById("home-notebook-scroll");
    if (!container) return;

    var track = document.createElement("div");
    track.className = "home-notebook-track";
    track.style.animationDuration = SPEED_SECONDS + "s";

    var i;
    for (i = 1; i <= PAGE_COUNT * 2; i++) {
      // Duplicate the strip once (wrap at PAGE_COUNT) so translateX(-50%) loops seamlessly.
      var pageNum = ((i - 1) % PAGE_COUNT) + 1;
      var num = ("00" + pageNum).slice(-3);
      var thumbSrc = "images/notebooks/pages-thumbs/page-" + num + ".jpg";
      var fullSrc = "images/notebooks/pages/page-" + num + ".jpg";

      var img = document.createElement("img");
      img.src = thumbSrc;
      img.alt = "Notebook page " + pageNum;
      img.dataset.full = fullSrc;
      img.addEventListener("click", function () {
        if (window.openLightbox) window.openLightbox(this.dataset.full, this.alt);
      });
      track.appendChild(img);
    }

    container.appendChild(track);
  }

  buildMarquee();
})();
