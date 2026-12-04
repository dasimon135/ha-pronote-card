# Pronote Card

A Lovelace card for one child's school life in Home Assistant: grades, homework, timetable,
absences and the school's information, read from the sensors of the
[Pronote integration](https://github.com/delphiki/hass-pronote).

> **Unofficial.** This card is not affiliated with Index Éducation (the publisher of PRONOTE)
> nor with the Pronote integration. It only reads the sensors that integration creates.

![The four tabs of the card, on made-up data](docs/screenshot.png)

The picture is the card itself on made-up data. **[Try it in your browser](https://dasimon135.github.io/ha-pronote-card/docs/demo.html)**:
the same four cards, live, with the tabs, a grade's details, the trend, the week, the messages and
the period list working as in Home Assistant.

## What you get

- **Header**: the child's nickname, class and school, and a pill when information or
  messages are unread.
- **Three tiles**: the overall average and how it moved in a week, the homework still to do (and how much is due
  tomorrow), and the first lesson of the next school day, in orange when a lesson is canceled.
- **Four tabs**:
  - **Grades**: the latest grades with the class average, green when the child is above it,
    and the coefficient when it is not 1. Tap a grade for everything PRONOTE sent about it:
    date, coefficient, class average, highest and lowest grade, the full comment. Grades that
    arrived since the last visit are marked new, and counted on the tab.
    Or, by subject, a bar per subject with a mark at the class average. A list next to it
    goes back to a past period (grades, averages and overall average): it gives each period's
    dates and number of grades, and leaves out those without any. With `class_range`,
    each grade also shows the class's highest and lowest grade, and each subject bar a band
    from the lowest to the highest average. **Trend** draws the overall average day by day
    over the period (see "Good to know": Home Assistant has to record it); tapping the
    overall average tile opens it.
  - **Homework**: grouped by due day, done items checked and struck through.
  - **Lessons**: today or the next school day, with the lunch break, canceled lessons and
    their status. When PRONOTE lists a replacement teacher, only the lesson still on is shown.
    **Week** lists the coming seven days, each with its hours, its number of lessons and its
    canceled ones; tap a day for its lessons.
  - **School life**: absences (to justify or justified), delays, punishments, the
    information the school sent and, with the integration 2.9 or newer, the PRONOTE
    messaging: each discussion's subject, author and unread count, unread ones first.

- **Footer**: when the data was read, the period, and an **Open PRONOTE** link to the
  school's PRONOTE, on the parent or student page the account logs in through (a school
  behind an ENT sends you on to the ENT's login). The address comes from the integration's
  server status sensor, from version 2.4.

Subject colours are the ones PRONOTE uses, so the card matches the official app.

## Requirements

- Home Assistant 2024.11 or newer.
- The [Pronote integration](https://github.com/delphiki/hass-pronote), set up for the child.

## Installation

### Marketplace (Home Assistant 2026.11 and newer) or HACS

1. **Settings > Marketplace > Add from link** (or, in HACS, three dots > **Custom
   repositories**, category **Dashboard**) with
   `https://github.com/dasimon135/ha-pronote-card`.
2. Install **Pronote Card**, then reload the browser.

### Manual

Copy `dist/pronote-card.js` to `/config/www/`, then add it under **Settings > Dashboards >
Resources** as `/local/pronote-card.js`, type **JavaScript module**.

## Configuration

Add the card from the dashboard editor (search for "Pronote"): it picks the child's sensor
for you. In YAML, put one of **your** Pronote sensors in `entity` (the id below is only an
example; the card says so when the id does not exist):

```yaml
type: custom:pronote-card
entity: sensor.pronote_jane_doe_grades
```

| Option | Default | |
|---|---|---|
| `entity` | the first Pronote grades sensor | **Any** sensor of the child. The card finds the child's other sensors on the same device. |
| `title` | the child's nickname | Name in the header. |
| `tab` | `grades` | Tab shown first: `grades`, `homework`, `lessons` or `life`. |
| `grades` | `5` | Grades shown before "show more". `0` shows them all. |
| `class_range` | `false` | Also show the class's highest and lowest grade, and the range of the subject averages. |
| `hide_average` | `false` | Hide the indicative average tile and the trend. |

Several children: one card per child, each pointing at one of that child's sensors.

The card finds sensors by their role, not by their entity id, so renaming an entity or a
`_2` suffix does not break it.

## Good to know

- **The average is indicative.** When PRONOTE gives no overall average, the library behind
  the integration computes one: a plain mean of the subject lines, without coefficients,
  where each sub-subject counts as a subject. The card cannot tell the two apart. Hide it
  with `hide_average: true`.
- **Only the latest grades.** The integration passes the 11 latest grades of the period to
  Home Assistant, even when the period has more.
- **Past periods** come from sensors the integration creates for the earlier trimesters or
  semesters of the same kind as the current one (none for mi-semestres). In the first
  period of the year there are none, and the list is not shown.
- **Empty grades?** Some schools declare several kinds of periods (trimestres, semestres,
  mi-semestres) and grade in only one of them, while PRONOTE reports another as the current
  one. The grades are then empty in Home Assistant although the app shows them. That is
  decided by the integration, not by the card.
- **"New" grades are remembered per browser.** The card keeps the grades it has shown in the
  browser's storage, so a phone and a computer each have their own "new". The first visit
  marks nothing, since every grade would be new.
- **A day opened from the week has no lunch break**: the integration gives one only for today
  and the next school day.
- **The trend needs the recorder.** The curve reads the long-term statistics Home Assistant
  keeps for the overall average sensor (integration 2.9 or newer). They are kept by default.
  If your `recorder:` excludes the Pronote sensors with a glob (`sensor.pronote_*`) or the
  whole `sensor` domain, list that one sensor under `include`, and the rest stays excluded:
  ```yaml
  recorder:
    include:
      entities:
        - sensor.pronote_jane_doe_overall_average
    exclude:
      entity_globs:
        - sensor.pronote_*
  ```
  If it is excluded by name under `exclude: entities:`, remove it from there instead: with
  only entity lists, an `include` makes the recorder keep nothing but what it lists.
  A period of another kind than the current one (a semester while the current period is a
  trimester) has its own average sensor (`..._overall_average_semestre_1`): record that one
  too to get its curve while it runs. Once over, such a period has no curve.
  The curve starts on the day recording starts, and fills in from there. The change on the
  tile compares with the latest day at least a week back.
- **Messages are listed, not opened**: the integration gives each discussion's subject,
  author and unread count, but no date, no text and no link. Read them in PRONOTE. A school
  that closes the messaging tab to parents leaves the sensor unavailable (hass-pronote
  2.9.1), and the card then shows no messaging section.
- **Homework "done" is read-only**: the card shows what PRONOTE says, it cannot tick an item.
- **Attachments are not linked**: their PRONOTE links expire within hours, so the card only
  says there is one.

## Development

No build step. `dist/pronote-card.js` is the card.

```sh
node --check dist/pronote-card.js
node test/run.mjs
```

## License

MIT
