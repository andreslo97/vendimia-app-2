import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { Link, router } from "expo-router";
import { useEffect, useState, useMemo } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";

import {
  completeAssistedPasswordRecovery,
  requestAssistedPasswordRecovery
} from "@/services/passwordRecoveryService";
import { AppColors } from "@/theme/colors";
import { useTheme } from "@/theme/theme";
import { fonts } from "@/theme/fonts";

const vendimiaLogo = require("@/assets/vendimia-logo-orange.png");
const requestStorageKey = "@vendimia/assisted-password-recovery-request";

export default function ForgotPasswordScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [email, setEmail] = useState("");
  const [requestId, setRequestId] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState<"request" | "code">("request");
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(requestStorageKey)
      .then((storedRequestId) => {
        if (storedRequestId) {
          setRequestId(storedRequestId);
          setStep("code");
          setMessage("Tu solicitud está activa. Ingresa el código cuando el administrador te lo entregue.");
        }
      })
      .catch(() => undefined);
  }, []);

  const submitRequest = async () => {
    if (!email.trim().includes("@")) {
      setErrorMessage("Ingresa el correo registrado en tu cuenta.");
      return;
    }

    try {
      setErrorMessage(null);
      setSubmitting(true);
      const result = await requestAssistedPasswordRecovery(email);
      await AsyncStorage.setItem(requestStorageKey, result.requestId);
      setRequestId(result.requestId);
      setMessage(
        "Solicitud enviada. Un administrador verificará tu identidad y te entregará un código temporal."
      );
      setStep("code");
      Alert.alert("Solicitud enviada", "El equipo autorizado fue notificado.");
    } catch {
      const errorText = "No fue posible enviar la solicitud. Intenta nuevamente.";
      setErrorMessage(errorText);
      Alert.alert("Error", errorText);
    } finally {
      setSubmitting(false);
    }
  };

  const updatePassword = async () => {
    if (!/^\d{8}$/.test(code.trim())) {
      setErrorMessage("Ingresa el código temporal de 8 dígitos.");
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setErrorMessage("Usa al menos 8 caracteres e incluye una letra y un número.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage("Las contraseñas no coinciden.");
      return;
    }

    try {
      setErrorMessage(null);
      setSubmitting(true);
      await completeAssistedPasswordRecovery(requestId, code, password);
      await AsyncStorage.removeItem(requestStorageKey);
      Alert.alert("Contraseña actualizada", "Ya puedes iniciar sesión con tu nueva contraseña.", [
        {
          text: "Ingresar",
          onPress: () => router.replace("/auth/login")
        }
      ]);
    } catch (error) {
      const errorText =
        error instanceof Error && error.message
          ? error.message
          : "El código no es válido o ya venció.";
      setErrorMessage(errorText);
      Alert.alert("No fue posible actualizar", errorText);
    } finally {
      setSubmitting(false);
    }
  };

  const startAgain = async () => {
    await AsyncStorage.removeItem(requestStorageKey).catch(() => undefined);
    setStep("request");
    setRequestId("");
    setCode("");
    setPassword("");
    setConfirmPassword("");
    setMessage(null);
    setErrorMessage(null);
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
          <Text style={styles.title}>Recuperar contraseña</Text>
          <Text style={styles.subtitle}>
            {step === "request"
              ? "Solicita ayuda al equipo autorizado"
              : "Ingresa el código entregado después de verificar tu identidad"}
          </Text>
        </View>

        <View style={styles.panel}>
          {step === "request" ? (
            <View style={styles.inputWrap}>
              <Ionicons name="mail" color={colors.gold} size={20} />
              <TextInput
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                onChangeText={setEmail}
                placeholder="Correo registrado"
                placeholderTextColor={colors.textSecondary}
                style={styles.input}
                value={email}
              />
            </View>
          ) : (
            <>
              <View style={styles.inputWrap}>
                <Ionicons name="keypad" color={colors.gold} size={20} />
                <TextInput
                  autoComplete="one-time-code"
                  keyboardType="number-pad"
                  maxLength={8}
                  onChangeText={(value) => setCode(value.replace(/\D/g, ""))}
                  placeholder="Código temporal de 8 dígitos"
                  placeholderTextColor={colors.textSecondary}
                  style={styles.input}
                  value={code}
                />
              </View>
              <View style={styles.inputWrap}>
                <Ionicons name="lock-closed" color={colors.gold} size={20} />
                <TextInput
                  autoComplete="new-password"
                  onChangeText={setPassword}
                  placeholder="Nueva contraseña"
                  placeholderTextColor={colors.textSecondary}
                  secureTextEntry={!showPassword}
                  style={styles.input}
                  value={password}
                />
                <Pressable onPress={() => setShowPassword((current) => !current)} style={styles.eyeButton}>
                  <Ionicons name={showPassword ? "eye-off" : "eye"} color={colors.text} size={22} />
                </Pressable>
              </View>
              <View style={styles.inputWrap}>
                <Ionicons name="lock-closed" color={colors.gold} size={20} />
                <TextInput
                  autoComplete="new-password"
                  onChangeText={setConfirmPassword}
                  placeholder="Confirmar contraseña"
                  placeholderTextColor={colors.textSecondary}
                  secureTextEntry={!showPassword}
                  style={styles.input}
                  value={confirmPassword}
                />
              </View>
            </>
          )}

          {message ? <Text style={styles.successText}>{message}</Text> : null}
          {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}

          <Pressable
            disabled={submitting}
            onPress={step === "request" ? submitRequest : updatePassword}
            style={({ pressed }) => [styles.button, pressed && styles.buttonPressed, submitting && styles.buttonDisabled]}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>
                {step === "request" ? "Solicitar recuperación" : "Guardar nueva contraseña"}
              </Text>
            )}
          </Pressable>

          {step === "code" ? (
            <Pressable disabled={submitting} onPress={startAgain} style={styles.secondaryButton}>
              <Text style={styles.link}>Crear una solicitud nueva</Text>
            </Pressable>
          ) : null}

          <View style={styles.loginRow}>
            <Link href="/auth/login" style={styles.link}>
              Volver al inicio de sesión
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { flexGrow: 1, justifyContent: "center", padding: 24, gap: 26 },
  header: { alignItems: "center", gap: 8 },
  logoWrap: { width: 82, height: 82, borderRadius: 41, overflow: "hidden", marginBottom: 4 },
  logo: { width: 82, height: 82, resizeMode: "cover" },
  brand: { color: colors.text, fontSize: 30, fontFamily: fonts.black, textAlign: "center" },
  title: { color: colors.text, fontSize: 18, fontFamily: fonts.bold, textAlign: "center" },
  subtitle: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: fonts.regular, textAlign: "center" },
  panel: { gap: 14 },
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
  input: { flex: 1, minHeight: 54, color: colors.text, fontSize: 16 },
  eyeButton: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  button: {
    minHeight: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.gold,
    marginTop: 6
  },
  buttonPressed: { opacity: 0.88 },
  buttonDisabled: { opacity: 0.72 },
  buttonText: { color: "#FFFFFF", fontSize: 16, fontFamily: fonts.black },
  secondaryButton: { minHeight: 44, alignItems: "center", justifyContent: "center" },
  loginRow: { alignItems: "center", justifyContent: "center", paddingTop: 6 },
  link: { color: colors.gold, fontSize: 14, fontFamily: fonts.bold },
  errorText: { color: colors.danger, fontSize: 13, lineHeight: 18, fontFamily: fonts.medium },
  successText: { color: colors.gold, fontSize: 13, lineHeight: 19, fontFamily: fonts.medium }
});
