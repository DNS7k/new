import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const GOOGLE_AI_API_KEY = Deno.env.get("GOOGLE_AI_API_KEY");
    if (!GOOGLE_AI_API_KEY) throw new Error("GOOGLE_AI_API_KEY is not configured");

    const { image_base64 } = await req.json();
    if (!image_base64) {
      return new Response(JSON.stringify({ error: "image_base64 is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const systemText = `Você é um especialista em moda e análise de vestuário. Analise a imagem do produto e retorne APENAS um JSON com os seguintes campos:
- type: tipo da peça em português (ex: "vestido longo", "calça jeans", "blusa cropped")
- color: cor dominante em inglês (ex: "dusty rose", "navy blue", "ivory")
- category: categoria em inglês (ex: "dresses", "pants", "tops", "skirts", "outerwear")
- fabric_hint: tipo provável de tecido em inglês (ex: "silk", "cotton", "denim", "linen", "satin", "crepe")
- details: lista de até 3 detalhes notáveis em português (ex: ["decote V", "bordado floral", "fenda lateral"])
- style: estilo geral (ex: "casual", "formal", "streetwear", "boho", "minimalist")

Responda APENAS com o JSON, sem markdown ou texto extra.`;

    const body = JSON.stringify({
      systemInstruction: { parts: [{ text: systemText }] },
      contents: [{
        role: "user",
        parts: [
          { text: "Analise esta peça de roupa:" },
          { inline_data: { mime_type: "image/jpeg", data: image_base64 } },
        ],
      }],
    });

    // Try multiple models with retries on 503/429 (overload)
    const models = ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"];
    let response: Response | null = null;
    let lastError = "";

    outer: for (const model of models) {
      for (let attempt = 0; attempt < 3; attempt++) {
        const r = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GOOGLE_AI_API_KEY}`,
          { method: "POST", headers: { "Content-Type": "application/json" }, body }
        );
        if (r.ok) { response = r; break outer; }
        lastError = await r.text();
        console.error(`Google AI ${model} attempt ${attempt + 1}: ${r.status}`, lastError);
        if (r.status !== 503 && r.status !== 429 && r.status !== 500) break; // non-retryable, try next model
        await new Promise((res) => setTimeout(res, 800 * Math.pow(2, attempt))); // 800ms, 1.6s, 3.2s
      }
    }

    if (!response) {
      return new Response(
        JSON.stringify({ error: "Modelos do Google AI sobrecarregados. Tente novamente em alguns segundos." }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text || "";

    let metadata;
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      metadata = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
    } catch {
      metadata = null;
    }

    if (!metadata) {
      return new Response(JSON.stringify({ error: "Não foi possível analisar a imagem" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ metadata }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("analyze-garment error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
