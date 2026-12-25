export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method Not Allowed" });

  const SUPABASE_URL = "https://" + "msaoabjrbrioueteiaee." + "supabase.co";
  const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SERVICE_ROLE_KEY) return res.status(500).json({ error: "Falta SUPABASE_SERVICE_ROLE_KEY na Vercel." });

  try {
    const event = req.body;
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const userId = session.metadata?.userId || session.client_reference_id;
      const segundosAdicionar = parseInt(session.metadata?.segundos || "1200", 10);

      if (userId) {
        const getRes = await fetch(SUPABASE_URL + "/rest/v1/perfis?id=eq." + userId + "&select=segundos_restantes", {
          headers: { "apikey": SERVICE_ROLE_KEY, "Authorization": "Bearer " + SERVICE_ROLE_KEY }
        });
        const perfis = await getRes.json();
        const atual = perfis && perfis[0] ? perfis[0].segundos_restantes : 0;

        await fetch(SUPABASE_URL + "/rest/v1/perfis?id=eq." + userId, {
          method: "PATCH",
          headers: {
            "apikey": SERVICE_ROLE_KEY,
            "Authorization": "Bearer " + SERVICE_ROLE_KEY,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ segundos_restantes: atual + segundosAdicionar })
        });
      }
    }
    return res.status(200).json({ received: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
