import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const BASE_URL = "https://generativelanguage.googleapis.com/v1beta";
const MAX_RETRIES = 5;
const BASE_DELAY_MS = 2000;

async function parseErrorPayload(response: Response) {
  const text = await response.text();
  try {
    return { text, json: JSON.parse(text) };
  } catch {
    return { text, json: null };
  }
}

function getProviderErrorMessage(payload: unknown): string | undefined {
  if (!payload || typeof payload !== "object") return undefined;
  const providerError = (payload as { error?: { message?: string } }).error;
  return providerError?.message;
}

function isQuotaExceeded(payload: unknown): boolean {
  if (!payload || typeof payload !== "object") return false;
  const providerError = (payload as { error?: { status?: string; message?: string; code?: number } }).error;
  const status = providerError?.status;
  const message = providerError?.message?.toLowerCase() ?? "";
  return providerError?.code === 429 || status === "RESOURCE_EXHAUSTED" || message.includes("quota");
}

function isInvalidApiKey(payload: unknown): boolean {
  if (!payload || typeof payload !== "object") return false;
  const providerError = (payload as { error?: { status?: string; message?: string; details?: Array<{ reason?: string }> } }).error;
  const status = providerError?.status;
  const message = providerError?.message?.toLowerCase() ?? "";
  const reasons = providerError?.details?.map((detail) => detail.reason);
  return status === "INVALID_ARGUMENT" && (
    message.includes("api key not valid") ||
    reasons?.includes("API_KEY_INVALID")
  );
}

async function fetchWithRetry(url: string, options: RequestInit): Promise<Response> {
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    const response = await fetch(url, options);
    if (response.status !== 429) return response;
    const delay = BASE_DELAY_MS * Math.pow(2, attempt) + Math.random() * 1000;
    console.warn(`Rate limit 429. Retry ${attempt + 1}/${MAX_RETRIES} in ${delay.toFixed(0)}ms`);
    await new Promise(r => setTimeout(r, delay));
  }
  return fetch(url, options);
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const GOOGLE_AI_API_KEY = Deno.env.get("GOOGLE_AI_API_KEY");
    if (!GOOGLE_AI_API_KEY) throw new Error("GOOGLE_AI_API_KEY is not configured");

    const { action, prompt, aspect_ratio, operation_name, model_id, image_base64, end_frame_base64 } = await req.json();

    if (action === "generate") {
      if (!prompt) {
        return new Response(JSON.stringify({ error: "prompt is required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Default to veo-3.1-generate-preview
      const modelName = model_id || "veo-3.1-generate-preview";
      const endpoint = `${BASE_URL}/models/${modelName}:predictLongRunning`;

      // Build the instance — include image for image-to-video fidelity
      const instance: Record<string, unknown> = { prompt };
      if (image_base64) {
        instance.image = {
          bytesBase64Encoded: image_base64,
          mimeType: "image/png",
        };
      }
      if (end_frame_base64) {
        instance.endImage = {
          bytesBase64Encoded: end_frame_base64,
          mimeType: "image/png",
        };
      }

      const response = await fetchWithRetry(endpoint, {
        method: "POST",
        headers: {
          "x-goog-api-key": GOOGLE_AI_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          instances: [instance],
          parameters: {
            aspectRatio: aspect_ratio || "9:16",
          },
        }),
      });

      if (!response.ok) {
        const { text, json } = await parseErrorPayload(response);
        console.error(`${modelName} generate error:`, response.status, text);

        if (response.status === 429 || isQuotaExceeded(json)) {
          return new Response(
            JSON.stringify({
              error: "Cota da API excedida",
              detail: getProviderErrorMessage(json) || "Sua chave atual não tem cota disponível para gerar vídeos agora.",
              code: "QUOTA_EXCEEDED",
              retryable: true,
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        if (response.status === 400 && isInvalidApiKey(json)) {
          return new Response(
            JSON.stringify({
              error: "Chave de API inválida",
              detail: getProviderErrorMessage(json) || "A chave configurada para geração de vídeo não é válida.",
              code: "INVALID_API_KEY",
              retryable: false,
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        return new Response(
          JSON.stringify({
            error: `Erro ao iniciar geração de vídeo: ${response.status}`,
            detail: getProviderErrorMessage(json) || "Falha ao iniciar a geração de vídeo.",
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: response.status }
        );
      }

      const data = await response.json();
      return new Response(
        JSON.stringify({ operation_name: data.name, status: "started" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "poll") {
      if (!operation_name) {
        return new Response(JSON.stringify({ error: "operation_name is required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const response = await fetchWithRetry(`${BASE_URL}/${operation_name}`, {
        headers: { "x-goog-api-key": GOOGLE_AI_API_KEY },
      });

      if (!response.ok) {
        const { text, json } = await parseErrorPayload(response);
        console.error("Veo poll error:", response.status, text);

        if (response.status === 429 || isQuotaExceeded(json)) {
          return new Response(
            JSON.stringify({
              done: false,
              error: "Cota da API excedida",
              detail: getProviderErrorMessage(json) || "A consulta do vídeo foi limitada temporariamente.",
              code: "QUOTA_EXCEEDED",
              retryable: true,
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        if (response.status === 400 && isInvalidApiKey(json)) {
          return new Response(
            JSON.stringify({
              done: false,
              error: "Chave de API inválida",
              detail: getProviderErrorMessage(json) || "A chave configurada para geração de vídeo não é válida.",
              code: "INVALID_API_KEY",
              retryable: false,
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        return new Response(
          JSON.stringify({
            error: `Erro ao consultar status: ${response.status}`,
            detail: getProviderErrorMessage(json) || "Falha ao consultar o status da geração.",
          }),
          { status: response.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const data = await response.json();

      if (data.done) {
        const videoUri =
          data.response?.generateVideoResponse?.generatedSamples?.[0]?.video?.uri;

        if (videoUri) {
          return new Response(
            JSON.stringify({
              done: true,
              video_url: `${videoUri}&key=${GOOGLE_AI_API_KEY}`,
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        return new Response(
          JSON.stringify({ done: true, error: "Vídeo gerado mas sem URL disponível", raw: data }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({ done: false, status: "processing" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'action must be "generate" or "poll"' }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("generate-video error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
