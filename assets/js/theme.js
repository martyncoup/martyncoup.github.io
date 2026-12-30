(function () {
  const root = document.documentElement;
  const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
  let preference = null;

  try {
    preference = localStorage.getItem("theme");
  } catch (error) {
    console.warn("Unable to read the saved theme preference.", error);
  }
  if (preference !== "light" && preference !== "dark") preference = null;

  function applyTheme() {
    const theme = preference || (systemTheme.matches ? "dark" : "light");
    root.dataset.theme = theme;
    const button = document.getElementById("theme-toggle");
    if (button) {
      button.textContent = theme === "dark" ? "Light mode" : "Dark mode";
      button.hidden = false;
    }
  }

  applyTheme();
  systemTheme.addEventListener("change", applyTheme);
  document.addEventListener("DOMContentLoaded", function () {
    const button = document.getElementById("theme-toggle");
    button.addEventListener("click", function () {
      preference = root.dataset.theme === "dark" ? "light" : "dark";
      try {
        localStorage.setItem("theme", preference);
      } catch (error) {
        console.warn("Unable to save the theme preference.", error);
      }
      applyTheme();
    });
    applyTheme();
  });
})();
