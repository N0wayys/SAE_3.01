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

    if (url.pathname === "/api/ping") {
      // On récupère l'IP ou un identifiant unique (ou on fait plus simple : un compteur de pings actifs)
      // Pour l'exemple, simulons l'augmentation ou l'enregistrement de l'activité :
      
      let currentUsers = parseInt(await env.MA_KV.get("active_users") || "0");
      
      // Si vous voulez tester à la main, vous pouvez forcer un nombre ou le faire bouger
      // Par exemple, pour l'instant, mettons au moins 1 si quelqu'un ping :
      if (currentUsers === 0) {
        currentUsers = 1;
        await env.MA_KV.put("active_users", currentUsers.toString());
      }

      return new Response(JSON.stringify({ active: currentUsers }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    return new Response("Not found", { status: 404, headers: corsHeaders });
  }
};