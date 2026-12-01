export const lightColors = {
  background: "#FFF8F1", cardDark: "#FFFFFF", cardGray: "#F6E9DC",
  gold: "#FF620F", orange: "#FF620F", orangeSoft: "#FFE1CC", amber: "#FFAA24",
  text: "#211F1D", textSecondary: "#6F6861", line: "rgba(82,55,32,0.13)",
  danger: "#D93D3D", overlay: "rgba(49,27,12,0.38)", tabBar: "rgba(255,250,245,0.98)"
} as const;

export const darkColors = {
  background: "#17130F", cardDark: "#241E19", cardGray: "#332A23",
  gold: "#FF7A1A", orange: "#FF7A1A", orangeSoft: "#4A2B18", amber: "#FFB347",
  text: "#FFF9F3", textSecondary: "#C9BDB2", line: "rgba(255,236,219,0.12)",
  danger: "#FF6B6B", overlay: "rgba(0,0,0,0.52)", tabBar: "rgba(32,26,21,0.98)"
} as const;

export type AppColors = { [Key in keyof typeof lightColors]: string };

// Compatibilidad temporal para pantallas que aún no consumen el proveedor dinámico.
export const colors: AppColors = darkColors;
