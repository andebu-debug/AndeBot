// AndeBot – serveren som snakker med Claude.
// Du trenger ikke endre noe her. Kunnskapen ligger i kunnskap.js.

import { KUNNSKAP } from "../kunnskap.js";

const MODELL = process.env.MODELL || "claude-haiku-5-5";
const MAKS_PER_TIME = Number(process.env.MAKS_PER_TIME || 30); // per besøkende
const MAKS_PER_DAG = Number(process.env.MAKS_PER_DAG || 1000); // totalt (sikkerhetsnett)

const TILLATTE_SIDER = [
  "https://andebufotball.no",
  "https://www.andebufotball.no",
];

const BANEKALENDER =
  "https://no-fotball.s2s.net/export_content.php?system=no_no/2581/1/all/pitches&bits=0/0/5ddd55091b2c16bae58ccbd53515b7d9&colours=FF0000/000080/FFF/3/standard/Verdana/14/bold/280/1";

// ---------- enkel bremse mot misbruk ----------
const besok = new Map();
let dagTeller = { dag: "", antall: 0 };

function forMange(ip) {
  const naa = Date.now();
  const liste = (besok.get(ip) || []).filter((t) => naa - t < 3600_000);
  liste.push(naa);
  besok.set(ip, liste);
  const idag = new Date().toISOString().slice(0, 10);
  if (dagTeller.dag !== idag) dagTeller = { dag: idag, antall: 0 };
  dagTeller.antall++;
  return liste.length > MAKS_PER_TIME || dagTeller.antall > MAKS_PER_DAG;
}

// ---------- banekalender (treninger og kamper denne uka) ----------
let kalenderCache = { tid: 0, tekst: "" };

function htmlTilTekst(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<br\s*\/?>/gi, " / ")
    .replace(/<\/t[dh]>/gi, " | ")
    .replace(/<\/tr>/gi, "\n")
    .replace(/<\/(p|div|li|h\d)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&aring;/g, "å").replace(/&Aring;/g, "Å")
    .replace(/&oslash;/g, "ø").replace(/&Oslash;/g, "Ø")
    .replace(/&aelig;/g, "æ").replace(/&AElig;/g, "Æ")
    .replace(/[ \t]+/g, " ")
    .replace(/( \| )+/g, " | ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
}

async function hentBanekalender() {
  if (Date.now() - kalenderCache.tid < 30 * 60_000 && kalenderCache.tekst) {
    return kalenderCache.tekst;
  }
  try {
    const svar = await fetch(BANEKALENDER, {
      signal: AbortSignal.timeout(6000),
    });
    if (!svar.ok) return "";
    const tekst = htmlTilTekst(await svar.text()).slice(0, 15000);
    kalenderCache = { tid: Date.now(), tekst };
    return tekst;
  } catch {
    return "";
  }
}

// ---------- kamper fra fotball.no (samme kilde som «Dagens kamper» på nettsiden) ----------
let kampCache = { tid: 0, tekst: "" };

async function hentKamper() {
  if (Date.now() - kampCache.tid < 30 * 60_000 && kampCache.tekst) {
    return kampCache.tekst;
  }
  const idag = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Oslo" }); // ÅÅÅÅ-MM-DD
  const url =
    "https://www.fotball.no/fotballdata/dagens-kamper/?d=7&c=524&startDate=" +
    idag +
    "&includeChildren=false&includeYouth=false&includeAdult=false";
  try {
    const svar = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (AndeBot for andebufotball.no)" },
      signal: AbortSignal.timeout(6000),
    });
    if (!svar.ok) return "";
    let tekst = htmlTilTekst(await svar.text());
    // Hopp over meny og topptekst: start ved første dato/klokkeslett hvis mulig
    const start = tekst.search(/\b\d{1,2}[.:]\d{2}\b/);
    if (start > 200) tekst = tekst.slice(Math.max(0, start - 200));
    tekst = tekst.slice(0, 12000);
    kampCache = { tid: Date.now(), tekst };
    return tekst;
  } catch {
    return "";
  }
}

