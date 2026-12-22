import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState, useMemo } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/hooks/use-auth";
import { DiscipleshipMaterial, getDiscipleshipMaterials } from "@/services/discipleshipService";
import { AppColors } from "@/theme/colors";
import { useTheme } from "@/theme/theme";
import { runRefresh } from "@/utils/refresh";

const canViewLeadershipMaterial = (role?: string | null) => role === "lider" || role === "super_admin";

export default function MaterialScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const { loading: authLoading, profile } = useAuth();
  const [materials, setMaterials] = useState<DiscipleshipMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => setMaterials(await getDiscipleshipMaterials());

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const refresh = async () => {
    setRefreshing(true);
    await runRefresh(load).finally(() => setRefreshing(false));
  };

  if (loading || authLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.gold} />
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 96 }]}
      refreshControl={<RefreshControl colors={[colors.gold]} progressBackgroundColor={colors.cardDark} refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}
      style={styles.screen}
    >
      <Pressable onPress={() => router.replace("/(tabs)/discipulado")} style={styles.backButton}>
        <Ionicons name="arrow-back" color={colors.text} size={22} />
      </Pressable>

      <View style={styles.header}>
        <View style={styles.headerIcon}><Ionicons name="documents-outline" color={colors.gold} size={25} /></View>
        <Text style={styles.kicker}>FORMACIÓN DE LÍDERES</Text>
        <Text style={styles.headerTitle}>Material de discipulado</Text>
        <Text style={styles.headerSubtitle}>Recursos preparados para acompañar y fortalecer tu liderazgo.</Text>
      </View>

      {canViewLeadershipMaterial(profile?.role) ? (
        materials.map((material, index) => (
          <Pressable
            key={material.id}
            onPress={() =>
              router.push({
                pathname: "/discipulado/material/[id]",
                params: { id: String(material.id) }
              } as never)
            }
            style={styles.card}
          >
            <Text style={styles.cardNumber}>{String(index + 1).padStart(2, "0")}</Text>
            <View style={styles.iconBubble}>
              <Ionicons name="document-text" color="#FFFFFF" size={24} />
            </View>
            <View style={styles.flex}>
              {material.title ? <Text style={styles.title}>{material.title}</Text> : null}
              {material.description ? <Text style={styles.body}>{material.description}</Text> : null}
            </View>
            <Ionicons name="chevron-forward" color={colors.gold} size={22} />
          </Pressable>
        ))
      ) : (
        <View style={styles.restrictedCard}>
          <View style={styles.restrictedIcon}>
            <Ionicons name="lock-closed" color={colors.gold} size={24} />
          </View>
          <Text style={styles.restrictedTitle}>Necesitas ser líder para ver este contenido.</Text>
          <Text style={styles.restrictedBody}>Si crees que deberías tener acceso, contacta al equipo de la iglesia para revisar tu perfil.</Text>
        </View>
      )}
    </ScrollView>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  content: { paddingHorizontal: 20, gap: 14 },
  backButton: { width: 44, height: 44, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line },
  header: { borderRadius: 28, backgroundColor: "#242422", padding: 24, gap: 7 },
  headerIcon: { width: 48, height: 48, borderRadius: 18, backgroundColor: "#343431", alignItems: "center", justifyContent: "center", marginBottom: 14 },
  kicker: { color: colors.gold, fontSize: 11, letterSpacing: 1.7, fontWeight: "800" },
  headerTitle: { color: "#FFFFFF", fontSize: 34, lineHeight: 38, fontWeight: "900" },
  headerSubtitle: { color: "#D6D2C8", fontSize: 15, lineHeight: 22 },
  card: { borderRadius: 22, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line, padding: 18, gap: 12, flexDirection: "row", alignItems: "center" },
  cardNumber: { color: colors.gold, width: 24, fontSize: 10, fontWeight: "800" },
  iconBubble: { width: 46, height: 46, borderRadius: 18, backgroundColor: colors.orangeSoft, alignItems: "center", justifyContent: "center" },
  flex: { flex: 1 },
  title: { color: colors.text, fontSize: 17, fontWeight: "800" },
  body: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, marginTop: 4 },
  restrictedCard: { borderRadius: 18, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line, padding: 20, gap: 10, alignItems: "center" },
  restrictedIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.cardGray, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  restrictedTitle: { color: colors.text, fontSize: 18, lineHeight: 24, fontWeight: "800", textAlign: "center" },
  restrictedBody: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, textAlign: "center" }
});
