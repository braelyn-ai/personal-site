import { expect, test } from 'bun:test'
import { clubDashboard, type ClubReport } from '../src/clubDashboard'

// Four people stood up. Three visits still have duration data, and only
// the most recent one has a timestamp for the first stand.
const report: ClubReport = {
    device: 'all', days: 1, today: '2026-12-24',
    visits: 20, active_ms: 650000, visible_ms: 680000, walk_cm: 0,
    interactions: 4, interacted: 4, explorers: 4, finders: 0,
    duration_cuts: [10,30,60,180,600,1800], durations: [0,16,1,1,1,0,0],
    explorer_durations: [0,0,1,1,1,0,0], explorer_active_ms: 480000,
    explorer_median_ms: 120000, explorer_visible_ms: 510000, explorer_away_ms: 270000,
    after_stand_visits: 1, after_stand_ms: 60000,
    zones: {}, actions: {}, moves: {}, eggs: {}, cells: {}, daily: {},
}

test('stand-up metrics use the visits covered by each timer', () => {
    const html = clubDashboard(report)
    expect(html).toContain('4 of 20 visits · 20%')
    expect(html).toContain('Timing data covers 3 of these visits.')
    expect(html).toContain('For 1 visit,')
    for (const [label, value] of [
        ['Avg. active', '2m 40s'], ['Median active', '2m 00s'],
        ['Avg. visible', '2m 50s'], ['Avg. exploring', '1m 30s'],
        ['Avg. after standing', '1m 00s'],
    ]) expect(html).toContain(`<span>${label}</span><strong>${value}</strong>`)
    expect(html).toContain('data-duration="stood"')
})

test('missing timers never appear as short stays', () => {
    const html = clubDashboard({...report, after_stand_visits: 0, after_stand_ms: 0})
    expect(html).toContain('Avg. after standing</span><strong>–</strong>')
    expect(html).toContain('No first-stand timings yet.')
    const legacy = {...report, explorer_durations: [0,0,0,0,0,0,0], explorer_median_ms: null}
    expect(clubDashboard(legacy)).toContain('These visits predate the timing breakdown.')
    expect(clubDashboard({...legacy, explorers: 0})).toContain('No one stood up in this selection.')
})
