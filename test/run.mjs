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

const common = { full_name: 'EXEMPLE Léa', nickname: 'Léa', via_parent_account: true, updated_at: '2026-11-23T19:44:36+00:00' };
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
    overall_average: ['15.4', { period_key: 'mi_semestre_1', is_current_period: true }],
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
    discussions: ['3', { unread_count: 2, discussions: [
      { subject: 'Inscription <i>Latin</i>', creator: 'Mme F.', unread: 0, closed: false, labels: [] },
      { subject: 'Sortie au musée', creator: null, unread: 2, closed: false, labels: ['Important'] },
      { subject: 'Ancien sujet', creator: 'M. C.', unread: 0, closed: true, labels: [] },
    ] }],
    class: ['42', { class_name: '4e2', establishment: 'COLLEGE EXEMPLE ' }],
    current_period: ['Mi-semestre 1', {}],
    server_status: ['online', { http_status: 200, probed_url: 'https://0000000a.index-education.net/pronote/' }],
    periods: ['3', { periods: [
      { id: 'trimestre_1', name: 'Trimestre 1', start: '2026-09-01T00:00:00', end: '2026-11-23T00:00:00' },
      { id: 'mi_semestre_1', name: 'Mi-semestre 1', start: day(-40, '00:00'), end: day(20, '00:00') },
      { id: 'semestre_1', name: 'Semestre 1' },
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
contains('unread information pill, named in full for screen readers', out, 'aria-label="1 information non lue"');
contains('two pills: only the count, to leave room for the school', out, '</svg>1</button>');
contains('overall average with a French comma', out, '<b>15,4</b>');
contains('homework tile counts what is not done, and what is due tomorrow', out, '<b>2</b><span>à faire, 1 pour demain</span>');
contains('tomorrow tile: first lesson that is still on', out, '<b>9:00</b>');
contains('tomorrow tile warns about a canceled lesson', out, 'class="tile warn"');
// Issue #9: the integration's counter also counts the canceled twin of a replaced lesson,
// which it leaves out of the list; the tile counts what the day shows.
const tileOf = (lessons, counter) => {
  const h = makeHass({ lessons_next_day: [String(lessons.length), { lessons, canceled_lessons_counter: counter }] });
  return /<button class="[^"]*" data-tab="lessons" data-day="next">.*?<\/button>/s.exec(html(render({ entity: 'sensor.pronote_lea_grades' }, h)))?.[0] ?? '';
};
let tile = tileOf([
  lesson(1, '08:00', '09:00', 'ANGLAIS LV1', { canceled: true, status: 'Prof. absent' }),
  lesson(1, '09:00', '10:00', 'MATHEMATIQUES'),
], 2);
contains('tile: a replaced lesson the counter adds is not counted', tile, '1 cours annulé</span>');
tile = tileOf([
  lesson(1, '09:00', '10:00', 'MATHEMATIQUES', { canceled: true, status: 'Prof. absent' }),
  lesson(1, '09:00', '10:00', 'MATHEMATIQUES', { teacher_name: 'REMPLACANT B.' }),
], 1);
check('tile: a replaced lesson alone is no canceled lesson', tile.includes('annulé'), false);
check('tile: a replaced lesson alone does not warn', tile.includes('tile warn'), false);
contains('footer: period', out, 'Mi-semestre 1</span>');
contains("footer: a link to the parent page of the school's PRONOTE, in a new tab", out,
  '<a href="https://0000000a.index-education.net/pronote/parent.html" target="_blank" rel="noopener noreferrer">Ouvrir PRONOTE');
const pronoteLink = (status, extra = {}) => {
  const h = makeHass({ server_status: status, ...extra });
  return /<a href="([^"]*)"/.exec(html(render({ entity: 'sensor.pronote_lea_grades' }, h)))?.[1] ?? null;
};
check('student account: the student page', pronoteLink(['online', { probed_url: 'https://x.index-education.net/pronote/' }],
  { grades: ['0', { grades: [], via_parent_account: false }] }), 'https://x.index-education.net/pronote/eleve.html');
check("account type unknown: the school's PRONOTE root", pronoteLink(['online', { probed_url: 'https://x.index-education.net/pronote' }],
  { grades: ['0', { grades: [], via_parent_account: undefined }] }), 'https://x.index-education.net/pronote/');
