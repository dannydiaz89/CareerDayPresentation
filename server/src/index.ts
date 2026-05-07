import cors from "cors";
import express from "express";
import multer from "multer";
import swaggerUi from "swagger-ui-express";
import { ZodError } from "zod";
import { spotifySearchSchema, staffCreateSchema, staffUpdateSchema } from "@career-day/shared";
import { appConfig } from "./Config/index.js";
import { closeDatabase, createStaff, deleteStaff, listStaff, updateStaff } from "./db.js";
import { identifyImage, hasOpenAIConfig } from "./ai.js";
import { getAlbumTracks, hasSpotifyConfig, searchSpotify } from "./spotify.js";
import { openApiDocument } from "./swagger.js";

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }
});

app.use(cors({ origin: appConfig.clientOrigin }));
app.use(express.json());
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openApiDocument));

app.get("/api/openapi.json", (_req, res) => {
  res.json(openApiDocument);
});

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    spotifyConfigured: hasSpotifyConfig(),
    openAIConfigured: hasOpenAIConfig()
  });
});

app.get("/api/staff", (_req, res) => {
  res.json({ staff: listStaff() });
});

app.post("/api/staff", (req, res, next) => {
  try {
    const input = staffCreateSchema.parse(req.body);
    res.status(201).json({ staff: createStaff(input) });
  } catch (error) {
    next(error);
  }
});

app.put("/api/staff/:id", (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const input = staffUpdateSchema.parse(req.body);
    const staff = updateStaff(id, input);

    if (!staff) {
      res.status(404).json({ error: "Staff member not found." });
      return;
    }

    res.json({ staff });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/staff/:id", (req, res) => {
  const deleted = deleteStaff(Number(req.params.id));
  res.status(deleted ? 204 : 404).send();
});

app.get("/api/spotify/status", (_req, res) => {
  res.json({ configured: hasSpotifyConfig() });
});

app.post("/api/spotify/search", async (req, res, next) => {
  try {
    if (!hasSpotifyConfig()) {
      res.json({
        demoMode: true,
        message:
          "Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET to .env to search live Spotify data.",
        results: []
      });
      return;
    }

    const input = spotifySearchSchema.parse(req.body);
    const results = await searchSpotify(input);
    res.json({ demoMode: false, results });
  } catch (error) {
    next(error);
  }
});

app.get("/api/spotify/albums/:albumId/tracks", async (req, res, next) => {
  try {
    if (!hasSpotifyConfig()) {
      res.json({
        demoMode: true,
        message: "Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET to .env to load album tracks.",
        tracks: []
      });
      return;
    }

    const tracks = await getAlbumTracks(req.params.albumId);
    res.json({ demoMode: false, tracks });
  } catch (error) {
    next(error);
  }
});

app.post("/api/ai/photo", upload.single("photo"), async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: "Photo is required." });
      return;
    }

    if (!req.file.mimetype.startsWith("image/")) {
      res.status(400).json({ error: "Uploaded file must be an image." });
      return;
    }

    const result = await identifyImage(req.file);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

app.use(
  (error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (error instanceof ZodError) {
      res.status(400).json({
        error: "Validation failed.",
        details: error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message
        }))
      });
      return;
    }

    const message = error instanceof Error ? error.message : "Something went wrong.";
    res.status(500).json({ error: message });
  }
);

const server = app.listen(appConfig.port, () => {
  console.log(`Career Day API running on http://localhost:${appConfig.port}`);
});

let isShuttingDown = false;

function shutdown(signal: NodeJS.Signals) {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;
  console.log(`${signal} received. Closing Career Day API...`);

  const forceShutdown = setTimeout(() => {
    console.error("Forcing API shutdown after timeout.");
    server.closeAllConnections();
    process.exit(1);
  }, 5_000);

  forceShutdown.unref();
  server.closeIdleConnections();

  server.close((error) => {
    clearTimeout(forceShutdown);

    try {
      closeDatabase();
    } catch (dbError) {
      console.error("Error closing SQLite database:", dbError);
    }

    if (error) {
      console.error("Error closing HTTP server:", error);
      process.exit(1);
    }

    console.log("Career Day API closed.");
    process.exit(0);
  });
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
