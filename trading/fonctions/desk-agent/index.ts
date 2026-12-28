// Desk US : discuter librement avec l'agent, depuis l'aperçu (service Supabase « desk-agent »).
// La page envoie la clé MT5, et la discussion telle qu'elle est. Le service garde la consigne, les outils et les plafonds.
// - Une clé Claude par espace, posée depuis la page (« pose », « retire ») et chiffrée en base (trading/sql/desk_agent_cles.sql).
//   Elle n'est jamais renvoyée ni écrite dans les journaux : la page n'a que ses 4 derniers caractères.
// - DESK_ANTHROPIC_KEY (secrets de Supabase) ne sert qu'à l'espace du propriétaire, et seulement s'il n'a pas posé de clé dans la page.
// - Modèle, effort, prix et plafonds : table desk_agent_reglages (trading/sql/desk_agent.sql).
// - verify_jwt est coupé : la page n'a pas de session, c'est la clé MT5 qui identifie (desk_space_for).
// Rien de la discussion n'est écrit dans la base ni dans les journaux.
import Anthropic from "npm:@anthropic-ai/sdk@1.25.0";
import { CONSIGNE, OUTILS } from "./consigne.ts";

const PAGE = "https://mybruceos.github.io";
const TAILLE_MAX = 400_000, MESSAGES_MAX = 120, JETONS_MAX = 6000;
const CORS = { "Access-Control-Allow-Origin": PAGE, "Access-Control-Allow-Headers": "content-type, apikey, authorization", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Max-Age": "86400", "Vary": "Origin" };
const dit = (corps: unknown, status = 200) => new Response(JSON.stringify(corps), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });

// deno-lint-ignore no-explicit-any
type Objet = Record<string, any>;

