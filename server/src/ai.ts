import OpenAI from "openai";
import { openAIConfig } from "./Config/index.js";

export function hasOpenAIConfig() {
  return openAIConfig.isConfigured;
}

export async function identifyImage(file: Express.Multer.File) {
  if (!hasOpenAIConfig()) {
    return {
      demoMode: true,
      description:
        "Add OPENAI_API_KEY to .env and restart the server to identify the uploaded Pokemon.",
      concepts: ["API key", "image upload", "AI model", "image recognition"]
    };
  }

  const openai = new OpenAI({ apiKey: openAIConfig.apiKey });
  const model = openAIConfig.model;
  const base64 = file.buffer.toString("base64");
  const dataUrl = `data:${file.mimetype};base64,${base64}`;

  const response = await openai.responses.create({
    model,
    input: [
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text: [
              "This is for a career day software engineering demo inspired by a Pokemon guessing game.",
              "Identify the Pokemon in this image. If it is not a Pokemon, say that clearly.",
              "Keep the answer classroom friendly and concise.",
              "Start with 'It is ...' when confident, then add 3 short clues about what visual features helped you decide.",
              "If there are multiple Pokemon, identify them all if possible from top left to bottom right, but it's okay to miss some if the image is unclear.",
              "If you can't identify it, say that clearly and give your best guess with clues about what features you see."
            ].join(" ")
          },
          {
            type: "input_image",
            image_url: dataUrl,
            detail: "auto"
          }
        ]
      }
    ],
    reasoning: { effort: "minimal" },
    text: { verbosity: "low" },
    max_output_tokens: 1_000
  });

  const fallbackReason =
    response.status === "incomplete"
      ? `The model stopped early because of ${response.incomplete_details?.reason ?? "an incomplete response"}.`
      : `Response status: ${response.status}.`;

  return {
    demoMode: false,
    model,
    description:
      response.output_text?.trim() || `The model did not return a text answer. ${fallbackReason}`
  };
}
