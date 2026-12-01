import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { WebViewNavigation } from "react-native-webview";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { WebContentViewer, WebContentViewerHandle } from "@/components/WebContentViewer";
import { BibleVersion, getBibleVersionById } from "@/services/bibleService";
import { AppColors } from "@/theme/colors";
import { useTheme } from "@/theme/theme";

export default function BibleViewerScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [version, setVersion] = useState<BibleVersion | null>(null);
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const currentUrlRef = useRef<string | null>(null);
  const webViewerRef = useRef<WebContentViewerHandle>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);
  const [loading, setLoading] = useState(true);
  const storageKey = useMemo(() => (id ? `vendimia:bible:last-url:${id}` : null), [id]);

  useEffect(() => {
    const load = async () => {
      const versionId = Number(id);
      if (!versionId) return;
      const loadedVersion = await getBibleVersionById(versionId);
      setVersion(loadedVersion);

      const savedUrl = storageKey ? await AsyncStorage.getItem(storageKey) : null;
      const initialUrl = savedUrl?.startsWith("http") ? savedUrl : loadedVersion?.viewer_url ?? null;
      currentUrlRef.current = initialUrl;
      setViewerUrl(initialUrl);
    };

    setLoading(true);
    setViewerUrl(null);
    currentUrlRef.current = null;
    setCanGoBack(false);
    setCanGoForward(false);
    load()
      .catch((error) => {
        Alert.alert("Error", error instanceof Error ? error.message : "No fue posible cargar la version.");
      })
      .finally(() => setLoading(false));
  }, [id, storageKey]);

  const saveReadingPoint = async (url: string) => {
    if (!storageKey || !url.startsWith("http")) return;
    if (currentUrlRef.current === url) return;

    currentUrlRef.current = url;
    await AsyncStorage.setItem(storageKey, url);
  };

  const openExternal = async () => {
    const url = currentUrlRef.current ?? version?.external_url ?? version?.viewer_url;
    if (url) await Linking.openURL(url);
  };

  const handleNavigationStateChange = (navigationState: WebViewNavigation) => {
    setCanGoBack(navigationState.canGoBack);
    setCanGoForward(navigationState.canGoForward);
  };

  const resetToVersionStart = async () => {
    const initialUrl = version?.viewer_url ?? null;
    if (!initialUrl) return;

    currentUrlRef.current = initialUrl;
    if (storageKey) await AsyncStorage.setItem(storageKey, initialUrl);
    setViewerUrl(initialUrl);
    setCanGoBack(false);
    setCanGoForward(false);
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
        <Pressable onPress={() => router.replace("/discipulado/biblia" as never)} style={styles.iconButton}>
          <Ionicons name="arrow-back" color={colors.text} size={22} />
        </Pressable>
        <View style={styles.titleWrap}>
          {version?.title ? <Text numberOfLines={1} style={styles.title}>{version.title}</Text> : null}
        </View>
        <Pressable disabled={!version} onPress={openExternal} style={styles.iconButton}>
          <Ionicons name="open-outline" color={colors.gold} size={22} />
        </Pressable>
      </View>

      <View style={styles.webToolbar}>
        <Pressable
          disabled={!canGoBack}
          onPress={() => webViewerRef.current?.goBack()}
          style={[styles.toolButton, !canGoBack && styles.toolButtonDisabled]}
        >
          <Ionicons name="chevron-back" color={canGoBack ? colors.text : colors.textSecondary} size={18} />
          <Text style={[styles.toolText, !canGoBack && styles.toolTextDisabled]}>Atrás</Text>
        </Pressable>
        <Pressable
          disabled={!canGoForward}
          onPress={() => webViewerRef.current?.goForward()}
          style={[styles.toolButton, !canGoForward && styles.toolButtonDisabled]}
        >
          <Ionicons name="chevron-forward" color={canGoForward ? colors.text : colors.textSecondary} size={18} />
          <Text style={[styles.toolText, !canGoForward && styles.toolTextDisabled]}>Adelante</Text>
        </Pressable>
        <Pressable onPress={() => webViewerRef.current?.reload()} style={styles.toolButton}>
          <Ionicons name="refresh" color={colors.text} size={18} />
          <Text style={styles.toolText}>Recargar</Text>
        </Pressable>
        <Pressable onPress={resetToVersionStart} style={styles.toolButton}>
          <Ionicons name="home" color={colors.gold} size={18} />
          <Text style={styles.toolText}>Inicio</Text>
        </Pressable>
      </View>

      {viewerUrl ? (
        <WebContentViewer
          ref={webViewerRef}
          url={viewerUrl}
          onUrlChange={saveReadingPoint}
          onNavigationStateChange={handleNavigationStateChange}
        />
      ) : null}
    </View>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  header: { paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 10, borderBottomWidth: 1, borderBottomColor: colors.line, backgroundColor: colors.cardDark },
  iconButton: { width: 44, height: 44, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: colors.cardGray },
  titleWrap: { flex: 1 },
  title: { color: colors.text, fontSize: 16, fontWeight: "800" },
  webToolbar: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    backgroundColor: colors.background
  },
  toolButton: {
    flex: 1,
    minHeight: 38,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 4,
    backgroundColor: colors.cardDark,
    borderWidth: 1,
    borderColor: colors.gold
  },
  toolButtonDisabled: { opacity: 0.45 },
  toolText: { color: colors.text, fontSize: 11, fontWeight: "800" },
  toolTextDisabled: { color: colors.textSecondary }
});
