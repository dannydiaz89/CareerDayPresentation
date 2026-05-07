import { z } from "zod";

export const staffRoleSchema = z.enum([
  "Teacher",
  "Principal",
  "Counselor",
  "Office Staff",
  "Coach",
  "Nurse",
  "Librarian",
  "Other"
]);

export const staffCreateSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(80),
  lastName: z.string().trim().min(1, "Last name is required").max(80),
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email").max(120),
  role: staffRoleSchema
});

export const staffUpdateSchema = staffCreateSchema;

export const spotifySearchSchema = z.object({
  query: z.string().trim().min(1, "Search text is required").max(120),
  type: z.enum(["artist", "album", "track"]).default("track")
});

export type StaffRole = z.infer<typeof staffRoleSchema>;
export type StaffCreate = z.infer<typeof staffCreateSchema>;
export type StaffUpdate = z.infer<typeof staffUpdateSchema>;
export type SpotifySearch = z.infer<typeof spotifySearchSchema>;

export type Staff = StaffCreate & {
  id: number;
  createdAt: string;
  updatedAt: string;
};

export type Health = {
  ok: boolean;
  spotifyConfigured: boolean;
  openAIConfigured: boolean;
};

export type AppPage = "crud" | "spotify" | "ai";

export type PageHeaderProps = {
  eyebrow: string;
  title: string;
  description: string;
};

export type SpotifyToken = {
  accessToken: string;
  expiresAt: number;
};

export type SpotifyImage = {
  url: string;
};

export type SpotifyArtist = {
  id: string;
  name: string;
  genres?: string[];
  images?: SpotifyImage[];
  external_urls?: {
    spotify?: string;
  };
  type?: string;
};

export type SpotifyItem = {
  id: string;
  name: string;
  images?: SpotifyImage[];
  album?: {
    id?: string;
    name?: string;
    images?: SpotifyImage[];
  };
  artists?: SpotifyArtist[];
  genres?: string[];
  release_date?: string;
  type?: string;
  external_urls?: {
    spotify?: string;
  };
};

export type SpotifyAlbumSummary = {
  id: string;
  name: string;
  image?: string;
};

export type SpotifyAlbumTrack = {
  id: string;
  name: string;
  track_number?: number;
  duration_ms?: number;
  artists?: SpotifyArtist[];
  external_urls?: {
    spotify?: string;
  };
};

export type SpotifySearchCollectionKey = `${SpotifySearch["type"]}s`;

export type SpotifySearchResults = Partial<
  Record<SpotifySearchCollectionKey, { items: SpotifyItem[] }>
>;

export type SpotifySearchResponse = {
  demoMode: boolean;
  message?: string;
  results?: SpotifySearchResults;
};

export type SpotifyAlbumTracksResponse = {
  demoMode: boolean;
  message?: string;
  tracks: SpotifyAlbumTrack[];
};

export type AiPhotoResponse = {
  demoMode: boolean;
  model?: string;
  description: string;
  concepts?: string[];
};

export function getSpotifyCollectionKey(type: SpotifySearch["type"]): SpotifySearchCollectionKey {
  return `${type}s`;
}
