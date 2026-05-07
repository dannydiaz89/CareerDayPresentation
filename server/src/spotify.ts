import type { SpotifyAlbumTrack, SpotifySearch, SpotifyToken } from "@career-day/shared";
import { spotifyConfig } from "./Config/index.js";

let cachedToken: SpotifyToken | null = null;

export function hasSpotifyConfig() {
  return spotifyConfig.isConfigured;
}

async function getSpotifyToken() {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 30_000) {
    return cachedToken.accessToken;
  }

  if (!hasSpotifyConfig()) {
    throw new Error("Spotify credentials are not configured.");
  }

  const credentials = Buffer.from(
    `${spotifyConfig.clientId}:${spotifyConfig.clientSecret}`
  ).toString("base64");

  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded"
    },
    body: new URLSearchParams({ grant_type: "client_credentials" })
  });

  if (!response.ok) {
    throw new Error(`Spotify token request failed with status ${response.status}.`);
  }

  const token = (await response.json()) as { access_token: string; expires_in: number };
  cachedToken = {
    accessToken: token.access_token,
    expiresAt: Date.now() + token.expires_in * 1000
  };

  return cachedToken.accessToken;
}

export async function searchSpotify(input: SpotifySearch) {
  const accessToken = await getSpotifyToken();
  const params = new URLSearchParams({
    q: input.query,
    type: input.type,
    limit: "8",
    market: "US"
  });

  const response = await fetch(`https://api.spotify.com/v1/search?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });

  if (!response.ok) {
    throw new Error(`Spotify search failed with status ${response.status}.`);
  }

  return response.json();
}

export async function getAlbumTracks(albumId: string): Promise<SpotifyAlbumTrack[]> {
  const accessToken = await getSpotifyToken();
  const params = new URLSearchParams({
    limit: "50",
    market: "US"
  });

  const response = await fetch(
    `https://api.spotify.com/v1/albums/${albumId}/tracks?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` }
    }
  );

  if (!response.ok) {
    throw new Error(`Spotify album tracks request failed with status ${response.status}.`);
  }

  const payload = (await response.json()) as {
    items?: SpotifyAlbumTrack[];
  };

  return payload.items ?? [];
}
