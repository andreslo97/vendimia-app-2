import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Image, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Calendar, DateData, LocaleConfig } from "react-native-calendars";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EventItem } from "@/services/homeService";
import { useAuth } from "@/hooks/use-auth";
import { getPreferredChurchLocation } from "@/services/churchPreferenceService";
import { getChurchLocationsData } from "@/services/churchLocationsService";
import { supabase } from "@/services/supabase";
import { AppColors } from "@/theme/colors";
import { fonts } from "@/theme/fonts";
import { useTheme } from "@/theme/theme";
import { getColombiaDate } from "@/utils/colombiaDateTime";
import { runRefresh } from "@/utils/refresh";

LocaleConfig.locales.es = { monthNames: ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"], monthNamesShort: ["Ene.", "Feb.", "Mar.", "Abr.", "May.", "Jun.", "Jul.", "Ago.", "Sept.", "Oct.", "Nov.", "Dic."], dayNames: ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"], dayNamesShort: ["Dom.", "Lun.", "Mar.", "Mié.", "Jue.", "Vie.", "Sáb."], today: "Hoy" };
LocaleConfig.defaultLocale = "es";

type Filter = "Todos" | "Jóvenes" | "Familia" | "Iglesia";
const filters: Filter[] = ["Todos", "Jóvenes", "Familia", "Iglesia"];
const formatShortDate = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return value;
  return new Intl.DateTimeFormat("es-CO", { weekday: "short", day: "numeric", month: "long" }).format(new Date(year, month - 1, day));
};

