/**
 * System Design Explained — minimal JS
 * Handles: active sidebar link highlighting via IntersectionObserver
 */
(function () {
  "use strict";

  // Highlight sidebar link matching the visible section
  function initSidebarHighlight() {
    var navLinks = document.querySelectorAll(".sidebar-nav a");
    if (!navLinks.length) return;

    var sections = Array.from(navLinks).map(function (link) {
      var id = link.getAttribute("href").replace("#", "");
      return document.getElementById(id);
    }).filter(Boolean);

    if (!sections.length) return;

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            navLinks.forEach(function (link) {
              link.classList.remove("active");
            });
            var id = entry.target.getAttribute("id");
            var active = document.querySelector('.sidebar-nav a[href="#' + id + '"]');
            if (active) active.classList.add("active");
          }
        });
      },
      {
        rootMargin: "-20% 0px -70% 0px",
        threshold: 0,
      }
    );

    sections.forEach(function (section) {
      observer.observe(section);
    });
  }

  document.addEventListener("DOMContentLoaded", initSidebarHighlight);
})();