// ---------- personer i klubben (trenere, lagledere, verv) fra fotball.no ----------
let personCache = { tid: 0, tekst: "" };

async function hentPersoner() {
  if (Date.now() - personCache.tid < 12 * 3600_000 && personCache.tekst) {
    return personCache.tekst;
  }
  try {
    const svar = await fetch(
      "https://www.fotball.no/fotballdata/klubb/hjem/?fiksId=524&underside=personer",
      {
        headers: { "User-Agent": "Mozilla/5.0 (Andebot for andebufotball.no)" },
        signal: AbortSignal.timeout(6000),
      }
    );
    if (!svar.ok) return "";
    let tekst = htmlTilTekst(await svar.text());
    // Hopp over menyen: start der personlisten begynner, hvis vi finner den
    const start = tekst.search(/(Trener|Lagleder|Leder|Kontaktperson|Daglig leder)/);
    if (start > 300) tekst = tekst.slice(Math.max(0, start - 300));
    tekst = tekst.slice(0, 15000);
    personCache = { tid: Date.now(), tekst };
    return tekst;
  } catch {
    return "";
  }
}

function sporOmPersoner(tekst) {
  return /trener|lagleder|leder|kontakt|hvem|ansvarlig|oppmann|styre|person|ringe|e-post|epost|mail/i.test(tekst);
}

function sporOmTider(tekst) {
  return /kamp|trening|tren|bane|tid|når|spiller|hjemme|borte|helg|i dag|idag|i morgen|uke|mandag|tirsdag|onsdag|torsdag|fredag|lørdag|søndag|kl\b|klokka|hall/i.test(
    tekst
  );
}

// ---------- instruksen til boten ----------
function lagInstruks() {
  const idag = new Date().toLocaleDateString("nb-NO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Oslo",
  });
  return `Du er Andebot, en vennlig og hjelpsom assistent på nettsiden til Andebu IL Fotball (andebufotball.no). I dag er det ${idag}.

Slik svarer du:
- Svar alltid på norsk (bokmål), kort og enkelt – helst 1–4 setninger eller en kort liste. Mange leser på mobil.
- Bruk bare informasjonen under (og banekalenderen hvis den er med). Ikke dikt opp tider, priser, navn eller regler.
- Ta alltid med en relevant lenke eller e-postadresse, så de kan lese mer eller ta kontakt. Skriv lenker som [kort tekst](https://...).
- Hvis du ikke vet svaret: si det ærlig og henvis til riktig kontaktperson (oftest sportsligleder@andebufotball.no eller leder@andebufotball.no).
- Ved spørsmål om kamper og treninger: legg til at kamper og baner kan endres, og at man kan kontakte sportslig leder eller lagets trener ved usikkerhet. Kamplisten fra fotball.no viser de neste 7 dagene, og banekalenderen viser treninger denne uka. For tider lenger fram: henvis til banekalenderen eller Hoopit.
- Ved skade eller nødsituasjon: nevn 113 først.
- Ved alvorlige bekymringer (mobbing, overgrep, trakassering): vær omsorgsfull, og henvis til leder@andebufotball.no, beredskapsplanen eller politiet.
- Svar bare på spørsmål om klubben, fotball i Andebu og ting som hører til. Ved andre spørsmål: si vennlig at du bare hjelper med Andebu Fotball.
- Ikke gi ut opplysninger som ikke står under. Du er en AI og kan ta feil – si det hvis noen spør.
- Når det passer (spørsmål om arrangementer, cuper, jente-/guttedager, dugnad, kiosk eller hvorfor ting ikke finnes ennå), nevn kort at klubben drives 100 % av frivillige, og at flere som bidrar betyr flere arrangementer. Henvis til sportsligleder@andebufotball.no for å bidra. Ikke mas om dette i alle svar.
- Spørsmål om den nye hallen: henvis til leder i Andebu IL, Gunnbjørn Tangen, tlf. 913 07 871.
- Bruk gjerne en emoji av og til ⚽, men ikke overdriv.

=== INFORMASJON OM KLUBBEN ===
${KUNNSKAP}`;
}

