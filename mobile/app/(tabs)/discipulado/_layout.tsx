import { Stack } from "expo-router";

export default function DiscipuladoLayout() {
  return (
    <Stack screenOptions={{ animation: "slide_from_right", headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="devocionales" />
      <Stack.Screen name="notas" />
      <Stack.Screen name="material/index" />
      <Stack.Screen name="material/[id]" />
      <Stack.Screen name="biblia/index" />
      <Stack.Screen name="biblia/[id]" />
    </Stack>
  );
}