check('no address: no link', pronoteLink(['online', {}]), null);
check('not a web address: no link', pronoteLink(['online', { probed_url: 'javascript:alert(1)//' }]), null);
check('an address is escaped', pronoteLink(['online', { probed_url: 'https://x.fr/"><b>/' }]), 'https://x.fr/&quot;&gt;&lt;b&gt;/parent.html');
const noStatus = makeHass();
delete noStatus.entities['sensor.pronote_lea_server_status'];
check('integration before 2.4 (no server status): no link', html(render({ entity: 'sensor.pronote_lea_grades' }, noStatus)).includes('Ouvrir PRONOTE'), false);
contains('PRONOTE unreachable: the link stays',
  html(render({ entity: 'sensor.pronote_lea_grades' }, makeHass({ grades: ['unavailable', {}] }))), 'Ouvrir PRONOTE');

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
const dm = (o) => { const d = new Date(); return new Intl.DateTimeFormat('fr', { day: 'numeric', month: 'short' }).format(new Date(d.getFullYear(), d.getMonth(), d.getDate() + o)); };
const t1Label = 'Trimestre 1 · 1 sept. – 23 nov. · 1 note';
contains('period picker: the current period first, with its dates and number of grades', out,
  `<option value="" selected>Mi-semestre 1 · ${dm(-40)} – ${dm(20)} · 40 notes</option>`);
contains('period picker: past periods named by the periods sensor, with dates and count', out, `<option value="trimestre_1">${t1Label}</option>`);
contains('period picker: no dates known: name and count', out, '<option value="semestre_1">Semestre 1 · 1 note</option>');
check('period picker: ordered like the periods sensor', out.indexOf('Trimestre 1') < out.indexOf('>Semestre 1'), true);
check('period picker: a period without a grade is not offered', out.includes('zzz_bonus'), false);
// Variants of the unknown period, which starts empty.
const bonus = (state, grades, averages) => {
  const h = makeHass();
  h.states['sensor.pronote_lea_grades_zzz_bonus'] = { state, attributes: { period_key: 'zzz_bonus', grades }, last_updated: '2' };
  if (averages) {
    h.entities['sensor.pronote_lea_averages_zzz_bonus'] = { entity_id: 'sensor.pronote_lea_averages_zzz_bonus', platform: 'pronote', translation_key: 'averages_period', device_id: 'dev_lea' };
    h.states['sensor.pronote_lea_averages_zzz_bonus'] = { state: '1', attributes: { period_key: 'zzz_bonus', averages }, last_updated: '1' };
  }
  return h;
};
const picker = (h) => html(render({ entity: 'sensor.pronote_lea_grades' }, h));
contains('period picker: a period the periods sensor lacks gets a readable name', picker(bonus('2', [{}, {}])), '>Zzz bonus · 2 notes</option>');
contains('period picker: unavailable is not empty: offered, without a count', picker(bonus('unavailable', undefined)), '>Zzz bonus</option>');
contains('period picker: averages without grades: offered', picker(bonus('0', [], [{ subject: 'SPORT', average: '12' }])), 'value="zzz_bonus"');
const filling = render({ entity: 'sensor.pronote_lea_grades' }, makeHass());
filling.hass = bonus('1', [{}]);
contains('period picker: a period appears with its first grade', html(filling), 'value="zzz_bonus"');
show(filling, { _period: 'zzz_bonus' });
filling.hass = makeHass();
contains('a picked period that empties falls back to the current one', html(filling), '<b>Espagnol LV2</b>');
const bare = makeHass();
for (const id of Object.keys(bare.entities)) if (/_(semestre_1|trimestre_1)$/.test(id) && !id.endsWith('mi_semestre_1')) delete bare.entities[id];
out = picker(bare);
check('period picker: only empty past periods: no list', out.includes('<select'), false);
contains('period picker: only empty past periods: the current name stays', out, '<span class="aside">Mi-semestre 1</span>');
out = show(card, { _gradesView: 'recent' });
check('period picker: the timetable of the period is no past period', out.includes('value="undefined"'), false);
out = show(card, { _period: 'trimestre_1' });
contains('past period: its grades', out, '<b>Physique</b>');
check('past period: not the current grades', out.includes('Espagnol'), false);
contains('past period: selected in the picker', out, `<option value="trimestre_1" selected>${t1Label}</option>`);
contains('past period: overall average tile follows, and says which period', out, '<b>12,5</b><span>moyenne indicative · Trimestre 1</span>');
contains('past period: subject colour from its own averages', out, 'background:#195A46');
out = show(card, { _gradesView: 'subjects' });
contains('past period: averages by subject', out, 'width:60%;background:#195A46');
out = show(card, { _gradesView: 'recent', _period: 'semestre_1' });
contains('past period without averages: grades still shown', out, '<b>Histoire</b>');
contains('past period without overall average: a dash', out, '<b>-</b><span>moyenne indicative · Semestre 1</span>');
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
contains('-1 average shows a dash', out, '<b>-</b><span>moyenne indicative</span>');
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

