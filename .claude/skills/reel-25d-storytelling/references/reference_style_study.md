# Studio dei reel di riferimento

Analisi di 5 reel-storia dell'utente (55-68 s, 9:16) e di una registrazione della pagina che mostra come sono fatti.
Misure prese sui file: tagli con rilevamento di scena, trascrizione automatica dell'audio, fotogrammi ogni 1,5 s.
Serve a una cosa sola: capire il METODO e applicarlo a storie, personaggi, oggetti e luoghi NOSTRI.

Cosa non si copia mai: nome e marchio del canale, filigrana, scheda finale con la loro parola d'ordine, i loro
personaggi, i loro modelli di veicoli e oggetti, le loro storie e battute. Si prende il metodo, non il materiale.

## 1. Come sono costruiti (dichiarato nel riferimento)
Renderizzati in codice con three.js, voce sintetica di qualità, un'inquadratura costruita a strati in quest'ordine:

| # | Strato | Cosa significa per noi |
|---|---|---|
| 01 | voce + tempi delle parole | la voce si fa PRIMA di tutto; ogni parola ha inizio e fine |
| 02 | animatic grezzo | mondo grigio, personaggi a colori, camera già in movimento: si approva il ritmo |
| 03 | mondo 3D nudo | volumi del luogo: terreno, edifici, veicoli, senza materiali |
| 04 | materiali + oggetti | texture dipinte, oggetti di scena, centinaia di piccoli dettagli sparsi |
| 05 | personaggi | cast in costume, pose e azioni sui tempi delle parole |
| 06 | luce + ombre | una luce chiave calda e bassa, ombre fredde e morbide |
| 07 | camera | volo continuo, avvicinamenti, primi piani |
| 08 | color grade + post | profondità di campo, alone, vignetta, saturazione |
| 09 | sottotitoli + suono | 1-2 parole sulla parola detta, effetti, musica sotto la voce |
| 10 | finale | controllo e scheda di invito all'azione |

Libreria riusabile dichiarata: circa 105 costumi, 26 veicoli e oggetti, 29 mosse, 76 materiali, 42 cieli.
Conclusione: la qualità viene da una LIBRERIA che cresce a ogni video, non da un prompt più lungo.

## 2. Il copione (misurato sulle 5 trascrizioni)

| Misura | Valore |
|---|---|
| durata | 56-68 s |
| parole | 209-252 (inglese) |
| velocità | 3,7-3,9 parole/s, senza pause: la voce non si ferma mai |
| prima parola | entro 0,0-0,7 s |
| frasi | 14-20, da 6 a 22 parole |

Struttura ricorrente, in quest'ordine:
1. **Gancio = un gesto assurdo e concreto, già in azione.** "Ha imbullonato un ventilatore gigante con i coltelli davanti al suo treno." Soggetto + verbo fisico + oggetto strano, mai una domanda astratta. Il protagonista è "lui", senza nome.
2. **Lo scettico.** Un personaggio con più potere lo deride con una battuta a due termini ("Stiamo liberando il passo o montando la panna?"). Dà il conflitto e prepara il finale.
3. **Posta in gioco con numeri.** 12 locomotive, 200.000 pezzi, 60 piedi: sempre una cifra che si può mostrare.
4. **La svolta.** "Poi, una mattina d'autunno…", "Ma diventa più strano." Il metodo vecchio fallisce davanti a tutti.
5. **La prova.** Il gesto assurdo del gancio viene messo alla prova, a tappe (prima… poi… allora…).
6. **"Vedi, …"** A due terzi: il principio vero in una frase semplice. È l'unico momento didattico.
7. **"Mai capitato di…?"** Un paragone di casa (spalare il vialetto, pestare un giocattolo al buio). Subito dopo si torna alla storia.
8. **Risoluzione fisica.** Il principio agisce: si vede il risultato.
9. **Battuta di ritorno.** L'ultima frase riprende le parole dello scettico e le rovescia su di lui.

