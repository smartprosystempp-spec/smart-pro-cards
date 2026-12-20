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
| `mode` | `auto`, `dark`, `light` | `auto` (ακολουθεί το θέμα του Home Assistant) |
| `density` | `comfortable`, `compact`, `ultra-compact` | `compact` |

Παράδειγμα:

```yaml
type: custom:smart-pro-light-card
entity: light.saloni
style: solid
mode: auto
density: compact
```

## Για όσους δουλεύουν στον κώδικα

- Ο κώδικας βρίσκεται στον φάκελο `src/`. Το `dist/smart-pro-cards.js` φτιάχνεται αυτόματα από το GitHub Actions σε κάθε αλλαγή στο `main`.
- Τοπικά: `npm install` και μετά `npm run build`.
- Νέα έκδοση: αλλαγή του αριθμού στα `src/core/version.js` και `package.json`, και μετά δημιουργία release (π.χ. `v0.2.0`).
