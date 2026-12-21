# Προφίλ πελάτη

Το προφίλ είναι **ένα αρχείο ρυθμίσεων ανά πελάτη**. Κρατά ό,τι διαλέγει ο πελάτης στο
Εργαστήριο εμφάνισης του Design Studio. Το ίδιο αρχείο το διαβάζουν:

- το **Design Studio**, για την προεπισκόπηση σε κινητό, tablet και υπολογιστή,
- οι **κάρτες** στο Home Assistant, για να φαίνονται όπως στην προεπισκόπηση.

Ο κώδικας είναι στο `src/core/profile.js`. Παράδειγμα: `examples/profile.json`.

## Δομή

| Μέρος | Τι κρατά |
|---|---|
| `schema` | Έκδοση της δομής (σήμερα `1`). |
| `preset` | Από ποιο έτοιμο θέμα ξεκίνησε ο πελάτης. Μόνο για πληροφορία. |
| `appearance` | Πώς φαίνονται οι κάρτες. |
| `functions` | Τι εμφανίζεται και πώς πλοηγείται ο πελάτης. |
| `layout` | Η διάταξη των καρτών. **Κρατημένη θέση** — θα οριστεί σε επόμενη φάση. |
| `extensions` | Ελεύθερος χώρος για μελλοντικές επιλογές (π.χ. tablet τοίχου, PIN). |

### appearance

| Πεδίο | Τιμές (πρώτη = προεπιλογή) |
|---|---|
| `style` | `modern`, `solid` |
| `mode` | `auto`, `night`, `graphite`, `light` |
| `surface` | `solid`, `soft-glass`, `glass` |
| `accent` | `cyan`, `ocean`, `emerald`, `amber`, `violet`, `coral`, `rose`, `graphite` |
| `coloring` | `category` (χρώμα ανά κατηγορία), `single` (ένα χρώμα παντού) |
| `intensity` | `strong`, `mild` |
| `corners` | `soft`, `round`, `square` |
| `iconShape` | `tile`, `circle`, `bare` |
| `border` | `on`, `off` |

### functions

| Πεδίο | Τιμές (πρώτη = προεπιλογή) |
|---|---|
| `topbar` | `full`, `compact`, `none` |
| `navigation` | `bottom`, `left`, `folders` |
| `density` | `comfortable`, `compact`, `ultra-compact` |
| `columns` | `3`, `2`, `4` |
| `ownerName` | Όνομα για τον χαιρετισμό (έως 40 χαρακτήρες) |
| `home.greeting` / `timeWeather` / `summary` / `favorites` / `scenes` / `alerts` | `true` ή `false` |

### layout (κρατημένη θέση)

```json
{ "schema": 1, "mode": "auto", "pages": [] }
```

`mode: "auto"` σημαίνει ότι η διάταξη βγαίνει αυτόματα από τους χώρους και τις συσκευές.
Στην επόμενη φάση θα προστεθούν σελίδες, σειρά καρτών, μέγεθος ανά κάρτα και διάταξη ανά συσκευή.
Ό,τι γράφεται εδώ σήμερα **διατηρείται** όπως είναι, ακόμα κι αν ο κώδικας δεν το χρησιμοποιεί ακόμα.

## Κανόνες συμβατότητας

1. Πεδίο που λείπει παίρνει την προεπιλογή.
2. Άγνωστη τιμή αντικαθίσταται από την προεπιλογή — το dashboard δεν «σπάει» ποτέ.
3. Τα `layout` και `extensions` διατηρούν και πεδία που δεν γνωρίζει ακόμα ο κώδικας.
4. Όταν αλλάξει το νόημα κάποιου πεδίου, ανεβαίνει το `schema` και η `migrateProfile()`
   μεταφέρει αυτόματα τα παλιά προφίλ.

## Χρήση από JavaScript

```js
const P = window.SmartProCards.profile;
let profile = P.applyPreset(P.defaults(), "warm-home");
profile.functions.ownerName = "Μαρία";
profile = P.normalize(profile);          // πάντα πριν την αποθήκευση
const cardConfig = P.toCardConfig(profile); // ρυθμίσεις για κάθε κάρτα
```

## Τι υποστηρίζουν ήδη οι κάρτες

Σήμερα οι κάρτες εφαρμόζουν τα `style`, `mode`, `surface` και `density`.
Τα `accent`, `coloring`, `intensity`, `corners`, `icon_shape` και `border` περνούν ήδη στις κάρτες
και αγνοούνται με ασφάλεια, μέχρι να υλοποιηθούν στο επόμενο βήμα.