export default function EventsScreen() {
  const insets = useSafeAreaInsets();
  const { colors, resolvedTheme } = useTheme();
  const styles = useMemo(() => createStyles(colors, resolvedTheme), [colors, resolvedTheme]);
  const { user } = useAuth();
  const [items, setItems] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<Filter>("Todos");
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(getColombiaDate());
  const [preferredLocationId, setPreferredLocationId] = useState<number | null>(null);
  const [preferredLocationName, setPreferredLocationName] = useState<string | null>(null);
  const [showAllLocations, setShowAllLocations] = useState(false);

  const load = async () => {
    const current = await supabase.from("events").select("id,location_id,title,description,event_date,event_time,location,maps_url,image_url,background_color,accent_color").eq("is_active", true).order("event_date", { ascending: true });
    if (!current.error) {
      setItems(current.data ?? []);
      return;
    }
    const legacy = await supabase.from("events").select("id,title,description,event_date,event_time,location,maps_url,image_url,background_color,accent_color").eq("is_active", true).order("event_date", { ascending: true });
    if (legacy.error) throw legacy.error;
    setItems(legacy.data ?? []);
  };
  useEffect(() => { load().finally(() => setLoading(false)); }, []);
  useEffect(() => {
    if (!user?.id) return;
    Promise.all([getPreferredChurchLocation(user.id), getChurchLocationsData()]).then(([locationId, locationData]) => {
      setPreferredLocationId(locationId);
      setPreferredLocationName(locationData.locations.find((location) => location.id === locationId)?.name ?? null);
    }).catch(() => undefined);
  }, [user?.id]);
  const refresh = async () => { setRefreshing(true); await runRefresh(load).finally(() => setRefreshing(false)); };

  const visibleItems = useMemo(() => items.filter((item) => {
    if (!showAllLocations && preferredLocationId && item.location_id != null && item.location_id !== preferredLocationId) return false;
    if (calendarOpen && selectedDate !== getColombiaDate()) return item.event_date === selectedDate;
    if (filter === "Todos") return true;
    return `${item.title ?? ""} ${item.description ?? ""}`.toLocaleLowerCase("es").includes(filter.toLocaleLowerCase("es"));
  }), [calendarOpen, filter, items, preferredLocationId, selectedDate, showAllLocations]);

  const markedDates = useMemo(() => {
    const marked: Record<string, { marked?: boolean; dotColor?: string; selected?: boolean; selectedColor?: string; selectedTextColor?: string }> = {};
    items.forEach((item) => { if (item.event_date) marked[item.event_date] = { marked: true, dotColor: colors.gold }; });
    marked[selectedDate] = { ...marked[selectedDate], selected: true, selectedColor: colors.gold, selectedTextColor: "#FFFFFF" };
    return marked;
  }, [colors.gold, items, selectedDate]);

  if (loading) return <View style={styles.center}><ActivityIndicator color={colors.gold} /></View>;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]} refreshControl={<RefreshControl colors={[colors.gold]} tintColor={colors.gold} refreshing={refreshing} onRefresh={refresh} />}>
      <View style={[styles.topBar, { paddingTop: insets.top + 10 }]}>
        <Text style={styles.topBarTitle}>Eventos</Text>
        <Pressable onPress={() => setCalendarOpen((current) => !current)} style={styles.calendarButton}><Ionicons name={calendarOpen ? "close" : "calendar-outline"} color={colors.gold} size={22} /></Pressable>
      </View>

      <View style={styles.hero}>
        <View style={styles.heroOrb} />
        <Ionicons name="calendar-clear-outline" color="#FFFFFF" size={38} />
        <Text style={styles.heroTitle}>Eventos</Text>
        <Text style={styles.heroSubtitle}>Conéctate, participa y{`\n`}crece en comunidad</Text>
        <Ionicons name="people" color="rgba(255,255,255,0.24)" size={140} style={styles.heroPeople} />
      </View>

      {calendarOpen ? (
        <View style={styles.calendarWrap}><Calendar current={selectedDate} firstDay={1} markedDates={markedDates} onDayPress={(day: DateData) => setSelectedDate(day.dateString)} theme={{ calendarBackground: colors.cardDark, monthTextColor: colors.text, textMonthFontFamily: fonts.extraBold, arrowColor: colors.gold, todayTextColor: colors.gold, dayTextColor: colors.text, textDayFontFamily: fonts.medium, textDayHeaderFontFamily: fonts.bold, textSectionTitleColor: colors.textSecondary, textDisabledColor: colors.line, selectedDayBackgroundColor: colors.gold, selectedDayTextColor: "#FFFFFF" }} /></View>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        {filters.map((item) => <Pressable key={item} onPress={() => setFilter(item)} style={[styles.filterChip, filter === item && styles.filterChipActive]}><Text style={[styles.filterText, filter === item && styles.filterTextActive]}>{item}</Text></Pressable>)}
      </ScrollView>

      {preferredLocationId && preferredLocationName ? (
        <Pressable onPress={() => setShowAllLocations((current) => !current)} style={styles.locationFilter}>
          <Ionicons color={colors.gold} name={showAllLocations ? "globe-outline" : "location-outline"} size={17} />
          <Text style={styles.locationFilterText}>{showAllLocations ? "Mostrando todas las sedes" : `Mi sede: ${preferredLocationName}`}</Text>
          <Text style={styles.locationFilterAction}>{showAllLocations ? "Usar mi sede" : "Ver todas"}</Text>
        </Pressable>
      ) : null}

      <View style={styles.list}>
        {visibleItems.length ? visibleItems.map((item, index) => (
          <Pressable key={`${item.id ?? item.title}-${index}`} onPress={() => item.maps_url && Linking.openURL(item.maps_url)} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
            {item.image_url ? <Image source={{ uri: item.image_url }} style={styles.cardImage} /> : <View style={styles.cardFallback}><Ionicons name="people" color={colors.gold} size={34} /></View>}
            <View style={styles.cardBody}>
              <Text numberOfLines={2} style={styles.cardTitle}>{item.title || "Encuentro Vendimia"}</Text>
              {item.event_date ? <View style={styles.metaRow}><Ionicons name="calendar-outline" color={colors.gold} size={15} /><Text style={styles.meta}>{formatShortDate(item.event_date)}{item.event_time ? ` · ${item.event_time}` : ""}</Text></View> : null}
              {item.location ? <View style={styles.metaRow}><Ionicons name="location-outline" color={colors.gold} size={15} /><Text numberOfLines={1} style={styles.meta}>{item.location}</Text></View> : null}
              <View style={styles.details}><Text style={styles.detailsText}>{item.maps_url ? "Ver ubicación" : "Ver detalles"}</Text><Ionicons name="arrow-forward" color={colors.gold} size={16} /></View>
            </View>
          </Pressable>
        )) : <View style={styles.empty}><Ionicons name="calendar-outline" color={colors.gold} size={28} /><Text style={styles.emptyTitle}>No hay eventos en esta categoría</Text><Text style={styles.emptyText}>Prueba seleccionando “Todos”.</Text></View>}
      </View>
    </ScrollView>
  );
}

