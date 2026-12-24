const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (data: unknown, status = 410) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" },
  });

Deno.serve((request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: CORS });
  return json({
    error: "Cette ancienne passerelle Elunea est désactivée. Utilise ai-gateway-v13 en mode strictement gratuit.",
    code: "LEGACY_GATEWAY_DISABLED",
  }, 410);
});
