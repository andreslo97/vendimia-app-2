import { supabase } from "./supabase";

export type ChurchLocationsHeader = {
  menu_title: string | null;
  screen_title: string | null;
  subtitle: string | null;
};

export type ChurchLocation = {
  id: number;
  name: string | null;
  city: string | null;
  address_line_1: string | null;
  address_line_2: string | null;
  service_times: string | null;
  maps_url: string | null;
  short_description?: string | null;
  hero_image_url?: string | null;
  phone?: string | null;
  whatsapp_url?: string | null;
  email?: string | null;
  timezone?: string | null;
  live_url?: string | null;
  leader_name?: string | null;
};

export type ChurchLocationsData = {
  header: ChurchLocationsHeader | null;
  locations: ChurchLocation[];
};

const unwrap = <T>(result: { data: T; error: Error | null }) => {
  if (result.error) throw result.error;
  return result.data;
};

export async function getChurchLocationsHeader() {
  const result = await supabase
    .from("church_locations_header")
    .select("menu_title,screen_title,subtitle")
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return unwrap(result);
}

export async function getChurchLocationsData(): Promise<ChurchLocationsData> {
  const currentLocations = await supabase
    .from("church_locations")
    .select("id,name,city,address_line_1,address_line_2,service_times,maps_url,short_description,hero_image_url,phone,whatsapp_url,email,timezone,live_url,leader_name")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  const locations = currentLocations.error
    ? await supabase
      .from("church_locations")
      .select("id,name,city,address_line_1,address_line_2,service_times,maps_url")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
    : currentLocations;

  const header = await getChurchLocationsHeader();

  return {
    header,
    locations: (unwrap(locations) ?? []) as ChurchLocation[]
  };
}

export async function getChurchLocation(id: number): Promise<ChurchLocation | null> {
  const data = await getChurchLocationsData();
  return data.locations.find((location) => location.id === id) ?? null;
}
