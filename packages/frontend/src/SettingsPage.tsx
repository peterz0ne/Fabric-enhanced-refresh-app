import { COLOR_THEMES } from '@/lib/colorTheme';
import { ui } from '@/lib/ui';

/** A miniature of the app in one theme's colours. */
function Preview({ theme }: { theme: string }) {
  return (
    <span aria-hidden data-color-theme={theme} className="flex flex-col gap-200">
      <span className="self-start border-b-2 border-[var(--theme-line)] text-200">
        Selected tab
      </span>
      <span className="flex items-center gap-200 text-200">
        <span className="rounded-md bg-[var(--theme-button)] px-300 py-100 font-semibold text-[var(--theme-on-button)] dark:bg-[var(--theme-dark-button)] dark:text-[var(--theme-on-dark-button)]">
          Run
        </span>
        <span className="text-[var(--theme-link)] dark:text-[var(--theme-dark-link)]">
          Link
        </span>
      </span>
      <span className="h-100 w-full overflow-hidden rounded-full bg-muted">
        <span className="block h-full w-1/2 rounded-full bg-[var(--theme-line)]" />
      </span>
      <span className="rounded-sm border border-[var(--theme-line)] bg-[var(--theme-soft)] px-200 py-100 text-100 text-[var(--theme-on-soft)] dark:bg-[var(--theme-dark-soft)] dark:text-foreground">
        Selected visual
      </span>
    </span>
  );
}

export function SettingsPage({
  colorTheme,
  onColorThemeChange,
}: {
  colorTheme: string;
  onColorThemeChange: (id: string) => void;
}) {
  return (
    <section className={`${ui.card} flex flex-col gap-300`}>
      <h2 className={ui.heading}>Settings</h2>
      <fieldset className="flex flex-col gap-200">
        <legend className={ui.label}>Colour theme</legend>
        <div className="grid grid-cols-2 gap-300 md:grid-cols-3 lg:grid-cols-4">
          {COLOR_THEMES.map((theme) => (
            <label
              key={theme.value}
              className="flex cursor-pointer flex-col gap-200 rounded-lg border p-300 hover:bg-hover has-checked:border-ring has-checked:ring-2 has-checked:ring-ring"
            >
              <span className="flex items-center gap-200 text-300 font-semibold">
                <input
                  type="radio"
                  name="color-theme"
                  checked={colorTheme === theme.value}
                  onChange={() => onColorThemeChange(theme.value)}
                />
                {theme.label}
              </span>
              <Preview theme={theme.value} />
            </label>
          ))}
        </div>
      </fieldset>
      <p className="text-200 text-muted-foreground">
        The theme is remembered in this browser.
      </p>
    </section>
  );
}
