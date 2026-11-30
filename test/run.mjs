/**
 * pronote-card behaviour tests.  Run with:  node test/run.mjs
 *
 * What can go wrong here without looking wrong:
 *   1. the card picks another child's sensors, or misses a renamed one: it finds
 *      them by device and translation key, never by entity id;
 *   2. PRONOTE text reaches innerHTML unescaped (subjects, comments, titles);
 *   3. a value PRONOTE leaves out (-1 average, no colour, no lessons) throws or
 *      prints "NaN" instead of degrading to "-".
 * Dates are built from the real today, so "Tomorrow" stays tomorrow whenever this runs.
 */
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadCard, check, contains, report } from './harness.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const registry = await loadCard(join(HERE, '..', 'dist', 'pronote-card.js'));
const Card = registry.get('pronote-card');
check('the element is registered', typeof Card, 'function');

const pad = (n) => String(n).padStart(2, '0');
const day = (offset, time) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const iso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return time ? `${iso}T${time}:00` : iso;
};

const common = { full_name: 'EXEMPLE Léa', nickname: 'Léa', updated_at: '2026-11-23T19:44:36+00:00' };
const lesson = (offset, start, end, name, extra = {}) => ({
  start_at: day(offset, start), end_at: day(offset, end), lesson: name, classroom: '101',
  canceled: false, status: null, background_color: '#F49737', teacher_name: 'PROF A.', group_name: null, ...extra,
});

