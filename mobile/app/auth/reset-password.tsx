import { Ionicons } from "@expo/vector-icons";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import { useEffect, useRef, useState, useMemo } from "react";
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/services/supabase";
import { AppColors } from "@/theme/colors";
import { useTheme } from "@/theme/theme";
import { fonts } from "@/theme/fonts";

const vendimiaLogo = require("@/assets/vendimia-logo-orange.png");

const getUrlParams = (url: string) => {
  const parsedUrl = new URL(url);
  const queryParams = new URLSearchParams(parsedUrl.search);
  const hashParams = new URLSearchParams(parsedUrl.hash.replace("#", ""));

  return {
    code: queryParams.get("code") ?? hashParams.get("code"),
    accessToken: queryParams.get("access_token") ?? hashParams.get("access_token"),
    refreshToken: queryParams.get("refresh_token") ?? hashParams.get("refresh_token"),
    type: queryParams.get("type") ?? hashParams.get("type"),
    errorDescription: queryParams.get("error_description") ?? hashParams.get("error_description")
  };
};

const getPasswordUpdateErrorMessage = (error: unknown) => {
  const message = error instanceof Error ? error.message.toLowerCase() : "";

  if (message.includes("same password") || message.includes("different from the old password")) {
    return "La nueva contraseña debe ser diferente a la contraseña anterior.";
  }

  if (
    message.includes("password should") ||
    message.includes("password must") ||
    message.includes("weak password")
  ) {
    return "La contraseña no cumple los requisitos de seguridad. Usa al menos 8 caracteres y combina letras y números.";
  }

  if (
    message.includes("expired") ||
    message.includes("invalid") ||
    message.includes("session") ||
    message.includes("refresh token") ||
    message.includes("auth session missing")
  ) {
    return "La sesión de recuperación venció. Crea una nueva solicitud.";
  }

  return "No pudimos actualizar la contraseña. Crea una nueva solicitud e intenta nuevamente.";
};

