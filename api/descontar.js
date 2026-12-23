export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method Not Allowed" });
  const SUPABASE_URL = "https://" + "msaoabjrbrioueteiaee." + "supabase.co";
  const ANON_KEY = "sb_publishable_8zOSwZgB7OtgjwMg90UX1w_XLX69997";

  try {
    const userToken = (req.headers.authorization || "").replace("Bearer ", "").trim();
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const segundosGastos = Math.max(1, Math.round(Number(body.segundos || 0)));

    const userRes = await fetch(SUPABASE_URL + "/auth/v1/user", {
      headers: { "Authorization": "Bearer " + userToken, "apikey": ANON_KEY }
    });
    if (!userRes.ok) return res.status(401).json({ error: "Nao autorizado" });
    const userData = await userRes.json();

    const perfilRes = await fetch(SUPABASE_URL + "/rest/v1/perfis?id=eq." + userData.id + "&select=segundos_restantes", {
      headers: { "Authorization": "Bearer " + userToken, "apikey": ANON_KEY }
    });
    const perfis = await perfilRes.json();
    const novoSaldo = Math.max(0, (perfis && perfis[0] ? perfis[0].segundos_restantes : 0) - segundosGastos);

    await fetch(SUPABASE_URL + "/rest/v1/perfis?id=eq." + userData.id, {
      method: "PATCH",
      headers: { "Authorization": "Bearer " + userToken, "apikey": ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ segundos_restantes: novoSaldo })
    });
    return res.status(200).json({ segundos_restantes: novoSaldo });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