async function base(fn: string, args: Objet) {
  const k = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const r = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/rpc/${fn}`, { method: "POST", headers: { "Content-Type": "application/json", apikey: k, Authorization: `Bearer ${k}` }, body: JSON.stringify(args) });
  if (!r.ok) throw new Error(`base ${fn} ${r.status}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

// La discussion vient de la page : on n'accepte que les formes connues, et on n'y change rien.
// (L'API vérifie qu'aucun message passé n'a bougé.)
const BLOCS: Record<string, Set<string>> = { user: new Set(["text", "tool_result"]), assistant: new Set(["text", "thinking", "redacted_thinking", "tool_use", "fallback"]) };
function controle(fil: unknown): Objet[] | null {
  if (!Array.isArray(fil) || !fil.length || fil.length > MESSAGES_MAX || fil.length % 2 === 0) return null;
  for (let i = 0; i < fil.length; i++) {
    const m = fil[i], role = i % 2 ? "assistant" : "user";
    if (!m || m.role !== role || !Array.isArray(m.content) || !m.content.length || Object.keys(m).length !== 2) return null;
    for (const b of m.content) if (!b || !BLOCS[role].has(b.type) || "cache_control" in b || (b.type === "tool_result" && typeof b.content !== "string")) return null;
  }
  return fil;
}

// repères de cache : la consigne et les outils d'un côté, toute la discussion de l'autre
function avecRepere(fil: Objet[]): Objet[] {
  const d = fil[fil.length - 1], c = d.content;
  return [...fil.slice(0, -1), { ...d, content: [...c.slice(0, -1), { ...c[c.length - 1], cache_control: { type: "ephemeral" } }] }];
}

// coût réel en dollars, essai par essai ; un modèle de secours est compté un peu plus cher, par prudence
function coutDe(u: Objet | null | undefined, p: Objet): number {
  if (!u) return 0;
  const un = (x: Objet, k = 1) => k * ((x.input_tokens || 0) * p.entree + (x.cache_creation_input_tokens || 0) * p.ecriture + (x.cache_read_input_tokens || 0) * p.lecture + (x.output_tokens || 0) * p.sortie) / 1e6;
  const L = Array.isArray(u.iterations) && u.iterations.length ? u.iterations : null;
  return L ? L.reduce((s: number, x: Objet) => s + un(x, x.type === "fallback_message" ? 2.5 : 1), 0) : un(u);
}

// ce que la page doit renvoyer tel quel à la question suivante
function aRenvoyer(contenu: Objet[]): Objet[] {
  const f = contenu.map((b) => b.type).lastIndexOf("fallback");
  return contenu.filter((b, i) => i >= f || !["thinking", "redacted_thinking", "tool_use"].includes(b.type)).map((b) => {
    const x = { ...b }; delete x.parsed_output; if (x.citations === null) delete x.citations; return x;
  });
}

function motif(e: unknown): string {
  if (!(e instanceof Anthropic.APIError)) return "service";
  const m = String(e.message || "");
  if (/credit balance|usage limits|spend limit|billing/i.test(m)) return "credits";
  if (e.status === 401 || e.status === 403) return "cle_ia";
  if (e.status === 429 || e.status === 529) return "charge";
  if (e.status === 400) return "discussion";
  return "service";
}

// ce que la page peut savoir de la clé d'un espace
async function etat(espace: string) {
  const x = await base("desk_agent_etat", { p_space: espace }) || {}, service = !!(x.service && Deno.env.get("DESK_ANTHROPIC_KEY"));
  return { pret: !!x.fin || service, source: x.fin ? "page" : service ? "supabase" : null, fin: x.fin || null, posee_le: x.posee_le || null, service, cout_mois: Number(x.cout_mois || 0), max_mois: Number(x.max_mois || 0), max_questions: Number(x.max_questions || 0) };
}

// une nouvelle clé est essayée chez Claude avant d'être enregistrée : lire la fiche du modèle ne coûte rien
async function essai(cle: string, modele: string): Promise<string> {
  try { await new Anthropic({ apiKey: cle, timeout: 15_000, maxRetries: 1 }).models.retrieve(modele); return ""; } catch (e) {
    const s = e instanceof Anthropic.APIError ? e.status : 0;
    return s === 401 ? "cle_refusee" : s === 403 || s === 404 ? "cle_modele" : "cle_essai";
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return dit({ erreur: "methode" }, 405);
  const o = req.headers.get("origin");
  if (o && o !== PAGE) return dit({ erreur: "origine" }, 403);
  let corps: Objet;
  try {
    const t = await req.text();
    if (t.length > TAILLE_MAX) return dit({ erreur: "taille" }, 413);
    corps = JSON.parse(t);
  } catch { return dit({ erreur: "forme" }, 400); }

  let resa: Objet, fil: Objet[] | null, secret = "", espace = "";
  try {
    if (typeof corps?.cle === "string" && corps.cle.length <= 200) espace = await base("desk_space_for", { p_key: corps.cle }) || "";
    if (!espace) return dit({ erreur: "cle" }, 401);
    if (corps.verifie) return dit(await etat(espace));
    if (corps.retire) { await base("desk_agent_cle_retire", { p_space: espace }); return dit(await etat(espace)); }
    if (corps.pose !== undefined) {
      const neuve = typeof corps.pose === "string" ? corps.pose.trim() : "";
      if (!/^sk-ant-[A-Za-z0-9_-]{20,300}$/.test(neuve)) return dit({ erreur: "cle_forme" }, 400);
      const refus = await essai(neuve, (await base("desk_agent_etat", { p_space: espace }))?.modele || "");
      if (refus) return dit({ erreur: refus }, refus === "cle_essai" ? 503 : 400);
      await base("desk_agent_cle_pose", { p_space: espace, p_cle: neuve });
      return dit(await etat(espace));
    }
    const c = await base("desk_agent_cle", { p_space: espace }) || {};
    secret = c.cle || (c.service && Deno.env.get("DESK_ANTHROPIC_KEY")) || "";
    if (!secret) return dit({ erreur: "pret" }, 503);
    fil = controle(corps.fil);
    if (!fil) return dit({ erreur: "forme" }, 400);
    const suite = fil[fil.length - 1].content[0].type === "tool_result";
    resa = await base("desk_agent_reserve", { p_space: espace, p_suite: suite });
  } catch (e) { console.error(String(e)); return dit({ erreur: "service" }, 500); }
  if (!resa.ok) return dit({ erreur: resa.motif }, resa.motif === "reglages" ? 503 : 429);

  const client = new Anthropic({ apiKey: secret, timeout: 120_000, maxRetries: 2 });
  const code = new TextEncoder();
  // deno-lint-ignore no-explicit-any
  let flux: any = null, parti = false;
  const sortie = new ReadableStream({
    start(c) {
      const envoie = (x: Objet) => { if (!parti) try { c.enqueue(code.encode(`data: ${JSON.stringify(x)}\n\n`)); } catch { parti = true; } };
      const travail = (async () => {
        let cout = 0, lu: Objet | null = null;
        envoie({ t: "debut", restantes: resa.restantes });
        try {
          flux = client.beta.messages.stream({
            model: resa.modele,
            max_tokens: JETONS_MAX,
            output_config: { effort: resa.effort },
            system: [{ type: "text", text: CONSIGNE, cache_control: { type: "ephemeral" } }],
            tools: OUTILS,
            messages: avecRepere(fil!),
            // si Claude refuse une question, un autre modèle prend le relais dans le même appel
            betas: ["server-side-fallback-2026-07-01"],
            fallbacks: "default",
            // deno-lint-ignore no-explicit-any
          } as any);
          if (parti) flux.abort();
          for await (const ev of flux) {
            if (ev.type === "message_start") lu = ev.message.usage;
            else if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") envoie({ t: "texte", x: ev.delta.text });
            else if (ev.type === "content_block_start" && ev.content_block.type === "tool_use") envoie({ t: "outil", nom: ev.content_block.name });
          }
          const m = await flux.finalMessage();
          cout = coutDe(m.usage, resa.prix);
          envoie({ t: "fin", stop: m.stop_reason, contenu: aRenvoyer(m.content), cout: Math.round(cout * 1e5) / 1e5 });
        } catch (e) {
          // coupé en route : ce qui a été lu est facturé, et un peu de ce qui a été écrit
          if (lu) cout = coutDe(lu, resa.prix) + 0.02;
          if (!parti) { const k = motif(e); console.error(k, (e as Objet)?.status ?? "", String((e as Error)?.message || e).slice(0, 200)); envoie({ t: "erreur", motif: k }); }
        }
        try { await base("desk_agent_note", { p_space: espace, p_jour: resa.jour, p_reserve: resa.reserve, p_cout: cout }); } catch (e) { console.error(String(e)); }
        if (!parti) try { c.close(); } catch { /* déjà fermé */ }
      })();
      // deno-lint-ignore no-explicit-any
      (globalThis as any).EdgeRuntime?.waitUntil?.(travail);
    },
    cancel() { parti = true; flux?.abort(); },
  });
  return new Response(sortie, { headers: { ...CORS, "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
});