function makeHass(overrides = {}) {
  const sensors = {
    grades: ['40', { grades: [
      { date: day(-6), subject: 'ESPAGNOL LV2 > Expression écrite', comment: '', grade: '18', out_of: '20', class_average: '15,9', max: '20', min: '13,5', coefficient: '1,0' },
      { date: day(-11), subject: 'MATHEMATIQUES', comment: 'Les <b>relatifs</b>', grade: '6,5', out_of: '10', class_average: '7', max: 'None', min: 'None', coefficient: '2,0', is_bonus: true },
    ] }],
    averages: ['2', { averages: [
      { subject: 'ESPAGNOL LV2 > Expression écrite', average: '18', class: '15,9', max: '19', min: '9', out_of: '20', background_color: '#E73A1F' },
      { subject: 'MATHEMATIQUES', average: '15', class: '12,06', out_of: '20', background_color: 'red;background:url(x)' },
    ] }],
    overall_average: ['15.4', {}],
    homework: ['3', { homework: [
      { date: day(1), subject: 'ESPAGNOL LV2', description: 'Apprendre le vocabulaire', done: false, background_color: '#E73A1F', files: [] },
      { date: day(1), subject: 'SVT', description: 'Leçon', done: true, background_color: '#5C782A', files: [] },
      { date: day(3), subject: 'TECHNOLOGIE', description: 'Fiche 2', done: false, background_color: '#9D526A', files: [{ name: 'f.pdf' }] },
    ] }],
    lessons_today: ['3', { lessons: [
      lesson(0, '09:00', '09:50', 'TECHNOLOGIE', { canceled: true, status: 'Prof. absent' }),
      lesson(0, '09:00', '09:50', 'TECHNOLOGIE', { teacher_name: 'REMPLACANT B.' }),
      lesson(0, '13:30', '14:30', 'FRANCAIS'),
    ], canceled_lessons_counter: 1, day_start_at: day(0, '09:00'), day_end_at: day(0, '14:30'),
      lunch_break_start_at: day(0, '12:00'), lunch_break_end_at: day(0, '13:30') }],
    lessons_next_day: ['2', { lessons: [
      lesson(1, '08:00', '09:00', 'ANGLAIS LV1', { canceled: true, status: 'Prof. absent' }),
      lesson(1, '09:00', '10:00', 'MATHEMATIQUES'),
    ], canceled_lessons_counter: 1 }],
    absences: ['2', { absences: [
      { from: day(-7, '10:10'), to: day(-7, '11:10'), justified: false, hours: '1h00', reason: '' },
      { from: day(-19, '08:00'), to: day(-19, '09:00'), justified: true, hours: '1h00', reason: 'RAISON FAMILIALE' },
    ] }],
    delays: ['0', { delays: [] }],
    punishments: ['0', { punishments: [] }],
    information_and_surveys: ['2', { unread_count: 1, information_and_surveys: [
      { title: 'Réunion <script>alert(1)</script>', author: 'Mme X', category: 'Direction', read: false, creation_date: day(-1, '10:00') },
      { title: 'Remplacement', author: 'Mme X', category: 'Direction', read: true, creation_date: day(-5, '10:00') },
    ] }],
    class: ['42', { class_name: '4e2', establishment: 'COLLEGE EXEMPLE ' }],
    current_period: ['Mi-semestre 1', {}],
    periods: ['3', { periods: [
      { id: 'trimestre_1', name: 'Trimestre 1' }, { id: 'mi_semestre_1', name: 'Mi-semestre 1' }, { id: 'semestre_1', name: 'Semestre 1' },
    ] }],
  };
  Object.assign(sensors, overrides);
  const entities = {}, states = {};
  for (const [key, [state, attrs]] of Object.entries(sensors)) {
    const id = `sensor.pronote_lea_${key}`;
    entities[id] = { entity_id: id, platform: 'pronote', translation_key: key, device_id: 'dev_lea' };
    states[id] = { entity_id: id, state, attributes: { ...common, ...attrs }, last_updated: '1' };
  }
  // A second child on another device, and a past-period sensor of the first one.
  entities['sensor.pronote_tom_grades'] = { entity_id: 'sensor.pronote_tom_grades', platform: 'pronote', translation_key: 'grades', device_id: 'dev_tom' };
  states['sensor.pronote_tom_grades'] = { state: '1', attributes: { nickname: 'Tom', grades: [{ subject: 'TOM ONLY', grade: '1', out_of: '20' }] } };
  // Past periods: listed after the current sensors, out of order, one of them unknown to the periods sensor.
  const past = (key, pk, state, attrs) => {
    const id = `sensor.pronote_lea_${key.replace('_period', '')}_${pk}`;
    entities[id] = { entity_id: id, platform: 'pronote', translation_key: key, device_id: 'dev_lea' };
    states[id] = { entity_id: id, state, attributes: { ...common, period_key: pk, is_current_period: false, ...attrs }, last_updated: '1' };
  };
  past('grades_period', 'semestre_1', '1', { grades: [{ date: day(-90), subject: 'HISTOIRE', grade: '9', out_of: '20', class_average: '10' }] });
  past('grades_period', 'trimestre_1', '1', { grades: [{ date: day(-60), subject: 'PHYSIQUE', grade: '12', out_of: '20', class_average: '11' }] });
  past('averages_period', 'trimestre_1', '1', { averages: [{ subject: 'PHYSIQUE', average: '12', class: '11', out_of: '20', background_color: '#195A46' }] });
  past('overall_average_period', 'trimestre_1', '12.5', {});
  past('grades_period', 'zzz_bonus', '0', { grades: [] });
  // The period's timetable has a `*_period` key but no period: it is not a past period.
  entities['sensor.pronote_lea_period_s_timetable'] = { entity_id: 'sensor.pronote_lea_period_s_timetable', platform: 'pronote', translation_key: 'lessons_period', device_id: 'dev_lea' };
  // It covers the coming days: today (a replaced lesson), the day after tomorrow (one canceled),
  // and days outside the week view, before and after it.
  states['sensor.pronote_lea_period_s_timetable'] = { state: '7', attributes: { lessons: [
    lesson(9, '08:00', '09:00', 'TOO LATE'),
    lesson(-1, '08:00', '09:00', 'YESTERDAY'),
    lesson(2, '13:30', '14:30', 'HISTOIRE-GEOGRAPHIE'),
    lesson(2, '08:00', '09:00', 'FRANCAIS'),
    lesson(2, '09:00', '10:00', 'MUSIQUE', { canceled: true, status: 'Prof. absent' }),
    lesson(0, '09:00', '09:50', 'TECHNOLOGIE', { canceled: true, status: 'Prof. absent' }),
    lesson(0, '09:00', '09:50', 'TECHNOLOGIE', { teacher_name: 'REMPLACANT B.' }),
  ] } };
  return { language: 'fr', entities, states, devices: { dev_lea: { name: 'Pronote Léa' }, dev_tom: { name: 'Pronote Tom' } } };
}

