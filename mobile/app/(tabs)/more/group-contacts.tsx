import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState, useMemo } from "react";
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChurchGroupContactsData, getChurchGroupContactsData } from "@/services/churchGroupContactsService";
import { useAuth } from "@/hooks/use-auth";
import { getPreferredChurchLocation } from "@/services/churchPreferenceService";
import { getChurchLocationsData } from "@/services/churchLocationsService";
import { AppColors } from "@/theme/colors";
import { useTheme } from "@/theme/theme";
import { fonts } from "@/theme/fonts";
import { runRefresh } from "@/utils/refresh";

export default function GroupContactsScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [data, setData] = useState<ChurchGroupContactsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [preferredLocationId, setPreferredLocationId] = useState<number | null>(null);
  const [preferredLocationName, setPreferredLocationName] = useState<string | null>(null);
  const [showAllLocations, setShowAllLocations] = useState(false);

  const load = async () => setData(await getChurchGroupContactsData());

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    Promise.all([getPreferredChurchLocation(user.id), getChurchLocationsData()]).then(([locationId, locations]) => {
      setPreferredLocationId(locationId);
      setPreferredLocationName(locations.locations.find((location) => location.id === locationId)?.name ?? null);
    }).catch(() => undefined);
  }, [user?.id]);

  const visibleContacts = data?.contacts.filter((contact) => showAllLocations || !preferredLocationId || contact.location_id == null || contact.location_id === preferredLocationId) ?? [];

  const refresh = async () => {
    setRefreshing(true);
    await runRefresh(load).finally(() => setRefreshing(false));
  };

  const openEmail = async (email?: string | null) => {
    if (!email) return;
    await Linking.openURL(`mailto:${email}`);
  };

  const openPhone = async (phone?: string | null) => {
    if (!phone) return;
    await Linking.openURL(`tel:${phone}`);
  };

  if (loading) {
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
      <Pressable onPress={() => router.replace("/(tabs)/more")} style={styles.backButton}>
        <Ionicons name="arrow-back" color={colors.text} size={22} />
      </Pressable>

      {data?.header ? (
        <View style={styles.header}>
          <View style={styles.headerIcon}><Ionicons name="people-outline" color={colors.gold} size={25} /></View>
          <Text style={styles.kicker}>GRUPOS PEQUEÑOS</Text>
          {data.header.screen_title ? <Text style={styles.title}>{data.header.screen_title}</Text> : null}
          {data.header.subtitle ? <Text style={styles.subtitle}>{data.header.subtitle}</Text> : null}
        </View>
      ) : null}

      {preferredLocationId && preferredLocationName ? (
        <Pressable onPress={() => setShowAllLocations((current) => !current)} style={styles.locationFilter}>
          <Ionicons color={colors.gold} name={showAllLocations ? "globe-outline" : "location-outline"} size={18} />
          <Text style={styles.locationFilterText}>{showAllLocations ? "Grupos de todas las sedes" : `Mi sede: ${preferredLocationName}`}</Text>
          <Text style={styles.locationFilterAction}>{showAllLocations ? "Usar mi sede" : "Ver todas"}</Text>
        </Pressable>
      ) : null}

      {visibleContacts.length ? (
        <View style={styles.list}>
          {visibleContacts.map((contact, index) => (
            <View key={contact.id} style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.cardNumber}>{String(index + 1).padStart(2, "0")}</Text>
                <View style={styles.cardTitleWrap}>
                  <Text style={styles.groupName}>{contact.group_name}</Text>
                  <Text style={styles.contactName}>{contact.contact_name}</Text>
                </View>
                <Ionicons name="arrow-forward" color={colors.gold} size={20} />
              </View>

              <View style={styles.actions}>
                {contact.phone ? (
                  <Pressable onPress={() => openPhone(contact.phone)} style={styles.primaryAction}>
                    <Ionicons name="call-outline" color="#FFFFFF" size={18} />
                    <Text style={styles.primaryActionText}>Llamar</Text>
                  </Pressable>
                ) : null}
                {contact.email ? (
                  <Pressable onPress={() => openEmail(contact.email)} style={styles.secondaryAction}>
                    <Ionicons name="mail-outline" color={colors.text} size={18} />
                    <Text style={styles.secondaryActionText}>Escribir</Text>
                  </Pressable>
                ) : null}
              </View>

              {contact.notes ? <Text style={styles.notes}>{contact.notes}</Text> : null}
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.emptyCard}>
          <Ionicons name="people-outline" color={colors.gold} size={28} />
          <Text style={styles.emptyText}>No hay contactos disponibles por ahora.</Text>
        </View>
      )}
    </ScrollView>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  content: { paddingHorizontal: 20, gap: 16 },
  backButton: { width: 44, height: 44, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line },
  header: { borderRadius: 28, backgroundColor: "#242422", padding: 24, gap: 7 },
  headerIcon: { width: 48, height: 48, borderRadius: 18, backgroundColor: "#343431", alignItems: "center", justifyContent: "center", marginBottom: 14 },
  kicker: { color: colors.gold, fontSize: 12, letterSpacing: 2, fontFamily: fonts.extraBold },
  title: { color: "#FFFFFF", fontSize: 35, lineHeight: 39, fontFamily: fonts.black },
  subtitle: { color: "#D6D2C8", fontSize: 15, lineHeight: 22, fontFamily: fonts.medium },
  list: { gap: 12 },
  locationFilter: { minHeight: 50, paddingHorizontal: 14, borderRadius: 18, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line },
  locationFilterText: { flex: 1, color: colors.text, fontSize: 11, fontFamily: fonts.bold },
  locationFilterAction: { color: colors.gold, fontSize: 10, fontFamily: fonts.extraBold },
  card: { borderRadius: 20, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line, padding: 18, gap: 14 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  cardNumber: { width: 28, color: colors.gold, fontSize: 12, fontFamily: fonts.extraBold },
  cardTitleWrap: { flex: 1, gap: 2 },
  groupName: { color: colors.text, fontSize: 19, lineHeight: 23, fontFamily: fonts.extraBold },
  contactName: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: fonts.medium },
  actions: { flexDirection: "row", gap: 10 },
  primaryAction: { minHeight: 42, borderRadius: 21, backgroundColor: colors.gold, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 },
  primaryActionText: { color: "#FFFFFF", fontSize: 12, fontFamily: fonts.extraBold },
  secondaryAction: { minHeight: 42, borderRadius: 21, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 },
  secondaryActionText: { color: colors.text, fontSize: 12, fontFamily: fonts.extraBold },
  notes: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, fontFamily: fonts.regular },
  emptyCard: { borderRadius: 16, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line, padding: 18, alignItems: "center", gap: 10 },
  emptyText: { color: colors.textSecondary, fontSize: 14, textAlign: "center", fontFamily: fonts.medium }
});
