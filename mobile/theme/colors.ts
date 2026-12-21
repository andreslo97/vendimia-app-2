export const lightColors = {
  background: "#F4F0E5", cardDark: "#FFFCF5", cardGray: "#EAE5DA",
  gold: "#F47A27", orange: "#F47A27", orangeSoft: "#FDE4D2", amber: "#C65213",
  text: "#292927", textSecondary: "#65625C", line: "rgba(41,41,39,0.12)",
  danger: "#C93F3F", overlay: "rgba(28,27,24,0.46)", tabBar: "rgba(255,252,245,0.98)"
} as const;

export const darkColors = {
  background: "#171715", cardDark: "#232321", cardGray: "#30302D",
  gold: "#FF812F", orange: "#FF812F", orangeSoft: "#4A2C1C", amber: "#FFB276",
  text: "#F7F2E8", textSecondary: "#C3BDB2", line: "rgba(247,242,232,0.13)",
  danger: "#FF6B6B", overlay: "rgba(0,0,0,0.58)", tabBar: "rgba(28,28,26,0.98)"
} as const;

export type AppColors = { [Key in keyof typeof lightColors]: string };

// Compatibilidad temporal para pantallas que aún no consumen el proveedor dinámico.
export const colors: AppColors = darkColors;
