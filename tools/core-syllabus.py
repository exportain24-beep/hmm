#!/usr/bin/env python3
"""HeyMariner core syllabus (owner, 31 Dec 2026): the Shorts should be the common, basic, regularly needed
things every deck and engine officer uses - COLREG lights, shapes, sound signals and rules, IALA buoyage,
watch duties, everyday deck and engine-room work, routine safety. These topics get the tag "core" and go first;
niche news, amendments and rare cargoes come after. Idempotent: running it again adds only missing topics
and re-scores the backlog."""
import json, re, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
F = ROOT / 'data/topics/backlog.json'
COLREG = 'https://www.imo.org/en/About/Conventions/Pages/COLREG.aspx'
IALA = 'https://www.iala.int/product/maritime-buoyage-system/'
STCW = 'https://www.imo.org/en/OurWork/HumanElement/Pages/STCW-Convention.aspx'
SOLAS = 'https://www.imo.org/en/About/Conventions/Pages/International-Convention-for-the-Safety-of-Life-at-Sea-(SOLAS),-1974.aspx'
MARPOL = 'https://www.imo.org/en/About/Conventions/Pages/International-Convention-for-the-Prevention-of-Pollution-from-Ships-(MARPOL).aspx'
MCA = 'https://www.gov.uk/government/publications/code-of-safe-working-practices-for-merchant-seafarers-cosswp'
LL = 'https://www.imo.org/en/About/Conventions/Pages/International-Convention-on-Load-Lines.aspx'

# (stream, series, level, contentType, title, concept, sources, extra tags)
D, E, S = 'deck', 'engine', 'safety'
T = []
def add(stream, series, level, ctype, title, concept, src, tags=()):
    T.append((stream, series, level, ctype, title, concept, src, tags))

# --- COLREG lights (Part C), one vessel per Short ---
for i, (t, c) in enumerate([
    ('Power-driven vessel underway at night: masthead, sidelights, sternlight', 'Rule 23: one or two masthead lights, sidelights 112.5 deg, sternlight 135 deg'),
    ('Under 50 m or over 50 m: why a second masthead light', 'Rule 23(a)(ii): second masthead light abaft and higher for 50 m and more'),
    ('The arcs of navigation lights: 225, 112.5 and 135 degrees', 'Rule 21 definitions of masthead, side and stern light arcs'),
    ('Ranges of navigation lights by ship length', 'Rule 22 visibility of lights: 6, 3, 2 miles etc.'),
    ('Sailing vessel underway: sidelights and sternlight only', 'Rule 25(a) and the optional red-over-green all-round lights'),
    ('Vessel at anchor: one or two all-round white lights', 'Rule 30(a)-(b), deck lights for 100 m and more'),
    ('Vessel aground: anchor lights plus two all-round reds', 'Rule 30(d)'),
    ('Not under command: two all-round reds', 'Rule 27(a), sidelights and sternlight only when making way'),
    ('Restricted in ability to manoeuvre: red-white-red', 'Rule 27(b) lights and shapes'),
    ('Dredger working: RAM lights plus two reds and two greens', 'Rule 27(d) obstruction side and passing side'),
    ('Trawler at night: green over white', 'Rule 26(b)'),
    ('Fishing vessel other than trawling: red over white', 'Rule 26(c), gear extending more than 150 m'),
    ('Pilot vessel on duty: white over red', 'Rule 29'),
    ('Towing vessel: two or three masthead lights and the yellow towing light', 'Rule 24(a)'),
    ('Seeing only a sternlight: you are the overtaking vessel', 'Rule 13(b) 22.5 deg abaft the beam'),
    ('Seeing both sidelights ahead: head-on, alter to starboard', 'Rule 14 at night'),
    ('Seeing a red sidelight on your starboard bow: who gives way?', 'Rule 15 crossing at night'),
    ('Vessel constrained by her draught: three all-round reds', 'Rule 28'),
], 1):
    add(D, 'COLREG lights at night', 'L1' if i < 10 else 'L2', 'Night Navigation Challenge' if i > 13 else 'Identify the Vessel', t, c, [COLREG], ('colreg', 'visual'))