function render(config, hass, setup) {
  const card = new Card();
  card.setConfig(config);
  if (setup) setup(card);
  card.hass = hass;
  return card;
}
const html = (card) => card._root.innerHTML;
const show = (card, fields) => { Object.assign(card, fields); card._render(); return html(card); };

// ── Header and tiles ─────────────────────────────────────────────────────────
const hass = makeHass();
const card = render({ entity: 'sensor.pronote_lea_homework' }, hass);
let out = html(card);
contains('nickname in the header', out, '<span class="title">Léa</span>');
contains('class and school, trimmed', out, '4e2 · COLLEGE EXEMPLE</span>');
contains('unread information pill', out, '1 non lue');
contains('overall average with a French comma', out, '<b>15,4</b>');
contains('homework tile counts what is not done, and what is due tomorrow', out, '<b>2</b><span>à faire, 1 pour demain</span>');
contains('tomorrow tile: first lesson that is still on', out, '<b>9:00</b>');
contains('tomorrow tile warns about a canceled lesson', out, 'class="tile warn"');
contains('footer: period', out, 'Mi-semestre 1</div>');

// ── Grades ───────────────────────────────────────────────────────────────────
contains('grades tab first by default', out, 'data-tab="grades" aria-selected="true"');
contains('subject in sentence case, LV kept', out, '<b>Espagnol LV2</b>');
contains('sub-subject and comment in the detail line', out, 'Expression écrite');
contains('grade over its scale', out, '<b>18<small>/20</small></b>');
contains('above the class average is marked up', out, '<span class="up">classe 15,9</span>');
contains('subject colour taken from the averages list', out, 'background:#E73A1F');
contains('comment escaped', out, 'Les &lt;b&gt;relatifs&lt;/b&gt;');
check('no raw <b> from PRONOTE', out.includes('<b>relatifs'), false);
check('only this child: no other device', out.includes('TOM ONLY'), false);
check('no note about the latest grades any more', out.includes('dernières'), false);
check('class range off by default', out.includes('+ haute'), false);
out = show(card, { _gradesView: 'subjects' });
contains('by subject: bar width from the average', out, 'width:90%;background:#E73A1F');
contains('by subject: class mark', out, 'left:calc(79.5% - 1px)');
check('a colour that is not a hex never reaches style', out.includes('url(x)'), false);
check('by subject: no band without the option', out.includes('class="band"'), false);

// ── Past periods ─────────────────────────────────────────────────────────────
out = show(card, { _gradesView: 'recent' });
contains('period picker: the current period first, selected', out, '<option value="" selected>Mi-semestre 1</option>');
contains('period picker: past periods named by the periods sensor', out, '<option value="trimestre_1">Trimestre 1</option>');
check('period picker: ordered like the periods sensor', out.indexOf('Trimestre 1') < out.indexOf('>Semestre 1'), true);
contains('period picker: a period the periods sensor lacks gets a readable name', out, '>Zzz bonus</option>');
check('period picker: the timetable of the period is no past period', out.includes('value="undefined"'), false);
out = show(card, { _period: 'trimestre_1' });
contains('past period: its grades', out, '<b>Physique</b>');
check('past period: not the current grades', out.includes('Espagnol'), false);
contains('past period: selected in the picker', out, '<option value="trimestre_1" selected>Trimestre 1</option>');
contains('past period: overall average tile follows, and says which period', out, '<b>12,5</b><span>moyenne générale · Trimestre 1</span>');
contains('past period: subject colour from its own averages', out, 'background:#195A46');
out = show(card, { _gradesView: 'subjects' });
contains('past period: averages by subject', out, 'width:60%;background:#195A46');
out = show(card, { _gradesView: 'recent', _period: 'semestre_1' });
contains('past period without averages: grades still shown', out, '<b>Histoire</b>');
contains('past period without overall average: a dash', out, '<b>-</b><span>moyenne générale · Semestre 1</span>');
out = show(card, { _period: 'gone' });
contains('a period that disappeared falls back to the current one', out, '<b>Espagnol LV2</b>');
show(card, { _period: null });

