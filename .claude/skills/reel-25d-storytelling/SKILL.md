---
name: reel-25d-storytelling
description: Produce end-to-end un Reel verticale 9:16 di storytelling rapido (50-70 s: gancio, sviluppo, climax, chiusura/CTA) in stile ibrido 2.5D/3D - personaggi a capsula/stick con arti sottili, contorno nero netto, espressioni 2D sovrapposte, ambienti 3D stilizzati con ombre morbide e profondità di campo selettiva. Usa quando l'utente lancia /reel-25d-storytelling o chiede un reel/short/video-storia verticale in questo stile, una serie di episodi, un beat sheet, una character bible o i prompt per clip di questo formato.
---

# /reel-25d-storytelling

Skill modulare. Ogni episodio passa SEMPRE per gli stessi sei step, nello stesso ordine, e non arriva al rendering
senza superare il gate QA (`scripts/validate_and_render_plan.py`, codice di uscita 0).

```
reel-25d-storytelling/
├── SKILL.md                                  questo file: trigger, workflow, regole anti-deriva, errori, QA
├── schemas/beat_sheet.schema.json            schema rigido di un episodio (bible bloccata + beat)
├── references/character_bible_template.md    scheda riutilizzabile di personaggi, oggetti, luoghi
├── references/lighting_and_camera_presets.md ricette di luce, camera, shake, overlay (token LP_* e enum dello schema)
├── references/caption_and_sfx_rules.md       ritmo, righe, parola chiave, mappa SFX, mix
├── references/reference_style_study.md       studio dei reel di riferimento: copione, ritmo, personaggi, mondi (LEGGERLO PRIMA)
├── examples/prototype_char3d.js              prototipo three.js del personaggio stick 3D (corpo e cappello 3D, volto 2D, arti con IK)
├── examples/sample_episode_beat_sheet.json   episodio compilato (20 beat) che passa il gate: usalo come few-shot
└── scripts/validate_and_render_plan.py       validatore + piano di render/assemblaggio (FFmpeg)
```

## 1. Trigger

Attiva la skill quando la richiesta contiene uno di questi segnali:
- comando `/reel-25d-storytelling`;
- "reel", "short", "TikTok", "video verticale", "9:16", "video-storia" + stile "stick / capsula / 2.5D / 3D stilizzato";
- richiesta di uno dei suoi artefatti: character bible, beat sheet, prompt per clip, piano di montaggio di questo formato;
- "fammi un altro episodio" / "continua la serie" con una bible già esistente.

Non attivarla per: video fotorealistici, video orizzontali, montaggio di girato reale, animazioni senza voce narrante.

## 2. Chi fa cosa

| Fase | Claude (sempre) | Tool esterno nel cloud (delegato) | Fallback se il tool manca |
|---|---|---|---|
| Storia | briefing, copione, verifica fatti, struttura in atti | ricerca web per le fonti | senza web: solo fatti certi, il resto marcato `disputed`/`legend` in `facts[]` e detto come tale in voce |
| Bible | compila `character_bible` (ID, palette hex, contorno, proporzioni, lock_token) | generatore di immagini per le tavole di riferimento `assets/refs/<ID>.png` | tavole disegnate in codice (SVG/canvas) o renderer procedurale; mai procedere senza riferimento visivo del protagonista |
| Beat sheet | scrive `beat_sheet.json`, lo valida, corregge finché passa | nessuno | nessuno: questo step non si delega |
| Immagini / clip | prompt ancorati agli ID, negative prompt, seed, lista job (`render_plan.json`) | image generator (keyframe 1080x1920) → video generator (image-to-video per beat) **oppure** renderer 3D in codice (three.js / Blender headless) | 1) renderer procedurale in codice guidato dagli stessi campi del beat; 2) Ken Burns sul keyframe con il `camera_move` del beat (`zoompan` di FFmpeg); 3) consegna solo prompt + piano e dichiaralo |
| Voce | testo per beat, lessico di pronuncia (`vo_tts`), controllo durata | TTS (una battuta per beat) | TTS locale (Kokoro/Piper) → registrazione dell'utente → consegna copione con tempi |
| SFX | cue per beat (`sfx_cues`), mappa `sfx_id` → file | libreria SFX / generatore | sintesi procedurale dei suoni base → montaggio senza SFX segnalato nel report |
| Musica | scelta del mood, punto di svolta | libreria musicale / generatore | nessuna musica: il mix resta valido |
| Montaggio | `captions.ass/.srt`, `concat.txt`, `filter_audio.txt`, `assemble.sh` | FFmpeg (normalizza, concat, mix con ducking, sottotitoli, mux) | senza FFmpeg: consegna `render_plan.json` + `captions.srt` per un editor (CapCut, DaVinci, Premiere) |
| QA | gate automatico + checklist visiva + report | lettura dei fotogrammi (contact sheet) | senza accesso ai fotogrammi: dichiara nel report che il QA visivo NON è stato eseguito |

