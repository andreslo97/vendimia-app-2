import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { useCallback, useEffect, useState, useMemo } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/hooks/use-auth";
import {
  approvePasswordRecoveryRequest,
  getPasswordRecoveryRequests,
  PasswordRecoveryRequest,
  rejectPasswordRecoveryRequest
} from "@/services/passwordRecoveryService";
import { AppColors } from "@/theme/colors";
import { useTheme } from "@/theme/theme";
import { fonts } from "@/theme/fonts";
import { formatColombiaDateTime } from "@/utils/colombiaDateTime";

const statusLabels: Record<PasswordRecoveryRequest["status"], string> = {
  pending: "Pendiente",
  approved: "Código generado",
  rejected: "Rechazada",
  completed: "Completada",
  expired: "Vencida"
};

export default function AdminPasswordRecoveryScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const [requests, setRequests] = useState<PasswordRecoveryRequest[]>([]);
  const [verifiedIdentity, setVerifiedIdentity] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    try {
      const data = await getPasswordRecoveryRequests();
      setRequests(data);
    } catch {
      Alert.alert("Error", "No fue posible cargar las solicitudes.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const approve = async (request: PasswordRecoveryRequest) => {
    if (!verifiedIdentity[request.id]) {
      Alert.alert(
        "Verificación requerida",
        "Confirma primero que verificaste la identidad de la persona por un canal confiable."
      );
      return;
    }

    try {
      setProcessingId(request.id);
      const result = await approvePasswordRecoveryRequest(request.id);
      await Clipboard.setStringAsync(result.code);
      Alert.alert(
        "Código temporal copiado",
        `Código: ${result.code}\n\nEntrégalo únicamente a ${request.requester_name}. Vence en 30 minutos y solo puede utilizarse una vez.`
      );
      await loadRequests();
    } catch (error) {
      Alert.alert(
        "Error",
        error instanceof Error ? error.message : "No fue posible aprobar la solicitud."
      );
    } finally {
      setProcessingId(null);
    }
  };

  const reject = async (request: PasswordRecoveryRequest) => {
    Alert.alert(
      "Rechazar solicitud",
      `¿Deseas rechazar la solicitud de ${request.requester_name}?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Rechazar",
          style: "destructive",
          onPress: async () => {
            try {
              setProcessingId(request.id);
              await rejectPasswordRecoveryRequest(request.id);
              await loadRequests();
            } catch {
              Alert.alert("Error", "No fue posible rechazar la solicitud.");
            } finally {
              setProcessingId(null);
            }
          }
        }
      ]
    );
  };

  if (profile?.role !== "super_admin") {
    return (
      <View style={styles.restricted}>
        <Ionicons name="lock-closed" color={colors.gold} size={30} />
        <Text style={styles.title}>Acceso restringido</Text>
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 110 }
      ]}
      refreshControl={
        <RefreshControl
          colors={[colors.gold]}
          onRefresh={() => {
            setRefreshing(true);
            loadRequests();
          }}
          refreshing={refreshing}
          tintColor={colors.gold}
        />
      }
      style={styles.screen}
    >
      <Pressable onPress={() => router.replace("/(tabs)/more/admin" as never)} style={styles.backButton}>
        <Ionicons name="arrow-back" color={colors.text} size={22} />
      </Pressable>

      <View style={styles.header}>
        <View style={styles.headerIcon}><Ionicons name="key-outline" color={colors.gold} size={24} /></View>
        <Text style={styles.kicker}>ACCESO SEGURO</Text>
        <Text style={styles.title}>Recuperación de contraseñas</Text>
        <Text style={styles.subtitle}>
          Verifica personalmente la identidad antes de generar un código. Nunca solicites ni visualices la nueva contraseña.
        </Text>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.gold} />
      ) : requests.length ? (
        requests.map((request) => {
          const canReview = request.status === "pending" || request.status === "approved";
          const processing = processingId === request.id;

          return (
            <View key={request.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.personIcon}>
                  <Ionicons name="person" color={colors.gold} size={22} />
                </View>
                <View style={styles.cardHeaderText}>
                  <Text style={styles.personName}>{request.requester_name}</Text>
                  <Text style={styles.status}>{statusLabels[request.status]}</Text>
                </View>
              </View>

              <View style={styles.details}>
                <Text style={styles.detailText}>{request.requester_email}</Text>
                {request.requester_phone ? (
                  <Text style={styles.detailText}>{request.requester_phone}</Text>
                ) : null}
                <Text style={styles.date}>{formatColombiaDateTime(request.requested_at)}</Text>
              </View>

              {canReview ? (
                <>
                  <Pressable
                    onPress={() =>
                      setVerifiedIdentity((current) => ({
                        ...current,
                        [request.id]: !current[request.id]
                      }))
                    }
                    style={styles.verificationRow}
                  >
                    <Ionicons
                      name={verifiedIdentity[request.id] ? "checkbox" : "square-outline"}
                      color={verifiedIdentity[request.id] ? colors.gold : colors.textSecondary}
                      size={24}
                    />
                    <Text style={styles.verificationText}>
                      Confirmo que verifiqué su identidad
                    </Text>
                  </Pressable>

                  <View style={styles.actions}>
                    <Pressable
                      disabled={processing}
                      onPress={() => approve(request)}
                      style={[styles.approveButton, processing && styles.buttonDisabled]}
                    >
                      {processing ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <>
                          <Ionicons name="key" color="#FFFFFF" size={18} />
                          <Text style={styles.approveText}>Generar código</Text>
                        </>
                      )}
                    </Pressable>
                    <Pressable
                      disabled={processing}
                      onPress={() => reject(request)}
                      style={[styles.rejectButton, processing && styles.buttonDisabled]}
                    >
                      <Ionicons name="close" color={colors.danger} size={19} />
                      <Text style={styles.rejectText}>Rechazar</Text>
                    </Pressable>
                  </View>
                </>
              ) : null}
            </View>
          );
        })
      ) : (
        <View style={styles.empty}>
          <Ionicons name="shield-checkmark" color={colors.gold} size={30} />
          <Text style={styles.emptyText}>No hay solicitudes de recuperación.</Text>
        </View>
      )}
    </ScrollView>
  );
}

const createStyles = (colors: AppColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  restricted: { flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center", gap: 12 },
  content: { paddingHorizontal: 20, gap: 18 },
  backButton: { width: 44, height: 44, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: colors.cardDark, borderWidth: 1, borderColor: colors.line },
  header: { borderRadius: 28, backgroundColor: "#242422", padding: 22, gap: 6 },
  headerIcon: { width: 46, height: 46, borderRadius: 17, backgroundColor: "#343431", alignItems: "center", justifyContent: "center", marginBottom: 12 },
  kicker: { color: colors.gold, fontSize: 10, letterSpacing: 1.5, fontFamily: fonts.extraBold },
  title: { color: "#FFFFFF", fontSize: 31, lineHeight: 35, fontFamily: fonts.black },
  subtitle: { color: "#D6D2C8", fontSize: 14, lineHeight: 21, fontFamily: fonts.regular },
  card: { borderRadius: 18, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.cardDark, padding: 15, gap: 13 },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 11 },
  personIcon: { width: 42, height: 42, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: colors.cardGray },
  cardHeaderText: { flex: 1, gap: 2 },
  personName: { color: colors.text, fontSize: 16, fontFamily: fonts.extraBold },
  status: { color: colors.gold, fontSize: 12, fontFamily: fonts.bold },
  details: { gap: 4 },
  detailText: { color: colors.text, fontSize: 13, fontFamily: fonts.medium },
  date: { color: colors.textSecondary, fontSize: 12, fontFamily: fonts.regular },
  verificationRow: { minHeight: 46, flexDirection: "row", alignItems: "center", gap: 10 },
  verificationText: { flex: 1, color: colors.textSecondary, fontSize: 13, lineHeight: 18, fontFamily: fonts.medium },
  actions: { flexDirection: "row", gap: 10 },
  approveButton: { flex: 1, minHeight: 48, borderRadius: 18, backgroundColor: colors.gold, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 },
  approveText: { color: "#FFFFFF", fontSize: 13, fontFamily: fonts.black },
  rejectButton: { minWidth: 104, minHeight: 48, borderRadius: 18, borderWidth: 1, borderColor: colors.danger, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5 },
  rejectText: { color: colors.danger, fontSize: 13, fontFamily: fonts.bold },
  buttonDisabled: { opacity: 0.65 },
  empty: { minHeight: 150, borderRadius: 18, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.cardDark, alignItems: "center", justifyContent: "center", gap: 10, padding: 20 },
  emptyText: { color: colors.textSecondary, fontSize: 14, fontFamily: fonts.medium, textAlign: "center" }
});
