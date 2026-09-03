const menuLinks = document.querySelectorAll(".menu a[data-section]");
const nameLink = document.querySelector(".name");
const panels = document.querySelectorAll(".panel");

function setActiveLink(id) {
  menuLinks.forEach((link) => {
    link.classList.toggle("active", link.dataset.section === id);
  });
}

function scrollToPanel(id) {
  const target = document.getElementById(id);
  if (target) {
    target.scrollIntoView({ behavior: "smooth" });
  }
}

menuLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    scrollToPanel(link.dataset.section);
  });
});

if (nameLink) {
  nameLink.addEventListener("click", (event) => {
    event.preventDefault();
    scrollToPanel(nameLink.dataset.section);
  });
}

function updateActiveOnScroll() {
  let currentId = panels.length ? panels[0].id : null;
  const scrollAnchor = window.scrollY + window.innerHeight * 0.3;

  panels.forEach((panel) => {
    if (panel.offsetTop <= scrollAnchor) {
      currentId = panel.id;
    }
  });

  if (currentId) {
    setActiveLink(currentId);
  }
}

let ticking = false;
window.addEventListener("scroll", () => {
  if (!ticking) {
    window.requestAnimationFrame(() => {
      updateActiveOnScroll();
      ticking = false;
    });
    ticking = true;
  }
});

updateActiveOnScroll();

const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightbox-img");
const drawingThumbs = document.querySelectorAll(".drawings-cloud img");

function openLightbox(fullSrc, altText) {
  lightboxImg.src = fullSrc;
  lightboxImg.alt = altText;
  lightbox.classList.add("active");
  document.documentElement.classList.add("lightbox-open");
}

function closeLightbox() {
  lightbox.classList.remove("active");
  document.documentElement.classList.remove("lightbox-open");
  lightboxImg.src = "";
}

drawingThumbs.forEach((thumb) => {
  thumb.addEventListener("click", () => {
    openLightbox(thumb.dataset.full, thumb.alt);
  });
});

if (lightbox) {
  lightbox.addEventListener("click", closeLightbox);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeLightbox();
    }
  });
}

const copyButtons = document.querySelectorAll(".copy-btn[data-copy]");
const clipboardIcon =
  '<svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
const checkIcon =
  '<svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';

function copyToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text);
  }
  return new Promise((resolve, reject) => {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand("copy");
      resolve();
    } catch (err) {
      reject(err);
    } finally {
      document.body.removeChild(textarea);
    }
  });
}

copyButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const value = btn.dataset.copy;
    const originalLabel = btn.getAttribute("aria-label");
    copyToClipboard(value)
      .then(() => {
        btn.innerHTML = checkIcon;
        btn.classList.add("copied");
        btn.setAttribute("aria-label", "Copied!");
        setTimeout(() => {
          btn.innerHTML = clipboardIcon;
          btn.classList.remove("copied");
          btn.setAttribute("aria-label", originalLabel);
        }, 1500);
      })
      .catch(() => {});
  });
});
