(function () {
  var SELECTOR = ".text-header, .project-title, .project-section-title";
  var DELAY_MS = 800;

  var pending = new WeakMap();

  function setup(el) {
    var inner = document.createElement("span");
    inner.className = "draw-title-inner";
    while (el.firstChild) {
      inner.appendChild(el.firstChild);
    }
    el.appendChild(inner);
    el._drawInner = inner;
  }

  function play(el) {
    if (el.dataset.drawPlayed) return;
    el.dataset.drawPlayed = "1";
    el._drawInner.classList.add("draw-title-revealed");
  }

  function onIntersect(entries) {
    entries.forEach(function (entry) {
      var el = entry.target;
      if (entry.isIntersecting) {
        if (el.dataset.drawPlayed || pending.has(el)) return;
        var timeoutId = setTimeout(function () {
          pending.delete(el);
          play(el);
        }, DELAY_MS);
        pending.set(el, timeoutId);
      } else if (pending.has(el)) {
        clearTimeout(pending.get(el));
        pending.delete(el);
      }
    });
  }

  function init() {
    var targets = Array.prototype.slice.call(document.querySelectorAll(SELECTOR));
    if (!targets.length) return;

    targets.forEach(setup);

    if (!("IntersectionObserver" in window)) {
      targets.forEach(play);
      return;
    }

    var observer = new IntersectionObserver(onIntersect, { threshold: 0.4 });
    targets.forEach(function (el) {
      observer.observe(el);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