// ── Homework ─────────────────────────────────────────────────────────────────
out = show(card, { _tab: 'homework' });
contains('grouped under Tomorrow', out, '<b>Demain</b>');
contains('done homework shows checked', out, 'class="check done"');
contains('done homework struck through', out, '<span class="strike">Leçon</span>');
contains('attachment mentioned, never linked', out, 'Pièce jointe');
check('no attachment URL', out.includes('f.pdf'), false);

// ── Lessons ──────────────────────────────────────────────────────────────────
out = show(card, { _tab: 'lessons', _day: 'today' });
contains('replaced lesson: the replacement is shown', out, 'REMPLACANT B.');
check('replaced lesson: the canceled twin is dropped', out.includes('Prof. absent'), false);
contains('lunch break before the first afternoon lesson', out, 'Pause déjeuner · 12:00 à 13:30');
check('lunch break placed after the morning', out.indexOf('Pause') > out.indexOf('9:00'), true);
out = show(card, { _day: 'next' });
contains('next day: canceled lesson kept with its status', out, '<span class="chip">Prof. absent</span>');
contains('next day: struck through', out, '<b class="strike">Anglais LV1</b>');
contains('next day button named after the day', out, 'data-day="next" aria-pressed="true">Demain');

// ── School life ──────────────────────────────────────────────────────────────
out = show(card, { _tab: 'life' });
contains('absences tile warns when one is to justify', out, '<b>2</b><span>absences, 1 à justifier</span>');
contains('unjustified absence chip', out, '<span class="chip">À justifier</span>');
contains('justified absence chip', out, '<span class="chip ok">Justifiée</span>');
contains('reason in lower case', out, 'raison familiale');
contains('information title escaped', out, 'Réunion &lt;script&gt;');
contains('unread information dot', out, '<span class="dot"></span>');

// ── Degrading ────────────────────────────────────────────────────────────────
out = html(render({ entity: 'sensor.pronote_lea_grades' }, makeHass({ overall_average: ['-1', {}] })));
contains('-1 average shows a dash', out, '<b>-</b><span>moyenne générale</span>');
out = html(render({ entity: 'sensor.pronote_lea_grades' }, makeHass({ grades: ['0', { grades: [] }] })));
contains('no grades: empty message', out, 'Aucune note sur cette période.');
out = html(render({ entity: 'sensor.pronote_lea_grades' }, makeHass({ grades: ['unavailable', {}] })));
contains('PRONOTE down: alert', out, 'PRONOTE ne répond pas');
check('PRONOTE down: no tiles', out.includes('class="tiles"'), false);
out = html(render({}, { language: 'en', entities: {}, states: {}, devices: {} }));
contains('nothing found: English alert', out, 'No Pronote sensor found');
// Issue #2: the README's example id kept as is used to show some child's sensors anyway.
const wrong = html(render({ entity: 'sensor.pronote_jane_doe_grades' }, hass));
contains('an entity id that does not exist: said so, with the id', wrong, 'sensor.pronote_jane_doe_grades n’existe pas');
check('an entity id that does not exist: no child shown', /Léa|Tom|Espagnol/.test(wrong), false);
const foreign = html(render({ entity: 'sensor.pronote_lea_grades' }, { ...hass, entities: { ...hass.entities, 'sensor.pronote_lea_grades': { entity_id: 'sensor.pronote_lea_grades', platform: 'template' } } }));
contains('an entity of another integration: said so too', foreign, 'n’existe pas');
check('no NaN anywhere', [html(card), out].some((h) => h.includes('NaN')), false);

// ── Second child ─────────────────────────────────────────────────────────────
out = html(render({ entity: 'sensor.pronote_tom_grades' }, hass));
contains('second child: its own name', out, '<span class="title">Tom</span>');
check('second child: none of the first child', out.includes('Espagnol'), false);

