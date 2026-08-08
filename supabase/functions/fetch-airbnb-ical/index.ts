import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const DEFAULT_AIRBNB_ICAL_URL =
  "https://www.airbnb.fi/calendar/ical/899689749966538283.ics?t=4c8ebd4afeae49a3be44ec3b4e92b975";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function fetchIcal(url: string) {
  const res = await fetch(url, {
    headers: { "User-Agent": "Majoitusohjelma/1.0" },
  });

  if (!res.ok) {
    return new Response(
      JSON.stringify({ error: `iCal HTTP ${res.status}` }),
      { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  const ics = await res.text();
  if (!ics.includes("BEGIN:VCALENDAR")) {
    return new Response(
      JSON.stringify({ error: "Virheellinen iCal-vastaus" }),
      { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  return new Response(JSON.stringify({ ics }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    let icalUrl = DEFAULT_AIRBNB_ICAL_URL;
    if (req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      if (typeof body?.url === "string" && body.url.startsWith("http")) {
        icalUrl = body.url;
      }
    }
    return await fetchIcal(icalUrl);
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : String(err) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
