const navToggle = document.querySelector(".nav-toggle");
const nav = document.querySelector(".site-nav");

if (navToggle && nav) {
  navToggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(open));
  });
}

const revealItems = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  revealItems.forEach((item) => observer.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

const saved = new Set(JSON.parse(localStorage.getItem("lumiereSaved") || "[]"));

function updateSaveButtons() {
  document.querySelectorAll("[data-save-id]").forEach((button) => {
    const id = button.getAttribute("data-save-id");
    button.classList.toggle("is-saved", saved.has(id));
    button.textContent = saved.has(id) ? "Saved" : "Save for Later";
  });
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-save-id]");
  if (!button) return;
  const id = button.getAttribute("data-save-id");
  if (saved.has(id)) saved.delete(id);
  else saved.add(id);
  localStorage.setItem("lumiereSaved", JSON.stringify([...saved]));
  updateSaveButtons();
});

updateSaveButtons();