# --- day shapes ---
for t, c in [
    ('Ball, cone, cylinder, diamond: the five COLREG day shapes', 'Annex I shapes and sizes'),
    ('One black ball: a vessel at anchor by day', 'Rule 30(a)(i)'),
    ('Two black balls: not under command by day', 'Rule 27(a)(ii)'),
    ('Ball-diamond-ball: restricted in ability to manoeuvre', 'Rule 27(b)(ii)'),
    ('Black cylinder: constrained by her draught', 'Rule 28'),
    ('Two cones points together: fishing by day', 'Rule 26'),
    ('Cone point down: sailing vessel using her engine', 'Rule 25(e)'),
    ('Three black balls in a line: vessel aground', 'Rule 30(d)(ii)'),
    ('Diamond shape: tow longer than 200 m', 'Rule 24(a)(v)'),
]:
    add(D, 'COLREG day shapes', 'L1', 'Identify the Vessel', t, c, [COLREG], ('colreg', 'visual'))

# --- steering and sailing rules + sound signals ---
for lvl, t, c in [
    ('L1', 'Rule 5 look-out: sight, hearing and all available means', 'Rule 5'),
    ('L1', 'Rule 6 safe speed: the factors you must consider', 'Rule 6(a) and (b)'),
    ('L1', 'Rule 7 risk of collision: steady compass bearing', 'Rule 7(d)(i)'),
    ('L2', 'Rule 8 action to avoid collision: early, large, obvious', 'Rule 8(a)-(e)'),
    ('L1', 'Rule 13 overtaking: who keeps clear', 'Rule 13'),
    ('L1', 'Rule 14 head-on: both alter to starboard', 'Rule 14'),
    ('L1', 'Rule 15 crossing: vessel with the other on her starboard side gives way', 'Rule 15'),
    ('L1', 'Rule 16 give-way vessel: early and substantial action', 'Rule 16'),
    ('L2', 'Rule 17 stand-on vessel: keep course and speed, then act', 'Rule 17(a)-(c)'),
    ('L1', 'Rule 18 responsibilities between vessels: the pecking order', 'Rule 18 NUC, RAM, fishing, sailing'),
    ('L2', 'Rule 19 restricted visibility: no stand-on vessel in fog', 'Rule 19(d) and (e)'),
    ('L2', 'Rule 10 traffic separation schemes: crossing at right angles', 'Rule 10(c)'),
    ('L1', 'One short blast, two short blasts, three short blasts', 'Rule 34(a) manoeuvring signals'),
    ('L2', 'Overtaking in a narrow channel: two prolonged and one short', 'Rule 34(c)'),
    ('L1', 'Power-driven vessel in fog: one prolonged blast every 2 minutes', 'Rule 35(a)'),
    ('L2', 'At anchor in fog: rapid ringing of the bell for 5 seconds', 'Rule 35(g)'),
    ('L2', 'One long and two short in fog: NUC, RAM, fishing, sailing, towing', 'Rule 35(c)'),
    ('L1', 'Short blast and prolonged blast: how long is each', 'Rule 32 definitions'),
]:
    add(D, 'COLREG rules made simple', lvl, 'Concept Explainer', t, c, [COLREG], ('colreg', 'exam'))

# --- IALA buoyage ---
for lvl, t, c in [
    ('L1', 'IALA Region A and Region B: where red is on which side', 'Lateral marks by region, direction of buoyage'),
    ('L1', 'Port hand lateral mark: red, can, red light', 'Region A lateral port mark'),
    ('L1', 'Starboard hand lateral mark: green, cone, green light', 'Region A lateral starboard mark'),
    ('L1', 'North cardinal mark: pass to the north', 'Cardinal marks, topmarks pointing up, VQ/Q light'),
    ('L1', 'South cardinal mark: topmarks pointing down', 'Cardinal S, light 6 + long flash'),
    ('L1', 'East and West cardinal marks: the egg and the wine glass', 'Cardinal E 3 flashes, W 9 flashes'),
    ('L1', 'Cardinal mark lights: think of a clock face', '3 East, 6 South, 9 West, continuous North'),
    ('L1', 'Isolated danger mark: two black balls, Fl(2)', 'Isolated danger mark'),
    ('L1', 'Safe water mark: red and white stripes, one red ball', 'Safe water mark, Iso/Oc/LFl 10s/Mo(A)'),
    ('L1', 'Special mark: yellow cross, yellow light', 'Special marks'),
    ('L2', 'Emergency wreck marking buoy: blue and yellow', 'New danger / emergency wreck marking buoy'),
    ('L2', 'Preferred channel marks: which way is the main channel', 'Modified lateral marks'),
    ('L2', 'Direction of buoyage: entering harbour from seaward', 'Conventional direction of buoyage'),
]:
    add(D, 'IALA buoyage', lvl, 'Identify the Vessel' if 'mark' in t.lower() else 'Concept Explainer', t, c, [IALA], ('exam', 'visual'))

