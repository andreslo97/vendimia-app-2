import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/hooks/use-auth";
import { getPreferredChurchLocation } from "@/services/churchPreferenceService";
import { getChurchLocationsData } from "@/services/churchLocationsService";
import { getChurchSocialLinks } from "@/services/socialLinksService";
import { AppColors } from "@/theme/colors";
import { fonts } from "@/theme/fonts";
import { useTheme } from "@/theme/theme";

export function FloatingWhatsApp() {
  const { session } = useAuth();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [url, setUrl] = useState<string | null>(null);
  const [showMessage, setShowMessage] = useState(true);

  useEffect(() => {
    if (!session) {
      setUrl(null);
      return;
    }

    Promise.all([getChurchSocialLinks(), getChurchLocationsData(), getPreferredChurchLocation(session.user.id)])
      .then(([links, locationData, preferredLocationId]) => {
        const whatsapp = links.find((link) => `${link.platform_key} ${link.label}`.toLowerCase().includes("whatsapp"));
        const preferredLocation = locationData.locations.find((location) => location.id === preferredLocationId);
        setUrl(preferredLocation?.whatsapp_url || whatsapp?.url || null);
      })
      .catch(() => setUrl(null));
  }, [session]);

  if (!session || !url) return null;

  const openWhatsApp = () => Linking.openURL(url);

  return (
    <View pointerEvents="box-none" style={[styles.layer, { bottom: insets.bottom + 82 }]}>
      {showMessage ? (
        <View style={styles.message}>
          <Pressable accessibilityLabel="Cerrar mensaje" hitSlop={10} onPress={() => setShowMessage(false)} style={styles.close}>
            <Ionicons color={colors.textSecondary} name="close" size={16} />
          </Pressable>
          <Text style={styles.messageTitle}>¿Quieres hablar con nosotros?</Text>
          <Text style={styles.messageBody}>Escríbenos por WhatsApp</Text>
        </View>
      ) : null}
      <Pressable accessibilityLabel="Abrir WhatsApp de Iglesia Vendimia" onPress={openWhatsApp} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        <Ionicons color="#FFFFFF" name="logo-whatsapp" size={30} />
      </Pressable>
    </View>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  layer: { position: "absolute", right: 16, zIndex: 100, flexDirection: "row", alignItems: "flex-end", gap: 10 },
  message: { maxWidth: 220, minHeight: 72, paddingHorizontal: 15, paddingVertical: 13, paddingRight: 34, borderRadius: 18, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line, shadowColor: "#000000", shadowOpacity: 0.16, shadowRadius: 15, shadowOffset: { width: 0, height: 7 }, elevation: 8 },
  close: { position: "absolute", right: 10, top: 9 },
  messageTitle: { color: colors.text, fontFamily: fonts.extraBold, fontSize: 12, lineHeight: 17 },
  messageBody: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 11, lineHeight: 16, marginTop: 2 },
  button: { width: 58, height: 58, borderRadius: 29, alignItems: "center", justifyContent: "center", backgroundColor: "#25D366", borderWidth: 3, borderColor: colors.cardDark, shadowColor: "#0E8F42", shadowOpacity: 0.28, shadowRadius: 12, shadowOffset: { width: 0, height: 7 }, elevation: 9 },
  pressed: { transform: [{ scale: 0.95 }], opacity: 0.9 }
});
