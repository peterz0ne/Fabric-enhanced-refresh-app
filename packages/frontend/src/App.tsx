//-----------------------------------------------------------------------
// <copyright company="Microsoft Corporation">
//        Copyright (c) Microsoft Corporation.  All rights reserved.
//        Licensed under the MIT license. See LICENSE file in the project root for full license information.
// </copyright>
//-----------------------------------------------------------------------

import { DatabaseZap, Moon, Settings, Sun } from 'lucide-react';
import { useState } from 'react';

import { useTheme } from './hooks/theme.context';
import { applyColorTheme, savedColorTheme } from './lib/colorTheme';
import { cn } from './lib/utils';
import { ModelPicker, type Target } from './refresh/ModelPicker';
import { RefreshForm } from './refresh/RefreshForm';
import { RunHistory } from './refresh/RunHistory';
import { SettingsPage } from './SettingsPage';

const TABS = [
  ['refresh', 'Refresh'],
  ['history', 'Run history'],
] as const;

function App() {
  const { isDark, toggleTheme } = useTheme();
  const [target, setTarget] = useState<Target | null>(null);
  const [reload, setReload] = useState(0);
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('refresh');
  const [showSettings, setShowSettings] = useState(false);
  const [colorTheme, setColorTheme] = useState(savedColorTheme);

  function chooseColorTheme(id: string) {
    applyColorTheme(id);
    setColorTheme(id);
  }

  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b border-border bg-card px-300 sm:px-500">
        <div className="flex items-center gap-200 py-300 sm:gap-300">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <DatabaseZap aria-hidden className="icon-size-300" />
          </span>
          <div className="min-w-0">
            <h1 className="font-heading text-400 font-semibold">
              Enhanced refresh
            </h1>
            <p className="truncate text-200 text-muted-foreground">
              {target
                ? `${target.workspace.name} / ${target.model.name}`
                : 'Semantic model refresh'}
            </p>
          </div>
          <button
            type="button"
            className={cn(
              'ml-auto flex size-8 shrink-0 pointer-coarse:size-11 items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-ring',
              showSettings
                ? 'bg-highlight text-highlight-foreground'
                : 'hover:bg-accent'
            )}
            aria-label="Settings"
            aria-pressed={showSettings}
            onClick={() => setShowSettings((value) => !value)}
          >
            <Settings aria-hidden className="icon-size-200" />
          </button>
          <button
            type="button"
            className="flex size-8 shrink-0 pointer-coarse:size-11 items-center justify-center rounded-md hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
            aria-label={isDark ? 'Use light theme' : 'Use dark theme'}
            onClick={toggleTheme}
          >
            {isDark ? (
              <Sun aria-hidden className="icon-size-200" />
            ) : (
              <Moon aria-hidden className="icon-size-200" />
            )}
          </button>
        </div>
        <nav className="flex gap-200" aria-label="Sections">
          {TABS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-current={!showSettings && tab === id ? 'page' : undefined}
              className={cn(
                'border-b-2 px-200 py-200 text-[length:var(--text-300)] max-sm:flex-1 pointer-coarse:min-h-11 focus-visible:outline-2 focus-visible:outline-ring',
                !showSettings && tab === id
                  ? 'border-brand font-semibold'
                  : 'border-transparent text-muted-foreground hover:border-input'
              )}
              onClick={() => {
                setTab(id);
                setShowSettings(false);
              }}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-col gap-400 p-300 sm:p-500">
        {showSettings && (
          <SettingsPage
            colorTheme={colorTheme}
            onColorThemeChange={chooseColorTheme}
          />
        )}
        <div className={showSettings ? 'hidden' : 'flex flex-col gap-400'}>
          <ModelPicker onSelect={setTarget} />
          {!target && (
            <p className="text-300 text-muted-foreground">
              Select a workspace and a semantic model to continue.
            </p>
          )}
          {target && (
            <>
              {/* Both stay mounted so switching tabs keeps the form and polling. */}
              <div hidden={tab !== 'refresh'}>
                <RefreshForm
                  key={target.model.id}
                  target={target}
                  onStarted={() => setReload((value) => value + 1)}
                />
              </div>
              <div hidden={tab !== 'history'}>
                <RunHistory
                  key={target.model.id}
                  target={target}
                  reload={reload}
                />
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