# --- bridge watch duties and everyday deck work ---
for lvl, ct, t, c, src in [
    ('L1', 'Watchkeeping Scenario', 'Taking over the navigational watch: the checklist', 'STCW Code A-VIII/2 part 3-1 taking over', STCW),
    ('L1', 'Watchkeeping Scenario', 'When to call the Master: the standing orders', 'STCW A-VIII/2 calling the master', STCW),
    ('L1', 'Officer Tip', 'Fixing the position: how often and with what', 'Position fixing intervals, cross bearings, radar ranges', STCW),
    ('L1', 'Concept Explainer', 'Gyro error by azimuth or transit: why every watch', 'Compass error check each watch', STCW),
    ('L1', 'Concept Explainer', 'Compass error: variation plus deviation', 'True, magnetic, compass; CADET rule', STCW),
    ('L1', 'Watchkeeping Scenario', 'Look-out at night: who, where, and the 6-minute rule', 'Look-out duties, night vision', STCW),
    ('L1', 'Officer Tip', 'Writing the deck log book: what goes in', 'Log entries: position, course, weather, events', STCW),
    ('L1', 'Officer Tip', 'Anchor watch: how to know you are dragging', 'Anchor watch, swinging circle, bearings, ECDIS anchor watch', STCW),
    ('L2', 'Concept Explainer', 'Letting go the anchor: step by step', 'Anchoring procedure, cable, shackles', MCA),
    ('L2', 'Concept Explainer', 'How much cable? 4 x depth or 6 x depth', 'Scope rules of thumb', MCA),
    ('L1', 'Officer Tip', 'Shackles on deck: reading the anchor cable marks', 'Cable marking by shackle', MCA),
    ('L1', 'Safety Lesson', 'Mooring lines: head, stern, breast and spring', 'Mooring arrangement and line names', MCA),
    ('L2', 'Common Mistake', 'Standing in the bight of a rope', 'Snap-back, bights, safe positions in mooring operations', MCA),
    ('L1', 'Concept Explainer', 'Draught marks: reading metres and decimetres', 'Draught mark figures 10 cm high', LL),
    ('L1', 'Concept Explainer', 'Plimsoll line: TF, F, T, S, W, WNA', 'Load line marks', LL),
    ('L2', 'Practical Calculation', 'Speed, distance, time: the 3-minute rule', 'Distance = speed x time; 6-minute and 3-minute rules', STCW),
    ('L2', 'Practical Calculation', 'ETA: distance divided by speed plus time', 'ETA calculation with time zones', STCW),
    ('L2', 'Practical Calculation', 'Height of tide: rule of twelfths', 'Rule of twelfths', 'https://www.admiralty.co.uk/publications/tidal-publications'),
    ('L1', 'Concept Explainer', 'Chart symbols every officer must know', 'Wrecks, rocks, depths, lights on charts (INT 1)', 'https://www.admiralty.co.uk/publications/nautical-publications'),
    ('L1', 'Concept Explainer', 'True wind and apparent wind on the bridge', 'Relative and true wind', STCW),
    ('L2', 'Equipment Explained', 'Radar range and bearing: a quick fix', 'Radar fixing', STCW),
    ('L1', 'Equipment Explained', 'Echo sounder: depth under keel or below surface', 'Echo sounder settings and offsets', SOLAS),
    ('L1', 'Equipment Explained', 'AIS: what it sends and what it does not', 'AIS static, dynamic, voyage data', SOLAS),
    ('L1', 'Equipment Explained', 'VHF channel 16, 13, 70: what each one is for', 'VHF channels for distress, bridge-to-bridge, DSC', SOLAS),
    ('L1', 'Equipment Explained', 'BNWAS: why it beeps and what it does next', 'Bridge navigational watch alarm stages', SOLAS),
    ('L2', 'Before Arrival', 'Before arrival in port: the bridge checklist', 'Pre-arrival checks: steering, engines, anchors, comms', STCW),
    ('L2', 'Before Departure', 'Before departure: the bridge checklist', 'Pre-departure tests', STCW),
    ('L2', 'Watchkeeping Scenario', 'Pilot on board: the Master-pilot exchange', 'MPX, pilot card, responsibility', SOLAS),
    ('L1', 'Concept Explainer', 'Signal flags everyone must know: A, B, H, O, P, Q', 'International Code of Signals single-letter flags', 'https://www.imo.org/en/OurWork/Safety/Pages/RadioCommunications-Default.aspx'),
]:
    add(D, 'Bridge and deck basics', lvl, ct, t, c, [src], ('exam',))

