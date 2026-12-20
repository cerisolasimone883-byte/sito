# Preset di luce, camera, shake e overlay

Ogni nome qui sotto è un valore ammesso dallo schema (`lighting_preset`, `shot_type`, `camera_move`, `camera_shake`,
`overlays`). Nel `visual_prompt` si usa il token tra parentesi quadre + la "ricetta breve" copiata da qui.
Per un renderer in codice valgono i numeri delle tabelle; per un generatore di immagini vale la frase.

## 1. Preset di luce (`lighting_preset`)

Regola: una location ha UN preset. Mai mescolare due preset nello stesso beat.

| Token | Ricetta breve (da incollare nel prompt) | Cielo (alto / medio / orizzonte) | Luce chiave | Riempimento | Nebbia (inizio-fine) | Post |
|---|---|---|---|---|---|---|
| `LP_ARID_DAY` | luce di giorno arido, sole basso caldo, polvere in controluce | `#2F4F9E` / `#E39A6A` / `#FFD49A` | `#FFC27A`, intensità 2,8, bassa e di lato (direzione -6, 3, -4) | emisferica 0,75 | 40-220 m | bloom 0,35 · vignetta 0,40 · saturazione 1,15 · tinta 1,05/1,00/0,93 |
| `LP_MUD_TRENCH` | luce di fango e trincea, cielo coperto, colori desaturati | `#8794A6` / `#AAB4C2` / `#D4D9DF` scuriti del 25% | `#DFE6F0`, intensità 0,9, dall'alto | emisferica 1,1 | 25-140 m | bloom 0 · vignetta 0,50 · saturazione 0,78 · tinta 0,95/0,98/1,04 |
| `LP_NIGHT_LANTERN` | notturno a lume di lanterna, alone caldo, fondo quasi nero | `#05060C` / `#0C0E18` / `#1A1612` | luna debole `#7F8FC0` 0,45 + 1-3 luci puntiformi calde `#FFC070` (intensità 4-8, raggio 8-10 m, tremolio 14%) | emisferica 0,5 | 10-60 m | bloom 0,22 · vignetta 0,50 · saturazione 1,15 · tinta 1,07/1,00/0,90 |
| `LP_NIGHT_MOON` | notturno lunare blu, stelle, luci calde lontane | `#070B22` / `#14204A` / `#2E3F78` | `#9FB4FF`, intensità 1,0, dall'alto | emisferica 0,75 | 50-300 m | bloom 0,20 · vignetta 0,50 · saturazione 1,00 · tinta 0,95/1,00/1,09 |
| `LP_RAIN_DASHCAM` | pioggia da dashcam, grigio-blu, gocce sul vetro | coperto scurito del 38% | `#DFE6F0`, intensità 0,75 | emisferica 1,0 | 25-140 m | bloom 0 · vignetta 0,55 · saturazione 0,70 · tinta 0,90/0,97/1,08 |
| `LP_DAWN_MIST` | alba con foschia rosa-azzurra, luce radente | `#3A5A9A` / `#9AB8D8` / `#FFD8C0` | `#FFD0B0`, intensità 1,8, radente (6, 3, 5) | emisferica 0,9 | 14-70 m | bloom 0,30 · vignetta 0,36 · saturazione 1,00 · tinta 1,00/1,00/1,05 |
| `LP_SNOW_OVERCAST` | gelo sotto cielo bianco, luce diffusa fredda | `#8794A6` / `#AAB4C2` / `#D4D9DF` | `#DFE6F0`, intensità 1,2 | emisferica 1,25 | 22-110 m | bloom 0,12 · vignetta 0,36 · saturazione 0,86 · tinta 0,97/1,00/1,05 |
| `LP_INTERIOR_WARM` | interno caldo a luce di lampada | pareti, niente cielo | `#FFF1D8`, intensità 1,6 + 2-3 lampade `#FFC070` | frontale 0,9 | nessuna | bloom 0,15 · vignetta 0,42 · saturazione 1,08 · tinta 1,03/1,00/0,96 |

Regole comuni:
- ombre sempre morbide (penombra larga); mai ombre nere nette sul volto;
- i personaggi non si scuriscono con la scena più del 35%: il volto 2D resta leggibile anche di notte;
- al massimo 4-5 luci puntiformi per inquadratura;
- di notte il bloom resta ≤ 0,25: oltre, le teste bianche "bruciano";
- luminanza media del fotogramma tra 26 e 232 su 255.

