import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState, useMemo } from "react";
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PdfViewer } from "@/components/PdfViewer";
import { useAuth } from "@/hooks/use-auth";
import { DiscipleshipMaterial, getDiscipleshipMaterialById, getMaterialSignedUrl } from "@/services/discipleshipService";
import { AppColors } from "@/theme/colors";
import { useTheme } from "@/theme/theme";

const canViewMaterial = (role: string | null | undefined, allowedRole: string) =>
  role === "super_admin" || role === allowedRole;

export default function MaterialViewerScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { loading: authLoading, profile } = useAuth();
  const [material, setMaterial] = useState<DiscipleshipMaterial | null>(null);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;

    const load = async () => {
      const materialId = Number(id);
      if (!materialId) return;

      const nextMaterial = await getDiscipleshipMaterialById(materialId);
      setMaterial(nextMaterial);

      if (!nextMaterial) return;

      if (!canViewMaterial(profile?.role, nextMaterial.allowed_role)) {
        Alert.alert("Acceso restringido", "Necesitas ser líder para ver este contenido.", [
          {
            text: "Aceptar",
            onPress: () => router.replace("/discipulado/material")
          }
        ]);
        return;
      }

      setSignedUrl(await getMaterialSignedUrl(nextMaterial));
    };

    setLoading(true);
    load()
      .catch((error) => {
        Alert.alert("Error", error instanceof Error ? error.message : "No fue posible cargar el material.");
      })
      .finally(() => setLoading(false));
  }, [authLoading, id, profile?.role]);

  const openExternal = async () => {
    if (signedUrl) await Linking.openURL(signedUrl);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.gold} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 10, minHeight: insets.top + 64 }]}>
        <Pressable onPress={() => router.replace("/discipulado/material")} style={styles.iconButton}>
          <Ionicons name="arrow-back" color="#FFFFFF" size={22} />
        </Pressable>
        <View style={styles.titleWrap}>
          <Text style={styles.kicker}>MATERIAL DE FORMACIÓN</Text>
          {material?.title ? <Text numberOfLines={1} style={styles.title}>{material.title}</Text> : null}
        </View>
        <Pressable disabled={!signedUrl} onPress={openExternal} style={styles.iconButton}>
          <Ionicons name="open-outline" color="#FFFFFF" size={22} />
        </Pressable>
      </View>

      {signedUrl ? <PdfViewer url={signedUrl} /> : null}
    </View>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  header: { paddingHorizontal: 14, paddingBottom: 12, flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#242422" },
  iconButton: { width: 44, height: 44, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "#343431", borderWidth: 1, borderColor: "rgba(255,255,255,0.12)" },
  titleWrap: { flex: 1 },
  kicker: { color: colors.gold, fontSize: 9, letterSpacing: 1.3, fontWeight: "800", marginBottom: 2 },
  title: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" }
});