# --- engine room everyday basics ---
for lvl, ct, t, c in [
    ('L1', 'Engine Room Concept', 'Two-stroke vs four-stroke: the main difference', 'Cycle, ports and valves'),
    ('L1', 'Engine Room Concept', 'Main engine starting air: why 30 bar', 'Starting air system, air bottles'),
    ('L2', 'Engine Room Concept', 'Preparing the main engine for departure', 'Pre-warming, lubrication, turning gear, blow-through'),
    ('L1', 'Engine Room Concept', 'Turning gear interlock: why the engine will not start', 'Turning gear engaged blocks start'),
    ('L1', 'Engine Room Concept', 'Fuel oil system: from tank to engine', 'Storage, settling, purifier, service tank, booster'),
    ('L1', 'Engine Room Concept', 'How a fuel purifier works: separating water and dirt', 'Centrifugal separator, gravity disc'),
    ('L2', 'Troubleshooting', 'Purifier overflow: the usual causes', 'Gravity disc, temperature, seal water'),
    ('L1', 'Engine Room Concept', 'Lube oil system: why pressure matters', 'LO pump, cooler, filter, alarms'),
    ('L1', 'Engine Room Concept', 'Jacket cooling water: why 80-90 C', 'HT and LT cooling circuits'),
    ('L1', 'Engine Room Concept', 'Central cooling: sea water, LT and HT', 'Central cooler arrangement'),
    ('L1', 'Engine Room Concept', 'Auxiliary boiler: how it makes steam', 'Fire-tube boiler, burner, water level'),
    ('L2', 'Troubleshooting', 'Boiler low water level: what to do first', 'Low level alarm and trip'),
    ('L1', 'Equipment Explained', 'Centrifugal pump vs positive displacement pump', 'Pump types and where used'),
    ('L1', 'Equipment Explained', 'Why a centrifugal pump needs priming', 'Priming'),
    ('L1', 'Equipment Explained', 'Valves in the engine room: gate, globe, butterfly, non-return', 'Valve types'),
    ('L1', 'Equipment Explained', 'Air compressor: two stages and an intercooler', 'Starting air compressor'),
    ('L1', 'Equipment Explained', 'Fresh water generator: making water from sea water', 'Vacuum evaporation using jacket water heat'),
    ('L1', 'Equipment Explained', 'Sewage treatment plant: how it works', 'Biological treatment'),
    ('L1', 'Equipment Explained', 'Oily water separator: the 15 ppm rule', 'OWS and alarm, MARPOL Annex I'),
    ('L1', 'Engine Room Concept', 'Bilge system: what goes where', 'Bilge wells, holding tank, OWS'),
    ('L1', 'Engine Room Concept', 'Generators in parallel: synchronising', 'Synchroscope, frequency, voltage, phase'),
    ('L2', 'Engine Room Concept', 'Why generators share the load', 'Load sharing, governor'),
    ('L1', 'Equipment Explained', 'Main switchboard: what each section does', 'MSB, ESB, breakers'),
    ('L1', 'Engine Room Concept', 'Engine room watch: taking over', 'STCW A-VIII/2 part 3-2 engineering watch'),
    ('L1', 'Officer Tip', 'Engine room rounds: what to check every watch', 'Temperatures, pressures, leaks, levels'),
    ('L1', 'Officer Tip', 'Sounding tanks: how and why', 'Sounding pipes, tapes, ullage'),
    ('L1', 'Officer Tip', 'Engine room log book: what to record', 'Engine log entries'),
    ('L2', 'Before Departure', 'UMS: what must be true before an unmanned night', 'Unattended machinery space checks'),
    ('L1', 'Equipment Explained', 'Steering gear: how the rudder moves', 'Hydraulic steering gear, rams, pumps'),
    ('L1', 'Equipment Explained', 'Heat exchanger: plate vs shell and tube', 'Coolers'),
    ('L1', 'Engine Room Concept', 'Bunkering: the basic steps', 'Bunker plan, soundings, SOPEP, communication'),
    ('L1', 'Engine Room Concept', 'Viscosity of heavy fuel: why we heat it', 'Viscosity at injection'),
    ('L2', 'Troubleshooting', 'High exhaust temperature on one unit', 'Injector, fuel pump, scavenge'),
    ('L1', 'Engine Room Concept', 'Refrigeration cycle: compressor, condenser, expansion, evaporator', 'Vapour compression'),
]:
    add(E, 'Engine room basics', lvl, ct, t, c, [SOLAS if 'watch' not in t.lower() else STCW], ('exam',))

