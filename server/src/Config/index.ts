import "./loadEnv.js";

const spotifyClientId = process.env.SPOTIFY_CLIENT_ID || undefined;
const spotifyClientSecret = process.env.SPOTIFY_CLIENT_SECRET || undefined;
const openAIApiKey = process.env.OPENAI_API_KEY || undefined;

export const appConfig = {
  port: Number(process.env.PORT || 4000),
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173"
};

export const spotifyConfig = {
  clientId: spotifyClientId,
  clientSecret: spotifyClientSecret,
  isConfigured: Boolean(spotifyClientId && spotifyClientSecret)
};

export const openAIConfig = {
  apiKey: openAIApiKey,
  model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
  isConfigured: Boolean(openAIApiKey)
};
