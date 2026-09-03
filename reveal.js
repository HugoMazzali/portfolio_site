(function () {
  var targets = Array.prototype.slice.call(document.querySelectorAll(".text-page"));
  if (!targets.length) return;

  function play(el) {
    if (el.dataset.revealed) return;
    el.dataset.revealed = "1";
    el.classList.add("revealed");
  }

  if (!("IntersectionObserver" in window)) {
    targets.forEach(play);
    return;
  }

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          play(entry.target);
        }
      });
    },
    { threshold: 0.25 }
  );

  targets.forEach(function (el) {
    observer.observe(el);
  });
})();
