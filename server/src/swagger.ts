import type { OpenAPIV3 } from "openapi-types";

export const openApiDocument: OpenAPIV3.Document = {
  openapi: "3.0.3",
  info: {
    title: "Career Day API",
    version: "1.0.0",
    description:
      "API for the Career Day demo app. It shows CRUD, third-party APIs, and programmatic AI."
  },
  servers: [
    {
      url: "http://localhost:4000",
      description: "Local development server"
    }
  ],
  tags: [
    { name: "Health", description: "Server and integration status" },
    { name: "Staff", description: "CRUD operations backed by SQLite" },
    { name: "Spotify", description: "External API calls through the backend" },
    { name: "AI", description: "Photo upload and AI image identification" }
  ],
  paths: {
    "/api/health": {
      get: {
        tags: ["Health"],
        summary: "Check API status",
        responses: {
          "200": {
            description: "Server status and integration configuration.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Health" }
              }
            }
          }
        }
      }
    },
    "/api/staff": {
      get: {
        tags: ["Staff"],
        summary: "List all staff records",
        responses: {
          "200": {
            description: "Staff records sorted by last and first name.",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["staff"],
                  properties: {
                    staff: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Staff" }
                    }
                  }
                }
              }
            }
          }
        }
      },
      post: {
        tags: ["Staff"],
        summary: "Create a staff record",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/StaffInput" }
            }
          }
        },
        responses: {
          "201": {
            description: "Created staff record.",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["staff"],
                  properties: {
                    staff: { $ref: "#/components/schemas/Staff" }
                  }
                }
              }
            }
          },
          "400": { $ref: "#/components/responses/ValidationError" }
        }
      }
    },
    "/api/staff/{id}": {
      put: {
        tags: ["Staff"],
        summary: "Update a staff record",
        parameters: [{ $ref: "#/components/parameters/StaffId" }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/StaffInput" }
            }
          }
        },
        responses: {
          "200": {
            description: "Updated staff record.",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["staff"],
                  properties: {
                    staff: { $ref: "#/components/schemas/Staff" }
                  }
                }
              }
            }
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "404": { $ref: "#/components/responses/NotFound" }
        }
      },
      delete: {
        tags: ["Staff"],
        summary: "Delete a staff record",
        parameters: [{ $ref: "#/components/parameters/StaffId" }],
        responses: {
          "204": {
            description: "Staff record deleted."
          },
          "404": { $ref: "#/components/responses/NotFound" }
        }
      }
    },
    "/api/spotify/status": {
      get: {
        tags: ["Spotify"],
        summary: "Check whether Spotify credentials are configured",
        responses: {
          "200": {
            description: "Spotify configuration status.",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["configured"],
                  properties: {
                    configured: { type: "boolean", example: false }
                  }
                }
              }
            }
          }
        }
      }
    },
    "/api/spotify/search": {
      post: {
        tags: ["Spotify"],
        summary: "Search Spotify",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/SpotifySearchInput" }
            }
          }
        },
        responses: {
          "200": {
            description:
              "Spotify search results, or demo-mode guidance if credentials are missing.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SpotifySearchResponse" }
              }
            }
          },
          "400": { $ref: "#/components/responses/ValidationError" }
        }
      }
    },
    "/api/spotify/albums/{albumId}/tracks": {
      get: {
        tags: ["Spotify"],
        summary: "List tracks in an album",
        parameters: [
          {
            name: "albumId",
            in: "path",
            required: true,
            schema: { type: "string" },
            example: "5K79FLRUCSysQnVESLcTdb"
          }
        ],
        responses: {
          "200": {
            description: "Album tracks, or demo-mode guidance if credentials are missing.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SpotifyAlbumTracksResponse" }
              }
            }
          }
        }
      }
    },
    "/api/ai/photo": {
      post: {
        tags: ["AI"],
        summary: "Identify what is in an uploaded photo",
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                required: ["photo"],
                properties: {
                  photo: {
                    type: "string",
                    format: "binary",
                    description: "Image file up to 5 MB."
                  }
                }
              }
            }
          }
        },
        responses: {
          "200": {
            description: "AI image description, or demo-mode guidance if no API key is configured.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AiPhotoResponse" }
              }
            }
          },
          "400": {
            description: "Missing or invalid image upload.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Error" }
              }
            }
          }
        }
      }
    }
  },
  components: {
    parameters: {
      StaffId: {
        name: "id",
        in: "path",
        required: true,
        schema: {
          type: "integer",
          minimum: 1
        },
        example: 1
      }
    },
    responses: {
      ValidationError: {
        description: "Request validation failed.",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/ValidationError" }
          }
        }
      },
      NotFound: {
        description: "Requested record was not found.",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/Error" }
          }
        }
      }
    },
    schemas: {
      Health: {
        type: "object",
        required: ["ok", "spotifyConfigured", "openAIConfigured"],
        properties: {
          ok: { type: "boolean", example: true },
          spotifyConfigured: { type: "boolean", example: false },
          openAIConfigured: { type: "boolean", example: false }
        }
      },
      StaffRole: {
        type: "string",
        enum: [
          "Teacher",
          "Principal",
          "Counselor",
          "Office Staff",
          "Coach",
          "Nurse",
          "Librarian",
          "Other"
        ]
      },
      StaffInput: {
        type: "object",
        required: ["firstName", "lastName", "email", "role"],
        properties: {
          firstName: { type: "string", minLength: 1, maxLength: 80, example: "Avery" },
          lastName: { type: "string", minLength: 1, maxLength: 80, example: "Johnson" },
          email: {
            type: "string",
            format: "email",
            minLength: 1,
            maxLength: 120,
            example: "avery.johnson@school.edu"
          },
          role: { $ref: "#/components/schemas/StaffRole" }
        }
      },
      Staff: {
        allOf: [
          { $ref: "#/components/schemas/StaffInput" },
          {
            type: "object",
            required: ["id", "createdAt", "updatedAt"],
            properties: {
              id: { type: "integer", example: 1 },
              createdAt: { type: "string", example: "2026-05-05 22:13:41" },
              updatedAt: { type: "string", example: "2026-05-05 22:13:41" }
            }
          }
        ]
      },
      SpotifySearchInput: {
        type: "object",
        required: ["query"],
        properties: {
          query: { type: "string", minLength: 1, maxLength: 120, example: "Bad Bunny" },
          type: {
            type: "string",
            enum: ["artist", "album", "track"],
            default: "track",
            example: "track"
          }
        }
      },
      SpotifySearchResponse: {
        type: "object",
        required: ["demoMode"],
        properties: {
          demoMode: { type: "boolean", example: false },
          message: {
            type: "string",
            example:
              "Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET to .env to search live Spotify data."
          },
          results: {
            type: "object",
            additionalProperties: true
          }
        }
      },
      SpotifyAlbumTrack: {
        type: "object",
        required: ["id", "name"],
        properties: {
          id: { type: "string", example: "0V3wPSX9ygBnCm8psDIegu" },
          name: { type: "string", example: "Anti-Hero" },
          track_number: { type: "integer", example: 3 },
          duration_ms: { type: "integer", example: 200690 },
          artists: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string", example: "06HL4z0CvFAxyc27GXpf02" },
                name: { type: "string", example: "Bad Bunny" }
              }
            }
          }
        }
      },
      SpotifyAlbumTracksResponse: {
        type: "object",
        required: ["demoMode", "tracks"],
        properties: {
          demoMode: { type: "boolean", example: false },
          message: {
            type: "string",
            example: "Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET to .env to load album tracks."
          },
          tracks: {
            type: "array",
            items: { $ref: "#/components/schemas/SpotifyAlbumTrack" }
          }
        }
      },
      AiPhotoResponse: {
        type: "object",
        required: ["demoMode", "description"],
        properties: {
          demoMode: { type: "boolean", example: false },
          model: { type: "string", example: "gpt-4.1-mini" },
          description: {
            type: "string",
            example: "- A classroom with students\n- A whiteboard\n- Desks and chairs"
          },
          concepts: {
            type: "array",
            items: { type: "string" },
            example: ["API key", "image upload", "AI model"]
          }
        }
      },
      Error: {
        type: "object",
        required: ["error"],
        properties: {
          error: { type: "string", example: "Staff member not found." }
        }
      },
      ValidationError: {
        type: "object",
        required: ["error", "details"],
        properties: {
          error: { type: "string", example: "Validation failed." },
          details: {
            type: "array",
            items: {
              type: "object",
              required: ["path", "message"],
              properties: {
                path: { type: "string", example: "firstName" },
                message: { type: "string", example: "First name is required" }
              }
            }
          }
        }
      }
    }
  }
};
