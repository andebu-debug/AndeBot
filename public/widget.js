/* AndeBot – chatboblen nede i høyre hjørne på andebufotball.no
   Limes inn på nettsiden med én linje:
   <script src="https://DITT-PROSJEKT.vercel.app/widget.js" defer></script>
   Valgfritt: data-logo="https://.../logo.png"  data-navn="AndeBot"
*/
(function () {
  if (window.__andebot) return;
  window.__andebot = true;

  var skript = document.currentScript || document.querySelector('script[src*="widget.js"]');
  var API = new URL("/api/chat", (skript && skript.src) || location.href).href;
  var NAVN = (skript && skript.getAttribute("data-navn")) || "Andebot";
  var LOGO = (skript && skript.getAttribute("data-logo")) || "";
  var ROD = "#d71f26", BLA = "#2a57b4", MORK = "#1d2330";
  var LAGRING = "andebot-samtale";
  var HILSEN = "Hei 👋 " + NAVN + " her! Jeg hjelper deg gjerne med spørsmål om Andebu Fotball – kontingent, treninger, kamper, sportsplanen og mer. Hva lurer du på?";
  var FORSLAG = ["Hva koster det å spille?", "Når trener laget mitt?", "Hvordan melder jeg inn barnet mitt?", "Hvem kontakter jeg?"];

  var meldinger = [];
  try { meldinger = JSON.parse(sessionStorage.getItem(LAGRING) || "[]"); } catch (e) { meldinger = []; }
  function lagre() { try { sessionStorage.setItem(LAGRING, JSON.stringify(meldinger.slice(-20))); } catch (e) {} }

  var vert = document.createElement("div");
  vert.id = "andebot";
  document.body.appendChild(vert);
  var rot = vert.attachShadow ? vert.attachShadow({ mode: "open" }) : vert;

  var avatar = LOGO
    ? '<img src="' + LOGO + '" alt="">'
    : '<span class="ball">⚽</span>';

  rot.innerHTML =
    '<style>' +
    ':host{all:initial}' +
    '*{box-sizing:border-box;font-family:Poppins,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
    '.knapp{position:fixed;right:20px;bottom:20px;width:60px;height:60px;border-radius:50%;background:' + ROD + ';border:none;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;z-index:2147483646;transition:transform .2s}' +
    '.knapp:hover{transform:scale(1.07)}' +
    '.knapp svg{width:28px;height:28px;fill:#fff}' +
    '.vindu{position:fixed;right:20px;bottom:92px;width:380px;max-width:calc(100vw - 24px);height:600px;max-height:calc(100vh - 120px);background:#fff;border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.3);display:none;flex-direction:column;overflow:hidden;z-index:2147483647;animation:inn .2s ease-out}' +
    '.vindu.apen{display:flex}' +
    '@keyframes inn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}' +
    '.topp{background:' + ROD + ';color:#fff;padding:12px 14px;display:flex;align-items:center;gap:10px}' +
    '.topp .av{width:34px;height:34px}' +
    '.topp b{font-size:16px;flex:1}' +
    '.topp button{background:none;border:none;color:#fff;font-size:22px;cursor:pointer;line-height:1;padding:4px 6px;border-radius:6px}' +
    '.topp button:hover{background:rgba(255,255,255,.18)}' +
    '.av{width:24px;height:24px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0}' +
    '.av img{width:100%;height:100%;object-fit:contain}' +
    '.ball{font-size:15px}' +
    '.liste{flex:1;overflow-y:auto;padding:14px;background:#fff}' +
    '.rad{margin-bottom:12px}' +
    '.meta{display:flex;align-items:center;gap:6px;font-size:11px;color:' + BLA + ';margin-bottom:5px}' +
    '.meta span{color:#8a8f98}' +
    '.boble{display:inline-block;max-width:88%;padding:10px 13px;border-radius:14px;font-size:14px;line-height:1.45;white-space:pre-wrap;word-wrap:break-word}' +
    '.bot .boble{background:#f4f5f7;color:' + MORK + ';border-top-left-radius:4px}' +
    '.bruker{text-align:right}' +
    '.bruker .boble{background:' + BLA + ';color:#fff;border-top-right-radius:4px;text-align:left}' +
    '.boble a{color:' + ROD + ';font-weight:600;text-decoration:underline}' +
    '.bruker .boble a{color:#fff}' +
    '.forslag{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}' +
    '.forslag button{border:1px solid ' + ROD + ';color:' + ROD + ';background:#fff;border-radius:16px;padding:6px 11px;font-size:12.5px;cursor:pointer}' +
    '.forslag button:hover{background:' + ROD + ';color:#fff}' +
    '.skriver span{display:inline-block;width:7px;height:7px;margin:0 2px;border-radius:50%;background:#9aa0a8;animation:hopp 1s infinite}' +
    '.skriver span:nth-child(2){animation-delay:.15s}.skriver span:nth-child(3){animation-delay:.3s}' +
    '@keyframes hopp{0%,60%,100%{transform:none;opacity:.5}30%{transform:translateY(-5px);opacity:1}}' +
    '.bunn{padding:10px 12px 6px;border-top:1px solid #eceef1}' +
    '.felt{display:flex;align-items:flex-end;gap:8px;border:2px solid ' + ROD + ';border-radius:12px;padding:8px 8px 8px 12px}' +
    'textarea{flex:1;border:none;outline:none;resize:none;font-size:14px;max-height:100px;min-height:22px;color:' + MORK + ';background:transparent}' +
    '.send{width:32px;height:32px;border-radius:50%;border:none;background:' + ROD + ';cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0}' +
    '.send:disabled{background:#d5d8dd;cursor:default}' +
    '.send svg{width:16px;height:16px;fill:#fff}' +
    '.info{text-align:center;font-size:10.5px;color:#9aa0a8;padding:5px 0 2px}' +
    '.info.laget{padding:0 0 2px;font-size:10px;color:#b4b9c0}' +
    '@media (max-width:500px){.vindu{right:0;bottom:0;width:100vw;max-width:100vw;height:100%;max-height:100%;border-radius:0}.vindu.apen~.knapp{display:none}}' +
    '</style>' +
    '<div class="vindu" role="dialog" aria-label="' + NAVN + '">' +
    '  <div class="topp"><div class="av">' + avatar + '</div><b>' + NAVN + '</b>' +
    '    <button class="ny" title="Ny samtale" aria-label="Ny samtale">↻</button>' +
    '    <button class="lukk" title="Lukk" aria-label="Lukk">×</button></div>' +
    '  <div class="liste"></div>' +
    '  <div class="bunn"><div class="felt"><textarea rows="1" placeholder="Skriv her…" maxlength="500"></textarea>' +
    '    <button class="send" aria-label="Send" disabled><svg viewBox="0 0 24 24"><path d="M12 4l-7 7h4.5v9h5v-9H19z"/></svg></button></div>' +
    '    <div class="info">AI-assistent for Andebu Fotball · svar kan inneholde feil</div>' +
    '    <div class="info laget">Laget av A. Wåle for Andebu © 2026</div></div>' +
    '</div>' +
    '<button class="knapp" aria-label="Åpne ' + NAVN + '"><svg viewBox="0 0 24 24"><path d="M12 3C6.5 3 2 6.9 2 11.7c0 2.5 1.2 4.7 3.2 6.3L4.5 21.5l4-2.1c1.1.3 2.3.5 3.5.5 5.5 0 10-3.9 10-8.7S17.5 3 12 3z"/></svg></button>';

  var $ = function (s) { return rot.querySelector(s); };
  var vindu = $(".vindu"), knapp = $(".knapp"), liste = $(".liste"), felt = $("textarea"), send = $(".send");
  var venter = false;

  function vask(t) {
    return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function formater(t) {
    var h = vask(t);
    var lenker = [];
    h = h.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, function (_, tekst, url) {
      lenker.push('<a href="' + url + '" target="_blank" rel="noopener">' + tekst + "</a>");
      return "\u0000" + (lenker.length - 1) + "\u0000";
    });
    h = h.replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" target="_blank" rel="noopener">Åpne lenke</a>');
    h = h.replace(/([\w.+-]+@[\w-]+\.[\w.]+[a-z])/gi, '<a href="mailto:$1">$1</a>');
    h = h.replace(/\u0000(\d+)\u0000/g, function (_, i) { return lenker[i]; });
    h = h.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
    h = h.replace(/^#{1,4}\s*/gm, "");
    return h;
  }

  function radBot(html) {
    return '<div class="rad bot"><div class="meta"><div class="av">' + avatar + '</div>' + NAVN + '</div><div class="boble">' + html + "</div></div>";
  }

  function tegn() {
    var h = radBot(formater(HILSEN));
    if (!meldinger.length) {
      h += '<div class="forslag">' + FORSLAG.map(function (f) { return "<button>" + vask(f) + "</button>"; }).join("") + "</div>";
    }
    meldinger.forEach(function (m) {
      h += m.rolle === "bruker"
        ? '<div class="rad bruker"><div class="boble">' + vask(m.tekst) + "</div></div>"
        : radBot(formater(m.tekst));
    });
    if (venter) h += radBot('<span class="skriver"><span></span><span></span><span></span></span>');
    liste.innerHTML = h;
    liste.scrollTop = liste.scrollHeight;
    rot.querySelectorAll(".forslag button").forEach(function (b) {
      b.onclick = function () { spor(b.textContent); };
    });
  }

  function spor(tekst) {
    tekst = (tekst || "").trim();
    if (!tekst || venter) return;
    meldinger.push({ rolle: "bruker", tekst: tekst });
    felt.value = ""; tilpass();
    venter = true; tegn(); lagre();
    fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ meldinger: meldinger.slice(-10), side: location.href })
    })
      .then(function (r) { return r.json(); })
      .then(function (d) { meldinger.push({ rolle: "bot", tekst: d.svar || "Beklager, noe gikk galt." }); })
      .catch(function () { meldinger.push({ rolle: "bot", tekst: "Beklager, jeg får ikke kontakt akkurat nå. Prøv igjen om litt, eller send e-post til sportsligleder@andebufotball.no." }); })
      .then(function () { venter = false; tegn(); lagre(); });
  }

  function tilpass() {
    felt.style.height = "auto";
    felt.style.height = Math.min(felt.scrollHeight, 100) + "px";
    send.disabled = !felt.value.trim();
  }

  function apne(vis) {
    vindu.classList.toggle("apen", vis);
    knapp.innerHTML = vis
      ? '<svg viewBox="0 0 24 24"><path d="M7.4 8.6L12 13.2l4.6-4.6L18 10l-6 6-6-6z"/></svg>'
      : '<svg viewBox="0 0 24 24"><path d="M12 3C6.5 3 2 6.9 2 11.7c0 2.5 1.2 4.7 3.2 6.3L4.5 21.5l4-2.1c1.1.3 2.3.5 3.5.5 5.5 0 10-3.9 10-8.7S17.5 3 12 3z"/></svg>';
    if (vis) { tegn(); setTimeout(function () { felt.focus(); }, 50); }
  }

  knapp.onclick = function () { apne(!vindu.classList.contains("apen")); };
  $(".lukk").onclick = function () { apne(false); };
  $(".ny").onclick = function () { meldinger = []; lagre(); tegn(); };
  send.onclick = function () { spor(felt.value); };
  felt.addEventListener("input", tilpass);
  felt.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); spor(felt.value); }
  });
})();
