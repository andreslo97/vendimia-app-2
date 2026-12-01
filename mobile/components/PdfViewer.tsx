import { useMemo } from "react";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";

import { AppColors } from "@/theme/colors";
import { useTheme } from "@/theme/theme";

type PdfViewerProps = {
  url: string;
};

export function PdfViewer({ url }: PdfViewerProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const sourceUrl = Platform.OS === "android" ? `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(url)}` : url;

  return (
    <WebView
      originWhitelist={["*"]}
      source={{ uri: sourceUrl }}
      startInLoadingState
      renderLoading={() => (
        <View style={styles.webLoading}>
          <ActivityIndicator color={colors.gold} />
        </View>
      )}
      style={styles.viewer}
    />
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  viewer: { flex: 1, backgroundColor: colors.background },
  webLoading: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }
});
