import { Ionicons } from "@expo/vector-icons";
import { Link, Redirect } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { useAuth } from "@/hooks/use-auth";
import { getPhoneCountryCodes } from "@/services/phoneCountryService";
import { AppColors } from "@/theme/colors";
import { fonts } from "@/theme/fonts";
import { useTheme } from "@/theme/theme";
import { getLoginErrorMessage } from "@/utils/auth-errors";

const vendimiaLogo = require("@/assets/vendimia-logo-orange.png");

export default function LoginScreen() {
  const { colors, resolvedTheme } = useTheme();
  const styles = useMemo(() => createStyles(colors, resolvedTheme), [colors, resolvedTheme]);
  const { signIn, session, profile, loading } = useAuth();
  const [identifier, setIdentifier] = useState("");
  const [phoneCountryCode, setPhoneCountryCode] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getPhoneCountryCodes().then((codes) => setPhoneCountryCode((current) => current || codes[0]?.country_code || "")).catch(() => undefined);
  }, []);

  if (!loading && session) {
    if (profile && (!profile.church_attendance_time?.trim() || profile.is_being_discipled === null)) return <Redirect href="/auth/onboarding" />;
    return <Redirect href="/(tabs)" />;
  }

  const onSubmit = async () => {
    try {
      setErrorMessage(null);
      setSubmitting(true);
      await signIn(identifier.trim(), password, phoneCountryCode);
    } catch (error) {
      const message = getLoginErrorMessage(error);
      setErrorMessage(message);
      Alert.alert("No pudimos iniciar sesión", message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.screen}>
      <ScrollView automaticallyAdjustKeyboardInsets contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" bounces={false}>
        <View style={styles.hero}>
          <View style={styles.glowOne} /><View style={styles.glowTwo} />
          <Image source={vendimiaLogo} style={styles.logo} />
          <Text style={styles.brand}>Vendimia</Text>
          <Text style={styles.tagline}>Tu comunidad, siempre cerca</Text>
          <View style={styles.horizon}><View style={styles.sun} /><Ionicons name="add" color="rgba(75,42,18,0.74)" size={54} style={styles.cross} /></View>
        </View>

        <View style={styles.formSheet}>
          <View style={styles.handle} />
          <Text style={styles.welcome}>Bienvenido</Text>
          <Text style={styles.helper}>Ingresa para conectar con tu comunidad</Text>
          <View style={styles.inputWrap}>
            <Ionicons name="mail-outline" color={colors.textSecondary} size={21} />
            <TextInput autoCapitalize="none" autoComplete="username" onChangeText={setIdentifier} placeholder="Correo electrónico o teléfono" placeholderTextColor={colors.textSecondary} style={styles.input} value={identifier} />
          </View>
          <View style={styles.inputWrap}>
            <Ionicons name="lock-closed-outline" color={colors.textSecondary} size={21} />
            <TextInput autoComplete="current-password" onChangeText={setPassword} placeholder="Contraseña" placeholderTextColor={colors.textSecondary} secureTextEntry={!showPassword} style={styles.input} value={password} />
            <Pressable onPress={() => setShowPassword((current) => !current)} style={styles.eyeButton}><Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} color={colors.textSecondary} size={22} /></Pressable>
          </View>
          {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
          <Pressable disabled={submitting || !identifier.trim() || !password} onPress={onSubmit} style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed, (submitting || !identifier.trim() || !password) && styles.disabled]}>
            {submitting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>Iniciar sesión</Text>}
          </Pressable>
          <Link href={"/auth/forgot-password" as never} style={styles.recovery}>Recuperar acceso</Link>
          <View style={styles.registerRow}><Text style={styles.registerText}>¿Primera vez en Vendimia?</Text><Link href="/auth/register" style={styles.registerLink}>Crear cuenta</Link></View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (colors: AppColors, mode: "light" | "dark") => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background }, content: { flexGrow: 1, backgroundColor: colors.background },
  hero: { minHeight: 350, backgroundColor: mode === "dark" ? "#A83A12" : "#FF6512", alignItems: "center", justifyContent: "center", overflow: "hidden", paddingTop: 30, paddingBottom: 48 },
  glowOne: { position: "absolute", width: 380, height: 260, borderRadius: 190, backgroundColor: mode === "dark" ? "#D15A1D" : "#FF9B38", top: -130, right: -120, opacity: 0.85, transform: [{ rotate: "-16deg" }] },
  glowTwo: { position: "absolute", width: 450, height: 210, borderRadius: 225, backgroundColor: mode === "dark" ? "#6D2818" : "#FFB347", bottom: -120, left: -140, opacity: 0.72, transform: [{ rotate: "8deg" }] },
  logo: { width: 108, height: 108, borderRadius: 32, resizeMode: "cover", marginBottom: 4 },
  brand: { color: "#FFFFFF", fontSize: 42, lineHeight: 48, fontFamily: fonts.black, letterSpacing: -1.2 }, tagline: { color: "rgba(255,255,255,0.94)", fontSize: 16, fontFamily: fonts.medium, marginTop: 2 },
  horizon: { position: "absolute", left: 0, right: 0, bottom: -1, height: 78, overflow: "hidden" }, sun: { position: "absolute", width: 86, height: 86, borderRadius: 43, backgroundColor: "rgba(255,235,170,0.88)", left: "43%", top: 27 }, cross: { position: "absolute", right: 54, bottom: 14 },
  formSheet: { flex: 1, minHeight: 410, backgroundColor: colors.background, borderTopLeftRadius: 38, borderTopRightRadius: 38, marginTop: -30, paddingHorizontal: 24, paddingTop: 15, paddingBottom: 34, gap: 14 },
  handle: { width: 42, height: 4, borderRadius: 2, backgroundColor: colors.line, alignSelf: "center", marginBottom: 4 }, welcome: { color: colors.text, fontSize: 28, fontFamily: fonts.black, textAlign: "center", letterSpacing: -0.5 }, helper: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, fontFamily: fonts.regular, textAlign: "center", marginBottom: 4 },
  inputWrap: { minHeight: 57, borderRadius: 17, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.cardDark, flexDirection: "row", alignItems: "center", paddingHorizontal: 16, gap: 10 }, input: { flex: 1, minHeight: 57, color: colors.text, fontSize: 15, fontFamily: fonts.medium }, eyeButton: { width: 38, height: 38, alignItems: "center", justifyContent: "center" }, errorText: { color: colors.danger, fontSize: 12, lineHeight: 18, fontFamily: fonts.medium },
  primaryButton: { minHeight: 56, borderRadius: 17, backgroundColor: colors.gold, alignItems: "center", justifyContent: "center", marginTop: 2, shadowColor: colors.gold, shadowOpacity: mode === "dark" ? 0.18 : 0.28, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 5 }, primaryButtonText: { color: "#FFFFFF", fontSize: 16, fontFamily: fonts.extraBold }, pressed: { transform: [{ scale: 0.985 }], opacity: 0.94 }, disabled: { opacity: 0.55 },
  recovery: { color: colors.gold, fontSize: 14, fontFamily: fonts.extraBold, textAlign: "center", paddingVertical: 5 }, registerRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 5, marginTop: 4 }, registerText: { color: colors.textSecondary, fontSize: 13, fontFamily: fonts.regular }, registerLink: { color: colors.gold, fontSize: 13, fontFamily: fonts.bold }
});