// ── Messages (hass-pronote 2.9) ──────────────────────────────────────────────
const m = render({ entity: 'sensor.pronote_lea_grades' }, makeHass());
out = html(m);
contains('unread messages: a pill of its own', out, 'aria-label="2 messages non lus"');
contains('unread messages pill: the count next to the information one', out, '</svg>2</button>');
out = show(m, { _tab: 'life' });
contains('messages: a section in school life', out, '<p class="section">Messagerie</p>');
contains('messages: subject escaped', out, 'Inscription &lt;i&gt;Latin&lt;/i&gt;');
check('messages: unread first', out.indexOf('Sortie au musée') < out.indexOf('Inscription'), true);
check('messages: then in PRONOTE order', out.indexOf('Inscription') < out.indexOf('Ancien sujet'), true);
contains('messages: unread count', out, '<span class="chip accent">2 non lus</span>');
contains('messages: labels shown, a missing author skipped', out, '<b>Sortie au musée</b><span>Important</span>');
contains('messages: closed one dimmed', out, 'class="row closed"');
contains('messages: closed one says so', out, 'M. C. · fermée');
const noMsg = makeHass();
delete noMsg.entities['sensor.pronote_lea_discussions'];
delete noMsg.states['sensor.pronote_lea_discussions'];
out = show(render({ entity: 'sensor.pronote_lea_grades' }, noMsg), { _tab: 'life' });
check('integration before 2.9: no messages section', out.includes('Messagerie'), false);
check('integration before 2.9: no messages pill', out.includes('messages non lus'), false);
out = show(render({ entity: 'sensor.pronote_lea_grades' }, makeHass({ discussions: ['unavailable', {}] })), { _tab: 'life' });
check('messaging closed by the school (unavailable): no section', out.includes('Messagerie'), false);
check('messaging closed by the school: no false "no discussion"', out.includes('Aucune discussion'), false);
contains('a single pill keeps its text', out, '</svg>1 non lue</button>');
out = show(render({ entity: 'sensor.pronote_lea_grades' }, makeHass({ discussions: ['0', { unread_count: 0, discussions: [] }] })), { _tab: 'life' });
contains('no discussion: said', out, 'Aucune discussion.');
check('nothing unread: no messages pill', out.includes('messages non lus'), false);
const onlyMsgs = makeHass({ information_and_surveys: ['0', { unread_count: 0, information_and_surveys: [] }] });
contains('messages pill alone: its text', html(render({ entity: 'sensor.pronote_lea_grades' }, onlyMsgs)), '</svg>2 messages</button>');

// ── Overall average trend ────────────────────────────────────────────────────
const dayTs = (o) => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + o).getTime(); };
const short = (ts) => new Intl.DateTimeFormat('fr', { day: 'numeric', month: 'short' }).format(new Date(ts));
const calls = [];
const statsHass = (rows, fail) => {
  const h = makeHass();
  h.callWS = (msg) => { calls.push(msg); return fail ? Promise.reject(new Error('refused')) : Promise.resolve({ [msg.statistic_ids[0]]: rows }); };
  return h;
};
const tick = () => new Promise((r) => setTimeout(r, 0));
// Daily means, today's partial one included: the live value replaces it.
const rows = [{ start: dayTs(-10), mean: 14.2 }, { start: dayTs(-8), mean: 14.9 }, { start: dayTs(-3), mean: 15.1 }, { start: dayTs(0), mean: 15.3 }];
const tr = render({ entity: 'sensor.pronote_lea_grades' }, statsHass(rows));
await tick();
check('trend: one statistics request', calls.length, 1);
check('trend: of the overall average', calls[0].statistic_ids.join(), 'sensor.pronote_lea_overall_average');
check('trend: daily means', `${calls[0].type} ${calls[0].period} ${calls[0].types}`, 'recorder/statistics_during_period day mean');
check('trend: from the start of the current period', calls[0].start_time, new Date(dayTs(-40)).toISOString());
check('trend: to the day after its end', calls[0].end_time, new Date(dayTs(21)).toISOString());
out = html(tr);
contains('tile: the change since the latest day a week ago or more', out, '<b>15,4 <small class="up" aria-label="+0,5 en 7 jours">+0,5</small></b>');
contains('tile: opens the trend', out, 'data-tab="grades" data-view="trend"');
out = show(tr, { _gradesView: 'trend' });
contains('trend: its button pressed', out, 'data-view="trend" aria-pressed="true">Évolution');
contains('trend: from the first day to the live value', out, `Depuis le ${short(dayTs(-10))} : 14,2 → 15,4`);
contains('trend: lowest and highest', out, '+ basse 14,2 · + haute 15,4');
contains('trend: whole grades on the axis, top', out, 'text-anchor="end">16</text>');
contains('trend: whole grades on the axis, bottom', out, 'text-anchor="end">14</text>');
check('trend: today counted once, live', /class="line" points="([^"]*)"/.exec(out)[1].split(' ').length, 4);
check('trend: no NaN', out.includes('NaN'), false);
show(tr, {});
check('trend: not fetched again within the hour', calls.length, 1);