# --- routine safety everyone does ---
for lvl, ct, t, c, src in [
    ('L1', 'Safety Lesson', 'General emergency alarm: seven short and one long', 'Alarm signal and muster', SOLAS),
    ('L1', 'Safety Lesson', 'Muster list: your duties in an emergency', 'Muster list, station bill', SOLAS),
    ('L1', 'Safety Lesson', 'Abandon ship drill: what happens step by step', 'Drill content SOLAS III/19', SOLAS),
    ('L1', 'Safety Lesson', 'Fire drill on board: what the crew does', 'Fire drill SOLAS III/19.3.4', SOLAS),
    ('L1', 'Equipment Explained', 'Fire triangle: heat, fuel, oxygen', 'Fire triangle and tetrahedron', SOLAS),
    ('L1', 'Equipment Explained', 'Classes of fire and the right extinguisher', 'A, B, C, D, E/electrical, F', SOLAS),
    ('L1', 'Equipment Explained', 'Portable extinguishers: water, foam, CO2, powder', 'Extinguisher types and colours', SOLAS),
    ('L1', 'Equipment Explained', 'Lifejacket: how to put it on and jump', 'Donning and jumping', SOLAS),
    ('L1', 'Equipment Explained', 'Immersion suit: two minutes to put it on', 'Immersion suit requirement', SOLAS),
    ('L1', 'Equipment Explained', 'Lifebuoy with light and smoke: when to throw it', 'MOB lifebuoy', SOLAS),
    ('L1', 'Emergency Scenario', 'Man overboard: the first four actions', 'Shout, throw, point, alarm', SOLAS),
    ('L1', 'Safety Lesson', 'PPE on deck: what and when', 'Helmet, boots, gloves, goggles, harness', MCA),
    ('L1', 'Safety Lesson', 'Permit to work: hot work, enclosed space, working aloft', 'Permit system', MCA),
    ('L1', 'Safety Lesson', 'Enclosed space entry: test the air first', 'O2 20.8%, LEL, toxic gases', MCA),
    ('L1', 'Safety Lesson', 'Working aloft and over the side: harness rules', 'Fall protection', MCA),
    ('L1', 'Safety Lesson', 'Lock-out tag-out: isolating before you work', 'Isolation', MCA),
    ('L1', 'Equipment Explained', 'SCBA: checks before you go in', 'Breathing apparatus pressure, alarm', SOLAS),
    ('L1', 'Equipment Explained', 'EEBD: escape set, not for fighting fire', 'Emergency escape breathing device', SOLAS),
    ('L1', 'Equipment Explained', 'SART and EPIRB: what each one does', 'Locating devices', SOLAS),
    ('L1', 'Equipment Explained', 'Pyrotechnics: rocket parachute flare, hand flare, smoke', 'Distress signals in lifeboats', SOLAS),
    ('L1', 'Regulation Explained', 'Garbage on board: what you may throw and where', 'MARPOL Annex V basics', MARPOL),
    ('L1', 'Regulation Explained', 'Oil spill on deck: SOPEP first actions', 'SOPEP', MARPOL),
    ('L1', 'Safety Lesson', 'Fire doors and fire dampers: why they stay closed', 'Structural fire protection', SOLAS),
    ('L1', 'Emergency Scenario', 'Fire in the galley: the right first actions', 'Fat fire, fire blanket, isolation', SOLAS),
]:
    add(S, 'Safety basics on board', lvl, ct, t, c, [src], ('critical', 'exam'))

