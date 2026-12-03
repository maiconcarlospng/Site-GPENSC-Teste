const json = (body, status, origin, extraHeaders = {}) => new Response(JSON.stringify(body), {
  status,
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Vary": "Origin",
    ...(origin ? { "Access-Control-Allow-Origin": origin } : {}),
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    ...extraHeaders
  }
});
const query = `query Summary($account: String!, $site: String!, $start: Date!, $end: Date!) {
  viewer {
    accounts(filter: {accountTag: $account}) {
      totals: rumPageloadEventsAdaptiveGroups(
        filter: {siteTag: $site, date_geq: $start, date_leq: $end}, limit: 1
      ) { count sum { visits } }
      daily: rumPageloadEventsAdaptiveGroups(
        filter: {siteTag: $site, date_geq: $start, date_leq: $end}, limit: 90, orderBy: [date_ASC]
      ) { count dimensions { date } }
      pages: rumPageloadEventsAdaptiveGroups(
        filter: {siteTag: $site, date_geq: $start, date_leq: $end}, limit: 5, orderBy: [count_DESC]
      ) { count dimensions { requestPath } }
      sources: rumPageloadEventsAdaptiveGroups(
        filter: {siteTag: $site, date_geq: $start, date_leq: $end}, limit: 5, orderBy: [count_DESC]
      ) { count dimensions { refererHost } }
    }
  }
}`;

const dateKey = (date) => date.toISOString().slice(0, 10);
const rowValue = (row) => Number(row?.count) || 0;
const ranking = (rows, key, fallback) => rows.map((row) => ({
  label: row.dimensions?.[key] || fallback,
  value: rowValue(row)
}));

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowedOrigin = env.ALLOWED_ORIGIN || "";
    if (!allowedOrigin || origin !== allowedOrigin) return json({ ok: false, error: "Origem não autorizada." }, 403);
    if (request.method === "OPTIONS") {
      return new Response(null, {status:204,headers:{
        "Access-Control-Allow-Origin":allowedOrigin,
        "Access-Control-Allow-Methods":"GET, OPTIONS",
        "Access-Control-Allow-Headers":"Content-Type",
        "Access-Control-Max-Age":"86400",
        "Vary":"Origin"
      }});
    }
    const url = new URL(request.url);
    if (request.method !== "GET" || url.pathname !== "/summary") return json({ok:false,error:"Rota não encontrada."},404,allowedOrigin);
    if (!env.CF_ANALYTICS_API_TOKEN || !env.CF_ACCOUNT_ID || !env.CF_WEB_ANALYTICS_SITE_TAG) {
      return json({ok:false,error:"Consulta ao Cloudflare Web Analytics ainda não configurada."},503,allowedOrigin);
    }

    const requestedDays = Number(url.searchParams.get("days"));
    const days = [7, 30, 90].includes(requestedDays) ? requestedDays : 30;
    const end = new Date();
    const start = new Date(end);
    start.setUTCDate(start.getUTCDate() - days + 1);

    try {
      const response = await fetch("https://api.cloudflare.com/client/v4/graphql", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + env.CF_ANALYTICS_API_TOKEN,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          query,
          variables: {
            account: env.CF_ACCOUNT_ID,
            site: env.CF_WEB_ANALYTICS_SITE_TAG,
            start: dateKey(start),
            end: dateKey(end)
          }
        }),
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const payload = await response.json();
      const data = payload.data?.viewer?.accounts?.[0];
      if (payload.errors?.length || !data ||
          ![data.totals, data.daily, data.pages, data.sources].every(Array.isArray)) {
        throw new Error("Resposta GraphQL sem as agregações esperadas.");
      }
      const totals = data.totals[0];
      const byDate = new Map(data.daily.map((row) => [row.dimensions.date, rowValue(row)]));
      const series = Array.from({length: days}, (_, offset) => {
        const date = new Date(start);
        date.setUTCDate(date.getUTCDate() + offset);
        const label = dateKey(date);
        return {label, value: byDate.get(label) ?? 0};
      });
      return json({
        ok: true,
        days,
        stats: {pageviews: rowValue(totals), visits: Number(totals?.sum?.visits) || 0},
        series,
        topPages: ranking(data.pages, "requestPath", "/"),
        referrers: ranking(data.sources, "refererHost", "Direto ou sem referência")
      },200,allowedOrigin,{"Cache-Control":"public, max-age=60"});
    } catch (error) {
      console.warn("Falha na consulta de métricas:", error.message);
      return json({ok:false,error:"Falha ao consultar as métricas. Confira a configuração e as permissões do Worker."},502,allowedOrigin);
    }
  }
};
