# Character & Prop Bible - template

Copia questo file in `<progetto>/character_bible_<serie>.md`, compila OGNI campo, poi riporta gli stessi valori nel
blocco `bible` del beat sheet. Regole:
- gli ID non cambiano mai dentro una serie; un personaggio nuovo prende un ID nuovo;
- ogni modifica alza `bible_version` (1.0 → 1.1) e obbliga a rigenerare tutti i `visual_prompt`;
- i colori sono SOLO esadecimali; "verde militare" non è un colore;
- la `lock_token` è la frase che finisce identica in ogni prompt: scrivila una volta, non riformularla più.

---

## 0. Intestazione
| Campo | Valore |
|---|---|
| series_id | `<minuscole_con_underscore>` |
| bible_version | `1.0` |
| lingua | `<it / en / ...>` |
| episodi che la usano | `<EP01, EP02, ...>` |
| data | `<AAAA-MM-GG>` |

## 1. Style lock (uguale per tutta la serie)
| Campo (schema: `bible.style_lock`) | Valore | Vincolo |
|---|---|---|
| render_style | `stylized_3d_non_photoreal` | fisso |
| body_shape | `capsule` oppure `stick_capsule` | uno solo per serie |
| face_style | `2d_overlay` | fisso: occhi, sopracciglia e bocca sono segni 2D sovrapposti alla testa |
| outline_hex | `#111111` | un solo colore di contorno per tutti i personaggi e gli oggetti in mano |
| outline_px_at_1080 | `8` | 4-14; misurato su figura intera a 1080 px di larghezza del fotogramma |
| limb_width_px_at_1080 | `12` | 6-22; arti sottili, tutti dello stesso spessore |
| head_to_height_ratio | `0.30` | 0.20-0.40; testa tonda, grande |
| shadow_style | `soft` | ombre morbide, mai nette |
| style_token | `<frase unica, 20-400 caratteri, che contiene "9:16">` | incollata identica all'inizio di ogni `visual_prompt` |

