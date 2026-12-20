# Regole di sottotitoli, voce e SFX

Le soglie numeriche sono le stesse costanti di `scripts/validate_and_render_plan.py`: se ne cambi una, cambiala in entrambi i posti.

## 1. Voce narrante (`vo_line`, `vo_tts`)

| Regola | Valore | Controllo |
|---|---|---|
| una battuta per beat | 1 frase breve o 2 brevissime | schema |
| lunghezza | ≤ 9 parole, ≤ 90 caratteri | schema (`maxLength`) |
| densità | ≤ 4,0 parole/s e ≤ 22 caratteri/s sulla durata del beat (italiano consigliato 3,0-3,4 parole/s) | `E161` |
| flusso | voce continua, senza pause lunghe: i tagli cadono sulle parole, non su silenzi | §9 di SKILL.md |
| partenza | la voce entra 0,08 s dopo il taglio | piano (`place_at_s`) |
| beat muti | al massimo 2 di fila | `E160` |
| gancio | la prima battuta sta nei primi 4 s e contiene il fatto più forte | `E113`, `E115` |

Scrittura:
- frasi dichiarative, presente storico, soggetto esplicito; un'informazione per battuta;
- i numeri importanti in cifre nel sottotitolo (`vo_line`) e in lettere in `vo_tts` se il TTS li legge male;
- nomi stranieri: grafia corretta in `vo_line`, grafia fonetica in `vo_tts` (es. `Ploegsteert` → `Plugstert`);
- discorso diretto tra «caporali»; i caporali non si leggono e non compaiono nei blocchi di sottotitolo;
- le sospensioni tra due beat si scrivono `…` in coda al primo e in testa al secondo;
- voce non profonda: se il TTS è grave, alzarlo di 2 semitoni (sintesi più lenta del 12% + ricampionamento, senza artefatti).

## 2. Sottotitoli (`caption`)

### 2.1 Divisione in blocchi (`caption.chunks`)
1. Si parte da `vo_line` senza caporali; maiuscole e punteggiatura restano.
2. Un blocco ha al massimo **3 parole** e **22 caratteri** (consigliati ≤ 18); un solo blocco a schermo per volta, su **una riga**.
3. Si spezza sempre dopo `. , ? ! ; : …`.
4. Una parola di 1-2 lettere non resta sola: si unisce al blocco seguente se ci sta.
5. La parola chiave (anche di più parole: "tre a due") resta intera in UN blocco.
6. I blocchi, uniti, coincidono parola per parola con `vo_line` (`W175`).

### 2.2 Parola chiave (`caption.keyword`)
- una per beat, mai zero quando c'è voce; è la parola che porta il senso (nome, numero, verbo d'azione), mai un articolo;
- deve comparire in un solo blocco (`E173`): se la parola è ripetuta nella frase, scegline un'altra;
- colore `keyword_hex` (default `#FFD60A`), ingrandita dell'8%; il resto è bianco `#FFFFFF`;
- mai due colori di evidenza nello stesso episodio.

### 2.3 Tempi
- ogni blocco dura in proporzione alle sue lettere (+2 per blocco) dentro la durata reale della battuta;
- durata minima a schermo: 0,28 s per blocco (`E174`); l'ultimo blocco resta 0,25 s oltre la fine della voce;
- ingresso senza animazione lunga: scatto di scala 110% → 100% in 0,09 s; nessuna dissolvenza;
- scarto massimo tra parola detta e parola scritta: 0,15 s (QA finale).

### 2.4 Aspetto
| Parametro | Valore a 1080x1920 |
|---|---|
| font | Poppins Bold (o sans geometrico bold equivalente) |
| corpo | 74 px; si riduce in automatico se il blocco supera l'84% della larghezza |
| riempimento / evidenza | `#FFFFFF` / `#FFD60A` |
| contorno | `#111111`, 7 px, giunzioni tonde |
| ombra | nero 45%, sfocatura 10 px, spostata 4 px in basso |
| posizione | centrato, baseline al **70%** dell'altezza |
| fascia protetta | 64-76% dell'altezza: nessun volto, nessun oggetto chiave, nessun testo di scena |
| zone vietate | primi 8% in alto e ultimi 14% in basso (interfaccia delle app), 6% ai lati |

File prodotti dallo script: `captions.ass` (da bruciare nel video) e `captions.srt` (da caricare come sottotitoli della piattaforma).

## 3. SFX (`sfx_cues`)

