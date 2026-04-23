/* =========================================================================
   Data service — Supabase-first with local fallback in the UI.
   See src/lib/supabaseClient.ts for the full SQL schema.
   ========================================================================= */

import { getSupabase, isSupabaseConfigured } from "./supabaseClient";

/* ---------- DB row shapes ---------- */

export type ProductRow = {
  id: string;
  slug: string;
  title: string;
  description: string;
  price: number;
  badge: string | null;
  icon_name: string | null;   // e.g. "Flame", "Quote" — matches Lucide icon
  accent: string | null;      // tailwind gradient: "from-rust-500 via-ember to-gold"
  featured: boolean;
  sort_order: number;
};

export type CourseRow = {
  id: string;
  slug: string;
  title: string;
  description: string;
  bounty: string;             // e.g. "12 000"
  tag: string;                // "Начальный" / "Средний" / "Продвинутый" / "Про"
  lessons: number;
  hours: number;
  crimes: string[];
  sort_order: number;
};

export type AnimeEpisode = {
  id: string;
  series_slug: string;
  number: number;
  title: string;
  description: string;
  duration: string;
  thumbnail_url: string;
  video_url: string;
  sort_order: number;
};

/* ---------- anime fallback (no inline copy in App.tsx, use this) ---------- */

export const FALLBACK_ANIME: AnimeEpisode[] = [
  {
    id: "e1",
    series_slug: "eastern-express",
    number: 1,
    title: "Asteroid Blues",
    description:
      "Спайк и Джет преследуют бегунка с красным глазом на пыльной станции — первая серия классики, которая задаёт весь тон.",
    duration: "24:13",
    thumbnail_url:
      "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=640&q=60",
    video_url:
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    sort_order: 0,
  },
  {
    id: "e2",
    series_slug: "eastern-express",
    number: 2,
    title: "Stray Dog Strut",
    description:
      "Корги по имени Эйн попадает в команду Bebop. Джаз-дуэль в китайском квартале.",
    duration: "24:09",
    thumbnail_url:
      "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=640&q=60",
    video_url:
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    sort_order: 1,
  },
  {
    id: "e3",
    series_slug: "eastern-express",
    number: 3,
    title: "Honky Tonk Women",
    description:
      "Фэй Валентайн делает ставку в казино и проигрывает всё, кроме пистолета. Дымный нуар.",
    duration: "24:20",
    thumbnail_url:
      "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=640&q=60",
    video_url:
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    sort_order: 2,
  },
  {
    id: "e4",
    series_slug: "eastern-express",
    number: 4,
    title: "Gateway Shuffle",
    description:
      "Экологические террористы, гиперворота и Фэй с обрезом. Блюз на выход.",
    duration: "24:05",
    thumbnail_url:
      "https://images.unsplash.com/photo-1470115636492-6d2b56f9146d?auto=format&fit=crop&w=640&q=60",
    video_url:
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    sort_order: 3,
  },
  {
    id: "e5",
    series_slug: "eastern-express",
    number: 5,
    title: "Ballad of Fallen Angels",
    description:
      "Старые счёты. Спайк входит в церковь с розой в зубах — и выходит другим человеком.",
    duration: "24:18",
    thumbnail_url:
      "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=640&q=60",
    video_url:
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    sort_order: 4,
  },
  {
    id: "e6",
    series_slug: "eastern-express",
    number: 6,
    title: "Sympathy for the Devil",
    description:
      "Мальчик с губной гармошкой старше, чем кажется. Медленный, печальный блюз.",
    duration: "24:15",
    thumbnail_url:
      "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=640&q=60",
    video_url:
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
    sort_order: 5,
  },
];

/* ---------- loaders (return [] if DB is not configured / empty / failed) ---------- */

export async function fetchProducts(): Promise<ProductRow[]> {
  if (!isSupabaseConfigured()) return [];
  const sb = getSupabase();
  if (!sb) return [];
  try {
    const { data, error } = await sb
      .from("products")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) throw error;
    return (data ?? []) as ProductRow[];
  } catch (e) {
    console.warn("[products] fetch failed, using fallback:", e);
    return [];
  }
}

export async function fetchCourses(): Promise<CourseRow[]> {
  if (!isSupabaseConfigured()) return [];
  const sb = getSupabase();
  if (!sb) return [];
  try {
    const { data, error } = await sb
      .from("courses")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) throw error;
    return (data ?? []) as CourseRow[];
  } catch (e) {
    console.warn("[courses] fetch failed, using fallback:", e);
    return [];
  }
}

export async function getAnimeEpisodes(
  series = "eastern-express",
): Promise<AnimeEpisode[]> {
  if (!isSupabaseConfigured()) return FALLBACK_ANIME;
  const sb = getSupabase();
  if (!sb) return FALLBACK_ANIME;
  try {
    const { data, error } = await sb
      .from("anime_episodes")
      .select("*")
      .eq("series_slug", series)
      .order("sort_order", { ascending: true });
    if (error) throw error;
    if (!data || data.length === 0) return FALLBACK_ANIME;
    return data as AnimeEpisode[];
  } catch (e) {
    console.warn("[anime] fetch failed, using fallback:", e);
    return FALLBACK_ANIME;
  }
}

/* ---------- writes ---------- */

export async function insertLead(lead: {
  name: string;
  contact: string;
  message?: string;
  source?: string;
}): Promise<void> {
  const sb = getSupabase();
  if (!sb) return; // silent — Telegram is the primary sink
  try {
    await sb.from("leads").insert([lead]);
  } catch (e) {
    console.warn("[leads] insert failed:", e);
  }
}
