import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Calendar, DateData, LocaleConfig } from "react-native-calendars";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EventItem } from "@/services/homeService";
import { supabase } from "@/services/supabase";
import { colors } from "@/theme/colors";
import { fonts } from "@/theme/fonts";
import { getColombiaDate } from "@/utils/colombiaDateTime";
import { runRefresh } from "@/utils/refresh";

LocaleConfig.locales.es = {
  monthNames: [
    "Enero",
    "Febrero",
    "Marzo",
    "Abril",
    "Mayo",
    "Junio",
    "Julio",
    "Agosto",
    "Septiembre",
    "Octubre",
    "Noviembre",
    "Diciembre"
  ],
  monthNamesShort: ["Ene.", "Feb.", "Mar.", "Abr.", "May.", "Jun.", "Jul.", "Ago.", "Sept.", "Oct.", "Nov.", "Dic."],
  dayNames: ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"],
  dayNamesShort: ["Dom.", "Lun.", "Mar.", "Mié.", "Jue.", "Vie.", "Sáb."],
  today: "Hoy"
};
LocaleConfig.defaultLocale = "es";

const formatEventDate = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return value;

  return new Intl.DateTimeFormat("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date(year, month - 1, day));
};

export default function EventsScreen() {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState(getColombiaDate());
  const [visibleMonth, setVisibleMonth] = useState(getColombiaDate().slice(0, 7));

  const visibleMonthItems = useMemo(
    () => items.filter((item) => item.event_date?.startsWith(visibleMonth)),
    [items, visibleMonth]
  );

  const markedDates = useMemo(() => {
    const marked: Record<
      string,
      {
        marked?: boolean;
        dotColor?: string;
        selected?: boolean;
        selectedColor?: string;
        selectedTextColor?: string;
      }
    > = {};

    items.forEach((item) => {
      if (!item.event_date) return;
      marked[item.event_date] = {
        ...marked[item.event_date],
        marked: true,
        dotColor: colors.gold
      };
    });

    marked[selectedDate] = {
      ...marked[selectedDate],
      selected: true,
      selectedColor: colors.gold,
      selectedTextColor: colors.background,
      dotColor: colors.background
    };

    return marked;
  }, [items, selectedDate]);

  const visibleMonthLabel = useMemo(() => {
    const [year, month] = visibleMonth.split("-").map(Number);
    if (!year || !month) return "";

    return new Intl.DateTimeFormat("es-CO", {
      month: "long",
      year: "numeric"
    }).format(new Date(year, month - 1, 1));
  }, [visibleMonth]);

  const load = async () => {
    const { data, error } = await supabase
      .from("events")
      .select("id,title,description,event_date,event_time,location,maps_url")
      .eq("is_active", true)
      .order("event_date", { ascending: true });
    if (error) throw error;
    setItems(data ?? []);
  };

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  const refresh = async () => {
    setRefreshing(true);
    await runRefresh(load).finally(() => setRefreshing(false));
  };

  const openMaps = async (url?: string | null) => {
    if (!url) return;
    await Linking.openURL(url);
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
      <View style={styles.calendarWrap}>
        <Calendar
          current={getColombiaDate()}
          firstDay={1}
          hideExtraDays={false}
          markedDates={markedDates}
          onDayPress={(day: DateData) => setSelectedDate(day.dateString)}
          onMonthChange={(month: DateData) => {
            setVisibleMonth(month.dateString.slice(0, 7));
            setSelectedDate(month.dateString);
          }}
          theme={{
            calendarBackground: colors.cardDark,
            monthTextColor: colors.text,
            textMonthFontFamily: fonts.extraBold,
            textMonthFontSize: 18,
            arrowColor: colors.gold,
            todayTextColor: colors.gold,
            dayTextColor: colors.text,
            textDayFontFamily: fonts.medium,
            textDayHeaderFontFamily: fonts.bold,
            textSectionTitleColor: colors.textSecondary,
            textDisabledColor: "rgba(255,255,255,0.28)",
            selectedDayBackgroundColor: colors.gold,
            selectedDayTextColor: colors.background
          }}
        />
      </View>

      <View style={styles.monthHeader}>
        <Text style={styles.monthTitle}>Eventos de {visibleMonthLabel}</Text>
        <Text style={styles.monthCount}>{visibleMonthItems.length}</Text>
      </View>

      {visibleMonthItems.length ? (
        visibleMonthItems.map((item, index) => (
          <Pressable
            key={`${item.id ?? item.title}-${index}`}
            disabled={!item.maps_url}
            onPress={() => openMaps(item.maps_url)}
            style={[styles.card, item.event_date === selectedDate && styles.cardSelected]}
          >
            {item.title ? <Text style={styles.title}>{item.title}</Text> : null}
            {item.description ? <Text style={styles.body}>{item.description}</Text> : null}
            <View style={styles.metaRow}>
              {item.event_date ? <Text style={styles.meta}>{formatEventDate(item.event_date)}</Text> : null}
              {item.event_time ? <Text style={styles.meta}>{item.event_time}</Text> : null}
            </View>
            {item.location ? <Text style={styles.meta}>{item.location}</Text> : null}
          </Pressable>
        ))
      ) : (
        <View style={styles.emptyCard}>
          <Ionicons name="calendar-outline" color={colors.gold} size={24} />
          <Text style={styles.emptyTitle}>Sin eventos este mes</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  content: { paddingHorizontal: 20, gap: 12 },
  calendarWrap: { borderRadius: 8, overflow: "hidden", borderWidth: 1, borderColor: colors.line, backgroundColor: colors.cardDark, marginBottom: 4 },
  monthHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 2 },
  monthTitle: { color: colors.text, fontSize: 18, fontFamily: fonts.extraBold, textTransform: "capitalize" },
  monthCount: { minWidth: 30, minHeight: 30, borderRadius: 15, overflow: "hidden", color: colors.background, backgroundColor: colors.gold, textAlign: "center", textAlignVertical: "center", fontSize: 13, fontFamily: fonts.black },
  card: { borderRadius: 8, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line, padding: 18, gap: 10 },
  cardSelected: { borderColor: colors.gold },
  title: { color: colors.text, fontSize: 20, fontFamily: fonts.extraBold },
  body: { color: colors.textSecondary, fontSize: 14, lineHeight: 21, fontFamily: fonts.regular },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  meta: { color: colors.gold, fontSize: 13, fontFamily: fonts.bold, textTransform: "capitalize" },
  emptyCard: { borderRadius: 8, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line, padding: 20, alignItems: "center", gap: 8 },
  emptyTitle: { color: colors.textSecondary, fontSize: 14, fontFamily: fonts.bold }
});