// ── Grades: limit and repeated sub-subject ───────────────────────────────────
const limited = render({ entity: 'sensor.pronote_lea_grades', grades: 1 }, makeHass({ grades: ['3', { grades: [
  { date: day(-1), subject: 'TECHNOLOGIE > TECHNOLOGIE', grade: '4', out_of: '10', class_average: '3,5' },
  { date: day(-2), subject: 'FRANCAIS', grade: '12', out_of: '20', class_average: '13' },
] }] }));
out = html(limited);
contains('limit: a show-more button with the hidden count', out, 'Voir 1 note de plus');
check('limit: the second grade is hidden', out.includes('Francais'), false);
check('a sub-subject equal to the subject is not repeated', out.includes('>TECHNOLOGIE'), false);
out = show(limited, { _allGrades: true });
contains('show more: every grade', out, 'Francais');
contains('show more: a button to fold back', out, 'Réduire');
out = html(render({ entity: 'sensor.pronote_lea_grades', grades: 0 }, makeHass()));
check('limit 0: no button', out.includes('data-more'), false);

// ── Class highest and lowest (option) ────────────────────────────────────────
const ranged = render({ entity: 'sensor.pronote_lea_grades', class_range: true }, makeHass());
out = html(ranged);
contains('class range: highest and lowest under the class average', out, '<span>+ haute 20 · + basse 13,5</span>');
check('class range: "None" from PRONOTE never shows', out.includes('None'), false);
out = show(ranged, { _gradesView: 'subjects' });
contains('class range: a band from the lowest to the highest average', out, '<span class="band" style="left:45%;width:50%"></span>');
contains('class range: the note explains the band', out, 'la bande claire');
check('class range: no band where PRONOTE gave no range', (out.match(/class="band"/g) || []).length, 1);

// ── Editor ───────────────────────────────────────────────────────────────────
check('stub config picks a grades sensor', Card.getStubConfig(hass).entity.includes('grades'), true);
check('config form filters on the integration', Card.getConfigForm().schema[0].selector.entity.filter.integration, 'pronote');
check('config form offers the class range', Card.getConfigForm().schema.some((s) => s.name === 'class_range' && s.selector.boolean), true);

// ── Coefficient and flags ────────────────────────────────────────────────────
const g = render({ entity: 'sensor.pronote_lea_grades' }, makeHass());
out = html(g);
contains('a coefficient other than 1 is shown, with the bonus flag', out, 'coef 2 · bonus · Les &lt;b&gt;relatifs');
check('a coefficient of 1 is not shown', out.includes('coef 1'), false);

// ── A grade opened ───────────────────────────────────────────────────────────
check('grades are closed by default', out.includes('class="facts"'), false);
const espKey = `${day(-6)}|ESPAGNOL LV2 > Expression écrite|18|20|`;
contains('each grade is a button carrying its key, escaped', out, `data-grade="${espKey.replace('>', '&gt;')}" aria-expanded="false"`);
out = show(g, { _open: espKey });
contains('opened: marked expanded', out, `data-grade="${espKey.replace('>', '&gt;')}" aria-expanded="true"`);
contains('opened: class average', out, '<span>Moyenne de la classe</span><b>15,9</b>');
contains('opened: highest and lowest, without the option', out, '<span>Note la plus haute</span><b>20</b>');
contains('opened: coefficient, even when it is 1', out, '<span>Coefficient</span><b>1</b>');
check('opened: only that grade', (out.match(/class="facts"/g) || []).length, 1);
const mathKey = `${day(-11)}|MATHEMATIQUES|6,5|10|Les <b>relatifs</b>`;
out = show(g, { _open: mathKey });
contains('opened: the full comment, escaped', out, '<span class="full">Les &lt;b&gt;relatifs&lt;/b&gt;</span>');
check('opened: no "None" for missing class figures', out.includes('None'), false);
check('opened: the key with markup stays escaped in the attribute', out.includes('data-grade="' + mathKey), false);

