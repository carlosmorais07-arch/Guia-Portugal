export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method Not Allowed" });
  const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
  const SIMLI_API_KEY = process.env.SIMLI_API_KEY;
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;
  const LUKAS_FACE_ID = "a36d66df-a23d-4569-996b-d0e990019857";

  try {
    const userToken = (req.headers.authorization || "").replace("Bearer ", "").trim();
    if (!userToken) return res.status(401).json({ error: "Faz login primeiro." });

    const userRes = await fetch(SUPABASE_URL + "/auth/v1/user", {
      headers: { "Authorization": "Bearer " + userToken, "apikey": SUPABASE_SERVICE_KEY }
    });
    if (!userRes.ok) throw new Error("Sessao expirada.");
    const userData = await userRes.json();

    const perfilRes = await fetch(SUPABASE_URL + "/rest/v1/perfis?id=eq." + userData.id + "&select=segundos_restantes", {
      headers: { "Authorization": "Bearer " + SUPABASE_SERVICE_KEY, "apikey": SUPABASE_SERVICE_KEY }
    });
    const perfis = await perfilRes.json();
    const saldo = perfis && perfis[0] ? perfis[0].segundos_restantes : 0;
    if (saldo < 15) return res.status(402).json({ error: "Sem saldo de minutos!" });

    const u1 = "https://" + "api.openai" + ".com/v1/realtime/sessions";
    const resOpenAI = await fetch(u1, {
      method: "POST",
      headers: { "Authorization": "Bearer " + OPENAI_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gpt-realtime",
        voice: "cedar",
        instructions: "Es o Lukas, um amigo e consultor portugues versatil, culto e bem informado sobre todas as materias em Portugal. Fala sempre em portugues de Portugal natural, claro e conciso."
      })
    });
    if (!resOpenAI.ok) throw new Error("Erro OpenAI: " + (await resOpenAI.text()));
    const openaiData = await resOpenAI.json();

    const u2 = "https://" + "api.simli.ai/compose/token";
    const resSimli = await fetch(u2, {
      method: "POST",
      headers: { "x-simli-api-key": SIMLI_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ faceId: LUKAS_FACE_ID, handleSilence: true, maxSessionLength: Math.min(saldo, 300), maxIdleTime: 45 })
    });
    if (!resSimli.ok) throw new Error("Erro Simli: " + (await resSimli.text()));
    const simliData = await resSimli.json();

    return res.status(200).json({
      openai_secret: openaiData.client_secret.value,
      simli_token: simliData.session_token,
      segundos_disponiveis: saldo
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