export default function ResetPasswordScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { updatePassword, signOut } = useAuth();
  const processedUrlRef = useRef<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [recoverySessionReady, setRecoverySessionReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const hydrateRecoverySession = async (url: string | null) => {
      if (url && processedUrlRef.current === url) return;
      if (url) processedUrlRef.current = url;

      try {
        setErrorMessage(null);

        if (url) {
          const { code, accessToken, refreshToken, type, errorDescription } = getUrlParams(url);

          if (errorDescription) throw new Error(errorDescription);

          if (code) {
            const { error } = await supabase.auth.exchangeCodeForSession(code);
            if (error) throw error;
          } else if (type === "recovery" && accessToken && refreshToken) {
            const { error } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken
            });
            if (error) throw error;
          }
        }

        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;
        if (!data.user) throw new Error("Auth session missing");

        setRecoverySessionReady(true);
      } catch (error) {
        setRecoverySessionReady(false);
        setErrorMessage(getPasswordUpdateErrorMessage(error));
      } finally {
        setReady(true);
      }
    };

    Linking.getInitialURL().then(hydrateRecoverySession);

    const subscription = Linking.addEventListener("url", ({ url }) => {
      hydrateRecoverySession(url);
    });

    return () => subscription.remove();
  }, []);

  const onSubmit = async () => {
    if (!recoverySessionReady) {
      const errorText = "La sesión de recuperación venció. Crea una nueva solicitud.";
      setErrorMessage(errorText);
      Alert.alert("Sesión no válida", errorText);
      return;
    }

    if (password.length < 8) {
      setErrorMessage("La contraseña debe tener al menos 8 caracteres.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Las contraseñas no coinciden.");
      return;
    }

    try {
      setErrorMessage(null);
      setSubmitting(true);

      const { data, error } = await supabase.auth.getUser();
      if (error) throw error;
      if (!data.user) throw new Error("Auth session missing");

      await updatePassword(password);
      await signOut();
      Alert.alert("Contraseña actualizada", "Ya puedes iniciar sesión con tu nueva contraseña.", [
        {
          text: "Aceptar",
          onPress: () => router.replace("/auth/login")
        }
      ]);
    } catch (error) {
      console.warn("Password recovery update failed", {
        message: error instanceof Error ? error.message : "Unknown error"
      });
      const errorText = getPasswordUpdateErrorMessage(error);
      setErrorMessage(errorText);
      Alert.alert("Error", errorText);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.screen}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        style={styles.scroll}
      >
        <View style={styles.header}>
          <View style={styles.logoWrap}>
            <Image source={vendimiaLogo} style={styles.logo} />
          </View>
          <Text style={styles.brand}>Iglesia Vendimia Internacional</Text>
          <Text style={styles.title}>Nueva contraseña</Text>
          <Text style={styles.subtitle}>Crea una contraseña segura para tu cuenta</Text>
        </View>

        <View style={styles.panel}>
          {!ready ? (
            <View style={styles.loadingCard}>
              <ActivityIndicator color={colors.gold} />
            </View>
          ) : recoverySessionReady ? (
            <>
              <View style={styles.inputWrap}>
                <Ionicons name="lock-closed" color={colors.gold} size={20} />
                <TextInput
                  onChangeText={setPassword}
                  autoComplete="new-password"
                  placeholder="Nueva contraseña"
                  placeholderTextColor={colors.textSecondary}
                  secureTextEntry
                  style={styles.input}
                  value={password}
                />
              </View>
              <View style={styles.inputWrap}>
                <Ionicons name="lock-closed" color={colors.gold} size={20} />
                <TextInput
                  onChangeText={setConfirmPassword}
                  autoComplete="new-password"
                  placeholder="Confirmar contraseña"
                  placeholderTextColor={colors.textSecondary}
                  secureTextEntry
                  style={styles.input}
                  value={confirmPassword}
                />
              </View>

              {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}

              <Pressable disabled={submitting} onPress={onSubmit} style={({ pressed }) => [styles.button, pressed && styles.buttonPressed, submitting && styles.buttonDisabled]}>
                {submitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Guardar contraseña</Text>}
              </Pressable>
            </>
          ) : (
            <View style={styles.invalidLinkCard}>
              <Ionicons color={colors.gold} name="link-outline" size={28} />
              <Text style={styles.invalidLinkText}>
                {errorMessage ?? "La sesión no es válida. Crea una nueva solicitud."}
              </Text>
              <Pressable onPress={() => router.replace("/auth/forgot-password")} style={styles.button}>
                <Text style={styles.buttonText}>Crear nueva solicitud</Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background
  },
  scroll: {
    flex: 1
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
    gap: 26
  },
  header: {
    alignItems: "center",
    gap: 8
  },
  logoWrap: {
    width: 82,
    height: 82,
    borderRadius: 41,
    overflow: "hidden",
    marginBottom: 4
  },
  logo: {
    width: 82,
    height: 82,
    resizeMode: "cover"
  },
  brand: {
    color: colors.text,
    fontSize: 30,
    fontFamily: fonts.black,
    textAlign: "center"
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontFamily: fonts.bold,
    textAlign: "center"
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 14,
    fontFamily: fonts.regular,
    textAlign: "center"
  },
  panel: {
    gap: 14
  },
  loadingCard: {
    minHeight: 112,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.gold,
    backgroundColor: colors.cardDark,
    alignItems: "center",
    justifyContent: "center"
  },
  invalidLinkCard: {
    minHeight: 180,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.gold,
    backgroundColor: colors.cardDark,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    gap: 16
  },
  invalidLinkText: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    fontFamily: fonts.medium,
    textAlign: "center"
  },
  inputWrap: {
    minHeight: 54,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.gold,
    backgroundColor: colors.cardDark,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    gap: 10
  },
  input: {
    flex: 1,
    minHeight: 54,
    color: colors.text,
    fontSize: 16
  },
  button: {
    minHeight: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.gold,
    marginTop: 6
  },
  buttonPressed: {
    opacity: 0.88
  },
  buttonDisabled: {
    opacity: 0.72
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: fonts.black
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    lineHeight: 18,
    fontFamily: fonts.medium
  }
});