Regole di delega:
1. Prima di ogni fase delegata verifica che il tool esista (lista tool della sessione, `command -v ffmpeg`, variabili d'ambiente). Non assumere.
2. Se un tool costa crediti dell'utente, mostra costo e numero di job e aspetta il via.
3. Se usi un fallback, scrivilo nel report finale (step 6) con l'effetto sulla qualità. Mai spacciare un fallback per il risultato pieno.
4. Claude non "immagina" l'esito di un tool: guarda i file prodotti (keyframe, durate audio) prima di proseguire.

## 3. Regole anti-deriva (obbligatorie, non negoziabili)

R1. **Vietato il prompt monolitico.** Mai un solo prompt per l'intero video o per più beat. Un job = un beat = un `visual_prompt`.
R2. **Una sola azione fisica per beat.** `motion_beat` ha un solo soggetto e un solo verbo. Gli altri personaggi tengono una posa di reazione (`secondary_poses`). Se servono "e poi", "mentre", "quindi", il beat va spezzato in due.
R3. **Character & Prop Bible bloccata prima di scrivere i beat.** ID fissi (`CH_*`, `GRP_*`, `PR_*`, `LOC_*`), palette esadecimale, spessore del contorno, proporzioni. Dopo lo step 2 la bible si cambia solo alzando `bible_version` e rigenerando TUTTI i prompt.
R4. **Ancoraggio per token.** Ogni `visual_prompt` contiene, identici carattere per carattere: la `style_token`, la `lock_token` di ogni personaggio attivo, `[PR_*]` di ogni oggetto, `[LOC_*]`, `[LP_*]`, "9:16". Si compone per concatenazione, mai riscrivendo a parole.
R5. **Un luogo = un preset di luce.** `beat.lighting_preset` deve coincidere con quello della location nella bible. Cambiare luce = cambiare location (o `continuity.time_jump: true` su una nuova location).
R6. **Accessori fissi sempre presenti.** Ogni oggetto `persistent: true` compare in `props` in ogni beat in cui il suo `owner_id` è attivo. Nessun'altra figura può avere il segno distintivo del protagonista (scrivilo nella `lock_token` dei gruppi: "nessuno con ...").
R7. **Continuità tra tagli.** Tra beat consecutivi nella stessa location restano uguali: lato dello schermo di ogni personaggio (chi è a sinistra resta a sinistra), oggetti in mano (`continuity.carry_over_prop_ids`), meteo/overlay, ora del giorno.
R8. **Ritmo.** Ogni beat dura 1,0-4,0 s, media dell'episodio ≤ 2,6 s (oppure camera continua, vedi §9). Mai due beat consecutivi con stessa inquadratura + stesso movimento + stessa location; mai tre con la stessa inquadratura.
R9. **Varietà minima per episodio.** Almeno: un campo lungo, un primo piano, un plongée o contre-plongée; consigliata una soggettiva/OTS/insert.
R10. **Shake e zoom mirati.** `camera_shake: impact` al massimo 3 volte per episodio e mai in due beat di fila; solo su urti, spari, rivelazioni.
R11. **Leggibilità.** Massimo 3 personaggi con nome per beat; primo piano = 1 soggetto; il volto e l'oggetto chiave stanno fuori dalla fascia sottotitoli (64-76% dell'altezza).
R12. **Niente fotorealismo.** Parole vietate nel `visual_prompt` e obbligatorie nel `negative_prompt`: vedi le costanti `BANNED_IN_VISUAL` e `REQUIRED_IN_NEGATIVE` dello script.
R13. **Seed fisso per beat** (`seed`), stesso seed quando si rigenera lo stesso beat senza cambiarne il contenuto.
R14. **Violenza fuori campo.** Spari e morti si raccontano con lampo, suono, reazione in primo piano, oggetto simbolico (croci, cappello). Mai sangue o ferite.

