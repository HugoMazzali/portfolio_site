(function () {
  var wrap = document.querySelector(".intro-image");
  if (!wrap) return;

  var img = wrap.querySelector("img");
  if (!img) return;

  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return;

  var MAX_TILT = 8;

  function onMove(e) {
    var rect = wrap.getBoundingClientRect();
    var x = (e.clientX - rect.left) / rect.width;
    var y = (e.clientY - rect.top) / rect.height;
    var rotateY = (x - 0.5) * 2 * MAX_TILT;
    var rotateX = (0.5 - y) * 2 * MAX_TILT;
    img.style.transform = "rotateX(" + rotateX + "deg) rotateY(" + rotateY + "deg) scale(1.03)";
  }

  function onLeave() {
    img.style.transform = "rotateX(0deg) rotateY(0deg) scale(1)";
  }

  wrap.addEventListener("mousemove", onMove);
  wrap.addEventListener("mouseleave", onLeave);
})();
