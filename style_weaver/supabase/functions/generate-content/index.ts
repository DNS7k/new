import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const BACKGROUND_PRESETS: Record<string, string> = {
  white_studio: "clean white cyclorama studio with soft even lighting from two large softboxes, no shadows on background, professional e-commerce photography setup",
  outdoor: "golden hour natural outdoor setting with soft warm sunlight, shallow depth of field background with lush greenery bokeh",
  lifestyle: "modern minimalist apartment interior with large windows letting in soft natural daylight, clean contemporary furniture, lifestyle editorial setting",
  parisian: "a sunlit Parisian café terrace with wrought iron chairs and cobblestone, warm European afternoon light",
  concrete: "a raw minimalist concrete wall with geometric architectural shadows, urban editorial backdrop",
  beach: "tropical beach at sunset with warm golden light, soft sand, turquoise water in shallow depth of field background",
};

const FIDELITY = "CRITICAL: The model must look like a REAL PERSON photographed with a real camera. Ultra-realistic skin with visible pores, subtle skin imperfections, natural hair strands, realistic eye reflections. NO AI artifacts, NO plastic skin, NO uncanny valley. The image must be indistinguishable from a real photograph. Maintain ABSOLUTE FIDELITY to the model's appearance — same face, same body type, same skin tone, same hair in every generation.";

