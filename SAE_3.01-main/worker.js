export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    // Route appelée toutes les X secondes par les utilisateurs connectés
    if (url.pathname === "/api/ping") {
      const now = Date.now();
      
      // On récupère la liste des utilisateurs enregistrés dans la KV
      let sessions = JSON.parse(await env.MA_KV.get("active_sessions") || "{}");

      // Récupérer un ID unique envoyé par le client (ou utiliser l'IP via les en-têtes Cloudflare)
      const clientId = request.headers.get("CF-Connecting-IP") || Math.random().toString();

      // Enregistrer / Mettre à jour le timestamp de cet utilisateur
      sessions[clientId] = now;

      // Nettoyer les utilisateurs inactifs (qui n'ont pas pingué depuis plus de 20 secondes)
      const timeout = 20000; // 20 secondes
      let activeCount = 0;
      let cleanSessions = {};

      for (const [id, timestamp] of Object.entries(sessions)) {
        if (now - timestamp < timeout) {
          cleanSessions[id] = timestamp;
          activeCount++;
        }
      }

      // Sauvegarder la liste nettoyée dans la KV
      await env.MA_KV.put("active_sessions", JSON.stringify(cleanSessions));

      // Renvoyer le nombre total d'utilisateurs actifs
      return new Response(JSON.stringify({ active: activeCount }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    return new Response("Not found", { status: 404, headers: corsHeaders });
  }
};