def slug(s):
    return re.sub(r'-+', '-', re.sub(r'[^a-z0-9]+', '-', s.lower())).strip('-')[:70]

def words(s):
    return {w for w in re.findall(r'[a-z0-9]+', s.lower()) if len(w) > 3}

CORE_HINT = re.compile(r"\b(rule \d+|colreg|lights?|shapes?|sound signal|blast|buoy|cardinal|lateral|iala|watch|look-?out|anchor|mooring|draught|plimsoll|log book|purifier|boiler|pump|valve|generator|switchboard|compressor|cooling|lube|fuel oil system|steering|fire drill|abandon ship|muster|lifejacket|lifeboat|liferaft|extinguisher|man overboard|epirb|sart|enclosed space|permit|ppe|bilge|ows|separator)\b", re.I)
NICHE = re.compile(r"\b(amendment|mlc 20|2027|2028|bauxite|dri|fumigat|ev |electric vehicle|e-bike|conflict zone|s-129|ballast water treatment|bdn|imsbc|cic|detain)", re.I)

def main():
    b = json.loads(F.read_text('utf-8'))
    b['weights'] = {**b.get('weights', {}), 'core': 40, 'new': 6, 'psc': 10, 'accident': 10}
    b['coreRule'] = ('Owner 31 Dec 2026: the Shorts are mostly common, basic, regularly needed topics (COLREG lights/shapes/sound '
                     'signals/rules, IALA buoyage, watch duties, everyday deck and engine-room work, routine safety). Tag "core" '
                     'weighs most; at least 5 of every 6 Shorts are core; niche news and amendments at most 1 a day.')
    topics = b['topics']
    have = {t['id'] for t in topics}
    seen = [words(t['title']) for t in topics]
    today = datetime.date.today().isoformat()
    added = 0
    ep = {}
    for stream, series, level, ctype, title, concept, src, tags in T:
        tid = slug(title)
        w = words(title)
        if tid in have or any(len(w & s) >= max(3, int(0.75 * len(w))) for s in seen):
            continue
        ep[series] = ep.get(series, 0) + 1
        topics.append({'id': tid, 'title': title, 'stream': stream, 'pillar': 'Core basics', 'domain': series, 'category': series,
                       'subcategory': '', 'concept': concept, 'contentType': ctype, 'level': level, 'priority': 0,
                       'tags': ['core', *tags], 'series': series, 'episode': ep[series], 'startFrom': src,
                       'origin': 'Everyday knowledge every officer and rating uses at sea (owner core syllabus, 31 Dec 2026)',
                       'status': 'open', 'addedAt': today, 'addedBy': 'core-syllabus'})
        have.add(tid); seen.append(w); added += 1
    W = b['weights']
    for t in topics:
        if t.get('status') != 'open':
            continue
        tags = set(t.get('tags', []))
        if 'core' not in tags and CORE_HINT.search(t['title']) and t.get('level') in ('L1', 'L2') and not NICHE.search(t['title']):
            tags.add('core')
        t['tags'] = sorted(tags, key=lambda x: (x != 'core', x))
        score = 20 + sum(W.get(x, 0) for x in tags)
        if t.get('level') in ('L4', 'L5'):
            score -= 15
        if NICHE.search(t['title']):
            score -= 20
        t['priority'] = max(5, min(100, score))
    topics.sort(key=lambda t: (t.get('status') != 'open', -t.get('priority', 0)))
    F.write_text(json.dumps(b, indent=2, ensure_ascii=False) + '\n', 'utf-8')
    core = [t for t in topics if t['status'] == 'open' and 'core' in t['tags']]
    print(f'added {added} core topics; open core topics now {len(core)}')

if __name__ == '__main__':
    main()