Aggiungere un preset: nuova riga qui + nuovo valore nell'enum `lighting_preset` dello schema + nuova voce in `LP_IT`/mappa del renderer. Mai usare un preset che non è nello schema.

## 2. Inquadrature (`shot_type`)

Formato 9:16: la larghezza utile è circa 0,41 × distanza (a fov 40°). Tenere il soggetto entro ± 0,6 m dal punto guardato nei piani stretti.

| Valore | In parole (prompt) | Distanza | Altezza camera | Punto guardato | fov | Profondità di campo | Soggetti |
|---|---|---|---|---|---|---|---|
| `establishing_wide` | campo lunghissimo d'ambiente | 13-15 m | 3,6 m | 1,2 m | 50° | no | ambiente, figure piccole |
| `wide` | campo lungo, figura intera | 8,4 m | 1,95 m | 1,0 m | 46° | no | 1-5 + gruppi |
| `medium` | piano medio, dalle ginocchia in su | 5,5 m | 1,62 m | 1,0 m | 42° | leggera (0,6) | 1-3 |
| `medium_close` | mezzo busto | 3,6 m | 1,62 m | 1,16 m | 40° | sì (0,8) | 1-2 |
| `close_up` | primo piano del volto | 2,35 m | 1,56 m | 1,27 m | 36° | sì (0,9) | 1 |
| `extreme_close_up` | primissimo piano, dettaglio | 1,55 m | 1,52 m | 1,36 m | 34° | sì (1,0) | 1 |
| `plongee` | plongée, ripresa dall'alto | 6,2 m | 7,4 m | 0,6 m | 44° | no | 1-5 + gruppi |
| `contre_plongee` | contre-plongée, ripresa dal basso | 3,5 m | 0,42 m | 1,5 m | 44° | leggera (0,5) | 1 |
| `pov` | soggettiva, chi guarda non è in campo | punto di vista fisso della location | 1,7 m | bersaglio | 46° | no | 0-1 |
| `over_shoulder` | over-the-shoulder, spalla in primo piano sfocata | 2,3 m dietro la spalla | 1,66 m | volto dell'altro | 38° | sì (1,0) | 2 |
| `two_shot` | two-shot di profilo, i due ai lati | 4,3 m (≥ 2,6 × distanza tra i due) | 1,6 m | 1,08 m | 40° | sì (0,7) | 2 |
| `insert` | inserto, oggetto a tutto schermo | 6-7 m da un oggetto largo 2,6 m | 2,75 m | centro dell'oggetto | 40° | no | 0 personaggi |

Il punto guardato è più basso del volto apposta: il volto cade nel terzo alto e la fascia 64-76% (sottotitoli) cade sul busto.

Sequenze consigliate (alternanza obbligatoria, R8-R9 di SKILL.md):
- apertura: `establishing_wide` → `two_shot`/`close_up` → `plongee`;
- dialogo: `two_shot` → `close_up` A → `over_shoulder` su B → `medium`;
- tensione: `pov` → `extreme_close_up` → `establishing_wide` (silenzio) → `close_up`;
- dato/numero: qualunque → `insert` → reazione in `close_up`.

## 3. Movimenti di camera (`camera_move`)

`k` va da 0 a 1 lungo il beat con ease-in-out. Un solo movimento per beat.

| Valore | In parole | Ricetta |
|---|---|---|
| `static_drift` | camera quasi ferma con lieve deriva a mano | distanza 1,02 → 0,985; tremolio ampiezza 1,2 |
| `push_in` | lento avanzamento verso il soggetto | distanza × 1,14 → 0,93 |
| `pull_out` | lento arretramento | distanza × 0,90 → 1,16 |
| `pan_left` / `pan_right` | panoramica | punto guardato ± 0,16 × distanza |
| `tilt_up` / `tilt_down` | inclinazione verticale | punto guardato da -0,06 a +0,16 × distanza (× 3 se non ci sono personaggi: scopre il cielo) |
| `orbit_left` / `orbit_right` | piccola orbita | ± 0,16 rad attorno al soggetto |
| `crane_up` / `crane_down` | camera che sale / scende | altezza + 0,30 × distanza |
| `track_follow` | carrello che segue il soggetto | la camera prende la x del soggetto a ogni fotogramma |
| `handheld` | camera a mano nervosa | tremolio ampiezza 4,5 |
| `whip_in` | ingresso a frusta | 0,2 s di panoramica sfocata dal beat precedente (max 4 per episodio) |

