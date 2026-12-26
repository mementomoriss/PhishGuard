"use client";

import { usePreferences } from "@/components/preferences-provider";
import { Segmented } from "@/components/ui/segmented";
import { THEMES } from "@/lib/preferences";
import { t } from "@/lib/texts";

export function PreferenceControls() {
  const { theme, setTheme } = usePreferences();
  return (
    <Segmented
      legend={t.preferences.theme}
      options={THEMES.map((value) => ({ value, label: t.preferences.themes[value] }))}
      value={theme}
      onChange={setTheme}
      showLegend
      stretch
    />
  );
}
