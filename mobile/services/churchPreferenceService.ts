import { supabase } from "./supabase";

export async function getPreferredChurchLocation(userId: string): Promise<number | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("preferred_location_id")
    .eq("id", userId)
    .maybeSingle();

  if (error) return null;
  return typeof data?.preferred_location_id === "number" ? data.preferred_location_id : null;
}

export async function updatePreferredChurchLocation(userId: string, locationId: number | null) {
  const { error } = await supabase
    .from("profiles")
    .update({ preferred_location_id: locationId })
    .eq("id", userId);

  if (error) throw error;
}
