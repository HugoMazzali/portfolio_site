(function () {
  "use strict";

  var svg = document.querySelector(".page-path");
  var content = document.querySelector(".content");
  if (!svg || !content) return;

  var SVGNS = "http://www.w3.org/2000/svg";
  var MOBILE_BREAKPOINT = 700;
  var CLEARANCE = 28;
  var CORRIDOR_MARGIN = 20;
  var TRIGGER_FRACTION = 0.65;

  var CORNER_RADIUS = 18;

  var path = null;
  var pathLength = 0;
  var renderedPathLength = 0;
  var segments = []; // {x1,y1,x2,y2,len,cum} in content-relative space
  var revealStops = []; // {el, y} for .text-page sections, content-relative
  var contentDocTop = 0; // document-space Y of content's top, fixed between builds
  var ticking = false;

  function roundedPathD(points, radius) {
    if (points.length < 2) return "";
    var d = "M " + points[0].x.toFixed(1) + " " + points[0].y.toFixed(1);
    for (var i = 1; i < points.length - 1; i++) {
      var prev = points[i - 1], curr = points[i], next = points[i + 1];
      var toPrev = { x: prev.x - curr.x, y: prev.y - curr.y };
      var toNext = { x: next.x - curr.x, y: next.y - curr.y };
      var lenPrev = Math.hypot(toPrev.x, toPrev.y);
      var lenNext = Math.hypot(toNext.x, toNext.y);
      var r = Math.min(radius, lenPrev / 2, lenNext / 2);
      // Dead-end spurs (visiting a dot and doubling back the same way, as
      // at each title) have prev and next pointing in the SAME direction
      // from curr, not a real bend — rounding that case is a no-op
      // geometrically but the curve math degenerates and pulls the line
      // short of the point, so just pass straight through instead.
      var sameDir = lenPrev > 0 && lenNext > 0 &&
        (toPrev.x / lenPrev) * (toNext.x / lenNext) + (toPrev.y / lenPrev) * (toNext.y / lenNext) > 0.9;
      if (r < 0.5 || lenPrev === 0 || lenNext === 0 || sameDir) {
        d += " L " + curr.x.toFixed(1) + " " + curr.y.toFixed(1);
        continue;
      }
      var p1x = curr.x + (toPrev.x / lenPrev) * r;
      var p1y = curr.y + (toPrev.y / lenPrev) * r;
      var p2x = curr.x + (toNext.x / lenNext) * r;
      var p2y = curr.y + (toNext.y / lenNext) * r;
      d += " L " + p1x.toFixed(1) + " " + p1y.toFixed(1);
      d += " Q " + curr.x.toFixed(1) + " " + curr.y.toFixed(1) + " " + p2x.toFixed(1) + " " + p2y.toFixed(1);
    }
    var last = points[points.length - 1];
    d += " L " + last.x.toFixed(1) + " " + last.y.toFixed(1);
    return d;
  }

  function textRect(el) {
    var range = document.createRange();
    range.selectNodeContents(el);
    return range.getBoundingClientRect();
  }

  function relRect(rect, contentRect) {
    return {
      left: rect.left - contentRect.left,
      right: rect.right - contentRect.left,
      top: rect.top - contentRect.top,
      bottom: rect.bottom - contentRect.top,
      width: rect.width,
      height: rect.height
    };
  }

  function sideDot(el, contentRect) {
    // Anchor point just to the RIGHT of the element's visible text, with clearance.
    var t = relRect(textRect(el), contentRect);
    return { x: t.right + CLEARANCE, y: (t.top + t.bottom) / 2 };
  }

  function topDot(el, contentRect) {
    // Anchor point just ABOVE the element's box, horizontally centered, with clearance.
    var r = relRect(el.getBoundingClientRect(), contentRect);
    return { x: r.left + r.width / 2, y: r.top - CLEARANCE };
  }

  function build() {
    var mobile = window.innerWidth <= MOBILE_BREAKPOINT;

    var home = document.querySelector("#home .text-header");
    var homePage = document.querySelector("#home .intro-page");
    var homeNotebook = document.querySelector("#home .home-notebook");
    var homePageEl = document.querySelector("#home .text-page");
    var sketches = document.querySelector("#drawings .drawings-title .text-header");
    var sketchesWrap = document.querySelector("#drawings .drawings-wrap");
    var education = document.querySelector("#education .text-header");
    var educationPage = document.querySelector("#education .text-page");
    var cv = document.querySelector("#cv .text-header");
    var cvPage = document.querySelector("#cv .text-page");
    var contact = document.querySelector("#contact .text-header");
    var contactPage = document.querySelector("#contact .text-page");
    var projects = document.querySelector("#projects .text-header");
    var projectsWrap = document.querySelector("#projects .projects-wrap");

    if (!home || !sketches || !education || !cv || !contact || !projects) return;

    var contentRect = content.getBoundingClientRect();
    contentDocTop = contentRect.top + window.scrollY;

    if (mobile) {
      // No room for the drawn line on small screens, but the text still
      // needs its scroll-triggered fade-in, so build just the reveal
      // triggers (using the same anchor math as the desktop dots) and
      // skip everything path/corridor-related.
      svg.innerHTML = "";
      svg.style.display = "none";
      path = null;
      segments = [];
      pathLength = 0;
      renderedPathLength = 0;

      revealStops = [
        { el: homePageEl, y: sideDot(home, contentRect).y },
        { el: educationPage, y: sideDot(education, contentRect).y },
        { el: cvPage, y: sideDot(cv, contentRect).y },
        { el: contactPage, y: sideDot(contact, contentRect).y }
      ].filter(function (r) { return !!r.el; });

      updateDraw();
      return;
    }

    svg.style.display = "";

    var s0 = sideDot(home, contentRect);
    var s1 = topDot(sketches, contentRect);
    var s2 = topDot(projects, contentRect);
    var s3 = sideDot(education, contentRect);
    var s4 = sideDot(cv, contentRect);
    var s5 = sideDot(contact, contentRect);

    // Order matches the document's actual top-to-bottom section order
    // (home, drawings, projects, education, cv, contact) — the corridor
    // and scroll-draw math both assume the stops run monotonically down
    // the page, so this list has to track the real DOM order.
    var stops = [
      { dot: s0, page: null },
      { dot: s1, page: null },
      { dot: s2, page: null },
      { dot: s3, page: document.querySelector("#education .text-page") },
      { dot: s4, page: document.querySelector("#cv .text-page") },
      { dot: s5, page: document.querySelector("#contact .text-page") }
    ];
    // Home's own .text-page is handled separately below (its reveal should
    // trigger right at the start of the path, at s0).

    // Widest right-hand extent across every section, so the vertical trunk
    // never runs through any section's own content.
    var wraps = [homePage, homeNotebook, sketchesWrap, educationPage, cvPage, contactPage, projectsWrap];
    var corridorX = 0;
    wraps.forEach(function (el) {
      if (!el) return;
      var r = relRect(el.getBoundingClientRect(), contentRect);
      if (r.right > corridorX) corridorX = r.right;
    });
    [s0, s1, s2, s3, s4, s5].forEach(function (s) {
      if (s.x > corridorX) corridorX = s.x;
    });
    corridorX += CORRIDOR_MARGIN;

    var pts = [s0, { x: corridorX, y: s0.y }];
    for (var i = 1; i < stops.length; i++) {
      var dot = stops[i].dot;
      pts.push({ x: corridorX, y: dot.y });
      pts.push(dot);
      if (i < stops.length - 1) {
        pts.push({ x: corridorX, y: dot.y });
      }
    }

    var d = roundedPathD(pts, CORNER_RADIUS);

    svg.innerHTML = "";

    path = document.createElementNS(SVGNS, "path");
    path.setAttribute("d", d);
    path.setAttribute("class", "page-path-line");
    svg.appendChild(path);

    stops.forEach(function (s) {
      var circle = document.createElementNS(SVGNS, "circle");
      circle.setAttribute("cx", s.dot.x.toFixed(1));
      circle.setAttribute("cy", s.dot.y.toFixed(1));
      circle.setAttribute("r", "4.5");
      circle.setAttribute("class", "page-path-dot");
      svg.appendChild(circle);
    });

    // Precompute segment lengths/cumulative lengths for the scroll-driven draw.
    segments = [];
    var cum = 0;
    for (var j = 0; j < pts.length - 1; j++) {
      var a = pts[j], b = pts[j + 1];
      var len = Math.hypot(b.x - a.x, b.y - a.y);
      segments.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, len: len, cumStart: cum });
      cum += len;
    }
    pathLength = cum;

    // The rendered path is very slightly shorter than the sum of straight
    // segments (corners are curved, cutting the corner a bit), so measure
    // its real length for the dash pattern and keep the straight-line sum
    // only for figuring out how far the reveal has scrolled.
    var renderedLength = path.getTotalLength();
    path.style.strokeDasharray = renderedLength.toFixed(1);
    path.style.strokeDashoffset = renderedLength.toFixed(1);
    renderedPathLength = renderedLength;

    revealStops = [
      { el: homePageEl, y: s0.y },
      { el: stops[3].page, y: s3.y },
      { el: stops[4].page, y: s4.y },
      { el: stops[5].page, y: s5.y }
    ].filter(function (r) { return !!r.el; });

    updateDraw();
  }

  function drawnLengthFor(revealY) {
    var drawn = 0;
    for (var i = 0; i < segments.length; i++) {
      var seg = segments[i];
      if (seg.y1 === seg.y2) {
        // Horizontal segment: only traversable once the reveal line has
        // reached this y level.
        if (revealY >= seg.y1) {
          drawn += seg.len;
        } else {
          break;
        }
      } else {
        if (revealY >= seg.y2) {
          drawn += seg.len;
        } else if (revealY > seg.y1) {
          drawn += seg.len * ((revealY - seg.y1) / (seg.y2 - seg.y1));
          break;
        } else {
          break;
        }
      }
    }
    return drawn;
  }

  function updateDraw() {
    ticking = false;

    var revealY = (window.scrollY + window.innerHeight * TRIGGER_FRACTION) - contentDocTop;

    if (path) {
      var drawn = Math.min(drawnLengthFor(revealY), renderedPathLength);
      var offset = Math.max(0, renderedPathLength - drawn);
      path.style.strokeDashoffset = offset.toFixed(1);
    }

    // On short/narrow viewports the trigger point (TRIGGER_FRACTION down
    // the viewport) may never reach the last section's natural y even at
    // max scroll, so cap every stop at what is actually reachable — the
    // last section then reveals right as its reader hits the bottom
    // instead of never revealing at all.
    var maxScrollY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    var maxRevealY = (maxScrollY + window.innerHeight * TRIGGER_FRACTION) - contentDocTop;

    revealStops.forEach(function (r) {
      var triggerY = Math.min(r.y, maxRevealY);
      if (revealY >= triggerY) {
        if (!r.el.dataset.pathRevealed) {
          r.el.dataset.pathRevealed = "1";
          r.el.classList.add("revealed");
        }
      }
    });
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(updateDraw);
  }

  build();
  window.addEventListener("load", build);
  window.addEventListener("scroll", onScroll, { passive: true });

  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(build, 150);
  });
})();
