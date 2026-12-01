export function wireGuide() {
  const app = document.querySelector(".app");
  const toggle = document.getElementById("guide-toggle");
  const explore = document.getElementById("explore-map");

  const setCollapsed = (collapsed) => {
    app.classList.toggle("is-collapsed", collapsed);
    toggle.setAttribute("aria-expanded", String(!collapsed));
    toggle.textContent = collapsed ? "Show guide" : "Hide guide";
    window.dispatchEvent(new Event("resize"));
  };

  toggle.addEventListener("click", () => {
    setCollapsed(!app.classList.contains("is-collapsed"));
  });

  explore.addEventListener("click", () => {
    setCollapsed(true);
    document.getElementById("map")?.focus({ preventScroll: true });
  });
}