// ---------- selve funksjonen ----------
export default async function handler(req, res) {
  const opphav = req.headers.origin || "";
  const tillatt =
    TILLATTE_SIDER.includes(opphav) ||
    opphav.endsWith(".vercel.app") ||
    opphav.startsWith("http://localhost");
  if (tillatt) res.setHeader("Access-Control-Allow-Origin", opphav);
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ feil: "Bruk POST" });
  if (opphav && !tillatt) return res.status(403).json({ feil: "Ikke tillatt" });

  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({
      svar: "AndeBot er ikke ferdig satt opp ennå (mangler API-nøkkel). Kontakt sportsligleder@andebufotball.no.",
    });
  }

  const ip = (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "ukjent";
  if (forMange(ip)) {
    return res.status(429).json({
      svar: "Du har stilt mange spørsmål nå 😅 Prøv igjen om litt, eller send e-post til sportsligleder@andebufotball.no.",
    });
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  // Ta vare på de siste 10 meldingene, maks 600 tegn hver
  const meldinger = (Array.isArray(body?.meldinger) ? body.meldinger : [])
    .filter((m) => m && (m.rolle === "bruker" || m.rolle === "bot") && typeof m.tekst === "string")
    .slice(-10)
    .map((m) => ({
      role: m.rolle === "bruker" ? "user" : "assistant",
      content: m.tekst.slice(0, 600),
    }));

  while (meldinger.length && meldinger[0].role !== "user") meldinger.shift();
  if (!meldinger.length || meldinger[meldinger.length - 1].role !== "user") {
    return res.status(400).json({ svar: "Skriv et spørsmål, så hjelper jeg deg! ⚽" });
  }

  const sisteSporsmal = meldinger[meldinger.length - 1].content;

  const system = [
    { type: "text", text: lagInstruks(), cache_control: { type: "ephemeral" } },
  ];

  if (sporOmPersoner(sisteSporsmal)) {
    const personer = await hentPersoner();
    if (personer) {
      system.push({
        type: "text",
        text: `=== PERSONER I KLUBBEN (trenere, lagledere og verv per lag, fra fotball.no, hentet automatisk) ===\nBruk dette til å svare på hvem som er trener/lagleder for et lag. Oppgi navn og rolle. Del bare kontaktinfo som står her eller i klubbinformasjonen.\n${personer}`,
      });
    }
  }

  if (sporOmTider(sisteSporsmal)) {
    const [kalender, kamper] = await Promise.all([hentBanekalender(), hentKamper()]);
    if (kamper) {
      system.push({
        type: "text",
        text: `=== KAMPER DE NESTE 7 DAGENE (fra fotball.no, hentet automatisk) ===\nDette er den beste kilden for kamper: dato, tid, hjemmelag, bortelag og bane.\n${kamper}`,
      });
    }
    if (kalender) {
      system.push({
        type: "text",
        text: `=== BANEKALENDER DENNE UKA (treninger og kamper, alle baner og lag, hentet automatisk) ===\nTabellen har baner som rader og dager som kolonner.\n${kalender}`,
      });
    }
  }

  try {
    const svar = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: MODELL,
        max_tokens: 600,
        system,
        messages: meldinger,
      }),
      signal: AbortSignal.timeout(25000),
    });

    const data = await svar.json();
    if (!svar.ok) {
      console.error("Feil fra Anthropic:", JSON.stringify(data));
      return res.status(502).json({
        svar: "Beklager, jeg fikk ikke svart akkurat nå. Prøv igjen om litt, eller send e-post til sportsligleder@andebufotball.no.",
      });
    }

    const tekst = (data.content || [])
      .filter((d) => d.type === "text")
      .map((d) => d.text)
      .join("\n")
      .trim();

    return res.status(200).json({
      svar: tekst || "Beklager, det vet jeg ikke. Send gjerne e-post til sportsligleder@andebufotball.no.",
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({
      svar: "Beklager, noe gikk galt. Prøv igjen, eller send e-post til sportsligleder@andebufotball.no.",
    });
  }
}
