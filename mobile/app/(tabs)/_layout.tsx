import { Ionicons } from "@expo/vector-icons";
import { Redirect, router, Tabs } from "expo-router";
import { ActivityIndicator, ColorValue, View } from "react-native";

import { useAuth } from "@/hooks/use-auth";
import { useTheme } from "@/theme/theme";

type TabIconName = keyof typeof Ionicons.glyphMap;

const tabIcon = (name: TabIconName) =>
  function Icon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} color={color as string} size={size} />;
  };

export default function TabsLayout() {
  const { session, profile, loading } = useAuth();
  const { colors: themeColors } = useTheme();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: themeColors.background }}>
        <ActivityIndicator color={themeColors.gold} />
      </View>
    );
  }

  if (!session) return <Redirect href="/auth/login" />;
  if (profile && (!profile.church_attendance_time?.trim() || profile.is_being_discipled === null)) {
    return <Redirect href="/auth/onboarding" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: themeColors.gold,
        tabBarInactiveTintColor: themeColors.textSecondary,
        tabBarActiveBackgroundColor: themeColors.orangeSoft,
        tabBarStyle: {
          backgroundColor: themeColors.tabBar,
          borderTopColor: themeColors.line,
          height: 74,
          paddingTop: 8,
          paddingBottom: 10,
          borderTopWidth: 1
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600"
        },
        tabBarItemStyle: {
          borderRadius: 18,
          marginHorizontal: 3,
          marginVertical: 3
        }
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Inicio", tabBarIcon: tabIcon("home") }} />
      <Tabs.Screen name="discipulado" options={{ title: "Devocional", tabBarIcon: tabIcon("book-outline") }} />
      <Tabs.Screen name="prayer" options={{ title: "Oración", tabBarIcon: tabIcon("flame-outline") }} />
      <Tabs.Screen name="events" options={{ title: "Eventos", tabBarIcon: tabIcon("calendar-outline") }} />
      <Tabs.Screen
        listeners={{
          tabPress: (event) => {
            event.preventDefault();
            router.replace("/(tabs)/more");
          }
        }}
        name="more"
        options={{ title: "Perfil", tabBarIcon: tabIcon("person-outline"), popToTopOnBlur: true }}
      />
    </Tabs>
  );
}
