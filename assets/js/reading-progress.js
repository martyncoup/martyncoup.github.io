const readingProgress = document.querySelector(".reading-progress");

function updateReadingProgress() {
  const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollableHeight > 0
    ? Math.min(1, Math.max(0, window.scrollY / scrollableHeight))
    : 1;
  readingProgress.style.transform = `scaleX(${progress})`;
}

window.addEventListener("scroll", updateReadingProgress, { passive: true });
window.addEventListener("resize", updateReadingProgress);
updateReadingProgress();
