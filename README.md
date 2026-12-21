# Smart Pro Cards

Οικογένεια καρτών για το dashboard του Home Assistant, από τη Smart Pro.

**Σελίδα δοκιμών:** [demo](https://smartprosystempp-spec.github.io/smart-pro-cards/demo/). Δείχνει τις κάρτες με δοκιμαστικά δεδομένα, σε όλα τα στυλ, χωρίς Home Assistant.

## Εγκατάσταση (HACS)

1. HACS → τρεις τελείες πάνω δεξιά → **Custom repositories**
2. Repository: `https://github.com/smartprosystempp-spec/smart-pro-cards` · Type: **Dashboard**
3. Αναζήτηση «Smart Pro Cards» → **Download**
4. Ανανέωση του browser

## Κάρτες

| Κάρτα | Οντότητες |
| --- | --- |
| `custom:smart-pro-light-card` | `light.*`, `switch.*` (απλό ON/OFF ή dimmer, αυτόματα) |
| `custom:smart-pro-cover-card` | `cover.*` |
| `custom:smart-pro-thermostat-card` | `climate.*` ή helpers |

## Κοινές ρυθμίσεις

| Ρύθμιση | Τιμές | Προεπιλογή |
| --- | --- | --- |
| `style` | `modern`, `solid` | `modern` |
| `mode` | `auto`, `night`, `graphite`, `light` | `auto` (Night ή Light, ανάλογα με το θέμα του Home Assistant) |
| `surface` | `solid`, `soft-glass`, `glass` | `solid` |
| `density` | `comfortable`, `compact`, `ultra-compact` | `compact` |
| `icon` | όνομα `mdi:…` ή emoji | εικονίδιο της κάρτας |
| `accent` | `cyan`, `ocean`, `emerald`, `amber`, `violet`, `coral`, `rose`, `graphite` | — (χρώματα κατηγορίας) |
| `coloring` | `category`, `single` | `single` όταν δοθεί `accent` |
| `intensity` | `strong`, `mild` | `strong` |
| `corners` | `soft`, `round`, `square` | `soft` (όπως ορίζει το στυλ) |
| `icon_shape` | `tile`, `circle`, `bare` | `tile` |
| `border` | `on`, `off` | `on` |

Παράδειγμα:

```yaml
type: custom:smart-pro-light-card
entity: light.saloni
style: solid
mode: graphite
surface: soft-glass
```

Με επιλογές του Εργαστηρίου εμφάνισης:

```yaml
type: custom:smart-pro-light-card
entity: light.saloni
mode: light
accent: amber
corners: round
icon_shape: circle
```

Περισσότερα παραδείγματα στον φάκελο `examples/`.

## Προφίλ πελάτη

Όλες οι επιλογές του Εργαστηρίου εμφάνισης (θέμα, χρώματα, σχήματα, πλοήγηση, τι δείχνει η αρχική)
αποθηκεύονται σε ένα προφίλ ανά πελάτη. Δείτε το `docs/PROFILE.md` και το `examples/profile.json`.

## Για όσους δουλεύουν στον κώδικα

- Ο κώδικας βρίσκεται στον φάκελο `src/`. Το `dist/smart-pro-cards.js` φτιάχνεται αυτόματα από το GitHub Actions σε κάθε αλλαγή στο `main`.
- Τοπικά: `npm install`, μετά `npm run build` και `npm test`.
- Αρχιτεκτονική: `docs/ARCHITECTURE.md` · δοκιμή σε Home Assistant: `docs/TESTING.md`.
- Η εργασία του Νοεμβρίου 2026 (θέματα Night/Graphite/Light, Glass, πρώτα τεστ) βρίσκεται στο `docs/history/` και ενσωματώθηκε στη νέα δομή.
- Νέα έκδοση: αλλαγή του αριθμού στα `src/core/version.js` και `package.json`, και μετά δημιουργία release (π.χ. `v0.2.0`).
