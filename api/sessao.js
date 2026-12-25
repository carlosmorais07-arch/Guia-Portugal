export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method Not Allowed" });

  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  const SIMLI_API_KEY = process.env.SIMLI_API_KEY;
  const SUPABASE_URL = "https://" + "msaoabjrbrioueteiaee." + "supabase.co";
  const ANON_KEY = "sb_publishable_8zOSwZgB7OtgjwMg90UX1w_XLX69997";
  const LUKAS_FACE_ID = "a36d66df-a23d-4569-996b-d0e990019857";

  if (!GEMINI_API_KEY || !SIMLI_API_KEY) {
    return res.status(500).json({ error: "Adiciona GEMINI_API_KEY e SIMLI_API_KEY na Vercel e faz Redeploy." });
  }

  try {
    const userToken = (req.headers.authorization || "").replace("Bearer ", "").trim();
    if (!userToken) return res.status(401).json({ error: "Faz login primeiro." });

    const userRes = await fetch(SUPABASE_URL + "/auth/v1/user", {
      headers: { "Authorization": "Bearer " + userToken, "apikey": ANON_KEY }
    });
    if (!userRes.ok) throw new Error("Sessao expirada. Faz login novamente.");
    const userData = await userRes.json();

    const perfilRes = await fetch(SUPABASE_URL + "/rest/v1/perfis?id=eq." + userData.id + "&select=segundos_restantes", {
      headers: { "Authorization": "Bearer " + userToken, "apikey": ANON_KEY }
    });
    const perfis = await perfilRes.json();
    const saldo = perfis && perfis[0] ? perfis[0].segundos_restantes : 0;

    if (saldo < 15) {
      return res.status(402).json({ error: "Sem saldo de minutos! Carrega a tua conta para continuar." });
    }

    const simliUrl = "https://" + "api." + "simli.ai/compose/token";
    const resSimli = await fetch(simliUrl, {
      method: "POST",
      headers: { "x-simli-api-key": SIMLI_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        faceId: LUKAS_FACE_ID,
        handleSilence: true,
        maxSessionLength: Math.min(saldo, 600),
        maxIdleTime: 300
      })
    });
       let simliToken = null;
    if (resSimli.ok) {
      const simliData = await resSimli.json();
      simliToken = simliData.session_token;
    }

    return res.status(200).json({
      gemini_key: GEMINI_API_KEY,
      simli_token: simliToken,
      segundos_disponiveis: saldo
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
