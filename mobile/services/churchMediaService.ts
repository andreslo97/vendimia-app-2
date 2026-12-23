import { supabase } from "./supabase";

export type ChurchLiveStream = {
  id: number;
  title: string;
  subtitle: string | null;
  stream_url: string | null;
  image_url: string | null;
  is_live: boolean;
  is_active: boolean;
};

export type ChurchSermon = {
  id: number;
  title: string;
  speaker: string | null;
  preached_at: string | null;
  video_url: string;
  thumbnail_url: string | null;
  location_id: number | null;
  is_featured: boolean;
  sort_order: number;
  is_active: boolean;
};

export type ChurchMediaData = { liveStream: ChurchLiveStream | null; sermons: ChurchSermon[] };

export async function getChurchMedia(limit = 6): Promise<ChurchMediaData> {
  const [live, sermons] = await Promise.all([
    supabase.from("church_live_stream").select("id,title,subtitle,stream_url,image_url,is_live,is_active").eq("is_active", true).order("updated_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("church_sermons").select("id,title,speaker,preached_at,video_url,thumbnail_url,location_id,is_featured,sort_order,is_active").eq("is_active", true).order("is_featured", { ascending: false }).order("preached_at", { ascending: false }).order("sort_order", { ascending: true }).limit(limit)
  ]);

  if (live.error || sermons.error) return { liveStream: null, sermons: [] };
  return { liveStream: live.data as ChurchLiveStream | null, sermons: (sermons.data ?? []) as ChurchSermon[] };
}

export async function getAdminChurchMedia(): Promise<ChurchMediaData> {
  const [live, sermons] = await Promise.all([
    supabase.from("church_live_stream").select("id,title,subtitle,stream_url,image_url,is_live,is_active").order("updated_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("church_sermons").select("id,title,speaker,preached_at,video_url,thumbnail_url,location_id,is_featured,sort_order,is_active").order("preached_at", { ascending: false }).order("sort_order", { ascending: true })
  ]);
  if (live.error) throw live.error;
  if (sermons.error) throw sermons.error;
  return { liveStream: live.data as ChurchLiveStream | null, sermons: (sermons.data ?? []) as ChurchSermon[] };
}