Regole di scrittura che ne derivano:
- ogni frase è un'immagine filmabile; se non si può mostrare, si taglia;
- dialoghi brevi dentro la narrazione, detti dal narratore;
- niente date e nomi difficili nel gancio; i fatti veri restano veri ("le ferrovie facevano davvero così");
- tono: commedia asciutta su un fatto tecnico o storico reale.

## 3. Montaggio e camera (misurati)

| Video | Tagli netti | Durata media dell'inquadratura |
|---|---|---|
| treno spazzaneve | 18 in 68 s | 3,6 s |
| ostacolo anticarro | 2 in 68 s | camera continua |
| carrozza sganciata | 31 in 58 s | 1,8 s |
| carro con le ali | 40 in 56 s | 1,4 s |
| trincea a zig-zag | 28 in 58 s | 2,0 s |

- Due modi di montare, entrambi validi: **tagli fitti** (un'inquadratura ogni 1,4-2 s) oppure **volo continuo** dentro un unico mondo, con spostamenti velocissimi e sfocati tra un punto e l'altro al posto dei tagli.
- La camera non è mai ferma: avanza, sale, orbita, segue. Apertura sempre in movimento sul gesto del gancio.
- Scala alternata di continuo: panoramica dall'alto del luogo → primo piano del volto → dettaglio dell'oggetto → soggettiva.
- Molte riprese dall'alto e di tre quarti: mostrano la geografia (il binario, il confine, la trincea), che è la spiegazione.
- Ogni emozione ha un primo piano di reazione con sfondo sfocato.
- Inserti grafici dentro il mondo 3D per il principio: frecce gialle, spaccato azzurro trasparente, quadrante con lancetta, lavagna con tacche, oggetto ingrandito.
- Metafore visive letterali: se il testo dice "birilli", in scena ci sono birilli veri.

## 4. Personaggi

Costruzione (osservata nei primi piani e nel catalogo delle mosse):
- **testa**: sfera bianca grande (circa il 30% dell'altezza), contorno nero spesso; il volto è un disegno 2D sulla testa (occhi tondi con pupilla, sopracciglia, bocca, baffi, guance rosa), sempre leggibile da qualunque angolo;
- **corpo**: un volume 3D a fagiolo/uovo, più largo in basso, con ombreggiatura morbida e contorno nero; i vestiti sono texture dipinta sul volume (tasche, bottoni, tartan, pelliccia, grembiule) più pochi pezzi in rilievo (collo di pelliccia, cinturone);
- **arti**: tubi neri sottili che si piegano a gomito e ginocchio; mani a guanto bianco con contorno; scarpe piccole;
- **copricapo e capelli**: oggetti 3D veri (elmetto, cappello a tesa larga, berretto, cuffia), spesso più larghi della testa: sono il primo segno di riconoscimento;
- **in mano**: oggetti 3D piccoli (busta, tazza, fiore, lanterna, attrezzo).

Perché sembrano tutti diversi: cambiano 5 cose indipendenti - forma del corpo (magro, a pera, grosso), costume, copricapo, peli del viso/capelli, colore firma - più un oggetto personale. La base è la stessa per tutti.
Espressioni: cambiano di scatto sulla parola (occhi sbarrati, occhi a fessura, risata a occhi chiusi, rabbia con faccia rossa).

Mosse (29 nel riferimento; i nomi indicano il repertorio minimo che serve):
braccia in alto, mani sulla pancia, esultare, abbassarsi, tastare, pugno alzato, sussulto, sorpresa, martellare, ridere, sporgersi, no con la testa, sì con la testa, mano in tasca, indicare, correre, saluto militare, alzare le spalle, sedersi, parlare, pollice su, toccarsi il cappello, voltarsi, camminare.
Ogni mossa è breve, leggibile in silhouette e parte sulla parola.

## 5. Mondi e sfondi

Perché gli sfondi sembrano "perfetti":
1. **Un luogo intero, non un fondale.** Il set è grande e continuo (valle con ferrovia, confine con strada e campi, stazione con binari): la camera ci vola dentro e ogni inquadratura è un punto di vista diverso dello stesso mondo.
2. **Tre piani sempre pieni.** Primo piano (erba, staccionata, pietre, sfocato), piano dell'azione, fondo (colline, bosco, paese, montagne) fino all'orizzonte.
3. **Forme semplici, materiali ricchi.** Geometria a pochi poligoni con spigoli smussati; il dettaglio sta nelle texture dipinte (assi di legno, mattoni, neve, terra, lamiera chiodata).
4. **Densità.** Centinaia di piccoli oggetti ripetuti: alberi, ciuffi d'erba, fiori, sassi, pali del telegrafo, traversine, sacchi, lanterne.
5. **Luce da film.** Sole basso e caldo di lato, ombre lunghe blu-viola, cielo saturo con nuvole a batuffolo, foschia che schiarisce il fondo; di notte lanterne calde contro blu freddo.
6. **Post.** Profondità di campo forte nei primi piani, alone sulle luci, vignetta, colori saturi e contrasto alto.
7. **Aria viva.** Neve, fumo della locomotiva, polvere, vapore del fiato, foglie, scintille.
8. **Palette per video.** Ogni video ha due colori dominanti complementari (blu neve + rosso, verde prato + grigio acciaio, rosso mattone + verde bottiglia).

## 6. Veicoli e oggetti grandi (metodo, non modelli)
- Costruiti da primitive: scatole smussate, cilindri, tronchi di cono, ruote ripetute; proporzioni un po' giocattolo (più corti e alti del vero).
- 3-4 materiali per veicolo: colore di base dipinto, metallo scuro, un colore d'accento, vetro/luce.
- Dettaglio dove cade l'occhio: rivetti, fanali accesi, targhe, scritte, corrimano; il resto resta semplice.
- Parti che si muovono: ruote e cingoli che girano, bielle, eliche a disco trasparente, fumo, fari.
- Stesso veicolo in più inquadrature = stesso oggetto di libreria, mai ricostruito.
- Scala coerente con i personaggi: un personaggio deve poter stare sul veicolo, alla finestra, in torretta.

## 7. Sottotitoli e scheda finale
- 1-2 parole per volta (3 se una parola piccola resterebbe sola), cambiano sulla parola detta: circa 2,5-3 cambi al secondo.
- Font sans geometrico extra-bold, bianco, contorno nero spesso e ombra, minuscole e punteggiatura conservate, centrato a circa il 60-62% dell'altezza.
- Nessuna parola colorata nel riferimento; l'evidenza colorata resta una NOSTRA scelta (parola chiave gialla).
- In alto, per i primi secondi, può esserci la domanda-titolo del video.
- Ultimi 4-5 s: sopra l'immagine che continua, una scheda con un invito a commentare una parola; poi l'immagine si scurisce.

## 8. Suono
- Voce maschile chiara, veloce, sorridente; mai profonda; nessuna pausa lunga.
- Effetti su ogni gesto (colpi, fischi, passi, vento), più forti sugli impatti.
- Musica orchestrale leggera sotto la voce, che cresce alla prova e si apre nel finale.

## 9. Differenze rispetto alla prima versione di questa skill (da correggere)

| Tema | Prima versione | Riferimento | Regola nuova |
|---|---|---|---|
| durata | 45-65 s | 56-68 s | 50-70 s |
| inquadratura | 2-4 s | 1,4-3,6 s medi | 1,0-4,0 s, media ≤ 2,6 s |
| voce | una battuta per beat con aria in mezzo | flusso continuo 3,7-3,9 parole/s | voce continua; i beat si tagliano sulle parole; fino a 4,0 parole/s (italiano: 3,0-3,4) |
| personaggi | sagome 2D su cartoncino | corpo 3D + volto 2D | corpo, copricapo e oggetti in 3D; solo il volto è 2D |
| mondo | set piccolo ricostruito per inquadratura | un mondo grande, camera che vola | un mondo continuo per video + al massimo 2 luoghi secondari |
| struttura | hook-sviluppo-climax-chiusura | gancio assurdo, scettico, svolta, "vedi", paragone, battuta di ritorno | la formula del §2 |
| finale | CTA generica | scheda "commenta una parola" | scheda finale negli ultimi 4-5 s sopra l'immagine |