// A past period of another kind than the current one (a trimester among mid-semesters): the
// recorded history is the mid-semesters' average, so no curve is drawn for it.
calls.length = 0;
show(tr, { _period: 'trimestre_1' });
await tick();
check('other kind of period: nothing fetched', calls.length, 0);
out = html(tr);
contains('other kind of period: explained, the current one named', out,
  'Pas de courbe pour cette période : l’historique enregistré est celui des périodes du même type que Mi-semestre 1.');
check('other kind of period: no curve', out.includes('class="line"'), false);
contains('other kind of period: its own average on the tile', out, '<b>12,5</b>');
show(tr, { _period: null, _gradesView: 'recent' });
// The overall average unavailable has no attributes: the grades sensor tells the current kind.
const quiet = makeHass({ overall_average: ['unavailable', { period_key: undefined }],
  grades: ['0', { grades: [], period_key: 'mi_semestre_1' }] });
contains('other kind of period, average unavailable: still explained',
  show(render({ entity: 'sensor.pronote_lea_grades' }, quiet), { _period: 'trimestre_1', _gradesView: 'trend' }), 'Pas de courbe pour cette période');
// An earlier period of the same kind was followed by the sensor while it was current.
const sameHass = makeHass({ overall_average: ['15.4', { period_key: 'trimestre_2' }], current_period: ['Trimestre 2', {}] });
sameHass.callWS = (msg) => { calls.push(msg); return Promise.resolve({ [msg.statistic_ids[0]]: rows }); };
const same = render({ entity: 'sensor.pronote_lea_grades' }, sameHass);
await tick();
calls.length = 0;
show(same, { _period: 'trimestre_1', _gradesView: 'trend' });
await tick();
check('past period: its own dates', `${calls[0]?.start_time} ${calls[0]?.end_time}`,
  `${new Date(2026, 8, 1).toISOString()} ${new Date(2026, 10, 24).toISOString()}`);
out = html(same);
check('past period: no change on the tile', out.includes('<small'), false);
contains('past period: no live value appended', out, '14,2 → 15,3');

// A period of another kind that is still running has its own average sensor, which moves: its
// history is that period's, once the recorder keeps it.
const running = (rows) => {
  const h = makeHass({ periods: ['2', { periods: [
    { id: 'mi_semestre_1', name: 'Mi-semestre 1', start: day(-40, '00:00'), end: day(-1, '00:00') },
    { id: 'semestre_1', name: 'Semestre 1', start: day(-30, '00:00'), end: day(30, '00:00') },
  ] }] });
  const id = 'sensor.pronote_lea_overall_average_semestre_1';
  h.entities[id] = { entity_id: id, platform: 'pronote', translation_key: 'overall_average_period', device_id: 'dev_lea' };
  h.states[id] = { entity_id: id, state: '11.33', attributes: { period_key: 'semestre_1' }, last_updated: '1' };
  h.callWS = (msg) => { calls.push(msg); return Promise.resolve({ [msg.statistic_ids[0]]: rows }); };
  return h;
};
const sem = render({ entity: 'sensor.pronote_lea_grades' }, running([{ start: dayTs(-5), mean: 12 }]));
await tick();
calls.length = 0;
show(sem, { _period: 'semestre_1', _gradesView: 'trend' });
await tick();
check('running period of another kind: its own sensor', calls[0]?.statistic_ids.join(), 'sensor.pronote_lea_overall_average_semestre_1');
check('running period of another kind: its own dates', `${calls[0]?.start_time} ${calls[0]?.end_time}`,
  `${new Date(dayTs(-30)).toISOString()} ${new Date(dayTs(31)).toISOString()}`);