### 3.1 Regole
1. Ogni azione leggibile ha un suono sul fotogramma in cui avviene (`at_s` = secondi dall'inizio del beat).
2. Al massimo 4 cue per beat; di norma 1-2. Un beat senza cue genera `W182`.
3. Il suono segue l'immagine, non la voce: se cade su una sillaba accentata, spostalo di ± 0,1 s.
4. I suoni di transizione (`whoosh`, `riser`) partono 0,2-0,3 s PRIMA del taglio; quelli di impatto esattamente sul taglio.
5. `riser` solo verso un colpo di scena; `boom` solo a chiusura di episodio o su esplosioni.
6. Spari e morti: suono + lampo + reazione, mai l'immagine (R14).
7. `gain_db` di partenza: impatti -6, azioni -8, ambienti e folle -10. Mai sopra -3.
8. Suoni sintetizzati: niente timbri metallici o "finti"; rumore filtrato e sinusoidi morbide, attacco ≥ 3 ms, coda naturale. Meglio un campione registrato quando c'è.

### 3.2 Mappa `sfx_id` → uso → file atteso (`assets/sfx/<sfx_id>.wav`)
| sfx_id | Quando | Durata tipica |
|---|---|---|
| `whoosh` | whip, oggetto veloce, salto di tempo | 0,4 s |
| `swish` | gesto rapido della mano, stoffa | 0,3 s |
| `thud` | passo pesante, oggetto posato, badile | 0,3 s |
| `impact` | colpo secco, pugno sul tavolo, timbro | 0,6 s |
| `boom` | esplosione lontana, chiusura di episodio | 2,2 s |
| `rumble` | artiglieria lontana, barile che rotola, terreno | 2,0 s |
| `heartbeat` | attesa, paura (ripeterlo 2-3 volte nel beat) | 0,8 s |
| `riser` | salita di tensione verso il taglio | 2,5 s |
| `crowd_murmur` | gruppo che parla, festa | 2,0 s |
| `crowd_gasp` | stupore collettivo | 0,9 s |
| `applause` | battimani | 1,9 s |
| `splash` | acqua, fango, pozzanghera | 0,6 s |
| `tick` | orologio, piccolo tocco, forbici, conto alla rovescia | 0,04 s |
| `click` | interruttore, scatto fotografico | 0,05 s |
| `paper` | foglio, giornale, lettera, mappa | 0,2 s |
| `chime` | momento tenero, luce che si accende, canto | 0,8 s |
| `sparkle` | scintillio, dettaglio prezioso, stelle | 0,7 s |
| `ding` | dato importante, numero, conferma | 1,4 s |
| `pop` | comparsa, tosse, parola gridata | 0,12 s |
| `clang` | metallo, lattina, gelo che si spacca | 1,0 s |
| `gunshot` | sparo fuori campo (sempre con lampo) | 0,9 s |
| `footsteps` | due passi | 0,9 s |
| `snow_crunch` | passo su neve o brina | 0,22 s |
| `wind_gust` | silenzio, vuoto, spazio aperto | 2,0 s |
| `kick` | calcio al pallone, colpo sordo | 0,25 s |
| `engine_hum` | abitacolo, dashcam | loop |
| `wiper` | tergicristallo (dashcam) | 0,5 s |
| `thunder` | temporale | 2,5 s |
| `door` | porta, sportello | 0,5 s |

Aggiungere un suono: nuova riga qui + nuovo nome in `SFX_IDS` dello script + file in `assets/sfx/`.

### 3.3 Ambienti continui (non sono cue: seguono il preset di luce)
| lighting_preset | Letto d'ambiente | Livello sotto la voce |
|---|---|---|
| `LP_MUD_TRENCH`, `LP_RAIN_DASHCAM` | pioggia (rumore 900-7000 Hz + fondo grave) | -24 dB |
| `LP_SNOW_OVERCAST`, `LP_NIGHT_MOON`, `LP_DAWN_MIST` | vento leggero (150-600 Hz, lento) | -28 dB |
| `LP_NIGHT_LANTERN` | vento appena percepibile | -32 dB |
| `LP_ARID_DAY` | aria calda, vento leggerissimo | -32 dB |
| `LP_INTERIOR_WARM` | tono di stanza (sotto 180 Hz) | -30 dB |
L'ambiente cambia sul taglio con una rampa di 0,25 s.

## 4. Musica
- un solo brano o letto per episodio, con UN cambio di colore al punto di svolta (ingresso del climax);
- sotto la voce, mai sopra; niente brani con voce cantata sotto il narratore;
- melodie riconoscibili solo se di pubblico dominio (o con licenza dell'utente);
- timbri morbidi (pianoforte ovattato, pad caldi); mai suoni brillanti/metallici.

## 5. Mix (lo fa `assemble.sh` o il mixer del renderer)
| Bus | Livello | Ducking quando la voce parla |
|---|---|---|
| voce | riferimento, compressa leggera, passa-alto 90 Hz | - |
| SFX | -5 dB rispetto alla voce | -4/-6 dB (soglia bassa, attacco 15 ms, rilascio 250 ms) |
| musica + ambienti | -16 dB | -8/-10 dB (attacco 20 ms, rilascio 400 ms) |
| master | limiter a -1 dBFS, **-14 LUFS** integrati, picco vero ≤ -1,5 dBTP | - |

Sequenza obbligatoria: prima la voce (durate reali) → poi i tempi dei beat → poi SFX e musica. Mai montare l'immagine su tempi stimati senza ricalcolare dopo il TTS.
