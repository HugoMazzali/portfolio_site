(function () {
  var cloud, canvas, ctx;
  var W = 0, H = 0, DPR = 1;
  var t = 0;
  var trail = [];
  var MAX_TRAIL = 16;
  var running = false;
  var rafId = null;
  var lastTs = null;

  var HEAD_RADIUS = 12;
  var TAIL_START_W = 20;
  var TAIL_END_W = 1.5;

  var ORBIT_SPEED = 2.6; // radians/sec
  var ORBIT_VARIATION = 0.3; // +/- 30% of the base orbit radius

  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var seed = Math.random() * 1000;

  // Smooth pseudo-random wobble built from layered sine waves — continuous,
  // never jumps, so the orbit size breathes in and out organically.
  function wander(n) {
    return (
      Math.sin(n) * 0.55 +
      Math.sin(n * 1.9 + 1.7) * 0.28 +
      Math.sin(n * 0.47 + 4.2) * 0.17
    );
  }

  function targetPos(time) {
    var cx = W / 2;
    var cy = H / 2;
    var baseR = Math.min(W, H) * 0.38;
    var angle = time * ORBIT_SPEED;
    var wobble = wander(time * 0.5 + seed);
    var r = baseR * (1 + wobble * ORBIT_VARIATION);

    return {
      x: cx + Math.cos(angle) * r,
      y: cy + Math.sin(angle) * r
    };
  }

  function resize() {
    if (!cloud) return;
    var rect = cloud.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = rect.width;
    H = rect.height;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function frame(ts) {
    if (!running) return;
    var dt = lastTs ? Math.min((ts - lastTs) / 1000, 0.05) : 0.016;
    lastTs = ts;
    t += dt;

    var p = targetPos(t);
    trail.unshift(p);
    if (trail.length > MAX_TRAIL) trail.length = MAX_TRAIL;

    ctx.clearRect(0, 0, W, H);

    if (trail.length > 1) {
      ctx.filter = "blur(2.5px) contrast(20)";
      ctx.strokeStyle = "rgba(255,255,255,1)";
      ctx.fillStyle = "rgba(255,255,255,1)";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (var i = 0; i < trail.length - 1; i++) {
        var frac = 1 - i / trail.length; // 1 at head, ~0 at tail end
        var width = TAIL_END_W + frac * (TAIL_START_W - TAIL_END_W);
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(trail[i].x, trail[i].y);
        ctx.lineTo(trail[i + 1].x, trail[i + 1].y);
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(trail[0].x, trail[0].y, HEAD_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.filter = "none";
    }

    rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    lastTs = null;
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
  }

  function init() {
    if (reduced) return;
    cloud = document.querySelector(".drawings-cloud");
    if (!cloud) return;

    canvas = document.createElement("canvas");
    canvas.className = "gloop-canvas";
    cloud.insertBefore(canvas, cloud.firstChild);
    ctx = canvas.getContext("2d");

    resize();
    window.addEventListener("resize", resize);

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              start();
            } else {
              stop();
            }
          });
        },
        { threshold: 0.1 }
      );
      io.observe(cloud);
    } else {
      start();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