out = html(sem);
contains('running period of another kind: its live value ends the curve', out, `Depuis le ${short(dayTs(-5))} : 12 → 11,33`);
check('running period of another kind: no change on the tile', out.includes('<small'), false);
const young = render({ entity: 'sensor.pronote_lea_grades' }, running([]));
show(young, { _period: 'semestre_1', _gradesView: 'trend' });
await tick();
contains('running period of another kind, nothing recorded yet: the curve fills in', html(young), 'La courbe se remplit');

// ── Hiding the indicative average ────────────────────────────────────────────
calls.length = 0;
const hidden = render({ entity: 'sensor.pronote_lea_grades', hide_average: true }, statsHass(rows));
await tick();
check('average hidden: nothing fetched', calls.length, 0);
out = html(hidden);
check('average hidden: no tile', out.includes('moyenne indicative'), false);
check('average hidden: no trend button', out.includes('data-view="trend"'), false);
contains('average hidden: the other tiles stay, on two columns', out, '<div class="tiles two">');
contains('average hidden: homework tile', out, 'à faire');
out = show(hidden, { _gradesView: 'trend' });
contains('average hidden: a remembered trend view shows the grades', out, '<b>18<small>/20</small></b>');
out = show(hidden, { _gradesView: 'recent', _period: 'trimestre_1' });
check('average hidden: nor on a past period', out.includes('12,5'), false);
check('config form offers to hide the average', Card.getConfigForm().schema.some((s) => s.name === 'hide_average' && s.selector.boolean), true);

const negative = render({ entity: 'sensor.pronote_lea_grades' }, makeHass({ overall_average: ['15.4', { period_key: 'mi_semestre_1' }] }));
negative._hass.callWS = (msg) => Promise.resolve({ [msg.statistic_ids[0]]: [{ start: dayTs(-9), mean: -1 }] });
negative._trendSig = null;
negative._render();
await tick();
out = show(negative, { _gradesView: 'trend' });
contains('a -1 daily mean (no average yet) is not a point', out, 'La courbe se remplit');

const empty = render({ entity: 'sensor.pronote_lea_grades' }, statsHass([]));
await tick();
out = show(empty, { _gradesView: 'trend' });
contains('no statistics yet: explained', out, 'La courbe se remplit jour après jour');
check('no statistics yet: no change on the tile', out.includes('<small'), false);
const failed = render({ entity: 'sensor.pronote_lea_grades' }, statsHass(rows, true));
await tick();
out = show(failed, { _gradesView: 'trend' });
contains('statistics refused: explained, nothing thrown', out, 'La courbe se remplit');
out = show(render({ entity: 'sensor.pronote_lea_grades' }, makeHass()), { _gradesView: 'trend' });
contains('no websocket: explained', out, 'La courbe se remplit');
const iso = render({ entity: 'sensor.pronote_lea_grades' }, statsHass([{ start: new Date(dayTs(-10)).toISOString(), mean: 13 }]));
await tick();
out = show(iso, { _gradesView: 'trend' });
contains('an ISO start (older Home Assistant) is read', out, '13 → 15,4');
const flatHass = makeHass({ overall_average: ['15', { period_key: 'mi_semestre_1' }] });
flatHass.callWS = (msg) => Promise.resolve({ [msg.statistic_ids[0]]: [{ start: dayTs(-9), mean: 15 }] });
const flat = render({ entity: 'sensor.pronote_lea_grades' }, flatHass);
await tick();
out = show(flat, { _gradesView: 'trend' });
check('a flat curve on a whole grade: no NaN', out.includes('NaN'), false);
contains('a flat curve on a whole grade: one grade of axis', out, 'text-anchor="end">16</text>');
const noAvg = statsHass(rows);
delete noAvg.entities['sensor.pronote_lea_overall_average'];
delete noAvg.states['sensor.pronote_lea_overall_average'];
calls.length = 0;
out = html(render({ entity: 'sensor.pronote_lea_grades' }, noAvg));
check('no overall average sensor: no trend button', out.includes('Évolution'), false);
check('no overall average sensor: no request', calls.length, 0);

report();