const createStyles = (colors: AppColors, mode: "light" | "dark") => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background }, center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }, content: { gap: 18 },
  topBar: { minHeight: 72, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20 }, topBarTitle: { color: colors.text, fontSize: 25, fontFamily: fonts.black }, calendarButton: { width: 45, height: 45, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line },
  hero: { minHeight: 170, backgroundColor: mode === "dark" ? "#A83A12" : "#FF6512", paddingHorizontal: 24, paddingVertical: 24, overflow: "hidden" }, heroOrb: { position: "absolute", width: 330, height: 180, borderRadius: 165, backgroundColor: mode === "dark" ? "#D15A1D" : "#FFAA35", right: -110, bottom: -90, transform: [{ rotate: "-9deg" }] }, heroTitle: { color: "#FFFFFF", fontSize: 31, fontFamily: fonts.black, marginTop: 5 }, heroSubtitle: { color: "rgba(255,255,255,0.94)", fontSize: 15, lineHeight: 21, fontFamily: fonts.medium, marginTop: 2 }, heroPeople: { position: "absolute", right: 14, bottom: -32 },
  calendarWrap: { marginHorizontal: 18, borderRadius: 24, overflow: "hidden", borderWidth: 1, borderColor: colors.line, backgroundColor: colors.cardDark, paddingVertical: 5 }, filters: { paddingHorizontal: 18, gap: 9 }, filterChip: { minHeight: 42, paddingHorizontal: 20, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line }, filterChipActive: { backgroundColor: colors.gold, borderColor: colors.line }, filterText: { color: colors.text, fontSize: 13, fontFamily: fonts.bold }, filterTextActive: { color: "#FFFFFF" },
  locationFilter: { marginHorizontal: 18, minHeight: 48, paddingHorizontal: 14, borderRadius: 17, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line }, locationFilterText: { flex: 1, color: colors.text, fontSize: 11, fontFamily: fonts.bold }, locationFilterAction: { color: colors.gold, fontSize: 10, fontFamily: fonts.extraBold },
  list: { paddingHorizontal: 18, gap: 12 }, card: { minHeight: 145, borderRadius: 24, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line, padding: 10, flexDirection: "row", gap: 13, shadowColor: "#000", shadowOpacity: 0.07, shadowRadius: 14, shadowOffset: { width: 0, height: 7 }, elevation: 3 }, cardImage: { width: 118, minHeight: 125, borderRadius: 18, resizeMode: "cover" }, cardFallback: { width: 118, minHeight: 125, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: colors.orangeSoft }, cardBody: { flex: 1, paddingVertical: 4, gap: 7 }, cardTitle: { color: colors.text, fontSize: 17, lineHeight: 21, fontFamily: fonts.extraBold }, metaRow: { flexDirection: "row", alignItems: "center", gap: 5 }, meta: { flex: 1, color: colors.textSecondary, fontSize: 11, lineHeight: 15, fontFamily: fonts.medium, textTransform: "capitalize" }, details: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: "auto" }, detailsText: { color: colors.gold, fontSize: 12, fontFamily: fonts.extraBold }, pressed: { opacity: 0.84, transform: [{ scale: 0.99 }] }, empty: { borderRadius: 24, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line, padding: 28, alignItems: "center", gap: 7 }, emptyTitle: { color: colors.text, fontSize: 15, fontFamily: fonts.bold }, emptyText: { color: colors.textSecondary, fontSize: 12, fontFamily: fonts.regular }
});
