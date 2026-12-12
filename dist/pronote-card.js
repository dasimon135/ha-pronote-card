/*
 * Pronote card: grades, homework, timetable and school life of one child, from the
 * sensors of the Pronote integration (github.com/delphiki/hass-pronote).
 * Vanilla custom element, no external dependencies, no build step.
 *
 * Everything shown comes from PRONOTE: subjects, comments, homework text, teacher
 * names and information titles are untrusted text and go through esc() before
 * reaching innerHTML. Colours come from PRONOTE too and go through color().
 */
const PRONOTE_CARD_VERSION = "0.6.0";

const STRINGS = {
  en: {
    grades: "Grades", homework: "Homework", lessons: "Lessons", life: "School life",
    overall: "indicative average", toDo: "to do", forTomorrow: (n) => `${n} for tomorrow`,
    firstLesson: "first lesson", canceled: (n) => `${n} canceled`, none: "-",
    recent: "Recent", bySubject: "By subject", classAvg: "class", classMark: "The vertical mark is the class average.",
    rangeMark: "The vertical mark is the class average, the light band runs from its lowest to its highest average.",
    range: (hi, lo) => `highest ${hi} · lowest ${lo}`, period: "Period",
    coef: (c) => `coef ${c}`, bonus: "bonus", optional: "optional", newGrade: "new",
    newCount: (n) => `${n} new grade${n > 1 ? "s" : ""}`, date: "Date", coefLong: "Coefficient",
    classAvgLong: "Class average", highest: "Highest in class", lowest: "Lowest in class",
    week: "Week", lessonsCount: (n) => `${n} lesson${n > 1 ? "s" : ""}`,
    noGrades: "No grades for this period.", noHomework: "Nothing to hand in.", noLessons: "No lessons.",
    today: "Today", tomorrow: "Tomorrow", lunch: (a, b) => `Lunch break · ${a} to ${b}`,
    absences: "Absences", delays: "Delays", punishments: "Punishments", toJustify: "To justify", justified: "Justified",
    unjustified: (n) => `${n} to justify`, information: "Information", noAbsences: "No absences.", noInfo: "No information.",
    infos: (n) => `${n} unread`, attachment: "Attachment: open it in PRONOTE", done: "Done",
    read: (t) => `Read at ${t}`, unavailable: "PRONOTE cannot be reached right now.",
    notFound: "No Pronote sensor found. Pick one in the card settings.",
    missing: (id) => `${id} does not exist. Pick a Pronote sensor in the card settings.`,
    entity: "Any sensor of the child", title: "Title", tab: "Tab shown first",
    grades_label: "Grades shown before \"show more\" (0: all)",
    class_range: "Show the class's highest and lowest grades",
    hide_average: "Hide the indicative average and its trend",
    more: (n) => `Show ${n} more grade${n > 1 ? "s" : ""}`, less: "Show less",
    messages: "Messages", noMessages: "No messages.", closed: "closed", open: "Open PRONOTE",
    infosLong: (n) => `${n} unread information`,
    unreadMsgs: (n) => `${n} unread`, msgPill: (n) => `${n} message${n > 1 ? "s" : ""}`,
    msgPillLong: (n) => `${n} unread message${n > 1 ? "s" : ""}`,
    trend: "Trend", trendDelta: (d) => `${d} in 7 days`, trendSince: (day, a, b) => `Since ${day}: ${a} → ${b}`,
    trendRange: (lo, hi) => `lowest ${lo} · highest ${hi}`,
    noTrend: "The curve fills in day by day, once Home Assistant records the overall average (see the README).",
    otherTrend: (name) => `No curve for this period: the recorded history is that of periods of the same kind as ${name}.`,
    gradesCount: (n) => `${n} grade${n === 1 ? "" : "s"}`,
  },
  fr: {
    grades: "Notes", homework: "Devoirs", lessons: "Cours", life: "Vie sco.",
    overall: "moyenne indicative", toDo: "à faire", forTomorrow: (n) => `${n} pour demain`,
    firstLesson: "première heure", canceled: (n) => `${n} cours annulé${n > 1 ? "s" : ""}`, none: "-",
    recent: "Récentes", bySubject: "Par matière", classAvg: "classe", classMark: "Le trait vertical marque la moyenne de la classe.",
    rangeMark: "Le trait vertical marque la moyenne de la classe, la bande claire va de sa moyenne la plus basse à la plus haute.",
    range: (hi, lo) => `+ haute ${hi} · + basse ${lo}`, period: "Période",
    coef: (c) => `coef ${c}`, bonus: "bonus", optional: "facultative", newGrade: "nouvelle",
    newCount: (n) => `${n} nouvelle${n > 1 ? "s" : ""} note${n > 1 ? "s" : ""}`, date: "Date", coefLong: "Coefficient",
    classAvgLong: "Moyenne de la classe", highest: "Note la plus haute", lowest: "Note la plus basse",
    week: "Semaine", lessonsCount: (n) => `${n} cours`,
    noGrades: "Aucune note sur cette période.", noHomework: "Rien à rendre.", noLessons: "Pas de cours.",
    today: "Aujourd’hui", tomorrow: "Demain", lunch: (a, b) => `Pause déjeuner · ${a} à ${b}`,
    absences: "Absences", delays: "Retards", punishments: "Punitions", toJustify: "À justifier", justified: "Justifiée",
    unjustified: (n) => `${n} à justifier`, information: "Informations", noAbsences: "Aucune absence.", noInfo: "Aucune information.",
    infos: (n) => `${n} non lue${n > 1 ? "s" : ""}`, attachment: "Pièce jointe : à ouvrir dans PRONOTE", done: "Fait",
    read: (t) => `Lu à ${t}`, unavailable: "PRONOTE ne répond pas pour le moment.",
    notFound: "Aucun capteur Pronote trouvé. Choisissez-en un dans les réglages de la carte.",
    missing: (id) => `${id} n’existe pas. Choisissez un capteur Pronote dans les réglages de la carte.`,
    entity: "Un capteur de l’enfant", title: "Titre", tab: "Onglet affiché d’abord",
    grades_label: "Notes affichées avant « voir plus » (0 : toutes)",
    class_range: "Afficher la note la plus haute et la plus basse de la classe",
    hide_average: "Masquer la moyenne indicative et son évolution",
    more: (n) => `Voir ${n} note${n > 1 ? "s" : ""} de plus`, less: "Réduire",
    messages: "Messagerie", noMessages: "Aucune discussion.", closed: "fermée", open: "Ouvrir PRONOTE",
    infosLong: (n) => `${n} information${n > 1 ? "s" : ""} non lue${n > 1 ? "s" : ""}`,
    unreadMsgs: (n) => `${n} non lu${n > 1 ? "s" : ""}`, msgPill: (n) => `${n} message${n > 1 ? "s" : ""}`,
    msgPillLong: (n) => `${n} message${n > 1 ? "s" : ""} non lu${n > 1 ? "s" : ""}`,
    trend: "Évolution", trendDelta: (d) => `${d} en 7 jours`, trendSince: (day, a, b) => `Depuis le ${day} : ${a} → ${b}`,
    trendRange: (lo, hi) => `+ basse ${lo} · + haute ${hi}`,
    noTrend: "La courbe se remplit jour après jour, dès que Home Assistant enregistre la moyenne générale (voir le README).",
    otherTrend: (name) => `Pas de courbe pour cette période : l’historique enregistré est celui des périodes du même type que ${name}.`,
    gradesCount: (n) => `${n} note${n > 1 ? "s" : ""}`,
  },
};

