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

    const { productName, metadata, tipo, estilo, acao, camera, styleTags, dialogText, customModelDesc, customEnvironment } = await req.json();

    if (!metadata) {
      return new Response(JSON.stringify({ error: "metadata is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const styleList = (styleTags || []).join(", ");
    const modelDescPart = customModelDesc ? `\nDescrição da modelo: ${customModelDesc}` : "";
    const envPart = customEnvironment ? `\nCenário personalizado: ${customEnvironment}` : "";

    const systemPrompt = `Você é um diretor de fashion films e roteirista especializado em vídeos curtos de moda para TikTok Shop, Reels e Kwai.

REGRAS ABSOLUTAS:
1. O prompt deve ser em INGLÊS
2. NUNCA inclua voz, narração, fala ou diálogo — todos os vídeos são FASHION FILMS SILENCIOSOS
3. O vídeo deve ter APENAS música de fundo (lo-fi, chill, editorial) e sons ambiente
4. Descreva movimentos cinematográficos de câmera (slow pan, tracking shot, dolly zoom)
5. A modelo deve parecer EXTREMAMENTE REALISTA — pele real com poros, cabelo natural, expressões genuínas
6. Descreva iluminação profissional detalhada
7. Foco total na roupa, textura, caimento, movimento do tecido
8. Estilo: fashion film editorial de alta moda, como campanhas da Zara, COS, Massimo Dutti

ANÁLISE PROFUNDA DO PRODUTO:
- Analise o tipo de peça (${metadata.type}) e descreva como ela se move no corpo
- Considere o tecido (${metadata.fabric_hint}) e como a luz interage com ele
- Use a cor (${metadata.color}) para definir a paleta de iluminação complementar
- Os detalhes (${metadata.details?.join(", ") || "sem detalhes"}) devem ser mostrados em close-ups durante o vídeo

Formato: retorne APENAS o prompt do vídeo Veo 3.1, texto puro sem markdown.`;

    const userPrompt = `Produto: ${productName || metadata.type}
Tipo de peça: ${tipo || "Roupa"} — ${metadata.type}
Cor: ${metadata.color}
Tecido: ${metadata.fabric_hint}
Detalhes da peça: ${metadata.details?.join(", ") || "sem detalhes especiais"}
Estilo visual: ${metadata.style || "não definido"}

Configurações do vídeo:
- Estilo: ${estilo || "UGC"} 
- Ação principal: ${acao || "Vestindo"}
- Câmera: ${camera || "Câmera"}
- Tags: ${styleList || "fashion film"}
- Formato: 9:16 vertical
- Duração: 8 segundos
- SEM VOZ, SEM NARRAÇÃO — apenas fashion film silencioso com música${modelDescPart}${envPart}

Gere o prompt de vídeo Veo 3.1 agora. Seja extremamente detalhado sobre movimentos de câmera, iluminação, e como o tecido se comporta.`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GOOGLE_AI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        }),
      }
    );

    if (!response.ok) {
      const t = await response.text();
      console.error("Google AI error:", response.status, t);
      return new Response(JSON.stringify({ error: "Erro ao gerar roteiro" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    let script = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    
    script = script.replace(/\b(voice[- ]?over|narrat|speak|say|dialog|monolog|talk|whisper|murmur)\b/gi, '');

    return new Response(JSON.stringify({ script }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("generate-script error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
