import {
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
  Montserrat_700Bold,
  Montserrat_800ExtraBold,
  Montserrat_900Black,
  useFonts
} from "@expo-google-fonts/montserrat";
import * as Notifications from "expo-notifications";
import { router, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef } from "react";
import { ActivityIndicator, Text, TextInput, useColorScheme, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthProvider } from "@/hooks/use-auth";
import { AmbientBackground } from "@/components/AmbientBackground";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { darkColors, lightColors } from "@/theme/colors";
import { fonts } from "@/theme/fonts";
import { ThemeProvider, useTheme } from "@/theme/theme";

const defaultTextProps = Text as typeof Text & {
  defaultProps?: { style?: unknown };
};

const defaultInputProps = TextInput as typeof TextInput & {
  defaultProps?: { style?: unknown; placeholderTextColor?: string };
};

defaultTextProps.defaultProps = {
  ...defaultTextProps.defaultProps,
  style: [{ fontFamily: fonts.regular }, defaultTextProps.defaultProps?.style]
};

defaultInputProps.defaultProps = {
  ...defaultInputProps.defaultProps,
  placeholderTextColor: "#8E8176",
  style: [{ fontFamily: fonts.regular }, defaultInputProps.defaultProps?.style]
};

function NotificationNavigation() {
  const handledResponseId = useRef<string | null>(null);

  useEffect(() => {
    const openResponse = (response: Notifications.NotificationResponse | null) => {
      if (!response || handledResponseId.current === response.notification.request.identifier) return;

      const route = response.notification.request.content.data?.route;
      if (typeof route !== "string" || !route.startsWith("/")) return;

      handledResponseId.current = response.notification.request.identifier;
      router.push(route as never);
    };

    Notifications.getLastNotificationResponseAsync().then(openResponse).catch(() => undefined);
    const subscription = Notifications.addNotificationResponseReceivedListener(openResponse);

    return () => subscription.remove();
  }, []);

  return null;
}

function AppLayout() {
  const { colors: themeColors, resolvedTheme } = useTheme();
  return (
    <AuthProvider>
      <View style={{ flex: 1 }}>
        <StatusBar style={resolvedTheme === "dark" ? "light" : "dark"} />
        <NotificationNavigation />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: themeColors.background } }} />
        <AmbientBackground />
        <FloatingWhatsApp />
      </View>
    </AuthProvider>
  );
}

export default function RootLayout() {
  const systemTheme = useColorScheme();
  const bootstrapColors = systemTheme === "dark" ? darkColors : lightColors;
  const [fontsLoaded] = useFonts({
    Montserrat_400Regular,
    Montserrat_500Medium,
    Montserrat_600SemiBold,
    Montserrat_700Bold,
    Montserrat_800ExtraBold,
    Montserrat_900Black
  });

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: bootstrapColors.background }}>
        <ActivityIndicator color={bootstrapColors.gold} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppLayout />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