function buildPrompt(
  type: string,
  metadata: { type: string; color: string; fabric_hint: string; details?: string[]; style?: string },
  avatarDesc: string,
  backgroundPreset: string,
  customEnvironment?: string,
  editAction?: string,
  extraDetails?: string,
): string {
  const bg = customEnvironment || BACKGROUND_PRESETS[backgroundPreset] || BACKGROUND_PRESETS.white_studio;
  const details = metadata.details?.join(", ") || "fine stitching, quality fabric construction";

  if (type === "edit_image") {
    const actionMap: Record<string, string> = {
      "Trocar Roupa": `Keep the EXACT SAME model (identical face, body, skin tone, hair, every detail). Replace ONLY the clothing with the EXACT garment shown in the reference photo — replicate its color, pattern, fabric, fit, details, everything. Keep the same pose and background. The model must be pixel-perfect identical to the original. ${extraDetails || ''}`,
      "Trocar Cenário": `Keep the EXACT SAME model and EXACT SAME outfit (every detail identical). Change ONLY the background/environment. If a reference image is provided, match that environment exactly. Otherwise use: ${extraDetails || bg}. The model and clothing must remain pixel-perfect identical.`,
      "Trocar Influencer": `Keep the EXACT SAME outfit (${metadata.color} ${metadata.type}, same color, fabric, fit, details) and same pose/background. Replace the model with the person shown in the reference photo — match their face, body type, skin tone, hair exactly. ${extraDetails || ''}`,
      "Trocar Pose": `Keep the EXACT SAME model (identical face, hair, skin, body) wearing the EXACT SAME outfit. Change ONLY the pose to match the pose shown in the reference photo exactly — replicate the body position, arm placement, leg stance, head angle. Same background. ${extraDetails || ''}`,
    };
    const actionPrompt = actionMap[editAction || ''] || `Edit the image: ${editAction}. ${extraDetails || ''}`;
    return `${FIDELITY}\n\nEdit this fashion photograph. ${actionPrompt}\n\nOriginal garment: ${metadata.color} ${metadata.type} made of ${metadata.fabric_hint}. Details: ${details}.\n\nThe result must be a professional e-commerce photograph, shot on 85mm f/1.4, photorealistic, no text, no watermark.`;
  }

  switch (type) {
    case "image_studio":
      return `${FIDELITY}\n\nGenerate an ultra-realistic e-commerce product photograph. ${avatarDesc} wearing a ${metadata.color} ${metadata.type} made of ${metadata.fabric_hint}. The garment has: ${details}.\n\nSetting: ${bg}.\n\nThe model stands naturally with a relaxed confident pose, arms slightly away from body to show the garment silhouette clearly. Full body shot from head to mid-shin. The clothing fits perfectly, showing natural draping. Shot on Canon R5 with 85mm f/1.4 lens at ISO 100. Professional studio lighting. Clean, minimal, modern e-commerce style.\n\nAbsolutely NO text, NO watermark, NO props, NO graphic overlays.`;

    case "image_lifestyle":
      return `${FIDELITY}\n\nGenerate an ultra-realistic lifestyle fashion photograph. ${avatarDesc} wearing the same ${metadata.color} ${metadata.type} made of ${metadata.fabric_hint}. Three-quarter angle showing the garment from the side. Natural walking or standing pose.\n\nSetting: ${bg}.\n\nDetails visible: ${details}. Shot on 50mm f/1.8, natural light, slight background bokeh. Editorial lifestyle style. NO text, NO watermark.`;

    case "image_detail":
      return `Ultra-realistic close-up product detail photograph. A ${metadata.color} ${metadata.type} made of ${metadata.fabric_hint}. Extreme macro close-up showing: fabric weave texture, ${details}. Flat lay on pure white surface. Shot with 100mm macro lens at f/2.8. NO text, NO watermark.`;

    case "video_review":
      return `${FIDELITY}\n\nCinematic still frame from a fashion video. ${avatarDesc} wearing a ${metadata.color} ${metadata.type} made of ${metadata.fabric_hint}. Mid-turn dynamic angle, fabric in slight motion. ${bg}. Shallow depth of field. 9:16 vertical format. Fashion film aesthetic. NO text overlay.`;

    default:
      return `${FIDELITY}\n\nProfessional e-commerce photo of ${avatarDesc} wearing a ${metadata.color} ${metadata.type}. ${bg}. Ultra-realistic.`;
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const GOOGLE_AI_API_KEY = Deno.env.get("GOOGLE_AI_API_KEY");
    if (!GOOGLE_AI_API_KEY) throw new Error("GOOGLE_AI_API_KEY is not configured");

    const body = await req.json();
    const { type, metadata, avatar_desc, background_preset, custom_environment, image_base64, edit_action, extra_details, reference_base64_list } = body;
    // Backward compat: accept model_preset too
    const avatarDesc = avatar_desc || "an extremely photorealistic woman, 25 years old, slim, light skin, straight blonde hair";

    if (!type || !metadata) {
      return new Response(JSON.stringify({ error: "type and metadata are required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const prompt = buildPrompt(type, metadata, avatarDesc, background_preset || "white_studio", custom_environment, edit_action, extra_details);

    const parts: any[] = [];
    const refImages: string[] = reference_base64_list || [];

    if (type === "edit_image" && image_base64) {
      const refLabel: Record<string, string> = {
        "Trocar Roupa": "This is the EXACT garment to dress the model in — replicate every detail (color, pattern, fabric, fit, buttons, zippers):",
        "Trocar Cenário": "This is the environment/background to replicate exactly:",
        "Trocar Influencer": "This is the new model — replicate their face, body, skin, hair exactly:",
        "Trocar Pose": "This is the EXACT pose to replicate — match body position, arm placement, leg stance, head angle precisely:",
      };

      parts.push({ text: `You are editing this fashion photograph. Follow these instructions PRECISELY:\n\n${prompt}\n\nGenerate the edited version now.` });
      parts.push({ inline_data: { mime_type: "image/jpeg", data: image_base64 } });

      for (let i = 0; i < refImages.length; i++) {
        const label = refLabel[edit_action || ''] || `Reference image ${i + 1}:`;
        parts.push({ text: label });
        parts.push({ inline_data: { mime_type: "image/jpeg", data: refImages[i] } });
      }
    } else if (image_base64) {
      parts.push({
        text: `Look at this clothing item carefully. Generate a professional e-commerce photograph of a model wearing this EXACT garment. The garment must look identical to the reference — same color, pattern, fabric texture, details.\n\n${prompt}`,
      });
      parts.push({ inline_data: { mime_type: "image/jpeg", data: image_base64 } });
    } else {
      parts.push({ text: prompt });
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-image-preview:generateContent?key=${GOOGLE_AI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig: { responseModalities: ["TEXT", "IMAGE"] },
        }),
      }
    );

    if (!response.ok) {
      const t = await response.text();
      console.error("Google AI error:", response.status, t);
      return new Response(JSON.stringify({ error: `Erro na geração: ${response.status}`, detail: t }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    let imageUrl: string | undefined;
    const candidate = data.candidates?.[0]?.content;

    if (candidate?.parts) {
      for (const part of candidate.parts) {
        if (part.inlineData) {
          imageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
          break;
        }
        if (part.inline_data) {
          imageUrl = `data:${part.inline_data.mime_type};base64,${part.inline_data.data}`;
          break;
        }
      }
    }

    return new Response(JSON.stringify({
      image_url: imageUrl,
      prompt,
      type: type === "video_review" ? "video_frame" : "image",
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("generate-content error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
