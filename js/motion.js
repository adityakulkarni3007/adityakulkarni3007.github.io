/* Scroll reveal for sections. (The hero has its own CSS intro animation.) */
(function () {
  "use strict";
  const secs = document.querySelectorAll("main .section");
  if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    secs.forEach((s) => s.classList.add("is-in")); return;
  }
  secs.forEach((s) => s.classList.add("reveal"));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -12% 0px", threshold: 0.05 });
  secs.forEach((s) => io.observe(s));
})();
