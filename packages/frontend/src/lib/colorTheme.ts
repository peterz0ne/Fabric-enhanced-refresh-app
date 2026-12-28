/** The colours of each theme are in global.css, under the same id. */
export const COLOR_THEMES = [
  { value: 'windows', label: 'Classic Blue' },
  { value: 'ocean', label: 'Ocean' },
  { value: 'midnight', label: 'Midnight and Aqua' },
  { value: 'iris', label: 'Iris' },
  { value: 'green', label: 'Green' },
  { value: 'red', label: 'Red' },
  { value: 'yellow', label: 'Yellow' },
  { value: 'teal', label: 'Teal' },
  { value: 'forest', label: 'Forest' },
  { value: 'plum', label: 'Plum and Pink' },
  { value: 'terracotta', label: 'Terracotta' },
  { value: 'mocha', label: 'Mocha' },
  { value: 'graphite', label: 'Graphite' },
];

// A display preference of this browser, not app data.
const KEY = 'enhanced-refresh.color-theme';

export function savedColorTheme(): string {
  try {
    const saved = localStorage.getItem(KEY);
    if (COLOR_THEMES.some((t) => t.value === saved)) return saved!;
  } catch {
    // Storage can be blocked in an embedded frame.
  }
  return COLOR_THEMES[0].value;
}

export function applyColorTheme(id: string): void {
  document.documentElement.dataset.colorTheme = id;
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // The choice then lasts until the page is reloaded.
  }
}
