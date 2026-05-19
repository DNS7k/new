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

    const { frames_base64 } = await req.json();

    if (!frames_base64 || !Array.isArray(frames_base64) || frames_base64.length === 0) {
      return new Response(
        JSON.stringify({ error: "frames_base64 array is required (2-8 frames)" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const systemPrompt = `You are a professional cinematographer and motion director analyzing a reference video for recreation.

Analyze the sequential frames extracted from a fashion video. They are in chronological order.

You MUST output EXACTLY two sections separated by the marker "---CAMERA---". 

SECTION 1 — BODY MOTION (before the marker):
Describe every movement the model makes frame by frame as a continuous motion direction prompt:
- Exact body position changes (arms, legs, torso, head angle)
- Speed and rhythm of movements (slow, fast, pausing)
- Direction of movement (toward camera, away, lateral, spinning)
- Weight shifts, balance changes, facial expressions
- Timing, beats, pauses, transitions between poses
- Environmental context (wind, props, lighting direction)

SECTION 2 — CAMERA (after the marker):
Describe the camera behavior in a structured format with these exact labels, one per line:
ANGLE: (e.g. Frontal, 3/4 Lateral, Low Angle, High Angle, Full body, Close-up, etc.)
MOVEMENT: (e.g. Fixed, Dolly in, Dolly out, Tracking lateral, Orbit, Tilt up, Zoom, Steadicam, etc.)
SPEED: (e.g. Very slow, Slow, Normal, Fast)
DISTANCE_CHANGE: (e.g. Gets closer, Pulls away, Stays constant, Varies)

Write in English. Start directly — no preamble, no markdown headers.`;

    // Build parts for Gemini multimodal
    const parts: any[] = [
      { text: `Analyze these ${frames_base64.length} sequential frames from a fashion video:` }
    ];

    for (let i = 0; i < frames_base64.length; i++) {
      parts.push({ text: `Frame ${i + 1}/${frames_base64.length}:` });
      const raw = frames_base64[i].startsWith("data:")
        ? frames_base64[i].split(",")[1]
        : frames_base64[i];
      parts.push({ inline_data: { mime_type: "image/jpeg", data: raw } });
    }

    const reqBody = JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts }],
    });

    const models = ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"];
    let response: Response | null = null;
    let lastError = "";

    outer: for (const model of models) {
      for (let attempt = 0; attempt < 3; attempt++) {
        const r = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GOOGLE_AI_API_KEY}`,
          { method: "POST", headers: { "Content-Type": "application/json" }, body: reqBody }
        );
        if (r.ok) { response = r; break outer; }
        lastError = await r.text();
        console.error(`Google AI ${model} attempt ${attempt + 1}: ${r.status}`, lastError);
        if (r.status !== 503 && r.status !== 429 && r.status !== 500) break;
        await new Promise((res) => setTimeout(res, 800 * Math.pow(2, attempt)));
      }
    }

    if (!response) {
      return new Response(
        JSON.stringify({ error: "Modelos sobrecarregados. Tente novamente em alguns segundos." }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    const fullText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";

    // Split into motion and camera sections
    const [motionPart, cameraPart] = fullText.split("---CAMERA---");
    const motionDescription = (motionPart || "").trim();

    // Parse camera info
    const cameraInfo: Record<string, string> = {};
    if (cameraPart) {
      const lines = cameraPart.trim().split("\n");
      for (const line of lines) {
        const match = line.match(/^(ANGLE|MOVEMENT|SPEED|DISTANCE_CHANGE):\s*(.+)/i);
        if (match) cameraInfo[match[1].toLowerCase()] = match[2].trim();
      }
    }

    return new Response(
      JSON.stringify({ motion_description: motionDescription, camera_info: cameraInfo }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("analyze-motion error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
