import { ComponentType, forwardRef, useImperativeHandle, useMemo, useRef } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { WebView, WebViewMessageEvent, WebViewNavigation } from "react-native-webview";

import { AppColors } from "@/theme/colors";
import { useTheme } from "@/theme/theme";

// react-native-webview 14 combines platform props as an intersection in its
// public declaration. TypeScript 6 reduces that declaration to `never`, even
// though Metro resolves the correct iOS/Android implementation at runtime.
const CrossPlatformWebView = WebView as unknown as ComponentType<any>;

type WebContentViewerProps = {
  url: string;
  onUrlChange?: (url: string) => void;
  onNavigationStateChange?: (state: WebViewNavigation) => void;
};

export type WebContentViewerHandle = {
  goBack: () => void;
  goForward: () => void;
  reload: () => void;
};

const hideEmbeddedBottomNavigationScript = `
  (function () {
    if (window.__vendimiaHideBottomNavigation) return true;
    window.__vendimiaHideBottomNavigation = true;

    var style = document.createElement("style");
    style.innerHTML = [
      "body { padding-bottom: 0 !important; }",
      "main { padding-bottom: 18px !important; }",
      "nav[aria-label*='bottom' i],",
      "nav[class*='bottom' i],",
      "[data-testid*='bottom' i],",
      "[class*='bottomNavigation' i],",
      "[class*='BottomNavigation' i],",
      "[class*='bottom-nav' i],",
      "[class*='BottomNav' i] {",
      "  display: none !important;",
      "  visibility: hidden !important;",
      "  height: 0 !important;",
      "}"
    ].join("\\n");
    document.head.appendChild(style);

    var labels = ["inicio", "biblia", "planes", "videos"];

    var hasYouVersionBottomLabels = function (element) {
      var text = (element.innerText || element.textContent || "").toLowerCase();
      var matches = 0;

      for (var i = 0; i < labels.length; i += 1) {
        if (text.indexOf(labels[i]) >= 0) matches += 1;
      }

      return matches >= 3;
    };

    var hideElement = function (element) {
      element.style.setProperty("display", "none", "important");
      element.style.setProperty("visibility", "hidden", "important");
      element.style.setProperty("height", "0", "important");
      element.style.setProperty("min-height", "0", "important");
      element.style.setProperty("max-height", "0", "important");
      element.style.setProperty("overflow", "hidden", "important");
      element.setAttribute("aria-hidden", "true");
    };

    var hideFixedBottomBars = function () {
      var nodes = document.querySelectorAll("nav, footer, [role='navigation'], div, section");
      for (var i = 0; i < nodes.length; i += 1) {
        var element = nodes[i];
        var rect = element.getBoundingClientRect();
        var computed = window.getComputedStyle(element);
        var isFixedBottom =
          (computed.position === "fixed" || computed.position === "sticky" || computed.position === "absolute") &&
          rect.bottom >= window.innerHeight - 12 &&
          rect.height > 36 &&
          rect.height < 180 &&
          rect.width >= window.innerWidth * 0.65;
        var isYouVersionBottomBar =
          rect.bottom >= window.innerHeight - 18 &&
          rect.height > 45 &&
          rect.height < 180 &&
          rect.width >= window.innerWidth * 0.75 &&
          hasYouVersionBottomLabels(element);

        if (isFixedBottom || isYouVersionBottomBar) {
          hideElement(element);
        }
      }
    };

    hideFixedBottomBars();
    new MutationObserver(hideFixedBottomBars).observe(document.documentElement, {
      childList: true,
      subtree: true
    });
    window.setInterval(hideFixedBottomBars, 600);

    var notifyUrl = function () {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: "vendimia-url-change",
          url: window.location.href
        }));
      }
    };

    var originalPushState = history.pushState;
    var originalReplaceState = history.replaceState;

    history.pushState = function () {
      originalPushState.apply(this, arguments);
      notifyUrl();
    };

    history.replaceState = function () {
      originalReplaceState.apply(this, arguments);
      notifyUrl();
    };

    window.addEventListener("popstate", notifyUrl);
    window.addEventListener("hashchange", notifyUrl);
    notifyUrl();
  })();
  true;
`;

export const WebContentViewer = forwardRef<WebContentViewerHandle, WebContentViewerProps>(
  function WebContentViewer({ url, onUrlChange, onNavigationStateChange }, ref) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const webViewRef = useRef<any>(null);

  useImperativeHandle(ref, () => ({
    goBack: () => webViewRef.current?.goBack(),
    goForward: () => webViewRef.current?.goForward(),
    reload: () => webViewRef.current?.reload()
  }));

  const handleNavigationStateChange = (navigationState: WebViewNavigation) => {
    if (navigationState.url) onUrlChange?.(navigationState.url);
    onNavigationStateChange?.(navigationState);
  };

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const payload = JSON.parse(event.nativeEvent.data) as { type?: string; url?: string };
      if (payload.type === "vendimia-url-change" && payload.url) {
        onUrlChange?.(payload.url);
      }
    } catch {
      // Ignore non-JSON messages from embedded pages.
    }
  };

  return (
    <CrossPlatformWebView
      ref={webViewRef}
      injectedJavaScriptBeforeContentLoaded={hideEmbeddedBottomNavigationScript}
      injectedJavaScript={hideEmbeddedBottomNavigationScript}
      onMessage={handleMessage}
      onNavigationStateChange={handleNavigationStateChange}
      onLoadEnd={() => {
        webViewRef.current?.injectJavaScript(hideEmbeddedBottomNavigationScript);
      }}
      originWhitelist={["*"]}
      source={{ uri: url }}
      startInLoadingState
      renderLoading={() => (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.gold} />
        </View>
      )}
      style={styles.viewer}
    />
  );
});

const createStyles = (colors: AppColors) => StyleSheet.create({
  viewer: { flex: 1, backgroundColor: colors.background },
  loading: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }
});