## 4. Workflow step-by-step

### Step 1 - Briefing
Raccogli, in un solo messaggio, questi campi. Se l'utente ne ha già dati alcuni non richiederli.

| Campo | Default se manca |
|---|---|
| argomento / storia | obbligatorio: chiedilo |
| tono | drammatico-asciutto, frasi brevi |
| durata | 60 s (ammesso 50-70) |
| lingua voce e sottotitoli | lingua dell'utente |
| personaggio fisso / serie | nessuno → crea un protagonista con un segno distintivo |
| storia vera o inventata | se vera: attiva la verifica dei fatti |
| CTA finale | `follow` |

Preferenze fisse dell'utente (valgono sempre, anche se non le ripete):
- storie su persone reali: sparatorie, arresti, uso di sostanze si nominano con chiarezza se fanno parte della storia vera, con un po' di drama; solo fatti verificati; R14 resta valida;
- il protagonista ha un segno distintivo riconoscibile, identico in ogni inquadratura;
- sfondi sempre diversi da quelli dei video precedenti;
- voce narrante non profonda;
- quando la voce parla, musica ed effetti si abbassano;
- suoni sintetizzati mai metallici o finti.

Uscita dello step: un blocco "BRIEF" di 6-8 righe + il copione in frasi brevi (struttura del §9.1; 3,0-3,4 parole/s in italiano, fino a 4,0 in inglese).
Se la storia è vera: elenco `facts[]` con fonte, o stato `disputed` / `legend` / `composite_character`.
Mostra copione e fatti all'utente prima di proseguire, salvo che abbia detto di procedere senza chiedere.

### Step 2 - Character & Prop Bible dell'episodio
1. Copia `references/character_bible_template.md` in `<progetto>/character_bible_<serie>.md` e compila ogni campo.
2. Riporta la bible nel blocco `bible` del beat sheet (stessi ID, stesse palette, stesse `lock_token`).
3. Se esiste un generatore di immagini: genera una tavola di riferimento per ogni `CH_*` (fronte, 3/4, espressioni) e per gli oggetti chiave, salva in `assets/refs/<ID>.png`, guardale, correggi la bible se il risultato diverge.
4. Controlli prima di chiudere lo step: ogni personaggio ha ≥ 1 accessorio fisso; il protagonista ha un colore firma non usato da nessun altro; due personaggi non condividono la stessa coppia (colore corpo, copricapo).

### Step 3 - `beat_sheet.json` validato
1. Scrivi il file secondo `schemas/beat_sheet.schema.json` partendo da `examples/sample_episode_beat_sheet.json`.
2. Struttura: `hook` (primo beat ≤ 4 s, atto ≤ 8 s, azione dal primo fotogramma) → `development` → `climax` (di norma dopo il 55%) → `closing` (ultimo beat con `cta`).
3. Tempi: se la voce esiste già, la durata di ogni beat = durata reale della battuta + 0,3-0,8 s, vincolata a 1,0-4,0 s e arrotondata al fotogramma. Se non esiste, stima 15 caratteri/s e ricalcola dopo il TTS.
4. Esegui: `python3 scripts/validate_and_render_plan.py <file> --no-plan`. Correggi il JSON finché esce 0. Non modificare le soglie dello script per far passare un file.

### Step 4 - Espansione dei prompt
Per ogni beat componi `visual_prompt` in quest'ordine fisso:
```
{style_token}. Inquadratura: {shot_type in parole}; camera: {camera_move in parole}. Luogo [{LOC_ID}]: {descrizione}.
Luce [{LP_ID}]: {ricetta breve}; overlay: {overlay}. {lock_token di ogni personaggio attivo}.
Oggetti: [{PR_ID}] {nome}, ... . Azione unica: {motion_beat.description}. Espressione: {ID espressione}.
Soggetto leggibile, staccato dallo sfondo, fuori dalla fascia sottotitoli (64-76% dell'altezza).
```
`negative_prompt`: la stringa base della bible + eventuali esclusioni del beat. Le ricette di luce e camera si copiano da `references/lighting_and_camera_presets.md`.
Poi: `python3 scripts/validate_and_render_plan.py <file> --out build --assets assets` → `build/render_plan.json`.

