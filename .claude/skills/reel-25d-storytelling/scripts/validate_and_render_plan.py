#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Gate QA + piano di assemblaggio per i beat sheet di reel-25d-storytelling.

    python3 scripts/validate_and_render_plan.py <beat_sheet.json> [altri episodi...] [--out build] [--strict]
                                                 [--assets assets] [--music assets/music.mp3] [--no-plan]

Cosa fa, in ordine (si ferma al primo blocco che fallisce):
  1. SCHEMA   valida ogni file contro schemas/beat_sheet.schema.json (validatore interno, nessuna dipendenza).
  2. QA       controlli che lo schema non sa esprimere: tempi contigui, tagli 1-4 s, durata 50-70 s, una sola azione
              per beat, continuità di oggetti e luce, alternanza delle inquadrature, ritmo voce, sottotitoli, SFX.
  3. PIANO    scrive in --out: render_plan.json (job per immagini/clip, TTS, SFX, musica), captions.ass, captions.srt,
              concat.txt, filter_audio.txt e assemble.sh (comandi FFmpeg). Non genera media: li genera il tool esterno.

Codici di uscita: 0 = PASS (piano scritto) · 1 = errori di schema · 2 = errori QA · 3 = uso errato.
Con --strict anche gli avvisi (W...) bloccano. Solo libreria standard di Python 3.8+.
"""
import argparse
import json
import os
import re
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SCHEMA_PATH = os.path.join(HERE, '..', 'schemas', 'beat_sheet.schema.json')

# ----------------------------------------------------------------------------------------------------------------------
# Costanti di QA (le stesse dichiarate in SKILL.md e in references/*.md: se cambi qui, cambia anche lì)
# ----------------------------------------------------------------------------------------------------------------------
BEAT_MIN_S, BEAT_MAX_S = 1.0, 4.0            # un taglio ogni 1-4 s (riferimento: media 1,4-3,6 s)
AVG_BEAT_WARN_S = 2.6                        # oltre questa media il montaggio è più lento dei reel di riferimento
TOTAL_MIN_S, TOTAL_MAX_S = 50.0, 70.0        # durata del reel (riferimento: 56-68 s)
TARGET_TOLERANCE_S = 2.0                     # scarto ammesso da target_duration_s
HOOK_FIRST_BEAT_MAX_S = 4.0                  # il primo beat è il gancio: deve chiudersi entro 4 s
HOOK_TOTAL_MAX_S = 8.0
VO_MAX_WORDS_PER_S = 4.0                     # riferimento inglese: 3,7-3,9 parole/s; italiano consigliato 3,0-3,4
VO_MAX_CHARS_PER_S = 22.0
CAPTION_MAX_WORDS = 3                        # parole per blocco di sottotitolo
CAPTION_MAX_CHARS = 22                       # caratteri per blocco (schema) ...
CAPTION_WARN_CHARS = 18                      # ... consigliati
CAPTION_MIN_CHUNK_S = 0.28                   # tempo minimo a schermo di un blocco
MAX_NAMED_CHARACTERS = 3                     # personaggi CH_ per beat (i gruppi GRP_ non contano)
MAX_IMPACT_SHAKES = 3                        # per episodio
MAX_WHIPS = 4                                # per episodio
MAX_SILENT_RUN = 2                           # beat consecutivi senza voce
SFX_IDS = {'whoosh', 'swish', 'thud', 'impact', 'boom', 'rumble', 'heartbeat', 'riser', 'crowd_murmur', 'crowd_gasp',
           'applause', 'splash', 'tick', 'click', 'paper', 'chime', 'sparkle', 'ding', 'pop', 'clang', 'gunshot',
           'footsteps', 'snow_crunch', 'wind_gust', 'kick', 'engine_hum', 'wiper', 'thunder', 'door'}
MULTI_ACTION_MARKERS = [' e poi ', ' poi ', ' mentre ', ' dopodiché ', ' quindi ', ' and then ', ' then ', ' while ',
                        ' after that ', ';', ' → ', '->']
BANNED_IN_VISUAL = ['photorealistic', 'fotorealistic', 'photo-realistic', 'hyperrealistic', 'iperrealistic',
                    'realistic skin', 'pelle realistica', '8k photo', 'dslr', 'unreal engine realism']
REQUIRED_IN_NEGATIVE = ['photorealistic', 'realistic skin', 'text', 'watermark', 'logo', 'extra limbs',
                        'different outfit', 'missing accessory', 'blurry subject']
WIDE_SHOTS = {'establishing_wide', 'wide'}
CLOSE_SHOTS = {'close_up', 'extreme_close_up'}
ANGLE_SHOTS = {'plongee', 'contre_plongee'}
SUBJECTIVE_SHOTS = {'pov', 'over_shoulder', 'insert'}
ACT_ORDER = {'hook': 0, 'development': 1, 'climax': 2, 'closing': 3}
EPS = 0.006


# ----------------------------------------------------------------------------------------------------------------------
# 1. Validatore di schema (sottoinsieme di JSON Schema 2020-12 usato dal nostro schema)
# ----------------------------------------------------------------------------------------------------------------------
def _type_ok(value, t):
    if t == 'object': return isinstance(value, dict)
    if t == 'array': return isinstance(value, list)
    if t == 'string': return isinstance(value, str)
    if t == 'boolean': return isinstance(value, bool)
    if t == 'integer': return isinstance(value, int) and not isinstance(value, bool)
    if t == 'number': return isinstance(value, (int, float)) and not isinstance(value, bool)
    if t == 'null': return value is None
    return True


def schema_errors(value, schema, root, path='$'):
    errs = []
    if '$ref' in schema:
        node = root
        for part in schema['$ref'].lstrip('#/').split('/'):
            node = node[part]
        return schema_errors(value, node, root, path)
    if 'const' in schema and value != schema['const']:
        errs.append(f"{path}: deve valere {schema['const']!r}, trovato {value!r}")
    if 'enum' in schema and value not in schema['enum']:
        errs.append(f"{path}: {value!r} non è tra i valori ammessi {schema['enum']}")
    t = schema.get('type')
    if t and not _type_ok(value, t):
        return errs + [f"{path}: atteso tipo {t}, trovato {type(value).__name__}"]
    if isinstance(value, str):
        if 'minLength' in schema and len(value) < schema['minLength']:
            errs.append(f"{path}: troppo corto ({len(value)} < {schema['minLength']} caratteri)")
        if 'maxLength' in schema and len(value) > schema['maxLength']:
            errs.append(f"{path}: troppo lungo ({len(value)} > {schema['maxLength']} caratteri)")
        if 'pattern' in schema and not re.search(schema['pattern'], value):
            errs.append(f"{path}: {value!r} non rispetta il formato {schema['pattern']}")
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        if 'minimum' in schema and value < schema['minimum']:
            errs.append(f"{path}: {value} < minimo {schema['minimum']}")
        if 'maximum' in schema and value > schema['maximum']:
            errs.append(f"{path}: {value} > massimo {schema['maximum']}")
        if 'exclusiveMinimum' in schema and value <= schema['exclusiveMinimum']:
            errs.append(f"{path}: {value} deve essere > {schema['exclusiveMinimum']}")
    if isinstance(value, list):
        if 'minItems' in schema and len(value) < schema['minItems']:
            errs.append(f"{path}: servono almeno {schema['minItems']} elementi, trovati {len(value)}")
        if 'maxItems' in schema and len(value) > schema['maxItems']:
            errs.append(f"{path}: al massimo {schema['maxItems']} elementi, trovati {len(value)}")
        if schema.get('uniqueItems') and len({json.dumps(v, sort_keys=True) for v in value}) != len(value):
            errs.append(f"{path}: elementi duplicati")
        if 'items' in schema:
            for i, v in enumerate(value):
                errs += schema_errors(v, schema['items'], root, f"{path}[{i}]")
    if isinstance(value, dict):
        props = schema.get('properties', {})
        for req in schema.get('required', []):
            if req not in value:
                errs.append(f"{path}: manca il campo obbligatorio '{req}'")
        extra = schema.get('additionalProperties', True)
        for k, v in value.items():
            if k in props:
                errs += schema_errors(v, props[k], root, f"{path}.{k}")
            elif extra is False:
                errs.append(f"{path}: campo non previsto '{k}'")
            elif isinstance(extra, dict):
                errs += schema_errors(v, extra, root, f"{path}.{k}")
    return errs


# ----------------------------------------------------------------------------------------------------------------------
# 2. Gate QA
# ----------------------------------------------------------------------------------------------------------------------
def words(text):
    return re.findall(r"[0-9A-Za-zÀ-ÖØ-öø-ÿ'’]+", text or '')


def norm_word(w):
    return re.sub(r"[^0-9a-zà-öø-ÿ]", '', w.lower())


class Report:
    def __init__(self, name):
        self.name, self.errors, self.warnings = name, [], []

    def err(self, code, where, msg): self.errors.append((code, where, msg))
    def warn(self, code, where, msg): self.warnings.append((code, where, msg))


def qa_episode(doc, rep):
    beats, bible = doc['beats'], doc['bible']
    chars = {c['id']: c for c in bible['characters']}
    props = {p['id']: p for p in bible['props']}
    locs = {l['id']: l for l in bible['locations']}
    fps = doc['format']['fps']

    # ---- tempi -------------------------------------------------------------------------------------------------------
    for i, b in enumerate(beats):
        if b['id'] != f"B{i + 1:02d}":
            rep.err('E101', b['id'], f"id fuori sequenza: atteso B{i + 1:02d}")
        dur = b['end_s'] - b['start_s']
        if i == 0 and abs(b['start_s']) > EPS:
            rep.err('E102', b['id'], f"il primo beat deve partire a 0.0 s, parte a {b['start_s']}")
        if i > 0 and abs(b['start_s'] - beats[i - 1]['end_s']) > EPS:
            rep.err('E103', b['id'], f"buco o sovrapposizione: start {b['start_s']} ≠ end precedente {beats[i - 1]['end_s']}")
        if dur < BEAT_MIN_S - EPS or dur > BEAT_MAX_S + EPS:
            rep.err('E104', b['id'], f"durata {dur:.2f} s fuori dal ritmo {BEAT_MIN_S}-{BEAT_MAX_S} s: spezza o accorpa il beat")
    total = beats[-1]['end_s'] - beats[0]['start_s']
    if total < TOTAL_MIN_S - EPS or total > TOTAL_MAX_S + EPS:
        rep.err('E105', 'episodio', f"durata totale {total:.1f} s fuori da {TOTAL_MIN_S}-{TOTAL_MAX_S} s")
    if total / len(beats) > AVG_BEAT_WARN_S:
        rep.warn('W106', 'episodio', f"inquadratura media di {total / len(beats):.1f} s: nei reel di riferimento è 1,4-2,6 s (più tagli o camera continua)")
    if total < TOTAL_MIN_S - EPS or total > TOTAL_MAX_S + EPS:
        pass
    elif abs(total - doc['target_duration_s']) > TARGET_TOLERANCE_S:
        rep.warn('W105', 'episodio', f"durata {total:.1f} s lontana dal target {doc['target_duration_s']} s (tolleranza {TARGET_TOLERANCE_S} s)")

    # ---- struttura narrativa -----------------------------------------------------------------------------------------
    order = [ACT_ORDER[b['act']] for b in beats]
    if order[0] != 0:
        rep.err('E110', 'B01', "il primo beat deve essere act=hook")
    if any(order[i] < order[i - 1] for i in range(1, len(order))):
        rep.err('E111', 'episodio', "gli atti devono essere in ordine hook → development → climax → closing")
    for need in ('development', 'climax', 'closing'):
        if need not in [b['act'] for b in beats]:
            rep.err('E112', 'episodio', f"manca l'atto '{need}'")
    if beats[0]['end_s'] - beats[0]['start_s'] > HOOK_FIRST_BEAT_MAX_S + EPS:
        rep.err('E113', 'B01', f"il gancio deve chiudersi entro {HOOK_FIRST_BEAT_MAX_S} s")
    hook_len = sum(b['end_s'] - b['start_s'] for b in beats if b['act'] == 'hook')
    if hook_len > HOOK_TOTAL_MAX_S + EPS:
        rep.err('E114', 'episodio', f"atto hook di {hook_len:.1f} s: massimo {HOOK_TOTAL_MAX_S} s")
    if not words(beats[0]['vo_line']):
        rep.err('E115', 'B01', "il gancio deve avere una battuta di voce")
    if beats[-1].get('cta', 'none') == 'none':
        rep.err('E116', beats[-1]['id'], "l'ultimo beat deve dichiarare cta (cliffhanger | follow | question | comment)")
    climax = [b for b in beats if b['act'] == 'climax']
    if climax and climax[0]['start_s'] < total * 0.45:
        rep.warn('W117', climax[0]['id'], f"il climax parte al {climax[0]['start_s'] / total:.0%} del reel: di norma dopo il 55%")

    # ---- riferimenti alla bible, luce, oggetti -----------------------------------------------------------------------
    silent_run = impact = whips = 0
    last_impact = -9
    for i, b in enumerate(beats):
        bid, dur = b['id'], b['end_s'] - b['start_s']
        for cid in b['active_character_ids']:
            if cid not in chars:
                rep.err('E120', bid, f"personaggio {cid} non è nella Character Bible")
        for pid in b['props']:
            if pid not in props:
                rep.err('E120', bid, f"oggetto {pid} non è nella Prop Bible")
        if b['location_id'] not in locs:
            rep.err('E120', bid, f"location {b['location_id']} non è nella bible")
        elif locs[b['location_id']]['lighting_preset'] != b['lighting_preset']:
            rep.err('E121', bid, f"luce {b['lighting_preset']} ≠ preset bloccato della location ({locs[b['location_id']]['lighting_preset']})")
        if i > 0 and b['location_id'] == beats[i - 1]['location_id'] and b['lighting_preset'] != beats[i - 1]['lighting_preset']:
            rep.err('E122', bid, "la luce cambia senza cambio di location")
        for pid, p in props.items():
            if p.get('persistent') and p.get('owner_id') in b['active_character_ids'] and pid not in b['props']:
                rep.err('E130', bid, f"continuità: {pid} è un accessorio fisso di {p['owner_id']} e manca in props")
        if i > 0:
            for pid in beats[i - 1].get('continuity', {}).get('carry_over_prop_ids', []):
                if pid not in b['props']:
                    rep.err('E131', bid, f"continuità: {pid} era dichiarato carry_over nel beat precedente e qui manca")
        for cid in b.get('expressions', {}):
            if cid not in b['active_character_ids']:
                rep.err('E132', bid, f"espressione assegnata a {cid} che non è attivo nel beat")

        # ---- una sola azione ----
        mb = b['motion_beat']
        sid = mb['subject_id']
        if sid.startswith(('CH_', 'GRP_')) and sid not in b['active_character_ids']:
            rep.err('E140', bid, f"motion_beat.subject_id {sid} non è tra i personaggi attivi")
        if sid.startswith('PR_') and sid not in b['props']:
            rep.err('E140', bid, f"motion_beat.subject_id {sid} non è tra gli oggetti del beat")
        low = ' ' + mb['description'].lower() + ' '
        hit = [m.strip() for m in MULTI_ACTION_MARKERS if m in low]
        if hit:
            rep.err('E141', bid, f"più azioni nello stesso beat (trovato {hit}): una sola azione fisica, il resto va nel beat successivo")
        for cid in mb.get('secondary_poses', {}):
            if cid not in b['active_character_ids']:
                rep.err('E142', bid, f"secondary_poses cita {cid} che non è attivo")

        # ---- leggibilità del soggetto ----
        named = [c for c in b['active_character_ids'] if c.startswith('CH_')]
        st = b['shot_type']
        if len(named) > MAX_NAMED_CHARACTERS:
            rep.err('E200', bid, f"{len(named)} personaggi con nome nello stesso beat: massimo {MAX_NAMED_CHARACTERS}")
        if st in CLOSE_SHOTS and len(b['active_character_ids']) != 1 and sid not in ('ENV',) and not sid.startswith('PR_'):
            rep.err('E201', bid, f"{st} richiede un solo soggetto, trovati {len(b['active_character_ids'])}")
        if st in ('two_shot', 'over_shoulder') and len(named) != 2:
            rep.err('E202', bid, f"{st} richiede esattamente 2 personaggi con nome")
        if st == 'insert' and named:
            rep.err('E203', bid, "insert = dettaglio di un oggetto: nessun personaggio attivo")
        if st in ('pov', 'insert') and sid.startswith('CH_') and st == 'insert':
            rep.err('E203', bid, "insert: il soggetto dell'azione deve essere un oggetto, ENV o CAMERA")

        # ---- prompt ----
        vp, np_ = b['visual_prompt'], b['negative_prompt'].lower()
        for cid in b['active_character_ids']:
            if f"[{cid}]" not in vp:
                rep.err('E150', bid, f"visual_prompt non ancora il personaggio con il token [{cid}]")
            elif cid in chars and chars[cid]['lock_token'] not in vp:
                rep.err('E151', bid, f"visual_prompt non contiene la lock_token esatta di {cid} (deriva estetica)")
        for pid in b['props']:
            if f"[{pid}]" not in vp:
                rep.err('E150', bid, f"visual_prompt non cita l'oggetto con il token [{pid}]")
        if f"[{b['lighting_preset']}]" not in vp:
            rep.err('E152', bid, f"visual_prompt senza il token di luce [{b['lighting_preset']}]")
        if f"[{b['location_id']}]" not in vp:
            rep.err('E152', bid, f"visual_prompt senza il token di location [{b['location_id']}]")
        if '9:16' not in vp:
            rep.err('E153', bid, "visual_prompt senza formato '9:16'")
        if bible['style_lock']['style_token'] not in vp:
            rep.err('E154', bid, "visual_prompt senza la style_token della bible")
        for bad in BANNED_IN_VISUAL:
            if bad in vp.lower():
                rep.err('E155', bid, f"visual_prompt contiene un termine vietato: '{bad}'")
        for need in REQUIRED_IN_NEGATIVE:
            if need not in np_:
                rep.err('E156', bid, f"negative_prompt senza il termine obbligatorio '{need}'")

        # ---- voce ----
        w = words(b['vo_line'])
        if not w:
            silent_run += 1
            if silent_run > MAX_SILENT_RUN:
                rep.err('E160', bid, f"più di {MAX_SILENT_RUN} beat consecutivi senza voce")
        else:
            silent_run = 0
            if len(w) / dur > VO_MAX_WORDS_PER_S:
                rep.err('E161', bid, f"voce troppo fitta: {len(w)} parole in {dur:.2f} s ({len(w) / dur:.1f}/s, max {VO_MAX_WORDS_PER_S})")
            if len(b['vo_line']) / dur > VO_MAX_CHARS_PER_S:
                rep.err('E161', bid, f"voce troppo fitta: {len(b['vo_line']) / dur:.1f} caratteri/s (max {VO_MAX_CHARS_PER_S})")

        # ---- sottotitoli ----
        cap = b['caption']
        if w and not cap['chunks']:
            rep.err('E170', bid, "c'è voce ma nessun sottotitolo")
        hits = 0
        for ch in cap['chunks']:
            if len(ch.split()) > CAPTION_MAX_WORDS:
                rep.err('E171', bid, f"blocco di sottotitolo '{ch}' con più di {CAPTION_MAX_WORDS} parole")
            if len(ch) > CAPTION_WARN_CHARS:
                rep.warn('W172', bid, f"blocco '{ch}' di {len(ch)} caratteri: consigliati ≤ {CAPTION_WARN_CHARS}")
            if cap['keyword'] and norm_word(cap['keyword']) and norm_word(cap['keyword']) in norm_word(ch):
                hits += 1
        if cap['chunks'] and hits != 1:
            rep.err('E173', bid, f"la parola chiave '{cap['keyword']}' deve cadere in un solo blocco (trovata in {hits})")
        if cap['chunks'] and dur / len(cap['chunks']) < CAPTION_MIN_CHUNK_S:
            rep.err('E174', bid, f"sottotitoli illeggibili: {len(cap['chunks'])} blocchi in {dur:.2f} s")
        if w and [norm_word(x) for x in words(' '.join(cap['chunks']))] != [norm_word(x) for x in w]:
            rep.warn('W175', bid, "i sottotitoli non coincidono parola per parola con vo_line")

        # ---- SFX ----
        for cue in b['sfx_cues']:
            if cue['sfx_id'] not in SFX_IDS:
                rep.err('E180', bid, f"sfx_id '{cue['sfx_id']}' non è nella mappa di references/caption_and_sfx_rules.md")
            if cue['at_s'] > dur + EPS:
                rep.err('E181', bid, f"SFX '{cue['sfx_id']}' a {cue['at_s']} s cade fuori dal beat ({dur:.2f} s)")
        if not b['sfx_cues']:
            rep.warn('W182', bid, "nessun SFX nel beat: ogni azione leggibile merita un suono puntuale")

        # ---- regia ----
        if i > 0 and b['shot_type'] == beats[i - 1]['shot_type']:
            if b['camera_move'] == beats[i - 1]['camera_move'] and b['location_id'] == beats[i - 1]['location_id']:
                rep.err('E190', bid, "stessa inquadratura, stesso movimento e stessa location del beat precedente: non è un taglio")
            elif i > 1 and b['shot_type'] == beats[i - 2]['shot_type']:
                rep.err('E191', bid, f"tre beat di fila con {b['shot_type']}")
            else:
                rep.warn('W192', bid, f"due beat di fila con {b['shot_type']}")
        if b['camera_shake'] == 'impact':
            impact += 1
            if i - last_impact == 1:
                rep.err('E193', bid, "camera_shake=impact in due beat consecutivi")
            last_impact = i
        if b['camera_move'] == 'whip_in' or b['transition_out'] == 'whip':
            whips += 1
        for ov in ('dashcam_hud',):
            if ov in b['overlays'] and b['lighting_preset'] != 'LP_RAIN_DASHCAM':
                rep.err('E194', bid, "overlay dashcam_hud ammesso solo con LP_RAIN_DASHCAM")
    if impact > MAX_IMPACT_SHAKES:
        rep.err('E195', 'episodio', f"{impact} camera shake da impatto: massimo {MAX_IMPACT_SHAKES} (mirati)")
    if whips > MAX_WHIPS:
        rep.warn('W196', 'episodio', f"{whips} whip: oltre {MAX_WHIPS} il montaggio stanca")
    used = {b['shot_type'] for b in beats}
    for label, group in (('campo lungo', WIDE_SHOTS), ('primo piano', CLOSE_SHOTS), ('plongée / contre-plongée', ANGLE_SHOTS)):
        if not used & group:
            rep.err('E197', 'episodio', f"manca almeno un {label} ({sorted(group)})")
    if not used & SUBJECTIVE_SHOTS:
        rep.warn('W198', 'episodio', "nessuna soggettiva / over-the-shoulder / insert nell'episodio")
    for cid, c in chars.items():
        for pid in c['fixed_prop_ids']:
            if pid not in props:
                rep.err('E123', 'bible', f"{cid}.fixed_prop_ids cita {pid} che non è nella Prop Bible")
    return total


# ----------------------------------------------------------------------------------------------------------------------
# 3. Piano di render e assemblaggio
# ----------------------------------------------------------------------------------------------------------------------
def ass_time(t):
    t = max(0.0, t)
    h, m, s = int(t // 3600), int(t % 3600 // 60), t % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def srt_time(t):
    t = max(0.0, t)
    h, m, s = int(t // 3600), int(t % 3600 // 60), t % 60
    return f"{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)):03d}"


def ass_color(hex_):                      # #RRGGBB -> &HBBGGRR&
    return f"&H{hex_[5:7]}{hex_[3:5]}{hex_[1:3]}&".upper()


def caption_events(doc, offset):
    """Tempo di ogni blocco: proporzionale alle sue lettere dentro [start + 0.08, start + durata stimata della voce]."""
    out = []
    for b in doc['beats']:
        chunks = b['caption']['chunks']
        if not chunks:
            continue
        dur = b['end_s'] - b['start_s']
        speak = min(dur - 0.12, max(1.0, len(b['vo_line']) / 15.0))
        weights = [len(re.sub(r'\W', '', c)) + 2 for c in chunks]
        t = offset + b['start_s'] + 0.08
        for c, wgt in zip(chunks, weights):
            d = speak * wgt / sum(weights)
            out.append((t, t + d, c, b['caption']['keyword'], b['caption'].get('keyword_hex', '#FFD60A')))
            t += d
    return out


def write_captions(events, out_dir):
    head = ("[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\nWrapStyle: 2\nScaledBorderAndShadow: yes\n\n"
            "[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, "
            "Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n"
            "Style: Cap,Poppins,74,&H00FFFFFF,&H00FFFFFF,&H00111111,&H73000000,-1,0,0,0,100,100,0,0,1,7,3,2,90,90,576,1\n\n"
            "[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n")
    lines, srt = [], []
    for n, (a, b, text, kw, kwhex) in enumerate(events, 1):
        parts = []
        kws = [norm_word(k) for k in kw.split()] if kw else []
        in_chunk = bool(kws) and ''.join(kws) in norm_word(text)       # si evidenzia solo nel blocco che contiene la parola chiave intera
        for w in text.split():
            if in_chunk and norm_word(w) in kws and (len(kws) == 1 or len(text.split()) <= 3):
                parts.append("{\\c" + ass_color(kwhex) + "\\fscx108\\fscy108}" + w + "{\\c&HFFFFFF&\\fscx100\\fscy100}")
            else:
                parts.append(w)
        lines.append(f"Dialogue: 0,{ass_time(a)},{ass_time(b)},Cap,,0,0,0,,{' '.join(parts)}")
        srt.append(f"{n}\n{srt_time(a)} --> {srt_time(b)}\n{text}\n")
    with open(os.path.join(out_dir, 'captions.ass'), 'w', encoding='utf-8') as f:
        f.write(head + '\n'.join(lines) + '\n')
    with open(os.path.join(out_dir, 'captions.srt'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(srt))


def build_plan(docs, out_dir, assets, music):
    os.makedirs(out_dir, exist_ok=True)
    fps = docs[0]['format']['fps']
    jobs = {'keyframes': [], 'clips': [], 'tts': [], 'sfx': []}
    events, concat, offset, timeline = [], [], 0.0, []
    for doc in docs:
        ep = doc['episode_id']
        for b in doc['beats']:
            key = f"{ep}_{b['id']}"
            dur = round(b['end_s'] - b['start_s'], 3)
            frames = int(round(dur * fps))
            refs = [f"{assets}/refs/{cid}.png" for cid in b['active_character_ids']] + [f"{assets}/refs/{pid}.png" for pid in b['props']]
            seed = b.get('seed', (sum(ord(c) for c in key) * 7919) % 2 ** 31)
            jobs['keyframes'].append({'job_id': f"KF_{key}", 'out': f"{assets}/keyframes/{key}.png", 'width': 1080, 'height': 1920,
                                      'prompt': b['visual_prompt'], 'negative_prompt': b['negative_prompt'], 'seed': seed,
                                      'reference_images': refs, 'lighting_preset': b['lighting_preset'], 'location_id': b['location_id']})
            jobs['clips'].append({'job_id': f"CL_{key}", 'out': f"{assets}/clips/{key}.mp4", 'init_image': f"{assets}/keyframes/{key}.png",
                                  'duration_s': dur, 'frames': frames, 'fps': fps, 'shot_type': b['shot_type'], 'camera_move': b['camera_move'],
                                  'camera_shake': b['camera_shake'], 'overlays': b['overlays'], 'motion': b['motion_beat'],
                                  'prompt': b['visual_prompt'], 'negative_prompt': b['negative_prompt'], 'seed': seed})
            if words(b['vo_line']):
                jobs['tts'].append({'job_id': f"VO_{key}", 'out': f"{assets}/vo/{key}.wav", 'text': b.get('vo_tts') or b['vo_line'],
                                    'language': doc['language'], 'max_duration_s': round(dur - 0.15, 2), 'place_at_s': round(offset + b['start_s'] + 0.08, 3)})
            for n, cue in enumerate(b['sfx_cues']):
                jobs['sfx'].append({'job_id': f"FX_{key}_{n + 1}", 'file': f"{assets}/sfx/{cue['sfx_id']}.wav", 'sfx_id': cue['sfx_id'],
                                    'place_at_s': round(offset + b['start_s'] + cue['at_s'], 3), 'gain_db': cue['gain_db']})
            concat.append((f"{assets}/clips/{key}.mp4", dur, frames))
            timeline.append({'key': key, 'start_s': round(offset + b['start_s'], 3), 'end_s': round(offset + b['end_s'], 3), 'transition_out': b['transition_out']})
        events += caption_events(doc, offset)
        offset += doc['beats'][-1]['end_s']
    total = round(offset, 3)
    write_captions(events, out_dir)

    # ---- video: ogni clip portata a 1080x1920, fps fisso e durata esatta del beat, poi concat ----
    norm_cmds = []
    with open(os.path.join(out_dir, 'concat.txt'), 'w', encoding='utf-8') as f:
        for src, dur, frames in concat:
            name = os.path.basename(src)
            norm_cmds.append(
                f'ffmpeg -y -v error -i "{src}" -vf "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps={fps},'
                f'tpad=stop_mode=clone:stop_duration={BEAT_MAX_S}" -frames:v {frames} -an -c:v libx264 -preset medium -crf 16 -pix_fmt yuv420p "$OUT/norm/{name}"')
            f.write(f"file 'norm/{name}'\n")

    # ---- audio: voce + SFX messi al loro tempo, musica abbassata dalla voce (sidechain) ----
    vo, fx = jobs['tts'], jobs['sfx']
    inputs, filt, labels_vo, labels_fx = [], [], [], []
    for n, j in enumerate(vo):
        inputs.append(f'-i "{j["out"]}"')
        ms = int(round(j['place_at_s'] * 1000))
        filt.append(f"[{n}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={ms}|{ms}[v{n}]")
        labels_vo.append(f"[v{n}]")
    for m, j in enumerate(fx):
        n = len(vo) + m
        inputs.append(f'-i "{j["file"]}"')
        ms = int(round(j['place_at_s'] * 1000))
        filt.append(f"[{n}:a]aresample=48000,aformat=channel_layouts=stereo,volume={j['gain_db']}dB,adelay={ms}|{ms}[f{m}]")
        labels_fx.append(f"[f{m}]")
    filt.append(f"{''.join(labels_vo)}amix=inputs={len(labels_vo)}:normalize=0:duration=longest,apad=whole_dur={total}[voice]" if labels_vo else f"anullsrc=r=48000:cl=stereo,atrim=0:{total}[voice]")
    filt.append("[voice]asplit=3[voice_out][voice_key1][voice_key2]")
    filt.append(f"{''.join(labels_fx)}amix=inputs={len(labels_fx)}:normalize=0:duration=longest,apad=whole_dur={total}[fxraw]" if labels_fx else f"anullsrc=r=48000:cl=stereo,atrim=0:{total}[fxraw]")
    filt.append("[fxraw][voice_key1]sidechaincompress=threshold=0.03:ratio=4:attack=15:release=250[fxduck]")
    mix_in = "[voice_out][fxduck]"
    n_mix = 2
    if music:
        idx = len(vo) + len(fx)
        inputs.append(f'-stream_loop -1 -i "{music}"')
        filt.append(f"[{idx}:a]aresample=48000,aformat=channel_layouts=stereo,volume=-16dB,atrim=0:{total},afade=t=out:st={max(0, total - 1.5)}:d=1.5[musraw]")
        filt.append("[musraw][voice_key2]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=400[musduck]")
        mix_in += "[musduck]"
        n_mix = 3
    else:
        filt.append("[voice_key2]anullsink")
    filt.append(f"{mix_in}amix=inputs={n_mix}:normalize=0:duration=first,atrim=0:{total},alimiter=limit=0.89,loudnorm=I=-14:TP=-1.5:LRA=9[aout]")
    with open(os.path.join(out_dir, 'filter_audio.txt'), 'w', encoding='utf-8') as f:
        f.write(';\n'.join(filt) + '\n')
    with open(os.path.join(out_dir, 'audio_inputs.txt'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(inputs) + '\n')

    sh = ['#!/usr/bin/env bash', '# Generato da validate_and_render_plan.py: assembla il reel dai media prodotti dai tool esterni.',
          'set -euo pipefail', 'OUT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"', 'mkdir -p "$OUT/norm"',
          'command -v ffmpeg >/dev/null || { echo "ffmpeg non trovato: vedi SKILL.md > Fallback"; exit 1; }',
          '# 0) controllo che ogni media atteso esista',
          'missing=0; while IFS= read -r f; do [ -f "$f" ] || { echo "manca: $f"; missing=1; }; done < "$OUT/expected_media.txt"',
          '[ "$missing" = 0 ] || { echo "Media mancanti: rigenera i job indicati in render_plan.json"; exit 1; }',
          '# 1) normalizza ogni clip (1080x1920, fps e durata esatta del beat)'] + norm_cmds + [
          '# 2) concat senza ricodifica',
          '(cd "$OUT" && ffmpeg -y -v error -f concat -safe 0 -i concat.txt -c copy silent.mp4)',
          '# 3) mix audio: voce in primo piano, SFX e musica abbassati dalla voce, -14 LUFS',
          f'eval ffmpeg -y -v error $(tr "\\n" " " < "$OUT/audio_inputs.txt") -filter_complex_script "$OUT/filter_audio.txt" -map "[aout]" -c:a pcm_s16le -ar 48000 "$OUT/mix.wav"',
          '# 4) sottotitoli bruciati + mux finale',
          '(cd "$OUT" && ffmpeg -y -v error -i silent.mp4 -i mix.wav -vf "ass=captions.ass" -map 0:v -map 1:a -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p '
          f'-r {fps} -c:a aac -b:a 192k -ar 48000 -t {total} -movflags +faststart final_9x16.mp4)',
          'echo "fatto: $OUT/final_9x16.mp4"']
    with open(os.path.join(out_dir, 'assemble.sh'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(sh) + '\n')
    os.chmod(os.path.join(out_dir, 'assemble.sh'), 0o755)
    expected = [c[0] for c in concat] + [j['out'] for j in vo] + sorted({j['file'] for j in fx}) + ([music] if music else [])
    with open(os.path.join(out_dir, 'expected_media.txt'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(expected) + '\n')

    tools = {
        'ffmpeg': {'available': shutil.which('ffmpeg') is not None, 'role': 'normalizzazione clip, mix audio, sottotitoli, mux',
                   'fallback': 'senza ffmpeg: consegna render_plan.json + captions.srt + concat.txt a un editor (CapCut, DaVinci, Premiere) e monta a mano seguendo timeline[]'},
        'image_generator': {'available': None, 'role': 'keyframe 1080x1920 per beat da jobs.keyframes (prompt + negative + reference_images + seed)',
                            'fallback': 'se manca: renderer procedurale in codice (three.js / Blender headless) guidato dagli stessi campi del beat'},
        'video_generator': {'available': None, 'role': 'clip per beat da jobs.clips (image-to-video dal keyframe, durata e movimento del beat)',
                            'fallback': 'se manca: Ken Burns sul keyframe con il camera_move del beat (zoompan di ffmpeg) o renderer procedurale'},
        'tts': {'available': None, 'role': 'una battuta per beat da jobs.tts, durata ≤ max_duration_s',
                'fallback': 'se manca: TTS locale (Kokoro/Piper) o registrazione dell\'utente; se una battuta sfora, accorcia il testo, non accelerare oltre 1.1x'},
        'sfx_library': {'available': None, 'role': 'un file per sfx_id in assets/sfx/',
                        'fallback': 'se manca: sintesi procedurale dei suoni base o montaggio senza SFX segnalato nel report (W)'},
        'music': {'available': bool(music), 'role': 'un brano di sottofondo, abbassato sotto la voce',
                  'fallback': 'se manca: nessuna musica (il mix resta valido)'},
    }
    plan = {'plan_version': '1.0', 'episodes': [d['episode_id'] for d in docs], 'total_duration_s': total, 'fps': fps,
            'resolution': '1080x1920', 'tools': tools, 'jobs': jobs, 'timeline': timeline,
            'outputs': {'captions_ass': 'captions.ass', 'captions_srt': 'captions.srt', 'concat_list': 'concat.txt',
                        'audio_filter': 'filter_audio.txt', 'assemble_script': 'assemble.sh', 'final': 'final_9x16.mp4'},
            'order_of_execution': ['jobs.keyframes', 'QA visivo dei keyframe (checklist SKILL.md §7.2)', 'jobs.clips', 'jobs.tts',
                                   'verifica durata di ogni battuta ≤ max_duration_s', 'jobs.sfx (file presenti)', 'assemble.sh', 'QA finale (SKILL.md §7.3)']}
    with open(os.path.join(out_dir, 'render_plan.json'), 'w', encoding='utf-8') as f:
        json.dump(plan, f, ensure_ascii=False, indent=1)
    return plan


# ----------------------------------------------------------------------------------------------------------------------
def main():
    ap = argparse.ArgumentParser(description='Valida i beat sheet e scrive il piano di render/assemblaggio.')
    ap.add_argument('files', nargs='+', help='uno o più beat sheet JSON (più file = serie, concatenati in ordine)')
    ap.add_argument('--out', default='build', help='cartella di uscita del piano (default: build)')
    ap.add_argument('--assets', default='assets', help='cartella dei media prodotti dai tool esterni (default: assets)')
    ap.add_argument('--music', default='', help='brano di sottofondo (facoltativo)')
    ap.add_argument('--strict', action='store_true', help='anche gli avvisi bloccano')
    ap.add_argument('--no-plan', action='store_true', help='solo validazione')
    ap.add_argument('--quiet', action='store_true', help='stampa solo il riepilogo')
    args = ap.parse_args()
    try:
        schema = json.load(open(SCHEMA_PATH, encoding='utf-8'))
    except OSError as e:
        print(f"schema non trovato: {e}"); return 3
    docs, fail_schema, fail_qa, n_warn = [], False, False, 0
    for path in args.files:
        try:
            doc = json.load(open(path, encoding='utf-8'))
        except (OSError, json.JSONDecodeError) as e:
            print(f"[SCHEMA FAIL] {path}: JSON illeggibile: {e}"); fail_schema = True; continue
        errs = schema_errors(doc, schema, schema)
        if errs:
            fail_schema = True
            print(f"[SCHEMA FAIL] {path}: {len(errs)} errori")
            for e in errs[:60]: print('   ', e)
            continue
        rep = Report(path)
        total = qa_episode(doc, rep)
        n_warn += len(rep.warnings)
        status = 'FAIL' if rep.errors or (args.strict and rep.warnings) else 'PASS'
        fail_qa |= status == 'FAIL'
        print(f"[QA {status}] {doc['episode_id']} «{doc['title']}»: {len(doc['beats'])} beat, {total:.2f} s, {len(rep.errors)} errori, {len(rep.warnings)} avvisi")
        for code, where, msg in rep.errors: print(f"    {code} {where}: {msg}")
        if not args.quiet:
            for code, where, msg in rep.warnings: print(f"    {code} {where}: {msg}")
        docs.append(doc)
    if fail_schema: return 1
    if fail_qa: return 2
    if len({d['format']['fps'] for d in docs}) > 1:
        print("[QA FAIL] gli episodi di una serie devono avere lo stesso fps"); return 2
    if args.no_plan:
        print(f"OK: {len(docs)} episodi validi, {n_warn} avvisi"); return 0
    plan = build_plan(docs, args.out, args.assets, args.music)
    print(f"PIANO: {args.out}/render_plan.json · {len(plan['jobs']['clips'])} clip, {len(plan['jobs']['tts'])} battute, {len(plan['jobs']['sfx'])} SFX, "
          f"durata {plan['total_duration_s']} s · poi: bash {args.out}/assemble.sh")
    if not plan['tools']['ffmpeg']['available']:
        print("ATTENZIONE: ffmpeg non è installato qui: usa il fallback indicato in render_plan.json > tools.ffmpeg.fallback")
    return 0


if __name__ == '__main__':
    sys.exit(main())
