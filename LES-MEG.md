# AndeBot – AI-chatbot for andebufotball.no

## Filene
- `kunnskap.js` – alt boten vet om klubben. **Det er bare denne du trenger å endre.**
- `api/chat.js` – serveren som snakker med Claude. Ikke rør.
- `public/widget.js` – den røde chatboblen. Ikke rør.
- `public/index.html` – testside.

## Endre hva boten vet
1. Åpne `kunnskap.js` og skriv inn endringen (mellom de to `-tegnene).
2. GitHub Desktop: kryss av for `kunnskap.js` → skriv en kort melding → **Commit to main** → **Push origin**.
3. Vent ca. 1 minutt (Vercel oppdaterer seg selv). Ferdig.

## Innstillinger i Vercel (Settings → Environment Variables)
- `ANTHROPIC_API_KEY` – nøkkelen fra console.anthropic.com (påkrevd)
- `MAKS_PER_TIME` – maks spørsmål per besøkende per time (standard 30)
- `MAKS_PER_DAG` – maks spørsmål totalt per dag (standard 1000)

## Kode på nettsiden (HTML-modul i headeren i Beaver Themer)
```
<script src="https://andebu-chat.vercel.app/widget.js" data-logo="LENKE-TIL-LOGO.png" defer></script>
```