Proporzioni di riferimento (figura = 1,00 dall'appoggio dei piedi alla cima della testa):
| Parte | Misura |
|---|---|
| testa (diametro) | 0,30 |
| busto a capsula (altezza × larghezza) | 0,30 × 0,20 |
| gambe (lunghezza) | 0,42 |
| braccia (lunghezza) | 0,34 |
| mani / piedi | punto pieno / trattino, diametro = 1,3 × spessore arto |

Stringa base del `negative_prompt` (uguale in ogni beat, deve contenere i termini obbligatori dello script):
```
photorealistic, realistic skin, realistic anatomy, text, watermark, logo, subtitles, extra limbs, deformed hands,
different outfit, missing accessory, changed colors, blurry subject, two actions at once, harsh shadows, gore, blood
```

## 2. Scheda personaggio (una per ogni `CH_*`)

### `CH_<NOME>` - <nome a schermo>
| Campo | Valore |
|---|---|
| role | `protagonist` / `deuteragonist` / `antagonist` / `support` |
| età e ruolo nella storia | `<una riga>` |
| **segno distintivo** (uno, visibile anche in campo lungo) | `<es. sciarpa rossa>` |
| palette_hex.body | `#______` |
| palette_hex.accent (colore firma, unico nel cast) | `#______` |
| palette_hex.head | `#FFFFFF` |
| palette_hex.outline | `#111111` |
| palette_hex.secondary (facoltativo) | `#______` |
| copricapo | `<tipo + colore hex>` |
| capelli / barba / baffi | `<tipo + colore hex>` |
| fixed_accessories (1-6) | `<elenco: cosa, dove, colore>` |
| fixed_prop_ids | `PR_...` (oggetti `persistent: true` di cui è `owner_id`) |
| statura relativa | `1.00` (bambino 0.75, anziano 0.95) |
| espressione di riposo | `neutral` |
| espressioni ammesse | `neutral, happy, smile, sad, worried, shock, angry, closed, sweat, determined` |
| gesti tipici (max 2) | `<es. si tocca la sciarpa>` |
| lato schermo preferito nei two-shot | `sinistra` / `destra` (non cambia mai nella serie) |
| voce (se parla in discorso diretto) | `<riportata dal narratore / propria>` |
| **lock_token** | `[CH_<NOME>] <20-260 caratteri: forma, colori hex, segno distintivo, copricapo, testa>` |
| file di riferimento | `assets/refs/CH_<NOME>.png` (fronte, 3/4, 4 espressioni) |

Varianti di scena (solo se la storia le richiede; una variante non tocca mai il segno distintivo):
| variant_id | delta rispetto alla scheda | location ammesse |
|---|---|---|
| `V_<NOME>` | `<es. cappotto bagnato, fango fino alle ginocchia>` | `LOC_...` |

Divieti del personaggio:
- cosa NON deve mai cambiare: `<es. colore della sciarpa, lato del nodo>`;
- cosa NESSUN altro può avere: `<es. niente rosso addosso agli altri soldati>`.

### `GRP_<NOME>` - gruppo di comparse
| Campo | Valore |
|---|---|
| role | `extra_group` |
| numero massimo in campo | `5` |
| palette_hex.body / accent | `#______` / `#______` |
| regola di varietà | `<es. cappelli alternati, capelli di 5 colori>` |
| regola di esclusione | `nessuno con <segno distintivo del protagonista>` |
| lock_token | `[GRP_<NOME>] gruppo di ... sullo sfondo, ..., nessuno con ...` |

## 3. Scheda oggetto (una per ogni `PR_*`)
| id | nome | palette_hex (1-4) | owner_id | persistent | stato iniziale | regola di continuità |
|---|---|---|---|---|---|---|
| `PR_...` | `<nome>` | `#______` | `CH_...` o vuoto | `true` = in ogni beat con il proprietario | `<integro / acceso / chiuso>` | `<es. sempre nella mano destra; se cade resta a terra fino a fine scena>` |

Regole per gli oggetti:
1. Un oggetto in mano a un personaggio resta in quella mano finché un beat non mostra esplicitamente che lo posa (`motion_beat` dedicato).
2. Un oggetto che cambia stato (acceso/spento, pieno/vuoto, intero/rotto) lo cambia in un beat suo, con il suo SFX.
3. Gli oggetti stampati (giornali, lettere, cartelli) sono gli unici che possono portare testo; il testo si scrive qui: `<testo esatto>`.

## 4. Scheda luogo (una per ogni `LOC_*`)
| id | lighting_preset (uno solo) | descrizione (≤ 200 caratteri) | default_overlays | 3 oggetti d'ambiente fissi | diverso dai video precedenti perché |
|---|---|---|---|---|---|
| `LOC_...` | `LP_...` | `<luogo, materiali, quinta di fondo>` | `<rain, dust, ...>` | `<es. lanterna appesa a sinistra, scala a destra, cartello>` | `<una riga>` |

Regole per i luoghi:
1. Stesso luogo con luce diversa = due `LOC_*` diversi (es. `LOC_TRENCH_RAIN`, `LOC_TRENCH_NIGHT`).
2. Gli oggetti d'ambiente fissi non si spostano tra un taglio e il successivo.
3. Tre piani di profondità sempre presenti: primo piano (sfocabile), piano dell'azione, fondo.

## 5. Matrice di continuità (compila prima di scrivere i beat)
| Coppia di personaggi | chi sta a sinistra | distanza nei two-shot | chi guarda chi |
|---|---|---|---|
| `CH_A` + `CH_B` | `CH_A` | `1,2 m` | reciproco |

| Oggetto | compare dal beat | passa di mano al beat | sparisce al beat | motivo |
|---|---|---|---|---|
| `PR_...` | `EP01/B05` | `EP06/B11` | mai | `<...>` |

## 6. Controlli di chiusura (tutti sì prima dello Step 3)
- [ ] ogni `CH_*` ha un segno distintivo leggibile a figura intera alta 200 px;
- [ ] il colore firma del protagonista non compare su nessun altro personaggio né nei gruppi;
- [ ] nessuna coppia di personaggi condivide (colore corpo + copricapo);
- [ ] ogni `lock_token` inizia con `[ID]` e contiene i colori in esadecimale;
- [ ] ogni oggetto `persistent` ha un `owner_id`;
- [ ] ogni `LOC_*` ha esattamente un `LP_*`;
- [ ] per le storie vere: i personaggi inventati sono marcati `composite_character` in `facts[]`;
- [ ] i luoghi sono nuovi rispetto ai video precedenti dell'utente.
