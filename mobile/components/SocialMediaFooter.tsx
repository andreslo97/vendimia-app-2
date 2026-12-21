import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";

import { ChurchSocialLink, getChurchSocialLinks } from "@/services/socialLinksService";
import { AppColors } from "@/theme/colors";
import { useTheme } from "@/theme/theme";

const socialBrand = (link: ChurchSocialLink, dark: boolean): { icon: keyof typeof Ionicons.glyphMap; color: string; priority: number } => {
  const key = `${link.platform_key} ${link.label}`.toLowerCase();
  if (key.includes("instagram")) return { icon: "logo-instagram", color: "#E4405F", priority: 1 };
  if (key.includes("youtube")) return { icon: "logo-youtube", color: "#FF0000", priority: 2 };
  if (key.includes("facebook")) return { icon: "logo-facebook", color: "#1877F2", priority: 3 };
  if (key.includes("whatsapp")) return { icon: "logo-whatsapp", color: "#25D366", priority: 4 };
  if (key.includes("tiktok")) return { icon: "logo-tiktok", color: dark ? "#FFFFFF" : "#111111", priority: 5 };
  return { icon: "globe-outline", color: "#F47A27", priority: 10 };
};

export function SocialMediaFooter() {
  const { colors, resolvedTheme } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [links, setLinks] = useState<ChurchSocialLink[]>([]);

  useEffect(() => {
    getChurchSocialLinks().then(setLinks).catch(() => setLinks([]));
  }, []);

  const visibleLinks = useMemo(() => links
    .map((link) => ({ link, brand: socialBrand(link, resolvedTheme === "dark") }))
    .sort((left, right) => left.brand.priority - right.brand.priority)
    .slice(0, 4), [links, resolvedTheme]);

  if (!visibleLinks.length) return null;

  return (
    <View style={styles.bar}>
      {visibleLinks.map(({ link, brand }) => (
        <Pressable
          accessibilityLabel={`Abrir ${link.label}`}
          key={link.id}
          onPress={() => Linking.openURL(link.url)}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
          <Ionicons color={brand.color} name={brand.icon} size={25} />
        </Pressable>
      ))}
    </View>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  bar: { width: "100%", minHeight: 62, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 22, flexDirection: "row", alignItems: "center", justifyContent: "space-evenly", backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line },
  button: { width: 48, height: 44, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  pressed: { opacity: 0.65, transform: [{ scale: 0.94 }] }
});
