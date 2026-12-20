# Ιστορικό — εργασία Νοεμβρίου 2026

Εδώ φυλάσσονται **αυτούσια** τα έγγραφα της πρώτης φάσης (pull requests #1–#6, κλάδοι `recovery/alpha-10-foundation` και `feature/*`).

Η δουλειά αυτή ενσωματώθηκε στη νέα δομή τον Δεκέμβριο του 2026:

| Τότε | Σήμερα |
| --- | --- |
| Θέματα Night / Graphite / Light (`design/themes.json`) | `mode: night \| graphite \| light` στο `src/core/theme.js` |
| Επιφάνειες Solid / Soft Glass / Glass | `surface: solid \| soft-glass \| glass` |
| Τρία μεγέθη (Ultra Compact / Compact / Comfortable) | `density`, μαζί με προσαρμογή στο πλάτος της κάρτας |
| Ξεχωριστές κάρτες δοκιμής (`smart-pro-light-qa-card` κ.λπ.) | Οι κανονικές κάρτες, με τη σελίδα δοκιμών `demo/` |
| Τεστ `smoke`, `theme-contract`, `themed-light-runtime`, `cover-themed-qa` | `tests/` (ίδιοι έλεγχοι, προσαρμοσμένοι) |
| Αυθεντικό alpha.10 με έλεγχο SHA-256 | `legacy/` |

Οι αρχικοί κλάδοι **δεν σβήστηκαν** και μπορούν να ανοιχτούν από το GitHub οποιαδήποτε στιγμή.

Το `LIGHT-ISOLATED-HA-QA.md` περιέχει την καταγραφή της πρώτης δοκιμής σε πραγματικό Home Assistant (3/11/2026).