// ── Week view ────────────────────────────────────────────────────────────────
const w = render({ entity: 'sensor.pronote_lea_grades', tab: 'lessons' }, makeHass());
out = html(w);
contains('lessons: a week button when the period timetable has lessons', out, 'data-day="week" aria-pressed="false">Semaine');
out = show(w, { _day: 'week' });
contains('week: today listed', out, `data-day="${day(0)}"`);
contains('week: the day after tomorrow listed', out, `data-day="${day(2)}"`);
check('week: nothing before today', out.includes(day(-1)), false);
check('week: nothing past the coming 7 days', out.includes(day(9)), false);
check('week: days in order', out.indexOf(`data-day="${day(0)}"`) < out.indexOf(`data-day="${day(2)}"`), true);
contains('week: a replaced lesson counts once, and is not canceled', out, `<b>Aujourd’hui</b><span>`);
check('week: today has no canceled chip', /data-day="[^"]*"><span class="txt"><b>Aujourd’hui<\/b><span>[^<]*<\/span><\/span>\s*<span class="chev">/.test(out), true);
contains('week: the span of the day, from the first to the last lesson still on', out, '8:00 – 14:30 · 2 cours');
contains('week: canceled lessons counted', out, '<span class="chip">1 cours annulé</span>');
out = show(w, { _day: day(2) });
contains('a day of the week: its lessons', out, '<b class="">Francais</b>');
contains('a day of the week: the week button stays lit', out, 'data-day="week" aria-pressed="true"');
contains('a day of the week: the canceled one struck through', out, '<b class="strike">Musique</b>');
check('a day of the week: in time order', out.indexOf('Francais') < out.indexOf('Musique') && out.indexOf('Musique') < out.indexOf('Histoire'), true);
check('a day of the week: not another day', out.includes('Technologie'), false);
contains('a day of the week: named in the aside', out, `<span class="aside">${new Intl.DateTimeFormat('fr', { weekday: 'long' }).format(new Date(day(2) + 'T12:00:00')).replace(/^./, (c) => c.toUpperCase())}`);
const noPeriod = makeHass();
noPeriod.states['sensor.pronote_lea_period_s_timetable'].attributes.lessons = [];
out = html(render({ entity: 'sensor.pronote_lea_grades', tab: 'lessons' }, noPeriod));
check('no period timetable: no week button', out.includes('data-day="week"'), false);

// ── New grades (needs a browser storage) ─────────────────────────────────────
const store = new Map();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) } });
const newHass = (extra) => makeHass({ grades: ['3', { grades: [
  ...(extra ? [{ date: day(0), subject: 'ANGLAIS', comment: 'Oral', grade: '16', out_of: '20', class_average: '12' }] : []),
  { date: day(-6), subject: 'FRANCAIS', comment: '', grade: '12', out_of: '20', class_average: '11' },
] }] });
out = html(render({ entity: 'sensor.pronote_lea_grades' }, newHass(false)));
check('first visit: nothing marked new', out.includes('class="badge"'), false);
check('first visit: the grades are remembered', JSON.parse(store.get('pronote-card:seen:sensor.pronote_lea_grades')).length, 1);
const later = render({ entity: 'sensor.pronote_lea_grades' }, newHass(true));
out = html(later);
contains('a grade not seen before: badge', out, 'Anglais <span class="badge">nouvelle</span>');
contains('a grade not seen before: outlined', out, 'class="row grade new"');
check('a grade seen before: no badge', /Francais <span class="badge">/.test(out), false);
contains('the grades tab counts the new grades', out, '<span class="count" aria-label="1 nouvelle note">1</span>');
out = show(later, {});
contains('still new for the rest of the visit', out, 'Anglais <span class="badge">nouvelle</span>');
out = show(later, { _period: 'trimestre_1' });
check('a past period never shows the current badges', out.includes('class="badge"'), false);
contains('the tab count stays on a past period', out, '<span class="count"');
out = show(later, { _period: null, _tab: 'homework' });
contains('the count shows from another tab too', out, '<span class="count"');

report();
