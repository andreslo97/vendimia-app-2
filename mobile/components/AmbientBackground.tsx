import { Ionicons } from "@expo/vector-icons";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { AppColors } from "@/theme/colors";
import { useTheme } from "@/theme/theme";

export function AmbientBackground() {
  const { colors, resolvedTheme } = useTheme();
  const styles = useMemo(() => createStyles(colors, resolvedTheme), [colors, resolvedTheme]);

  return (
    <View pointerEvents="none" style={styles.layer}>
      <View style={styles.orbTop} />
      <Ionicons color={colors.gold} name="leaf-outline" size={156} style={styles.leafTop} />
      <View style={styles.arcLeft} />
      <Ionicons color={colors.gold} name="sparkles-outline" size={48} style={styles.sparkles} />
      <View style={styles.bottomBotanical}>
        <Ionicons color={colors.gold} name="flower-outline" size={126} style={styles.bottomFlower} />
        <View style={[styles.grapeDot, styles.grapeDotOne]} />
        <View style={[styles.grapeDot, styles.grapeDotTwo]} />
        <View style={[styles.grapeDot, styles.grapeDotThree]} />
      </View>
      <View style={styles.orbBottom} />
    </View>
  );
}

const createStyles = (colors: AppColors, mode: "light" | "dark") => StyleSheet.create({
  layer: { ...StyleSheet.absoluteFill, overflow: "hidden" },
  orbTop: { position: "absolute", width: 280, height: 280, borderRadius: 140, right: -174, top: 105, backgroundColor: colors.orangeSoft, opacity: mode === "dark" ? 0.16 : 0.32 },
  leafTop: { position: "absolute", right: -55, top: 160, opacity: mode === "dark" ? 0.045 : 0.075, transform: [{ rotate: "-18deg" }] },
  arcLeft: { position: "absolute", width: 330, height: 330, borderRadius: 165, left: -275, top: "46%", borderWidth: 34, borderColor: colors.orangeSoft, opacity: mode === "dark" ? 0.12 : 0.24 },
  sparkles: { position: "absolute", right: -4, top: "62%", opacity: mode === "dark" ? 0.055 : 0.085, transform: [{ rotate: "12deg" }] },
  bottomBotanical: { position: "absolute", left: -34, bottom: -24, width: 180, height: 180, opacity: mode === "dark" ? 0.07 : 0.11, transform: [{ rotate: "18deg" }] },
  bottomFlower: { position: "absolute", left: 0, bottom: 0 },
  grapeDot: { position: "absolute", borderRadius: 999, backgroundColor: colors.gold },
  grapeDotOne: { width: 18, height: 18, left: 88, bottom: 38 },
  grapeDotTwo: { width: 12, height: 12, left: 107, bottom: 27 },
  grapeDotThree: { width: 9, height: 9, left: 83, bottom: 18 },
  orbBottom: { position: "absolute", width: 150, height: 150, borderRadius: 75, right: -102, bottom: 68, backgroundColor: colors.gold, opacity: mode === "dark" ? 0.045 : 0.065 }
});