Scelta del movimento: rivelazione → `push_in`; solitudine/scala → `pull_out` o `crane_up`; arrivo in scena → `crane_down`;
spostamento → `track_follow`; caos → `handheld`; pausa → `static_drift`.

## 4. Shake (`camera_shake`)

| Valore | Ampiezza | Quando | Limite |
|---|---|---|---|
| `none` | 1,2 (deriva naturale) | default | - |
| `micro` | 5, costante | urla, colpi lontani, corsa | libero, non in beat consecutivi |
| `impact` | 16 × e^(-2,6 t) + 2 | sparo, esplosione, colpo di scena | ≤ 3 per episodio, mai in due beat di fila; abbinare `transition_out: flash` e SFX `impact`/`boom` sullo stesso fotogramma |

Zoom mirati: usare `push_in` su `close_up`/`extreme_close_up` nel beat della rivelazione; mai zoom + shake `impact` + whip nello stesso beat.

## 5. Overlay (`overlays`)

| Valore | Cosa aggiunge | Ammesso con | Ricetta |
|---|---|---|---|
| `rain` | pioggia in scena | `LP_MUD_TRENCH`, `LP_RAIN_DASHCAM` | 900-1400 tratti obliqui `#9FC4FF`, opacità 0,45, velocità 16 m/s; pozzanghere scure riflettenti a terra |
| `dust` | pulviscolo in controluce | `LP_ARID_DAY`, `LP_INTERIOR_WARM` | 90-320 granelli `#FFE2A8`, opacità 0,55, deriva lenta |
| `snow` | neve rada | `LP_SNOW_OVERCAST` | 220-420 fiocchi 5 cm, caduta 1,2 m/s |
| `fog` | foschia | `LP_DAWN_MIST`, `LP_SNOW_OVERCAST` | nebbia 14-70 m + granelli chiari a mezz'aria |
| `breath` | fiato che condensa | preset freddi e notturni | sbuffo chiaro davanti alla bocca mentre il personaggio parla |
| `embers` | faville | `LP_NIGHT_LANTERN` | 12-70 punti `#FFB04A` che salgono a 1,4 m/s |
| `dashcam_hud` | HUD di dashcam | SOLO `LP_RAIN_DASHCAM` in `pov` | data/ora e coordinate in alto a sinistra, km/h e `REC` con punto rosso lampeggiante a destra, monospace 22 px su 720; cofano scuro in basso; tergicristallo che passa ogni 1,1 s |
| `lens_drops` | gocce sul vetro | `LP_RAIN_DASHCAM` | 40-50 gocce traslucide che scivolano verso il basso a 30-120 px/s |
| `film_grain` | grana | tutti | rumore ± 0,7% per canale |

Massimo 3 overlay per beat. Un overlay di meteo resta acceso per tutti i beat consecutivi della stessa location (continuità).

## 6. Transizioni (`transition_out`)

| Valore | Uso | Durata |
|---|---|---|
| `cut` | default dentro una scena | 0 |
| `whip` | salto di luogo o di tempo con energia | 0,2 s |
| `flash` | dopo un `impact` | 0,3 s di bianco che cala |
| `dissolve` | passaggio morbido di tempo | 0,2 s |
| `dip_black` | fine episodio | 0,4 s a nero + 0,3 s di risalita |

## 7. Coerenza degli oggetti in scena (regole di regia)
1. Linea dei 180°: una volta scelto il lato della camera in una location, non si scavalca dentro la stessa scena.
2. Chi è a sinistra nel primo two-shot resta a sinistra in tutti i beat della scena, primi piani compresi (sguardo verso destra).
3. Un oggetto d'ambiente inquadrato in un beat (lanterna, cartello, scala) è nello stesso punto nel controcampo.
4. Le pareti si possono "smontare" per piazzare la camera (come su un set), ma mai nelle soggettive, dove devono comparire.
