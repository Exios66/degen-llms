/** Number keys and Esc for any screen built from numbered `.menu-btn` options. */
export function menuButtonForKey(root, key) {
  const buttons = [...root.querySelectorAll(".menu-btn")].filter((b) => !b.disabled && b.offsetParent !== null);
  const numbered = (n) => buttons.find((b) => b.querySelector(".num")?.textContent.trim() === String(n));
  if (key === "0" || key === "Escape") {
    return numbered(0)
      ?? buttons.find((b) => b.classList.contains("back"))
      ?? [...root.querySelectorAll("button")].find((b) => !b.disabled && (b.matches("[data-back]") || /^back\b/i.test(b.textContent.trim())));
  }
  return numbered(key);
}