const TABS = ["grades", "homework", "lessons", "life"];
// Fallback hues for a subject PRONOTE sends without a colour (the grades list has none).
const SUBJECT_COLORS = ["#3b6fd9", "#d9822b", "#2e9e6a", "#8e5ad6", "#c2477a", "#1f9bb5", "#b08a1e", "#6b7a8f"];

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const hashColor = (text) => {
  let h = 0;
  for (const ch of String(text)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return SUBJECT_COLORS[h % SUBJECT_COLORS.length];
};
// Only a plain hex colour reaches a style attribute.
const color = (value, subject) => (/^#[0-9a-f]{3,8}$/i.test(String(value || "")) ? value : hashColor(subject));
// "6,5" -> 6.5; anything else (absent, "Abs", "Disp") -> NaN.
const num = (value) => Number.parseFloat(String(value ?? "").replace(",", "."));
const fmt = (n) => (Number.isFinite(n) ? String(Math.round(n * 100) / 100).replace(".", ",") : "-");

// "ESPAGNOL LV2 > Expression écrite" -> ["Espagnol LV2", "Expression écrite"]
const splitSubject = (subject) => {
  const [main, ...rest] = String(subject || "").split(">").map((s) => s.trim());
  // PRONOTE writes subjects in capitals; sentence case reads better, LV1/LV2 stay as they are.
  const pretty = main === main.toUpperCase() ? main.toLowerCase().replace(/\blv(\d)\b/g, "LV$1") : main;
  // "TECHNOLOGIE > TECHNOLOGIE" says the same thing twice.
  const part = rest.join(" > ");
  return [pretty.charAt(0).toUpperCase() + pretty.slice(1), part.toLowerCase() === main.toLowerCase() ? "" : part];
};

// "2026-11-24" or "2026-11-24T09:00:00" as a local calendar day.
const parseDay = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};
const dayDiff = (day) => {
  const now = new Date();
  return Math.round((day - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
};
const hhmm = (iso) => {
  const m = /T(\d{2}):(\d{2})/.exec(String(iso || ""));
  return m ? `${Number(m[1])}:${m[2]}` : "";
};

// A lesson PRONOTE replaced shows twice at the same time: keep the one still on.
const dedupe = (lessons) =>
  lessons.filter((l) => !(l.canceled && lessons.some((o) => o !== l && !o.canceled && o.start_at === l.start_at)));

// What tells two grades apart: PRONOTE gives them no id.
const gradeKey = (g) => [g.date, g.subject, g.grade, g.out_of, g.comment].map((v) => String(v ?? "")).join("|");

// Grades seen in an earlier visit are kept in this browser, per grades sensor. A grade
// that was not there is new for the whole visit, in every card showing that child; the
// very first visit marks nothing, since everything would be new.
const FRESH = new Map();
const freshGrades = (entityId, grades) => {
  if (!entityId) return new Set();
  const name = `pronote-card:seen:${entityId}`;
  const keys = grades.map(gradeKey);
  let store = null, seen = null;
  try { store = globalThis.localStorage || null; seen = JSON.parse(store?.getItem(name) || "null"); } catch (e) { seen = null; }
  const known = Array.isArray(seen) ? new Set(seen) : null;
  if (!FRESH.has(entityId)) FRESH.set(entityId, new Set());
  const fresh = FRESH.get(entityId);
  if (known) for (const k of keys) if (!known.has(k)) fresh.add(k);
  try { store?.setItem(name, JSON.stringify(keys)); } catch (e) { /* private mode, quota: no badges */ }
  return fresh;
};

const ICONS = {
  bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>',
  open: '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
};
const icon = (name, size = 18, width = 1.8) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

const STYLE = `
:host { display: block; }
ha-card { padding: 16px; display: flex; flex-direction: column; gap: 16px; overflow: hidden;
  --pc-accent: var(--primary-color, #03a9f4);
  --pc-muted: var(--secondary-text-color, #727272);
  --pc-line: var(--divider-color, rgba(0,0,0,.12));
  --pc-surface: var(--secondary-background-color, rgba(127,127,127,.08));
  --pc-card: var(--ha-card-background, var(--card-background-color, #fff));
  /* Mixed toward the text colour so warning and success stay readable on light and dark themes. */
  --pc-warn: color-mix(in srgb, var(--warning-color, #ffa600) 62%, var(--primary-text-color, #212121));
  --pc-warn-soft: color-mix(in srgb, var(--warning-color, #ffa600) 16%, transparent);
  --pc-ok: color-mix(in srgb, var(--success-color, #43a047) 70%, var(--primary-text-color, #212121));
  --pc-ok-soft: color-mix(in srgb, var(--success-color, #43a047) 15%, transparent);
  --pc-accent-soft: color-mix(in srgb, var(--pc-accent) 14%, transparent); }
button { font: inherit; color: inherit; }
.muted { color: var(--pc-muted); }
.head { display: flex; align-items: center; gap: 12px; }
.avatar { width: 44px; height: 44px; border-radius: 12px; flex-shrink: 0; display: flex; align-items: center;
  justify-content: center; background: var(--pc-accent-soft); color: var(--pc-accent); font-size: 18px; font-weight: 700; }
.names { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; }
.title { font-size: 17px; font-weight: 600; line-height: 1.3; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sub { font-size: 13px; color: var(--pc-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pill { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; padding: 0 12px; border: 0; border-radius: 999px;
  background: var(--pc-accent-soft); color: var(--pc-accent); font-size: 13px; font-weight: 600; white-space: nowrap; cursor: pointer; }
.tiles { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.tiles.two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.tile { background: var(--pc-surface); border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column;
  gap: 2px; min-width: 0; border: 0; text-align: left; }
button.tile { cursor: pointer; }
.tile b { font-size: 20px; font-weight: 700; line-height: 1.25; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tile span { font-size: 12px; color: var(--pc-muted); }
.tile.warn { background: var(--pc-warn-soft); }
.tile.warn b, .tile.warn span { color: var(--pc-warn); }
.tabs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; padding: 4px; border-radius: 12px; background: var(--pc-surface); }
.tab { min-height: 40px; border: 0; border-radius: 9px; background: transparent; color: var(--pc-muted);
  font-size: 13px; font-weight: 600; cursor: pointer; padding: 0 4px; }
.tab[aria-selected="true"] { background: var(--pc-card); color: var(--primary-text-color); box-shadow: 0 1px 3px rgba(0,0,0,.14); }
.segs { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.seg { min-height: 32px; border: 1px solid var(--pc-line); border-radius: 999px; background: transparent; color: var(--pc-muted);
  font-size: 13px; font-weight: 600; cursor: pointer; padding: 0 14px; }
.seg[aria-pressed="true"] { border-color: var(--pc-accent); background: var(--pc-accent-soft); color: var(--pc-accent); }
.segs .aside { margin-left: auto; font-size: 12px; color: var(--pc-muted); }
select.period { min-height: 32px; flex-basis: 100%; min-width: 0; padding: 0 8px; border: 1px solid var(--pc-line); border-radius: 8px;
  background: var(--pc-card); color: var(--primary-text-color); font: inherit; font-size: 13px; cursor: pointer; }
.list { display: flex; flex-direction: column; gap: 8px; }
.row { display: flex; gap: 12px; align-items: stretch; padding: 10px 12px; border: 1px solid var(--pc-line); border-radius: 12px; }
.bar { width: 4px; border-radius: 4px; flex-shrink: 0; }
.txt { display: flex; flex-direction: column; gap: 3px; min-width: 0; flex: 1; }
.txt b { font-size: 14px; font-weight: 600; overflow-wrap: anywhere; }
.txt span { font-size: 13px; line-height: 1.45; color: var(--pc-muted); white-space: pre-line; overflow-wrap: anywhere; }
.score { display: flex; flex-direction: column; align-items: flex-end; gap: 3px; flex-shrink: 0; }
.score b { font-size: 16px; font-weight: 700; white-space: nowrap; }
.score b small { font-size: 13px; font-weight: 500; color: var(--pc-muted); }
.score span { font-size: 12px; color: var(--pc-muted); white-space: nowrap; }
.score span.up { color: var(--pc-ok); }
.subj { display: flex; flex-direction: column; gap: 6px; }
.subjtop { display: flex; align-items: baseline; gap: 8px; }
.subjtop span:first-child { font-size: 14px; font-weight: 600; flex: 1; min-width: 0; }
.subjtop b { font-size: 15px; }
.subjtop .cls { font-size: 12px; color: var(--pc-muted); width: 84px; text-align: right; }
.track { position: relative; height: 6px; border-radius: 6px; background: var(--pc-surface); }
.band { position: absolute; top: 0; bottom: 0; border-radius: 6px; background: var(--primary-text-color); opacity: .2; }
.fill { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 6px; }
.mark { position: absolute; top: -3px; width: 2px; height: 12px; background: var(--primary-text-color); opacity: .55; border-radius: 2px; }
.day { display: flex; flex-direction: column; gap: 8px; }
.dayhead { display: flex; align-items: baseline; gap: 8px; font-size: 13px; }
.dayhead b { font-weight: 600; }
.dayhead.soon b { color: var(--pc-accent); }
.dayhead span { color: var(--pc-muted); font-size: 12px; }
.check { width: 22px; height: 22px; border-radius: 50%; border: 2px solid var(--pc-line); flex-shrink: 0; box-sizing: border-box;
  display: flex; align-items: center; justify-content: center; color: transparent; }
.check.done { background: var(--pc-ok); border-color: var(--pc-ok); color: var(--pc-card); }
.strike { text-decoration: line-through; }
.time { display: flex; flex-direction: column; width: 44px; flex-shrink: 0; font-size: 13px; }
.time b { font-weight: 600; }
.time span { font-size: 12px; color: var(--pc-muted); }
.chip { display: inline-flex; align-items: center; padding: 3px 9px; border-radius: 999px; font-size: 12px; font-weight: 600;
  white-space: nowrap; align-self: center; flex-shrink: 0; background: var(--pc-warn-soft); color: var(--pc-warn); }
.chip.ok { background: var(--pc-ok-soft); color: var(--pc-ok); }
.chip.accent { background: var(--pc-accent-soft); color: var(--pc-accent); }
.break { display: flex; align-items: center; gap: 10px; font-size: 12px; color: var(--pc-muted); padding: 2px 0; }
.break::before, .break::after { content: ""; flex: 1; height: 1px; background: var(--pc-line); }
.section { font-size: 13px; font-weight: 600; margin: 6px 0 0; }
.dot { width: 8px; height: 8px; border-radius: 50%; background: var(--pc-accent); flex-shrink: 0; margin-top: 6px; box-sizing: border-box; }
.dot.read { background: transparent; border: 1px solid var(--pc-line); }
button.row { width: 100%; background: transparent; text-align: left; font: inherit; color: inherit; cursor: pointer; }
.row.grade { flex-wrap: wrap; }
.row.grade.new { border-color: color-mix(in srgb, var(--pc-accent) 55%, var(--pc-line)); }
.row.grade[aria-expanded="true"] { background: var(--pc-surface); }
.badge { display: inline-block; margin-left: 6px; padding: 1px 7px; border-radius: 999px; vertical-align: 1px;
  background: var(--pc-accent-soft); color: var(--pc-accent); font-size: 11px; font-weight: 700; }
.tab .count { display: inline-flex; align-items: center; justify-content: center; min-width: 18px; height: 18px; margin-left: 6px;
  padding: 0 5px; box-sizing: border-box; border-radius: 999px; background: var(--pc-accent); color: var(--text-primary-color, #fff);
  font-size: 11px; font-weight: 700; vertical-align: 1px; }
.facts { flex-basis: 100%; display: grid; grid-template-columns: 1fr auto; gap: 6px 12px; padding: 10px 0 2px 16px;
  margin-top: 4px; border-top: 1px solid var(--pc-line); font-size: 13px; }
.facts .full { grid-column: 1 / -1; color: var(--primary-text-color); white-space: pre-line; overflow-wrap: anywhere; }
.fact { display: contents; }
.fact span { color: var(--pc-muted); }
.fact b { font-weight: 600; text-align: right; }
.dayrow { align-items: center; }
.chev { display: flex; color: var(--pc-muted); flex-shrink: 0; }
.more { min-height: 44px; border: 1px dashed var(--pc-line); border-radius: 12px; background: transparent;
  color: var(--pc-accent); font-size: 14px; font-weight: 600; cursor: pointer; }
.note, .empty { margin: 0; font-size: 12px; color: var(--pc-muted); }
.empty { font-size: 14px; padding: 8px 0; }
.alert { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 12px; font-size: 13px;
  background: var(--pc-warn-soft); color: var(--pc-warn); }
.head .pill + .pill { margin-left: -4px; }
.tile b small { font-size: 12px; font-weight: 600; margin-left: 4px; color: var(--pc-muted); }
.tile b small.up { color: var(--pc-ok); }
.row.closed { opacity: .6; }
.chart { display: flex; flex-direction: column; gap: 8px; }
.chart svg { width: 100%; height: auto; display: block; overflow: visible; }
.chart .grid { stroke: var(--pc-line); stroke-width: 1; }
.chart .axis { fill: var(--pc-muted); font-size: 10px; }
.chart .line { fill: none; stroke: var(--pc-accent); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
.chart .area { fill: var(--pc-accent-soft); stroke: none; }
.chart circle { fill: var(--pc-card); stroke: var(--pc-accent); stroke-width: 2; }
.chart .sum { font-size: 14px; font-weight: 600; }
.foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 4px;
  border-top: 1px solid var(--pc-line); font-size: 12px; color: var(--pc-muted); }
.foot a { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; margin-left: auto; font-size: 14px;
  font-weight: 600; color: var(--pc-accent); text-decoration: none; white-space: nowrap; }
`;

class PronoteCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._tab = "grades";
    this._gradesView = "recent";
    this._day = "today";
    this._sig = null;
  }

  static getStubConfig(hass) {
    const found = Object.values(hass?.entities || {}).find((e) => e.platform === "pronote" && e.translation_key === "grades");
    return found ? { entity: found.entity_id } : {};
  }

  static getConfigForm() {
    return {
      schema: [
        { name: "entity", selector: { entity: { filter: { integration: "pronote", domain: "sensor" } } } },
        { name: "title", selector: { text: {} } },
        { name: "tab", selector: { select: { mode: "dropdown", options: TABS } } },
        { name: "grades", selector: { number: { min: 0, max: 20, mode: "box" } } },
        { name: "class_range", selector: { boolean: {} } },
        { name: "hide_average", selector: { boolean: {} } },
      ],
      computeLabel: (schema) => {
        const lang = (document.querySelector("home-assistant")?.hass?.language || "en").split("-")[0];
        const t = STRINGS[lang] || STRINGS.en;
        return schema.name === "grades" ? t.grades_label : t[schema.name];
      },
    };
  }

  setConfig(config) {
    this._config = { ...(config || {}) };
    this._tab = TABS.includes(this._config.tab) ? this._config.tab : "grades";
    this._sig = null;
    if (this._hass) this._render();
  }

  set hass(hass) {
    this._hass = hass;
    const sig = this._signature();
    if (sig !== this._sig) {
      this._sig = sig;
      this._render();
    }
  }

  getCardSize() {
    return 8;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }

  get _t() {
    const lang = (this._hass?.language || "en").split("-")[0];
    return STRINGS[lang] || STRINGS.en;
  }

  // The child's sensors are the Pronote entities of the configured sensor's device, found
  // by translation key: entity ids change (a `_2` suffix, a rename), keys do not. Sensors
  // of past periods carry `*_period` keys and a `period_key` attribute: they are grouped
  // by period, for the period picker of the grades tab.
  _resolve() {
    const hass = this._hass;
    const all = Object.values(hass.entities || {}).filter((e) => e.platform === "pronote");
    const wanted = this._config.entity;
    // An entity id that does not exist says so: falling back would show any child's sensors.
    if (wanted && !all.some((e) => e.entity_id === wanted)) return { ids: {}, periods: [], missing: wanted };
    const id = wanted || all.find((e) => e.translation_key === "grades")?.entity_id;
    const deviceId = hass.entities?.[id]?.device_id;
    const mine = all.filter((e) => !deviceId || e.device_id === deviceId);
    const ids = {}, past = new Map();
    for (const e of mine) {
      const key = e.translation_key;
      if (!key) continue;
      const pk = key.endsWith("_period") ? hass.states[e.entity_id]?.attributes?.period_key : null;
      if (pk) {
        if (!past.has(pk)) past.set(pk, {});
        past.get(pk)[key.slice(0, -7)] ??= e.entity_id;
      } else if (!(key in ids)) ids[key] = e.entity_id;
    }
    // Period names and order come from the periods sensor; its ids are the same slugs.
    const known = hass.states[ids.periods]?.attributes?.periods;
    const order = Array.isArray(known) ? known : [];
    const periods = [...past].map(([key, pids]) => {
      const i = order.findIndex((p) => p?.id === key);
      const name = i >= 0 ? order[i].name : key.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
      return { key, name, ids: pids, rank: i >= 0 ? i : order.length };
    }).sort((a, b) => a.rank - b.rank);
    return { ids, periods, device: hass.devices?.[deviceId] };
  }

  _signature() {
    if (!this._hass || !this._config) return null;
    const r = this._resolve();
    const all = [...Object.values(r.ids), ...r.periods.flatMap((p) => Object.values(p.ids))];
    return JSON.stringify([this._hass.language, r.missing, all.map((id) => this._hass.states[id]?.last_updated)]);
  }

  _state(key) {
    return this._hass.states[this._r.ids[key]];
  }

  _attr(key, name) {
    const v = this._state(key)?.attributes?.[name];
    return Array.isArray(v) ? v : [];
  }

  // The past period picked in the grades tab, or null for the current one.
  get _past() {
    return this._choices.find((p) => p.key === this._period) || null;
  }

  // The past periods worth offering: a school declares periods it never grades in. One
  // whose sensors do not answer is not known to be empty.
  get _choices() {
    return this._r.periods.filter((p) => ["grades", "averages"].some((key) => {
      const s = this._hass.states[p.ids[key]];
      return s && (s.state === "unavailable" || s.state === "unknown" || s.attributes?.[key]?.length > 0);
    }));
  }

  // Periods of different kinds overlap and their names do not say how: the list gives each
  // one's dates, from the periods sensor, and its number of grades.
  _periodLabel(key, name, ids) {
    const p = this._attr("periods", "periods").find((x) => x?.id === key);
    const start = parseDay(p?.start), end = parseDay(p?.end);
    const dateFmt = new Intl.DateTimeFormat(this._hass.language, { day: "numeric", month: "short" });
    const count = Number.parseInt(this._hass.states[ids.grades]?.state, 10);
    return [name, start && end ? `${dateFmt.format(start)} – ${dateFmt.format(end)}` : "",
      Number.isInteger(count) ? this._t.gradesCount(count) : ""].filter(Boolean).join(" · ");
  }

  // Grades, averages and overall average of the picked period.
  _periodState(key) {
    const past = this._past;
    return past ? this._hass.states[past.ids[key]] : this._state(key);
  }

  _periodAttr(key, name) {
    const v = this._periodState(key)?.attributes?.[name];
    return Array.isArray(v) ? v : [];
  }

  _render() {
    if (!this._hass || !this._config) return;
    const t = this._t;
    this._r = this._resolve();
    if (this._r.missing) {
      this._paint(`<div class="alert">${icon("alert")}<span>${esc(t.missing(this._r.missing))}</span></div>`);
      return;
    }
    const any = this._state("grades") || this._state("homework") || this._state("lessons_today");
    if (!any) {
      this._paint(`<div class="alert">${icon("alert")}<span>${esc(t.notFound)}</span></div>`);
      return;
    }
    const down = any.state === "unavailable" || any.state === "unknown";

    const cls = this._state("class")?.attributes || {};
    const name = this._config.title || any.attributes.nickname || any.attributes.full_name || this._r.device?.name || "Pronote";
    const sub = [cls.class_name, String(cls.establishment || "").trim()].filter(Boolean).join(" · ");
    const unread = Number(this._state("information_and_surveys")?.attributes?.unread_count) || 0;
    const unreadMsgs = Number(this._state("discussions")?.attributes?.unread_count) || 0;
    // Two pills next to the name leave no room for the school: then only the icon and the count.
    const both = unread && unreadMsgs;
    const pill = (name, n, text, long) => (n ? `<button class="pill" data-tab="life" aria-label="${esc(long)}">${icon(name, 16)}${esc(both ? String(n) : text)}</button>` : "");
    const head = `
      <div class="head">
        <div class="avatar" aria-hidden="true">${esc(String(name).charAt(0).toUpperCase())}</div>
        <div class="names"><span class="title">${esc(name)}</span>${sub ? `<span class="sub">${esc(sub)}</span>` : ""}</div>
        ${pill("bell", unread, t.infos(unread), t.infosLong(unread))}${pill("mail", unreadMsgs, t.msgPill(unreadMsgs), t.msgPillLong(unreadMsgs))}
      </div>`;
    if (!down) this._loadTrend();

    this._fresh = down ? new Set() : freshGrades(this._r.ids.grades, this._attr("grades", "grades"));
    const body = down
      ? `<div class="alert">${icon("alert")}<span>${esc(t.unavailable)}</span></div>`
      : { grades: () => this._grades(), homework: () => this._homework(), lessons: () => this._lessons(), life: () => this._life() }[this._tab]();

    const period = this._state("current_period")?.state;
    const updated = any.attributes.updated_at ? new Date(any.attributes.updated_at) : null;
    const time = updated && !Number.isNaN(updated.getTime())
      ? new Intl.DateTimeFormat(this._hass.language, { hour: "numeric", minute: "2-digit" }).format(updated) : "";
    const foot = [time ? t.read(time) : "", period && period !== "unknown" && period !== "unavailable" ? period : ""].filter(Boolean).join(" · ");

    const tabs = `<div class="tabs" role="tablist">${TABS.map((id) =>
      `<button class="tab" role="tab" data-tab="${id}" aria-selected="${this._tab === id}">${esc(t[id])}${id === "grades" && this._fresh.size
        ? `<span class="count" aria-label="${esc(t.newCount(this._fresh.size))}">${this._fresh.size}</span>` : ""}</button>`).join("")}</div>`;

    const url = this._pronoteUrl();
    const link = url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(t.open)}${icon("open", 16)}</a>` : "";
    this._paint(`${head}${down ? "" : this._tiles()}${tabs}${body}${foot || link ? `<div class="foot">${foot ? `<span>${esc(foot)}</span>` : ""}${link}</div>` : ""}`);
  }

  // The school's PRONOTE, from the server status sensor (hass-pronote 2.4+): its base
  // address, and the parent or student page the account logs in through. A school behind
  // an ENT redirects that page to the ENT's login.
  _pronoteUrl() {
    const base = this._state("server_status")?.attributes?.probed_url;
    if (typeof base !== "string" || !/^https?:\/\/[^/]+/i.test(base)) return "";
    const parent = this._state("grades")?.attributes?.via_parent_account;
    const root = base.endsWith("/") ? base : `${base}/`;
    return parent === true ? `${root}parent.html` : parent === false ? `${root}eleve.html` : root;
  }

  _tiles() {
    const t = this._t;
    const avg = num(this._periodState("overall_average")?.state);
    const past = this._past;
    const hw = this._attr("homework", "homework").filter((h) => !h.done);
    const dueTomorrow = hw.filter((h) => { const d = parseDay(h.date); return d && dayDiff(d) === 1; }).length;
    const next = dedupe(this._attr("lessons_next_day", "lessons"));
    const first = next.find((l) => !l.canceled) || next[0];
    // Not canceled_lessons_counter: it also counts the canceled twin of a replaced lesson.
    const canceled = next.filter((l) => l.canceled).length;
    const day = parseDay(first?.start_at);
    const when = day ? this._relDay(day).toLowerCase() : "";
    // How the current overall average moved in a week; a past period no longer moves.
    const delta = past || !(avg >= 0) ? NaN : this._weekDelta(avg);
    const sign = delta > 0 ? "+" : delta < 0 ? "−" : "±";
    const trend = Number.isFinite(delta)
      ? ` <small class="${delta >= 0 ? "up" : ""}" aria-label="${esc(t.trendDelta(`${sign}${fmt(Math.abs(delta))}`))}">${sign}${esc(fmt(Math.abs(delta)))}</small>` : "";
    const average = this._config.hide_average === true ? "" : `
      <button class="tile" data-tab="grades" data-view="trend"><b>${avg >= 0 ? esc(fmt(avg)) : t.none}${trend}</b><span>${esc(past ? `${t.overall} · ${past.name}` : t.overall)}</span></button>`;
    return `<div class="tiles${average ? "" : " two"}">${average}
      <button class="tile" data-tab="homework"><b>${hw.length}</b><span>${esc(dueTomorrow ? `${t.toDo}, ${t.forTomorrow(dueTomorrow)}` : t.toDo)}</span></button>
      <button class="tile${canceled ? " warn" : ""}" data-tab="lessons" data-day="next"><b>${first ? esc(hhmm(first.start_at)) : t.none}</b><span>${esc([when, canceled ? t.canceled(canceled) : t.firstLesson].filter(Boolean).join(" · "))}</span></button>
    </div>`;
  }

  // The overall average sensor, unless the card is set to hide the average. PRONOTE does not
  // always give one: the integration's library then averages the subjects, unweighted, and
  // nothing tells the two apart. Hence "indicative", and the option.
  get _averageId() {
    return this._config.hide_average === true ? undefined : this._r.ids.overall_average;
  }

  // The sensor whose history is the shown period's average, or null. The overall average
  // follows the current period, so its history over the dates of a period of the same kind is
  // that period's average, a past one included. A period of another kind has its own sensor,
  // which only moves while the period runs.
  _trendSource() {
    const main = this._averageId, past = this._past;
    if (!main) return null;
    if (!this._otherKind()) return { id: main, live: !past };
    const own = past.ids.overall_average;
    const end = parseDay(this._attr("periods", "periods").find((x) => x?.id === past.key)?.end);
    return own && end && dayDiff(end) >= 0 ? { id: own, live: true } : null;
  }

  // The window comes from the periods sensor; without it, the last four months.
  _trendWindow() {
    const source = this._trendSource();
    if (!source) return null;
    const { id, live } = source;
    const key = this._past?.key || this._state("overall_average")?.attributes?.period_key;
    const p = this._attr("periods", "periods").find((x) => x?.id === key);
    const start = parseDay(p?.start) || new Date(Date.now() - 120 * 86400000);
    const end = parseDay(p?.end);
    return { id, start, end: end ? new Date(end.getTime() + 86400000) : null, live, sig: `${id}|${+start}|${end ? +end : ""}` };
  }

  // The overall average sensor has only followed periods of the current one's kind (the
  // trimesters, say): its history over another kind's dates is not that period's average.
  // Returns the current period's name when the picked one is of another kind, else "".
  _otherKind() {
    const past = this._past;
    const current = this._state("overall_average")?.attributes?.period_key
      || this._state("grades")?.attributes?.period_key;
    const kind = (key) => String(key).replace(/_\d+$/, "");
    if (!past || !current || kind(past.key) === kind(current)) return "";
    return this._attr("periods", "periods").find((p) => p?.id === current)?.name
      || this._state("current_period")?.state || current;
  }

  // Daily means from the recorder's long-term statistics: they outlive the history purge.
  // Fetched again when the window changes, or after an hour.
  _loadTrend() {
    const w = this._trendWindow();
    if (!w || typeof this._hass.callWS !== "function") return;
    if (this._trendSig === w.sig && Date.now() - this._trendAt < 3600000) return;
    this._trendSig = w.sig;
    this._trendAt = Date.now();
    const msg = { type: "recorder/statistics_during_period", start_time: w.start.toISOString(), statistic_ids: [w.id], period: "day", types: ["mean"] };
    if (w.end) msg.end_time = w.end.toISOString();
    const done = (rows) => {
      // HA sends `start` in milliseconds; older versions sent an ISO string.
      const points = (Array.isArray(rows) ? rows : [])
        .map((r) => ({ t: typeof r.start === "number" ? r.start : Date.parse(r.start), v: Number(r.mean) }))
        .filter((p) => Number.isFinite(p.t) && Number.isFinite(p.v) && p.v >= 0);
      this._trend = { sig: w.sig, points };
      if (this._trendSig === w.sig) this._render();
    };
    Promise.resolve(this._hass.callWS(msg)).then((res) => done(res?.[w.id]), () => done([]));
  }

  // The fetched points of the shown window, today's being the live value.
  _trendPoints() {
    const w = this._trendWindow();
    if (!w || this._trend?.sig !== w.sig) return [];
    const points = this._trend.points.slice().sort((a, b) => a.t - b.t);
    const live = num(this._hass.states[w.id]?.state);
    if (w.live && live >= 0) {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      while (points.length && points[points.length - 1].t >= today) points.pop();
      points.push({ t: today, v: live });
    }
    return points;
  }

  _weekDelta(avg) {
    const points = this._trendPoints();
    const now = new Date();
    const weekAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7).getTime();
    const then = points.filter((p) => p.t <= weekAgo).pop();
    return then ? avg - then.v : NaN;
  }

  _trendView(segs) {
    const t = this._t;
    const other = this._otherKind();
    if (other && !this._trendSource()) return `${segs}<p class="empty">${esc(t.otherTrend(other))}</p>`;
    const points = this._trendPoints();
    if (points.length < 2) return `${segs}<p class="empty">${esc(t.noTrend)}</p>`;
    const values = points.map((p) => p.v);
    const min = Math.min(...values), max = Math.max(...values);
    // Whole grades on the axis, at least one apart, so a flat week stays flat.
    let lo = Math.floor(min), hi = Math.ceil(max);
    if (hi - lo < 1) hi = lo + 1;
    const W = 300, H = 120, L = 24, R = 6, T = 8, B = 18;
    const t0 = points[0].t, t1 = points[points.length - 1].t;
    const x = (tm) => L + ((tm - t0) / (t1 - t0)) * (W - L - R);
    const y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
    const xy = points.map((p) => `${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`);
    const dateFmt = new Intl.DateTimeFormat(this._hass.language, { day: "numeric", month: "short" });
    const first = dateFmt.format(new Date(t0)), last = dateFmt.format(new Date(t1));
    const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t.trendSince(first, fmt(points[0].v), fmt(values[values.length - 1])))}">
      <line class="grid" x1="${L}" x2="${W - R}" y1="${y(hi)}" y2="${y(hi)}"/><line class="grid" x1="${L}" x2="${W - R}" y1="${y(lo)}" y2="${y(lo)}"/>
      <text class="axis" x="${L - 4}" y="${y(hi) + 3}" text-anchor="end">${hi}</text><text class="axis" x="${L - 4}" y="${y(lo) + 3}" text-anchor="end">${lo}</text>
      <text class="axis" x="${L}" y="${H - 4}">${esc(first)}</text><text class="axis" x="${W - R}" y="${H - 4}" text-anchor="end">${esc(last)}</text>
      <polygon class="area" points="${x(t0).toFixed(1)},${y(lo).toFixed(1)} ${xy.join(" ")} ${x(t1).toFixed(1)},${y(lo).toFixed(1)}"/>
      <polyline class="line" points="${xy.join(" ")}"/>
      <circle cx="${x(t1).toFixed(1)}" cy="${y(values[values.length - 1]).toFixed(1)}" r="3.5"/></svg>`;
    return `${segs}<div class="chart"><span class="sum">${esc(t.trendSince(first, fmt(points[0].v), fmt(values[values.length - 1])))}</span>
      ${svg}<p class="note">${esc(t.trendRange(fmt(min), fmt(max)))}</p></div>`;
  }

  _relDay(day) {
    const diff = dayDiff(day);
    if (diff === 0) return this._t.today;
    if (diff === 1) return this._t.tomorrow;
    const name = new Intl.DateTimeFormat(this._hass.language, { weekday: "long" }).format(day);
    return name.charAt(0).toUpperCase() + name.slice(1);
  }

  _grades() {
    const t = this._t;
    // The grades list has no colours; the averages list has one per subject.
    // The current period's colours: a past period's subjects are mostly the same.
    const colors = new Map([...this._attr("averages", "averages"), ...this._periodAttr("averages", "averages")]
      .map((a) => [a.subject, a.background_color]));
    const range = this._config.class_range === true;
    const pct = (n, outOf) => Math.max(0, Math.min(100, (n / outOf) * 100));
    const current = this._state("current_period")?.state;
    const currentName = current && current !== "unknown" && current !== "unavailable" ? current : "";
    const periods = this._choices;
    const currentKey = this._state("grades")?.attributes?.period_key
      || this._state("overall_average")?.attributes?.period_key;
    const picker = periods.length
      ? `<select class="aside period" aria-label="${esc(t.period)}">
          <option value=""${this._past ? "" : " selected"}>${esc(currentName ? this._periodLabel(currentKey, currentName, this._r.ids) : t.period)}</option>
          ${periods.map((p) => `<option value="${esc(p.key)}"${this._past === p ? " selected" : ""}>${esc(this._periodLabel(p.key, p.name, p.ids))}</option>`).join("")}</select>`
      : currentName ? `<span class="aside">${esc(currentName)}</span>` : "";
    const segs = `<div class="segs">
      <button class="seg" data-view="recent" aria-pressed="${this._gradesView === "recent"}">${esc(t.recent)}</button>
      <button class="seg" data-view="subjects" aria-pressed="${this._gradesView === "subjects"}">${esc(t.bySubject)}</button>
      ${this._averageId ? `<button class="seg" data-view="trend" aria-pressed="${this._gradesView === "trend"}">${esc(t.trend)}</button>` : ""}
      ${picker}</div>`;
    const dateFmt = new Intl.DateTimeFormat(this._hass.language, { day: "numeric", month: "short" });

    if (this._gradesView === "trend" && this._averageId) return this._trendView(segs);

    if (this._gradesView === "subjects") {
      const avgs = this._periodAttr("averages", "averages");
      if (!avgs.length) return `${segs}<p class="empty">${esc(t.noGrades)}</p>`;
      const rows = avgs.map((a) => {
        const mine = num(a.average), klass = num(a.class), outOf = num(a.out_of) || 20;
        const lo = num(a.min), hi = num(a.max);
        const [main, part] = splitSubject(a.subject);
        const width = Number.isFinite(mine) ? pct(mine, outOf) : 0;
        const band = range && Number.isFinite(lo) && Number.isFinite(hi) && hi >= lo
          ? `<span class="band" style="left:${pct(lo, outOf)}%;width:${pct(hi, outOf) - pct(lo, outOf)}%"></span>` : "";
        const mark = Number.isFinite(klass) ? `<span class="mark" style="left:calc(${pct(klass, outOf)}% - 1px)"></span>` : "";
        return `<div class="subj"><div class="subjtop"><span>${esc(part ? `${main} · ${part}` : main)}</span><b>${esc(fmt(mine))}</b>
          <span class="cls">${esc(t.classAvg)} ${esc(fmt(klass))}</span></div>
          <div class="track"><span class="fill" style="width:${width}%;background:${color(a.background_color, main)}"></span>${band}${mark}</div></div>`;
      }).join("");
      return `${segs}<div class="list" style="gap:12px">${rows}<p class="note">${esc(range ? t.rangeMark : t.classMark)}</p></div>`;
    }

    const grades = this._periodAttr("grades", "grades");
    if (!grades.length) return `${segs}<p class="empty">${esc(t.noGrades)}</p>`;
    // Eleven grades is a very tall card: the latest few, then a button.
    const limit = Number.isInteger(this._config.grades) && this._config.grades >= 0 ? this._config.grades : 5;
    const hidden = limit && !this._allGrades ? Math.max(0, grades.length - limit) : 0;
    const longFmt = new Intl.DateTimeFormat(this._hass.language, { weekday: "long", day: "numeric", month: "long" });
    const rows = grades.slice(0, hidden ? limit : grades.length).map((g) => {
      const [main, part] = splitSubject(g.subject);
      const day = parseDay(g.date);
      // A coefficient of 1 is the norm and says nothing; 0,5 or 2 changes what the grade weighs.
      const coef = num(g.coefficient);
      const coefTxt = Number.isFinite(coef) && coef !== 1 ? t.coef(fmt(coef)) : "";
      const flags = [g.is_bonus === true ? t.bonus : "", g.is_optionnal === true ? t.optional : ""];
      const detail = [part, coefTxt, ...flags, g.comment, day ? dateFmt.format(day) : ""].filter(Boolean).join(" · ");
      const mine = num(g.grade), klass = num(g.class_average), hi = num(g.max), lo = num(g.min);
      const up = Number.isFinite(mine) && Number.isFinite(klass) && mine >= klass;
      // PRONOTE sends "None" when a grade has no class figures: num() makes that NaN.
      const spread = range && Number.isFinite(hi) && Number.isFinite(lo) ? `<span>${esc(t.range(g.max, g.min))}</span>` : "";
      const key = gradeKey(g);
      const open = this._open === key;
      const isNew = this._fresh.has(key);
      // Opened, the grade lists everything PRONOTE sent about it, whatever the options.
      const facts = open ? [
        day ? [t.date, longFmt.format(day)] : null,
        Number.isFinite(coef) ? [t.coefLong, fmt(coef)] : null,
        Number.isFinite(klass) ? [t.classAvgLong, g.class_average] : null,
        Number.isFinite(hi) ? [t.highest, g.max] : null,
        Number.isFinite(lo) ? [t.lowest, g.min] : null,
      ].filter(Boolean) : [];
      const more = open ? `<span class="facts">${g.comment ? `<span class="full">${esc(g.comment)}</span>` : ""}${facts.map(([k, v]) =>
        `<span class="fact"><span>${esc(k)}</span><b>${esc(v)}</b></span>`).join("")}</span>` : "";
      return `<button class="row grade${isNew ? " new" : ""}" data-grade="${esc(key)}" aria-expanded="${open}"><span class="bar" style="background:${color(colors.get(g.subject), main)}"></span>
        <span class="txt"><b>${esc(main)}${isNew ? ` <span class="badge">${esc(t.newGrade)}</span>` : ""}</b>${detail ? `<span>${esc(detail)}</span>` : ""}</span>
        <span class="score"><b>${esc(g.grade)}<small>/${esc(g.out_of)}</small></b>${Number.isFinite(klass) ? `<span class="${up ? "up" : ""}">${esc(t.classAvg)} ${esc(g.class_average)}</span>` : ""}${spread}</span>${more}</button>`;
    }).join("");
    const more = hidden ? `<button class="more" data-more>${esc(t.more(hidden))}</button>`
      : limit && this._allGrades && grades.length > limit ? `<button class="more" data-more>${esc(t.less)}</button>` : "";
    return `${segs}<div class="list">${rows}${more}</div>`;
  }

  _homework() {
    const t = this._t;
    const items = this._attr("homework", "homework");
    if (!items.length) return `<p class="empty">${esc(t.noHomework)}</p>`;
    const days = new Map();
    for (const item of items) {
      const key = String(item.date || "");
      if (!days.has(key)) days.set(key, []);
      days.get(key).push(item);
    }
    const dateFmt = new Intl.DateTimeFormat(this._hass.language, { day: "numeric", month: "short" });
    const out = [];
    for (const [key, list] of days) {
      const day = parseDay(key);
      const soon = day && dayDiff(day) <= 1;
      out.push(`<div class="day"><div class="dayhead${soon ? " soon" : ""}"><b>${esc(day ? this._relDay(day) : key)}</b>${day ? `<span>${esc(dateFmt.format(day))}</span>` : ""}</div>`);
      for (const h of list) {
        const [main] = splitSubject(h.subject);
        out.push(`<div class="row" style="align-items:flex-start">
          <span class="check${h.done ? " done" : ""}" role="img" aria-label="${esc(h.done ? t.done : t.toDo)}">${icon("check", 14, 3)}</span>
          <span class="bar" style="background:${color(h.background_color, main)};align-self:stretch"></span>
          <div class="txt"><b>${esc(main)}</b><span class="${h.done ? "strike" : ""}">${esc(h.description || h.short_description)}</span>
          ${Array.isArray(h.files) && h.files.length ? `<span>${esc(t.attachment)}</span>` : ""}</div></div>`);
      }
      out.push("</div>");
    }
    return `<div class="list" style="gap:14px">${out.join("")}</div>`;
  }

  _lessons() {
    const t = this._t;
    // The period's timetable covers the coming days (two weeks here): the week view and the
    // detail of any of its days come from it, today and the next day from their own sensors.
    const period = this._attr("lessons_period", "lessons");
    const picked = /^\d{4}-\d{2}-\d{2}$/.test(this._day) ? parseDay(this._day) : null;
    const nextDay = parseDay(this._attr("lessons_next_day", "lessons")[0]?.start_at);
    const nextLabel = nextDay ? this._relDay(nextDay) : t.tomorrow;
    const dateFmt = new Intl.DateTimeFormat(this._hass.language, { day: "numeric", month: "short" });
    // A day opened from the week keeps the week button lit: that is where it came from.
    const seg = (day, label) => `<button class="seg" data-day="${day}" aria-pressed="${this._day === day || (day === "week" && !!picked)}">${esc(label)}</button>`;
    const segsFor = (aside) => `<div class="segs">${seg("today", t.today)}${seg("next", nextLabel)}${period.length ? seg("week", t.week) : ""}
      ${aside ? `<span class="aside">${esc(aside)}</span>` : ""}</div>`;

    if (this._day === "week" && period.length) {
      const days = new Map();
      for (const l of period) {
        const day = parseDay(l.start_at);
        if (!day || dayDiff(day) < 0 || dayDiff(day) > 6) continue;
        const iso = String(l.start_at).slice(0, 10);
        if (!days.has(iso)) days.set(iso, { day, list: [] });
        days.get(iso).list.push(l);
      }
      if (!days.size) return `${segsFor("")}<p class="empty">${esc(t.noLessons)}</p>`;
      const rows = [...days].sort(([a], [b]) => (a < b ? -1 : 1)).map(([iso, { day, list }]) => {
        const shown = dedupe(list).sort((a, b) => (String(a.start_at) < String(b.start_at) ? -1 : 1));
        const off = shown.filter((l) => l.canceled).length;
        const on = shown.filter((l) => !l.canceled);
        const span = on.length ? `${hhmm(on[0].start_at)} – ${hhmm(on[on.length - 1].end_at)}` : "";
        const detail = [dateFmt.format(day), span, t.lessonsCount(on.length)].filter(Boolean).join(" · ");
        return `<button class="row dayrow" data-day="${iso}"><span class="txt"><b>${esc(this._relDay(day))}</b><span>${esc(detail)}</span></span>
          ${off ? `<span class="chip">${esc(t.canceled(off))}</span>` : ""}<span class="chev">${icon("chevron", 16, 2)}</span></button>`;
      }).join("");
      return `${segsFor("")}<div class="list">${rows}</div>`;
    }

    let lessons, a = {}, aside = "";
    if (picked && period.length) {
      lessons = period.filter((l) => String(l.start_at).slice(0, 10) === this._day)
        .sort((x, y) => (String(x.start_at) < String(y.start_at) ? -1 : 1));
      aside = `${this._relDay(picked)} · ${dateFmt.format(picked)}`;
    } else {
      const key = this._day === "today" ? "lessons_today" : "lessons_next_day";
      lessons = this._attr(key, "lessons");
      a = this._state(key)?.attributes || {};
      aside = a.day_start_at && a.day_end_at ? `${hhmm(a.day_start_at)} – ${hhmm(a.day_end_at)}` : "";
    }
    const segs = segsFor(aside);
    if (!lessons.length) return `${segs}<p class="empty">${esc(t.noLessons)}</p>`;
    const shown = dedupe(lessons);
    const lunchStart = a.lunch_break_start_at, lunchEnd = a.lunch_break_end_at;
    const out = [];
    let lunchDone = !lunchStart || !lunchEnd;
    for (const l of shown) {
      if (!lunchDone && String(l.start_at) >= String(lunchEnd)) {
        out.push(`<div class="break">${esc(t.lunch(hhmm(lunchStart), hhmm(lunchEnd)))}</div>`);
        lunchDone = true;
      }
      const [main] = splitSubject(l.lesson);
      const where = [l.classroom, l.group_name, l.teacher_name].filter(Boolean).join(" · ");
      out.push(`<div class="row"><div class="time"><b>${esc(hhmm(l.start_at))}</b><span>${esc(hhmm(l.end_at))}</span></div>
        <span class="bar" style="background:${color(l.background_color, main)}"></span>
        <div class="txt"><b class="${l.canceled ? "strike" : ""}">${esc(main)}</b>${where ? `<span>${esc(where)}</span>` : ""}</div>
        ${l.canceled || l.status ? `<span class="chip">${esc(l.status || t.canceled(1))}</span>` : ""}</div>`);
    }
    return `${segs}<div class="list">${out.join("")}</div>`;
  }

  _life() {
    const t = this._t;
    const absences = this._attr("absences", "absences");
    const toJustify = absences.filter((a) => !a.justified).length;
    const count = (key) => { const n = Number(this._state(key)?.state); return Number.isFinite(n) ? n : 0; };
    const tiles = `<div class="tiles">
      <div class="tile${toJustify ? " warn" : ""}"><b>${count("absences")}</b><span>${esc(toJustify ? `${t.absences.toLowerCase()}, ${t.unjustified(toJustify)}` : t.absences.toLowerCase())}</span></div>
      <div class="tile"><b>${count("delays")}</b><span>${esc(t.delays.toLowerCase())}</span></div>
      <div class="tile"><b>${count("punishments")}</b><span>${esc(t.punishments.toLowerCase())}</span></div></div>`;
    const dayFmt = new Intl.DateTimeFormat(this._hass.language, { weekday: "long", day: "numeric", month: "short" });
    const abs = absences.length ? absences.map((a) => {
      const day = parseDay(a.from);
      const when = day ? dayFmt.format(day) : "";
      const detail = [`${hhmm(a.from)} – ${hhmm(a.to)}`, a.hours, a.reason ? String(a.reason).toLowerCase() : ""].filter(Boolean).join(" · ");
      return `<div class="row" style="align-items:center"><div class="txt"><b>${esc(when.charAt(0).toUpperCase() + when.slice(1))}</b><span>${esc(detail)}</span></div>
        <span class="chip${a.justified ? " ok" : ""}">${esc(a.justified ? t.justified : t.toJustify)}</span></div>`;
    }).join("") : `<p class="empty">${esc(t.noAbsences)}</p>`;
    const infoFmt = new Intl.DateTimeFormat(this._hass.language, { day: "numeric", month: "short" });
    const infos = this._attr("information_and_surveys", "information_and_surveys");
    const info = infos.length ? infos.map((i) => {
      const day = parseDay(i.creation_date || i.start_date);
      const meta = [i.category, i.author, day ? infoFmt.format(day) : ""].filter(Boolean).join(" · ");
      return `<div class="row" style="align-items:flex-start"><span class="dot${i.read ? " read" : ""}"></span>
        <div class="txt"><b>${esc(i.title)}</b><span>${esc(meta)}</span></div></div>`;
    }).join("") : `<p class="empty">${esc(t.noInfo)}</p>`;
    // PRONOTE's messaging, from hass-pronote 2.9: subject, author and unread count only;
    // no date, no text, no link, so a discussion is read in PRONOTE. Unread ones first.
    // Unavailable when the school closes the messaging tab to parents (hass-pronote
    // 2.9.1): no section then, rather than a false "no discussion".
    let msgs = "";
    const disc = this._state("discussions")?.state;
    if (disc && disc !== "unavailable" && disc !== "unknown") {
      const list = this._attr("discussions", "discussions");
      const sorted = list.map((d, i) => ({ d, i, n: Number(d?.unread) || 0 }))
        .sort((a, b) => (b.n > 0) - (a.n > 0) || a.i - b.i);
      const rows = sorted.map(({ d, n }) => {
        const labels = Array.isArray(d.labels) ? d.labels.map((l) => (typeof l === "string" ? l : l?.name || l?.label)).filter(Boolean) : [];
        const meta = [d.creator, d.closed === true ? t.closed : "", ...labels].filter(Boolean).join(" · ");
        return `<div class="row${d.closed === true ? " closed" : ""}" style="align-items:flex-start"><span class="dot${n ? "" : " read"}"></span>
          <div class="txt"><b>${esc(d.subject)}</b>${meta ? `<span>${esc(meta)}</span>` : ""}</div>${n ? `<span class="chip accent">${esc(t.unreadMsgs(n))}</span>` : ""}</div>`;
      }).join("");
      msgs = `<p class="section">${esc(t.messages)}</p>${rows || `<p class="empty">${esc(t.noMessages)}</p>`}`;
    }
    return `${tiles}<div class="list"><p class="section">${esc(t.absences)}</p>${abs}<p class="section">${esc(t.information)}</p>${info}${msgs}</div>`;
  }

  _paint(html) {
    if (!this._root) {
      this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card></ha-card>`;
      this._root = this.shadowRoot.querySelector("ha-card");
      this._root.addEventListener("click", (ev) => this._click(ev));
      this._root.addEventListener("change", (ev) => {
        if (!ev.target.matches("select.period")) return;
        this._period = ev.target.value || null;
        this._allGrades = false;
        this._render();
      });
    }
    this._root.innerHTML = html;
  }

  _click(ev) {
    const el = ev.target.closest("button");
    if (!el) return;
    if (el.dataset.tab) this._tab = el.dataset.tab;
    if (el.dataset.day) this._day = el.dataset.day;
    if (el.dataset.view) this._gradesView = el.dataset.view;
    if ("more" in el.dataset) this._allGrades = !this._allGrades;
    if (el.dataset.grade !== undefined) this._open = this._open === el.dataset.grade ? null : el.dataset.grade;
    if (!el.dataset.tab && !el.dataset.day && !el.dataset.view && !("more" in el.dataset) && el.dataset.grade === undefined) return;
    this._render();
  }
}

if (!customElements.get("pronote-card")) {
  customElements.define("pronote-card", PronoteCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "pronote-card",
    name: "Pronote",
    description: "Grades, homework, timetable and school life of one child, from the Pronote integration.",
    preview: true,
    documentationURL: "https://github.com/dasimon135/ha-pronote-card",
  });
  console.info(`%c PRONOTE-CARD %c ${PRONOTE_CARD_VERSION} `, "background:#1f8f5f;color:#fff", "");
}
