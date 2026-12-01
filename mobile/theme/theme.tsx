import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, PropsWithChildren, useContext, useEffect, useMemo, useState } from "react";
import { ColorSchemeName, useColorScheme } from "react-native";

import { AppColors, darkColors, lightColors } from "@/theme/colors";

export type ThemePreference = "system" | "light" | "dark";
type ResolvedTheme = "light" | "dark";
type ThemeContextValue = {
  colors: AppColors;
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setPreference: (preference: ThemePreference) => void;
};

const STORAGE_KEY = "vendimia-theme-preference";
const ThemeContext = createContext<ThemeContextValue | null>(null);
const resolveTheme = (preference: ThemePreference, systemTheme: ColorSchemeName | null): ResolvedTheme =>
  preference === "system" ? (systemTheme === "dark" ? "dark" : "light") : preference;

export function ThemeProvider({ children }: PropsWithChildren) {
  const systemTheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>("system");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((stored) => {
      if (stored === "system" || stored === "light" || stored === "dark") setPreferenceState(stored);
    }).catch(() => undefined);
  }, []);

  const setPreference = (next: ThemePreference) => {
    setPreferenceState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => undefined);
  };
  const resolvedTheme = resolveTheme(preference, systemTheme);
  const value = useMemo<ThemeContextValue>(() => ({
    colors: resolvedTheme === "dark" ? darkColors : lightColors,
    preference, resolvedTheme, setPreference
  }), [preference, resolvedTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme debe usarse dentro de ThemeProvider");
  return value;
}
