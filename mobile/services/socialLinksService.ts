import { supabase } from "./supabase";

export type ChurchSocialLink = {
  id: number;
  platform_key: string;
  label: string;
  url: string;
  icon_name: string;
  sort_order: number;
};

export async function getChurchSocialLinks(): Promise<ChurchSocialLink[]> {
  const { data, error } = await supabase
    .from("church_social_links")
    .select("id,platform_key,label,url,icon_name,sort_order")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error) throw error;
  return data ?? [];
}
