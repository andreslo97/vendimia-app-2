import { Stack } from "expo-router";

export default function MoreLayout() {
  return (
    <Stack screenOptions={{ animation: "slide_from_right", headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="info" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="admin-notifications" />
      <Stack.Screen name="appointments" />
      <Stack.Screen name="appointment-responses" />
      <Stack.Screen name="leadership-schedule" />
      <Stack.Screen name="weekly-songs" />
      <Stack.Screen name="sermons" />
      <Stack.Screen name="visit" />
      <Stack.Screen name="group-contacts" />
      <Stack.Screen name="giving" />
      <Stack.Screen name="locations" />
      <Stack.Screen name="admin/index" />
      <Stack.Screen name="admin/home" />
      <Stack.Screen name="admin/home-song" />
      <Stack.Screen name="admin/devotional" />
      <Stack.Screen name="admin/events" />
      <Stack.Screen name="admin/media" />
      <Stack.Screen name="admin/users" />
      <Stack.Screen name="admin/leadership-schedule" />
      <Stack.Screen name="admin/weekly-songs" />
      <Stack.Screen name="admin/group-contacts" />
      <Stack.Screen name="admin/password-recovery" />
      <Stack.Screen name="admin/church" />
      <Stack.Screen name="admin/system" />
    </Stack>
  );
}
