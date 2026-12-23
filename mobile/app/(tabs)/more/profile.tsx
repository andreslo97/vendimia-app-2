import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/hooks/use-auth";
import { getPreferredChurchLocation, updatePreferredChurchLocation } from "@/services/churchPreferenceService";
import { ChurchLocation, getChurchLocationsData } from "@/services/churchLocationsService";
import { getPhoneCountryCodes, normalizePhoneNumber, PhoneCountryCode } from "@/services/phoneCountryService";
import { supabase } from "@/services/supabase";
import { AppColors } from "@/theme/colors";
import { fonts } from "@/theme/fonts";
import { ThemePreference, useTheme } from "@/theme/theme";
import { formatColombiaDateTime } from "@/utils/colombiaDateTime";

const normalizeFullName = (value: string) => value.trim().replace(/\s+/g, " ");
const isValidFullName = (value: string) => normalizeFullName(value).split(" ").length >= 2;

type ProfileChangeLog = {
  id: number;
  field_name: string;
  old_value: string | null;
  new_value: string | null;
  created_at: string;
};

const fieldLabels: Record<string, string> = {
  full_name: "Nombre",
  email: "Correo",
  phone_country_code: "Pais",
  phone_number: "Teléfono",
  avatar_url: "Foto",
  password: "Contraseña"
};

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { colors, preference, setPreference } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { profile, user, updateProfileDetails, updateProfileAvatar, deactivateAccount } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneCountryCodes, setPhoneCountryCodes] = useState<PhoneCountryCode[]>([]);
  const [phoneCountryCode, setPhoneCountryCode] = useState("");
  const [countryPickerOpen, setCountryPickerOpen] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [changeLogs, setChangeLogs] = useState<ProfileChangeLog[]>([]);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [locations, setLocations] = useState<ChurchLocation[]>([]);
  const [preferredLocationId, setPreferredLocationId] = useState<number | null>(null);
  const [savingLocation, setSavingLocation] = useState(false);

  const selectedCountry = phoneCountryCodes.find(
    (country) => country.country_code === phoneCountryCode
  );

  useEffect(() => {
    setFullName(profile?.full_name ?? "");
    setEmail(profile?.email ?? user?.email ?? "");
    setPhoneCountryCode(profile?.phone_country_code ?? "");
    setPhoneNumber(profile?.phone_number ?? "");
  }, [profile?.email, profile?.full_name, profile?.phone_country_code, profile?.phone_number, user?.email]);

  useEffect(() => {
    getPhoneCountryCodes()
      .then((codes) => {
        setPhoneCountryCodes(codes);
        setPhoneCountryCode((current) => current || profile?.phone_country_code || codes[0]?.country_code || "");
      })
      .catch(() => undefined);
  }, [profile?.phone_country_code]);

  useEffect(() => {
    if (!user?.id) return;
    Promise.all([getChurchLocationsData(), getPreferredChurchLocation(user.id)])
      .then(([locationData, preferredId]) => {
        setLocations(locationData.locations);
        setPreferredLocationId(preferredId);
      })
      .catch(() => undefined);
  }, [user?.id]);

  const selectPreferredLocation = async (locationId: number | null) => {
    if (!user?.id || savingLocation) return;
    const previous = preferredLocationId;
    setPreferredLocationId(locationId);
    try {
      setSavingLocation(true);
      await updatePreferredChurchLocation(user.id, locationId);
    } catch {
      setPreferredLocationId(previous);
      Alert.alert("Configuración pendiente", "Ejecuta la migración de Vendimia Casa en Supabase antes de guardar tu sede principal.");
    } finally {
      setSavingLocation(false);
    }
  };

  const loadChangeLogs = async () => {
    const { data, error } = await supabase
      .from("profile_change_logs")
      .select("id,field_name,old_value,new_value,created_at")
      .order("created_at", { ascending: false })
      .limit(8);

    if (!error) setChangeLogs(data ?? []);
  };

  useEffect(() => {
    loadChangeLogs();
  }, []);

  const changeProfilePhoto = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert("Permiso requerido", "Necesitamos acceso a tus fotos para actualizar tu foto de perfil.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        aspect: [1, 1],
        mediaTypes: ["images"],
        quality: 0.82
      });

      if (result.canceled || !result.assets[0]?.uri) return;

      setUploadingAvatar(true);
      await updateProfileAvatar(result.assets[0].uri);
      await loadChangeLogs();
      Alert.alert("Foto actualizada", "Tu foto de perfil fue actualizada correctamente.");
    } catch {
      Alert.alert("Error", "No fue posible actualizar tu foto de perfil.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const saveProfile = async () => {
    const normalizedFullName = normalizeFullName(fullName);
    const normalizedEmail = email.trim().toLowerCase();

    if (!isValidFullName(normalizedFullName)) {
      Alert.alert("Nombre completo requerido", "Ingresa tu nombre completo con al menos dos palabras.");
      return;
    }

    if (!normalizedEmail.includes("@")) {
      Alert.alert("Correo inválido", "Ingresa un correo electrónico válido.");
      return;
    }

    if (!phoneCountryCode || normalizePhoneNumber(phoneNumber).length < 7) {
      Alert.alert("Teléfono requerido", "Selecciona el país e ingresa un teléfono válido.");
      return;
    }

    try {
      setSavingProfile(true);
      await updateProfileDetails(normalizedFullName, normalizedEmail, phoneCountryCode, phoneNumber);
      await loadChangeLogs();
      Alert.alert("Perfil actualizado", "Tu información fue actualizada correctamente.");
    } catch {
      Alert.alert("Error", "No fue posible actualizar tu información.");
    } finally {
      setSavingProfile(false);
    }
  };

  const confirmAccountDeactivation = async () => {
    if (deleteConfirmation.trim().toUpperCase() !== "ELIMINAR") return;

    try {
      setDeletingAccount(true);
      await deactivateAccount();
      setDeleteModalOpen(false);
      Alert.alert(
        "Cuenta desactivada",
        "Tu acceso fue bloqueado y tu información quedó conservada para trazabilidad."
      );
      router.replace("/auth/login");
    } catch (error) {
      Alert.alert(
        "Error",
        error instanceof Error ? error.message : "No fue posible desactivar tu cuenta."
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.screen}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 140 }]}
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
      >
        <Pressable onPress={() => router.replace("/(tabs)/more" as never)} style={styles.backButton}>
          <Ionicons name="arrow-back" color={colors.text} size={22} />
        </Pressable>

        <View style={styles.header}>
          <Pressable disabled={uploadingAvatar} onPress={changeProfilePhoto} style={styles.avatar}>
            {uploadingAvatar ? (
              <ActivityIndicator color={colors.gold} />
            ) : profile?.avatar_url ? (
              <Image source={{ uri: profile.avatar_url }} style={styles.avatarImage} />
            ) : (
              <Ionicons name="person" color={colors.gold} size={34} />
            )}
            <View style={styles.avatarBadge}>
              <Ionicons name="camera" color={colors.background} size={14} />
            </View>
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.kicker}>TU ESPACIO PERSONAL</Text>
            <Text style={styles.title}>Perfil y cuenta</Text>
            <Text style={styles.subtitle}>Actualiza tu información personal y credenciales de acceso.</Text>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.appearanceHeader}>
            <View style={[styles.appearanceIcon, { backgroundColor: colors.orangeSoft }]}>
              <Ionicons name={preference === "dark" ? "moon" : "sunny"} color={colors.gold} size={20} />
            </View>
            <View style={styles.appearanceCopy}>
              <Text style={styles.sectionTitle}>Apariencia</Text>
              <Text style={[styles.appearanceDescription, { color: colors.textSecondary }]}>Elige cómo quieres ver VendimiaApp.</Text>
            </View>
          </View>
          <View style={[styles.themeSelector, { backgroundColor: colors.background }]}>
            {([
              ["system", "Sistema", "phone-portrait-outline"],
              ["light", "Claro", "sunny-outline"],
              ["dark", "Oscuro", "moon-outline"]
            ] as [ThemePreference, string, keyof typeof Ionicons.glyphMap][]).map(([value, label, icon]) => {
              const active = preference === value;
              return (
                <Pressable key={value} onPress={() => setPreference(value)} style={[styles.themeOption, active && { backgroundColor: colors.gold }]}>
                  <Ionicons name={icon} color={active ? "#FFFFFF" : colors.textSecondary} size={18} />
                  <Text style={[styles.themeOptionText, { color: active ? "#FFFFFF" : colors.textSecondary }]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {locations.length ? (
          <View style={styles.section}>
            <View style={styles.appearanceHeader}>
              <View style={[styles.appearanceIcon, { backgroundColor: colors.orangeSoft }]}>
                <Ionicons name="location-outline" color={colors.gold} size={20} />
              </View>
              <View style={styles.appearanceCopy}>
                <Text style={styles.sectionTitle}>Mi sede</Text>
                <Text style={styles.appearanceDescription}>Personaliza eventos, horarios y avisos. Puedes seguir viendo el contenido de todas las sedes.</Text>
              </View>
            </View>
            <View style={styles.locationOptions}>
              <Pressable disabled={savingLocation} onPress={() => selectPreferredLocation(null)} style={[styles.locationOption, preferredLocationId === null && styles.locationOptionActive]}>
                <Ionicons color={preferredLocationId === null ? "#FFFFFF" : colors.gold} name="globe-outline" size={18} />
                <Text style={[styles.locationOptionText, preferredLocationId === null && styles.locationOptionTextActive]}>Todas</Text>
              </Pressable>
              {locations.map((location) => {
                const active = preferredLocationId === location.id;
                return (
                  <Pressable disabled={savingLocation} key={location.id} onPress={() => selectPreferredLocation(location.id)} style={[styles.locationOption, active && styles.locationOptionActive]}>
                    <Ionicons color={active ? "#FFFFFF" : colors.gold} name="location-outline" size={18} />
                    <Text numberOfLines={1} style={[styles.locationOptionText, active && styles.locationOptionTextActive]}>{location.name}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Información personal</Text>
          <View style={styles.inputWrap}>
            <Ionicons name="person" color={colors.gold} size={20} />
            <TextInput autoCapitalize="words" onChangeText={setFullName} placeholder="Nombre completo" style={styles.input} value={fullName} />
          </View>
          <View style={styles.inputWrap}>
            <Ionicons name="mail" color={colors.gold} size={20} />
            <TextInput autoCapitalize="none" autoComplete="email" keyboardType="email-address" onChangeText={setEmail} placeholder="Correo" style={styles.input} value={email} />
          </View>
          <Pressable onPress={() => setCountryPickerOpen(true)} style={styles.countrySelector}>
            <View style={styles.countrySelectorText}>
              <Text style={styles.countrySelectorLabel}>Indicativo telefónico</Text>
              <Text style={styles.countrySelectorValue}>
                {selectedCountry
                  ? `${selectedCountry.country_name}  ${selectedCountry.country_code}`
                  : phoneCountryCode || "Seleccionar"}
              </Text>
            </View>
            <Ionicons name="chevron-down" color={colors.gold} size={20} />
          </Pressable>
          <View style={styles.inputWrap}>
            <Ionicons name="call" color={colors.gold} size={20} />
            <TextInput autoComplete="tel" keyboardType="phone-pad" onChangeText={setPhoneNumber} placeholder="Teléfono" style={styles.input} value={phoneNumber} />
          </View>
          <Pressable disabled={savingProfile} onPress={saveProfile} style={({ pressed }) => [styles.button, pressed && styles.buttonPressed, savingProfile && styles.buttonDisabled]}>
            {savingProfile ? <ActivityIndicator color={colors.background} /> : <Text style={styles.buttonText}>Guardar información</Text>}
          </Pressable>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Historial de cambios</Text>
          {changeLogs.length ? (
            changeLogs.map((log) => (
              <View key={log.id} style={styles.logItem}>
                <View style={styles.logIcon}>
                  <Ionicons name="time" color={colors.gold} size={16} />
                </View>
                <View style={styles.logBody}>
                  <Text style={styles.logTitle}>{fieldLabels[log.field_name] ?? log.field_name}</Text>
                  <Text style={styles.logDate}>{formatColombiaDateTime(log.created_at)}</Text>
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>Aún no hay cambios registrados.</Text>
          )}
        </View>

        <View style={styles.dangerSection}>
          <View style={styles.dangerHeader}>
            <Ionicons name="warning-outline" color={colors.danger} size={22} />
            <Text style={styles.dangerTitle}>Eliminar cuenta</Text>
          </View>
          <Text style={styles.dangerDescription}>
            Se bloqueará tu acceso y se cerrarán tus sesiones. El perfil y la actividad se conservarán únicamente para trazabilidad.
          </Text>
          <Pressable onPress={() => setDeleteModalOpen(true)} style={styles.deleteButton}>
            <Ionicons name="trash-outline" color={colors.danger} size={19} />
            <Text style={styles.deleteButtonText}>Eliminar cuenta</Text>
          </Pressable>
        </View>
      </ScrollView>

      <Modal
        animationType="fade"
        onRequestClose={() => setCountryPickerOpen(false)}
        transparent
        visible={countryPickerOpen}
      >
        <Pressable onPress={() => setCountryPickerOpen(false)} style={styles.modalBackdrop}>
          <View style={styles.modalPanel}>
            <Text style={styles.modalTitle}>Selecciona el indicativo</Text>
            <ScrollView style={styles.modalList}>
              {phoneCountryCodes.map((country) => {
                const active = phoneCountryCode === country.country_code;
                return (
                  <Pressable
                    key={country.id}
                    onPress={() => {
                      setPhoneCountryCode(country.country_code);
                      setCountryPickerOpen(false);
                    }}
                    style={[styles.countryOption, active && styles.countryOptionActive]}
                  >
                    <Text style={styles.countryOptionName}>{country.country_name}</Text>
                    <Text style={styles.countryOptionCode}>{country.country_code}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>

      <Modal
        animationType="fade"
        onRequestClose={() => {
          if (!deletingAccount) setDeleteModalOpen(false);
        }}
        transparent
        visible={deleteModalOpen}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalBackdrop}
        >
          <View style={styles.deleteModal}>
            <View style={styles.deleteModalIcon}>
              <Ionicons name="trash-outline" color={colors.danger} size={28} />
            </View>
            <Text style={styles.deleteModalTitle}>¿Eliminar tu cuenta?</Text>
            <Text style={styles.deleteModalText}>
              Esta acción bloqueará inmediatamente nuevos accesos. Para confirmar, escribe ELIMINAR.
            </Text>
            <TextInput
              autoCapitalize="characters"
              editable={!deletingAccount}
              onChangeText={setDeleteConfirmation}
              placeholder="ELIMINAR"
              placeholderTextColor={colors.textSecondary}
              style={styles.deleteInput}
              value={deleteConfirmation}
            />
            <View style={styles.deleteModalActions}>
              <Pressable
                disabled={deletingAccount}
                onPress={() => {
                  setDeleteConfirmation("");
                  setDeleteModalOpen(false);
                }}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </Pressable>
              <Pressable
                disabled={
                  deletingAccount || deleteConfirmation.trim().toUpperCase() !== "ELIMINAR"
                }
                onPress={confirmAccountDeactivation}
                style={[
                  styles.confirmDeleteButton,
                  (deletingAccount ||
                    deleteConfirmation.trim().toUpperCase() !== "ELIMINAR") &&
                    styles.buttonDisabled
                ]}
              >
                {deletingAccount ? (
                  <ActivityIndicator color={colors.text} />
                ) : (
                  <Text style={styles.confirmDeleteText}>Confirmar</Text>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 20, gap: 18 },
  backButton: { width: 44, height: 44, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: colors.cardDark, borderWidth: 1.5, borderColor: colors.line },
  header: { borderRadius: 28, backgroundColor: "#242422", padding: 22, flexDirection: "row", alignItems: "center", gap: 16 },
  headerCopy: { flex: 1, gap: 5 },
  kicker: { color: colors.gold, fontSize: 10, letterSpacing: 1.5, fontFamily: fonts.extraBold },
  appearanceHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  appearanceIcon: { width: 42, height: 42, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  appearanceCopy: { flex: 1, gap: 2 },
  appearanceDescription: { fontSize: 12, lineHeight: 17, fontFamily: fonts.regular },
  themeSelector: { flexDirection: "row", padding: 4, borderRadius: 16, gap: 4 },
  themeOption: { flex: 1, minHeight: 44, borderRadius: 13, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 5 },
  themeOptionText: { fontSize: 11, fontFamily: fonts.bold },
  avatar: { width: 78, height: 78, borderRadius: 39, backgroundColor: "#343431", borderWidth: 2, borderColor: colors.gold, alignItems: "center", justifyContent: "center" },
  avatarImage: { width: 74, height: 74, borderRadius: 37 },
  avatarBadge: { position: "absolute", right: 2, bottom: 2, width: 28, height: 28, borderRadius: 14, backgroundColor: colors.gold, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: colors.background },
  title: { color: "#FFFFFF", fontSize: 27, lineHeight: 31, fontFamily: fonts.black },
  subtitle: { color: "#D6D2C8", fontSize: 12, lineHeight: 18, fontFamily: fonts.regular },
  section: { borderRadius: 22, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line, padding: 18, gap: 13 },
  sectionTitle: { color: colors.text, fontSize: 18, fontFamily: fonts.extraBold },
  locationOptions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  locationOption: { minHeight: 43, maxWidth: "100%", borderRadius: 999, paddingHorizontal: 13, flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.line },
  locationOptionActive: { backgroundColor: colors.gold, borderColor: colors.line },
  locationOptionText: { maxWidth: 190, color: colors.text, fontSize: 11, fontFamily: fonts.bold },
  locationOptionTextActive: { color: "#FFFFFF" },
  inputWrap: { minHeight: 54, borderRadius: 16, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.background, flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 10 },
  input: { flex: 1, minHeight: 54, color: colors.text, fontSize: 16, fontFamily: fonts.regular },
  countrySelector: { minHeight: 58, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.background, flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 10 },
  countrySelectorText: { flex: 1, gap: 3 },
  countrySelectorLabel: { color: colors.textSecondary, fontSize: 11, fontFamily: fonts.medium },
  countrySelectorValue: { color: colors.text, fontSize: 15, fontFamily: fonts.bold },
  button: { minHeight: 54, borderRadius: 27, alignItems: "center", justifyContent: "center", backgroundColor: colors.gold, marginTop: 4 },
  buttonSecondary: { minHeight: 54, borderRadius: 14, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.line, marginTop: 4 },
  buttonPressed: { opacity: 0.88 },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: "#FFFFFF", fontSize: 15, fontFamily: fonts.black },
  buttonSecondaryText: { color: colors.gold, fontSize: 15, fontFamily: fonts.black },
  logItem: { flexDirection: "row", alignItems: "center", gap: 10, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12 },
  logIcon: { width: 38, height: 38, borderRadius: 14, backgroundColor: colors.orangeSoft, alignItems: "center", justifyContent: "center" },
  logBody: { flex: 1 },
  logTitle: { color: colors.text, fontSize: 14, fontFamily: fonts.bold },
  logDate: { color: colors.textSecondary, fontSize: 12, fontFamily: fonts.regular, marginTop: 2 },
  emptyText: { color: colors.textSecondary, fontSize: 14, lineHeight: 20, fontFamily: fonts.regular },
  dangerSection: { borderRadius: 22, backgroundColor: colors.cardDark, borderWidth: 1, borderColor: "rgba(239,68,68,0.32)", padding: 18, gap: 12 },
  dangerHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  dangerTitle: { color: colors.danger, fontSize: 18, fontFamily: fonts.extraBold },
  dangerDescription: { color: colors.textSecondary, fontSize: 13, lineHeight: 20, fontFamily: fonts.regular },
  deleteButton: { minHeight: 50, borderRadius: 25, borderWidth: 1, borderColor: colors.danger, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  deleteButtonText: { color: colors.danger, fontSize: 14, fontFamily: fonts.bold },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.72)", justifyContent: "center", padding: 22 },
  modalPanel: { maxHeight: "70%", borderRadius: 8, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.cardDark, padding: 15, gap: 10 },
  modalTitle: { color: colors.text, fontSize: 19, fontFamily: fonts.extraBold },
  modalList: { maxHeight: 420 },
  countryOption: { minHeight: 50, borderRadius: 8, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 13, borderBottomWidth: 1, borderBottomColor: colors.line },
  countryOptionActive: { backgroundColor: colors.cardGray },
  countryOptionName: { color: colors.text, fontSize: 14, fontFamily: fonts.bold },
  countryOptionCode: { color: colors.gold, fontSize: 14, fontFamily: fonts.black },
  deleteModal: { borderRadius: 8, borderWidth: 1, borderColor: "rgba(239,68,68,0.45)", backgroundColor: colors.cardDark, padding: 20, gap: 14 },
  deleteModalIcon: { width: 52, height: 52, borderRadius: 26, alignSelf: "center", alignItems: "center", justifyContent: "center", backgroundColor: "rgba(239,68,68,0.12)" },
  deleteModalTitle: { color: colors.text, fontSize: 22, fontFamily: fonts.black, textAlign: "center" },
  deleteModalText: { color: colors.textSecondary, fontSize: 14, lineHeight: 21, fontFamily: fonts.regular, textAlign: "center" },
  deleteInput: { minHeight: 54, borderRadius: 12, borderWidth: 1, borderColor: colors.danger, backgroundColor: colors.background, color: colors.text, paddingHorizontal: 14, fontSize: 16, fontFamily: fonts.bold, textAlign: "center" },
  deleteModalActions: { flexDirection: "row", gap: 10 },
  cancelButton: { flex: 1, minHeight: 50, borderRadius: 8, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center" },
  cancelButtonText: { color: colors.text, fontSize: 14, fontFamily: fonts.bold },
  confirmDeleteButton: { flex: 1, minHeight: 50, borderRadius: 8, backgroundColor: colors.danger, alignItems: "center", justifyContent: "center" },
  confirmDeleteText: { color: colors.text, fontSize: 14, fontFamily: fonts.black }
});
