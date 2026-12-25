export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method Not Allowed" });

  const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
  if (!STRIPE_SECRET_KEY) return res.status(500).json({ error: "Falta STRIPE_SECRET_KEY na Vercel." });

  try {
    const { userId, email, pais } = req.body || {};
    if (!userId) return res.status(400).json({ error: "Utilizador inválido." });

   const origin = req.headers.origin || ("https://" + "guia-portugal-tx2d." + "vercel.app");
    const moeda = pais === "UK" ? "gbp" : "eur";
    const valorCentimos = pais === "UK" ? "899" : "999";

    const params = new URLSearchParams();
    params.append("mode", "payment");
    params.append("success_url", origin + "/?pagamento=sucesso");
    params.append("cancel_url", origin + "/?pagamento=cancelado");
    if (email) params.append("customer_email", email);
    params.append("client_reference_id", userId);
    params.append("metadata[userId]", userId);
    params.append("metadata[segundos]", "1200");
    params.append("line_items[0][price_data][currency]", moeda);
    params.append("line_items[0][price_data][product_data][name]", "Lukas Consultor — +20 Minutos");
    params.append("line_items[0][price_data][unit_amount]", valorCentimos);
    params.append("line_items[0][quantity]", "1");

   const stripeUrl = "https://" + "api." + "https://stripe.com";
const stripeRes = await fetch(stripeUrl, {
const stripeRes = await fetch(stripeUrl, {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + STRIPE_SECRET_KEY,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: params.toString()
    });

    const session = await stripeRes.json();
    if (!stripeRes.ok) throw new Error(session.error?.message || "Erro Stripe");

    return res.status(200).json({ url: session.url });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
