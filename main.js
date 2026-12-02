import { mountAtmosphere } from "./atmosphere/render.js";

const menu = document.querySelector("#mobile-menu");
const toggle = document.querySelector(".menu-toggle");
if (menu && toggle && typeof menu.showModal === "function") {
  document.documentElement.classList.add("has-menu");
  toggle.addEventListener("click", () => menu.showModal());
  menu.querySelector("button").addEventListener("click", () => menu.close());
  menu.querySelectorAll("a").forEach(link => link.addEventListener("click", () => menu.close()));
  matchMedia("(min-width: 48.01rem)").addEventListener("change", event => {
    if (event.matches && menu.open) menu.close();
  });
}

const atmosphere = document.querySelector(".print-field");
if (atmosphere) mountAtmosphere(atmosphere);

const sections = [...document.querySelectorAll("main > section[id]")];
const sectionLinks = document.querySelectorAll('nav a[href^="#"]');
function markCurrentSection() {
  const atEnd = Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight;
  const current = atEnd ? sections.at(-1) :
    sections.findLast(section => section.getBoundingClientRect().top <= innerHeight * .35);
  for (const link of sectionLinks) {
    if (current && link.hash === "#" + current.id) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}
if (sections.length) {
  const observer = new IntersectionObserver(markCurrentSection, { rootMargin: "0px 0px -65% 0px" });
  sections.forEach(section => observer.observe(section));
  addEventListener("scroll", markCurrentSection, { passive: true });
  markCurrentSection();
}
