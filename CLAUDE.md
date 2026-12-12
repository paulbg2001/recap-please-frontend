# Recap, Please! — frontend

Web app pentru mobil, făcut pentru festivalul Beach, Please!: fanul alege 20 de poze, browserul citește din ele doar ora și GPS-ul (EXIF), backend-ul le potrivește cu programul festivalului, iar aici se afișează recapul în stil Spotify Wrapped, afișul pentru Instagram Story și dashboard-ul organizatorului. Rezumatul de business: `tasks/00-business.md`.

**Citește `tasks/00-reguli-comune.md` și `tasks/00-reguli-dezvoltare.md` înainte de orice task.**

**Portează din `reference/prototype.html`, nu redesena.** Când un task spune „din prototip: `enter.sets`”, caută funcția cu acel nume acolo.

## Două repo-uri

Task-urile au fost scrise pentru un singur repo. Le citim așa:

| În task-uri | Unde e de fapt |
| --- | --- |
| `web/` | **acest repo** (rădăcina lui): `web/src/story/` = `src/story/` |
| `backend/` | repo-ul `recap-please-backend` |
| `reference/` | `reference/` din acest repo |

## Cine deține ce

| Om | Deține |
| --- | --- |
| A — backend | repo-ul `recap-please-backend` |
| B — experiența vizuală | `src/story/`, `src/ui/`, `src/share/` |
| C — upload, integrare, dashboard | `src/upload/`, `src/admin/`, `src/spotify/`, `src/api.ts`, `src/App.tsx`, `src/types.ts`, deploy |

- **Nu modifica `src/types.ts`, `src/App.tsx`, `src/api.ts` și folderele altora.** Dacă ai nevoie de o schimbare acolo, anunță pe chat.
- `src/lib/` (funcții pure, cu teste) e comun: adaugi, nu schimbi ce folosesc alții fără să anunți.
- Ecranele poveștii primesc doar `SlideProps` și se fac întâi pe `src/mockRecap.ts`.
- Culori, fonturi și curbe doar din `@theme` din `src/index.css`. Mărimi în `cqw`/`cqh`, nu `px`/`rem`.
- Biblioteci aprobate: `exifr`, `matter-js`, `framer-motion` (opțional), `vitest`. Altceva doar după ce anunți.

## Comenzi

```bash
cp .env.example .env.local
npm install
npm run dev      # http://127.0.0.1:5173, doar pe laptop
npm run dev -- --host   # și pe IP-ul laptopului, pentru test pe telefon (doar când ai nevoie)
npm test         # Vitest
npm run build    # trebuie să treacă fără erori TypeScript
```

Commit-uri mici pe `main`, cu `git pull --rebase` înainte de push, mesajul începe cu ID-ul task-ului (`B2: ...`).