### Step 5 - Audio, sottotitoli, montaggio
1. TTS: una battuta per beat da `jobs.tts` (`vo_tts` se presente). Misura la durata di ogni file: deve essere ≤ `max_duration_s`. Se sfora: accorcia il testo (non accelerare oltre 1,1x), poi rifai lo step 3.3.
2. SFX: un file per ogni `sfx_id` usato in `assets/sfx/`. Regole e mappa in `references/caption_and_sfx_rules.md`.
3. Sottotitoli: `build/captions.ass` (bruciati) e `build/captions.srt` (per l'upload) sono già scritti dallo script.
4. Assemblaggio: `bash build/assemble.sh` → `build/final_9x16.mp4` (1080x1920, fps del file, -14 LUFS, voce sopra, SFX e musica abbassati dalla voce).
5. Serie / formato lungo: passa più file allo script, in ordine. Ogni episodio resta un reel valido da 50-70 s; il piano li concatena.

### Step 6 - Report di revisione
Consegna SEMPRE questo report, anche se tutto è passato:
```
REPORT DI REVISIONE - <episode_id> «<titolo>»
1. Esito gate automatico: PASS/FAIL, n. errori, n. avvisi (elenco avvisi W...)
2. Durata: totale, hook, posizione del climax
3. QA visivo eseguito su: <n> fotogrammi (1 per beat) / NON eseguito (motivo)
4. Punti critici da ricontrollare prima della pubblicazione (beat per beat):
   - Bxx: <cosa> → <perché> → <come correggere>
5. Fallback usati: <tool mancante → fallback → effetto>
6. Fatti: <n> verificati con fonte, <n> contestati/leggenda, personaggi compositi
7. Da ascoltare: voce (pronunce in vo_tts), livello musica, SFX sugli impatti
8. File consegnati: elenco con percorso
```
Nel punto 4 controlla sempre: pronuncia dei nomi stranieri, primo secondo del gancio, beat con `impact`, inserti con testo, primi piani (accessorio fisso visibile), ultimo beat (CTA leggibile).

## 5. Gate QA prima del rendering

### 5.1 Gate automatico (bloccante)
`python3 scripts/validate_and_render_plan.py <file> [--strict]` - codici: `E1xx` tempi/struttura, `E12x-E13x` bible, luce, continuità oggetti, `E14x` una sola azione, `E15x` prompt, `E16x` voce, `E17x` sottotitoli, `E18x` SFX, `E19x` regia, `E20x` leggibilità. Gli avvisi `W...` non bloccano (bloccano con `--strict`) ma vanno riportati nel report.

| Controllo richiesto | Come è verificato |
|---|---|
| Leggibilità del soggetto | E200-E203 (numero di soggetti per inquadratura), R11, checklist 5.2 |
| Continuità degli accessori | E130 (oggetti `persistent`), E131 (`carry_over`), E151 (lock_token esatta nel prompt) |
| Coerenza dell'illuminazione | E121 (preset = preset della location), E122 (luce che cambia senza cambio luogo), E152 |
| Durata totale | E104 (1-4 s per beat), E105 (50-70 s), W106 (media > 2,6 s), W105 (scarto dal target), E113-E114 (hook) |
| Leggibilità dei sottotitoli | E171 (≤ 3 parole), W172 (≤ 18 caratteri), E173 (una parola chiave), E174 (tempo a schermo) |

### 5.2 Checklist visiva sui keyframe (prima di generare le clip)
Guarda un fotogramma per beat (contact sheet) e spunta:
- [ ] il soggetto si riconosce in mezzo secondo, staccato dallo sfondo per luce o colore;
- [ ] contorno nero netto e dello stesso spessore in tutti i beat;
- [ ] corpo a capsula, arti sottili, testa tonda: nessun beat "più realistico" degli altri;
- [ ] accessori fissi presenti, del colore giusto, dal lato giusto;
- [ ] nessun altro personaggio con il segno distintivo del protagonista;
- [ ] oggetti in scena uguali al beat precedente (stessa posizione, stesso numero);
- [ ] luce e palette coerenti con il preset (confronta due beat della stessa location);
- [ ] volto e oggetto chiave fuori dalla fascia 64-76%;
- [ ] nessun testo generato per sbaglio, nessuna mano/arto in più;
- [ ] fotogramma né buio (luminanza media < 26/255) né bruciato (> 232/255).
Un beat che fallisce si rigenera (stesso seed se cambia solo il prompt negativo, seed +1 se il difetto è casuale). Massimo 3 tentativi, poi semplifica il beat.

### 5.3 QA finale sul video
- [ ] durata del file = durata del piano (± 1 fotogramma), 1080x1920, fps corretto;
- [ ] voce sempre intelligibile sopra musica ed effetti; nessuna battuta tagliata dal taglio successivo;
- [ ] ogni sottotitolo entra sulla sua parola (scarto ≤ 0,15 s) ed è leggibile sullo sfondo;
- [ ] il primo fotogramma è già azione (niente nero, niente titolo fermo);
- [ ] l'ultimo beat mostra la CTA per ≥ 1,5 s.

## 6. Gestione errori

| Sintomo | Causa probabile | Azione |
|---|---|---|
| `SCHEMA FAIL` | campo mancante, enum sbagliato, ID con formato errato | correggi il JSON nel punto indicato dal percorso `$.beats[i]...` |
| `E104` durata fuori 1-4 s | battuta troppo lunga o troppo corta | spezza la frase in due beat / accorpa con il beat vicino |
| `E105` totale fuori 50-70 s | troppi o pochi beat | taglia dallo sviluppo, mai dal gancio o dal climax |
| `E141` più azioni | "e poi", "mentre" nella descrizione | un'azione per beat: sposta la seconda nel beat successivo |
| `E130` accessorio mancante | `props` incompleto | aggiungi l'oggetto; se manca nel keyframe, rigenera |
| `E121/E122` luce incoerente | preset scelto a mano | usa il preset della location o crea una nuova `LOC_*` |
| `E161` voce troppo fitta | > 4,0 parole/s | accorcia la battuta |
| `E173` parola chiave | assente o presente in due blocchi | scegli una parola che compare una sola volta |
| `E190/E191` regia piatta | inquadrature ripetute | alterna: lungo → primo piano → angolo → soggettiva |
| il personaggio cambia aspetto tra i beat | lock_token riscritta, riferimento non passato | ripristina la lock_token esatta, passa `assets/refs/<ID>.png`, stesso seed di serie |
| il generatore ignora il negative prompt | modello non lo supporta | sposta i divieti in positivo ("solo contorno nero, colori piatti") |
| TTS sfora `max_duration_s` | testo lungo, numeri letti per esteso | riscrivi in `vo_tts`, accorcia, ricalcola i tempi |
| pronuncia sbagliata di un nome | lingua del TTS | grafia fonetica in `vo_tts`, il sottotitolo resta `vo_line` |
| `assemble.sh`: "manca: ..." | job non eseguito o file con altro nome | rigenera i job elencati; i nomi sono quelli di `render_plan.json` |
| tool esterno assente o rifiutato | ambiente | applica il fallback della tabella §2 e scrivilo nel report |
| render lungo interrotto | sessione scaduta | render a segmenti riprendibili (un file per segmento + marcatore `.done`) |

## 7. Formato lungo e serie
Un video più lungo di 70 s NON è un beat sheet più lungo: è una serie di episodi, ciascuno valido da solo, con la stessa
bible (`series.series_id`, `episode_index`). Ogni episodio chiude con `cta: cliffhanger`, l'ultimo con `follow`.
Lo script accetta tutti i file in ordine e produce un unico piano. Le location possono tornare; i set no: in una nuova
serie si costruiscono luoghi nuovi.

## 8. Limiti da dichiarare all'utente
- La coerenza "identica" tra beat con generatori di immagini/video non è garantita: la skill la massimizza (token, riferimenti, seed, QA), non la promette. Con un renderer in codice la coerenza è esatta.
- La skill non pubblica nulla: consegna file. La pubblicazione è dell'utente.
- Lo stile è originale: niente loghi, filigrane o personaggi di altri canali.

## 9. Regole derivate dai reel di riferimento (prevalgono sulle sezioni precedenti in caso di conflitto)

Fonte: `references/reference_style_study.md` (misure su 5 reel dell'utente). Il formato da produrre è il reel da 55-68 s, non il video lungo.

### 9.1 Formula del copione (Step 1)
Scrivi il copione in quest'ordine, una frase = un'immagine filmabile:
1. **Gancio**: "Lui/lei + verbo fisico + oggetto assurdo", già in azione, voce dal primo fotogramma. Mai una domanda astratta, mai una data.
2. **Lo scettico**: un personaggio con più potere lo deride con una battuta a due termini ("X o Y?").
3. **Posta in gioco**: un numero che si può mostrare.
4. **Svolta**: "Poi, una mattina…" / "Ma diventa più strano": il metodo vecchio fallisce.
5. **Prova a tappe**: prima… poi… allora…
6. **"Vedi, …"** a circa due terzi: il principio vero in una frase.
7. **"Mai capitato di…?"**: un paragone di casa.
8. **Risoluzione fisica** del principio.
9. **Battuta di ritorno**: l'ultima frase rovescia le parole dello scettico.
Quantità: 190-230 parole in italiano per 60 s (3,0-3,4 parole/s), 210-250 in inglese. La voce è continua, senza pause.

### 9.2 Ordine di costruzione (sostituisce l'ordine degli step 3-5 quando si usa un renderer in codice)
`01 voce + tempi delle parole` → `02 animatic grigio` (si approva il ritmo) → `03 mondo 3D nudo` → `04 materiali + oggetti` → `05 personaggi` → `06 luce + ombre` → `07 camera` → `08 color grade + post` → `09 sottotitoli + suono` → `10 finale + QA`.
I beat si tagliano sulle parole della voce già registrata: `start_s`/`end_s` vengono dai tempi delle parole, non da stime.

### 9.3 Montaggio
Scegli UNO dei due modi per episodio e dichiaralo nel brief:
- **tagli fitti**: 28-40 beat, media 1,4-2,0 s;
- **camera continua**: un solo mondo, 12-20 beat collegati da spostamenti rapidi e sfocati (`transition_out: whip`), mai ferma.
In entrambi: apertura in movimento sul gesto del gancio; un primo piano di reazione per ogni emozione; almeno 3 riprese dall'alto che mostrano la geografia del luogo; un inserto grafico dentro il mondo 3D per il principio (frecce, spaccato, quadrante).

### 9.4 Personaggi
- Corpo, copricapo, capelli e oggetti in mano sono 3D; solo il volto è 2D e guarda sempre la camera.
- Ogni personaggio si distingue per 5 leve indipendenti: forma del corpo (magro / a pera / grosso), costume dipinto, copricapo, peli del viso o capelli, colore firma. Due personaggi dello stesso episodio devono differire in almeno 3 leve.
- Repertorio minimo di mosse della libreria: braccia in alto, mani sulla pancia, esultare, abbassarsi, pugno alzato, sussulto, sorpresa, martellare, ridere, sporgersi, no, sì, mano in tasca, indicare, correre, saluto, alzare le spalle, sedersi, parlare, pollice su, toccarsi il cappello, voltarsi, camminare.
- Punto di partenza tecnico: `examples/prototype_char3d.js` (prototipo, da rifinire: contorno, alone sulle teste, più mosse).

### 9.5 Mondi, veicoli, oggetti
- Un mondo grande e continuo per episodio (più al massimo 2 luoghi secondari), con tre piani sempre pieni fino all'orizzonte.
- Forme semplici con spigoli smussati, materiali dipinti ricchi, centinaia di piccoli oggetti sparsi, aria viva (neve, fumo, polvere).
- Luce: sole basso caldo di lato, ombre lunghe fredde; palette di due colori complementari per episodio.
- Veicoli e oggetti grandi: primitive smussate, proporzioni un po' giocattolo, 3-4 materiali, dettaglio solo dove cade l'occhio, parti che si muovono (ruote, eliche, fumo, fari). Si costruiscono da zero come oggetti di libreria nostri: MAI ricalcare i modelli del riferimento.
- Ogni costume, mossa, veicolo, materiale o cielo nuovo entra nella libreria e si riusa: la qualità viene dalla libreria che cresce.

### 9.6 Sottotitoli e finale
- 1-2 parole per blocco (3 solo per non lasciare sola una parola piccola), cambio sulla parola detta, baseline al 60-62% dell'altezza.
- Ultimi 4-5 s: scheda con l'invito all'azione sopra l'immagine che continua (parola d'ordine NOSTRA, mai quella del riferimento), poi l'immagine si scurisce.

### 9.7 Cosa non si copia
Nome, marchio, filigrana, scheda finale, personaggi, modelli, storie e battute del canale di riferimento. Si prende il metodo.
