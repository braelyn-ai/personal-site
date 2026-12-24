import './clubDashboard.css';
import { actions, eggs, plans, zones, type Plan } from '../dev/src/club/places';
import { attachMap, count, elapsed, mapShell, measures, type HeatCells, type Measure } from './clubMap';

type Ranking = Record<string, [value: number, reach: number]>;
export type Device = 'all' | 'desktop' | 'touch';
export interface ClubReport {
  visits: number; visible_ms: number; active_ms: number; walk_cm: number;
  interactions: number; interacted: number; explorers: number; finders: number;
  durations: number[]; duration_cuts: number[];
  explorer_durations: number[]; explorer_active_ms: number; explorer_visible_ms: number;
  explorer_median_ms: number | null; explorer_away_ms: number;
  after_stand_ms: number; after_stand_visits: number;
  zones: Ranking; actions: Ranking; moves: Ranking; eggs: Record<string, [number]>;
  cells: HeatCells; daily: Ranking; device: Device; days: number; today: string;
}

const devices = { all: 'All devices', desktop: 'Desktop', touch: 'Mobile' };
let plan: Plan = 'club';
let measure: Measure = 'time';
let crisp = false;
let durationGroup: 'all' | 'stood' = 'all';

const percent = (n: number, d: number) => !d ? '–' : (n/d).toLocaleString('en-US', {style:'percent', maximumFractionDigits:1});
const average = (n: number, d: number) => d ? elapsed(n/d) : '–';
const title = (names: Record<string, string>, k: string) => Object.prototype.hasOwnProperty.call(names,k) ? names[k] : 'Other';
const section = (name: string, label: string) => `<div class="club-head"><h2>${name}</h2><span>${label}</span></div>`;
function choices(key: string, labels: Record<string,string>, selection: string, name: string) {
  return `<div class="switches" role="group" aria-label="${name}">${Object.entries(labels).map(([v,label]) =>
    `<button data-${key}="${v}" aria-pressed="${v===selection}">${label}</button>`).join('')}</div>`;
}

function heatmap() {
  const floors = Object.fromEntries(Object.entries(plans).map(([k,p]) => [k,p.name]));
  return `<section class="atlas">
    <div class="club-head"><h2>Heatmap</h2>${choices('map',floors,plan,'Floor plan')}</div>
    <div class="map-controls">${choices('measure',measures,measure,'Map metric')}
      <button class="grid-button" data-grid="true" aria-pressed="${crisp}">Grid</button></div>
    ${mapShell(plan)}
    <p class="club-note">Select a 0.5 m square to pin it. Each pass counts an entry into the square. A visit counts once, even on a return. Colour uses a log scale from zero to the peak on this map.</p>
  </section>`;
}

function areas(data: ClubReport) {
  const ranked = Object.entries(zones).map(([k,name]) => ({name, values: data.zones[k] ?? [0,0]}))
    .sort((a,b) => b.values[0]-a.values[0]);
  const peak = ranked[0].values[0] || 1;
  return `<section class="areas">
    ${section('Time by area','Active time')}
    <table><thead><tr><th>Area</th><th>Visits</th><th>Total</th><th>Per visit</th></tr></thead>
    <tbody>${ranked.map(({name,values:[ms,reach]}) => `<tr>
      <td><span class="meter" style="--pct:${100*ms/peak}%"></span>${name}</td>
      <td>${count(reach)}</td><td>${elapsed(ms)}</td><td>${average(ms,reach)}</td>
    </tr>`).join('')}</tbody></table>
    <p class="club-note">Averages include only visits that reached each area.</p>
  </section>`;
}

function bars(labels: string[], values: number[], total: number) {
  const peak = Math.max(...values,1);
  return labels.map((name,i) => `<div class="histogram">
    <span>${name}</span><div><i style="width:${values[i]*100/peak}%"></i></div>
    <b>${count(values[i])}</b><span>${percent(values[i], total)}</span>
  </div>`).join('');
}

function explorerSummary(data: ClubReport) {
  const { explorers, visits, after_stand_visits: timed } = data;
  const n = data.explorer_durations.reduce((a,b) => a+b, 0);
  const reach = count(explorers)+' of '+count(visits)+' visits · '+percent(explorers,visits);
  const head = section('Visits where someone stood up',reach);
  if (!n) return `<section class="explorer-summary">${head}
    <p class="club-note">${explorers ? 'These visits predate the timing breakdown.' : 'No one stood up in this selection.'}</p>
  </section>`;
  const times = [
    ['Avg. active',average(data.explorer_active_ms,n)],
    ['Median active',data.explorer_median_ms === null ? '–' : elapsed(data.explorer_median_ms)],
    ['Avg. visible',average(data.explorer_visible_ms,n)],
    ['Avg. exploring',average(data.explorer_away_ms,n)],
    ['Avg. after standing',average(data.after_stand_ms,timed)],
  ];
  const coverage = n === explorers ? '' : ` Timing data covers ${count(n)} of these visits.`;
  const after = timed
    ? `For ${count(timed)} ${timed === 1 ? 'visit' : 'visits'}, we also measured active time from the first stand, including returns to the desk.`
    : 'No first-stand timings yet.';
  return `<section class="explorer-summary">${head}
    <div class="club-kpis">${times.map(([name,value]) =>
      `<div><span>${name}</span><strong>${value}</strong></div>`).join('')}</div>
    <p class="club-note">Exploring counts active time away from the desk in the club and warehouse. ${after}${coverage}</p>
  </section>`;
}

function durations(data: ClubReport) {
  const cuts = data.duration_cuts.map(c=>c<60?c+'s':(c/60)+'m');
  const labels = ['Under '+cuts[0], ...cuts.slice(1).map((s,i)=>cuts[i]+' – '+s),cuts[cuts.length-1]+'+'];
  const group = data.explorer_durations ? durationGroup : 'all';
  const values = group === 'all' ? data.durations : data.explorer_durations;
  const total = values.reduce((a,b) => a+b,0);
  const controls = data.explorer_durations ? choices('duration',{all:'All visits',stood:'Stood up'},group,'Visit duration group') : '';
  return `<section class="visit-durations">
    <div class="club-head"><h2>Active time per visit</h2>${controls}</div>
    ${total ? bars(labels,values,total) : '<p class="club-note">No timed visits in this selection.</p>'}
  </section>`;
}

function history(data: ClubReport) {
  const day = 86_400_000;
  const end = Date.parse(data.today+'T00:00:00Z');
  const first = Object.keys(data.daily).sort()[0] || data.today;
  const start = data.days ? end - (data.days-1)*day : Date.parse(first+'T00:00:00Z');
  const monthly = end - start >= 120*day;
  const grouped = new Map<string, number>();
  for (let t=start;t<=end;t+=day) {
    const date = new Date(t).toISOString().slice(0,10);
    const key = monthly ? date.slice(0,7)+'-01' : date;
    grouped.set(key, (grouped.get(key) || 0)+(data.daily[date]?.[0] || 0));
  }
  const points = [...grouped];
  if (!points.length) return '';
  const peak = Math.max(...grouped.values(),1);
  const fmt = (date: string) => new Date(date+'T00:00:00Z').toLocaleDateString('en-US',
    {month:'short',day:monthly ? undefined:'numeric',year:'numeric',timeZone:'UTC'});
  return `<section>
    ${section(monthly ? 'Monthly visits' : 'Daily visits','UTC')}
    <div class="visit-trend">${points.map(([date,n]) =>
      `<div title="${fmt(date)} · ${count(n)} visits"><span style="height:${Math.max(1,100*n/peak)}%"></span></div>`).join('')}</div>
    <div class="trend-axis"><span>${fmt(points[0][0])}</span><span>${points.length>1 ? fmt(points[points.length-1][0]) : ''}</span></div>
  </section>`;
}

function ranking(heading: string, subtitle: string, rows: [string,number,number][], visits: number, unit: string, limit = 8) {
  rows.sort((a,b) => b[1]-a[1]);
  const peak = rows[0]?.[1] || 1;
  const header = `<thead><tr><th>${unit}</th><th>Total</th><th>Visits</th><th>Reach</th></tr></thead>`;
  const body = rows.map(([name,total,reach]) => `<tr>
    <td><span class="meter" style="--pct:${100*total/peak}%"></span>${name}</td>
    <td>${count(total)}</td><td>${count(reach)}</td><td>${percent(reach,visits)}</td>
  </tr>`);
  return `<section>
    ${section(heading,subtitle)}
    ${!body.length ? '<p class="club-note">No activity yet.</p>' : `<table>${header}<tbody>${body.slice(0,limit).join('')}</tbody></table>
    ${body.length>limit ? `<details data-k="${heading}"><summary>${body.length-limit} more</summary>
      <table>${header}<tbody>${body.slice(limit).join('')}</tbody></table></details>` : ''}`}
  </section>`;
}

function discoveries(data: ClubReport) {
  const rows = Object.entries(eggs).map(([k,name]) => ({name,n:data.eggs[k]?.[0] || 0})).sort((a,b)=>b.n-a.n);
  return `<section>
    ${section('Easter eggs',count(data.finders)+' visits with a new find')}
    <table><thead><tr><th>Discovery</th><th>Finds</th><th>Reach</th></tr></thead>
    <tbody>${rows.map(({name,n}) => `<tr><td>${name}</td><td>${count(n)}</td><td>${percent(n,data.visits)}</td></tr>`).join('')}</tbody></table>
    <p class="club-note">Only newly unlocked eggs count. Previously collected eggs stay on the visitor’s device.</p>
  </section>`;
}

export function clubDashboard(data: ClubReport) {
  const v = data.visits;
  const distance = data.walk_cm / 100;
  const dist = (n: number) => n >= 1000 ? (n/1000).toFixed(1)+' km' : count(Math.round(n))+' m';
  const actionsRanked = Object.entries(actions).map<[string,number,number]>(([k,name]) =>
    [name,...(data.actions[k] ?? [0,0])]);
  const transitions = Object.entries(data.moves).map<[string,number,number]>(([k,pair]) =>
    [k.split('>').map(key=>title(zones,key)).join(' → '),...pair]);
  return `<div class="club-report">
    <div class="club-toolbar">
      ${choices('device',devices,data.device,'Device class')}
      <button class="link" data-export="club" ${!v?'disabled':''}>Export data ↓</button>
    </div>
    <div class="club-kpis">
    ${[['Visits',count(v), count(data.explorers)+' stood up'],
       ['Avg. active',average(data.active_ms,v),elapsed(data.active_ms)+' total'],
       ['Avg. visible',average(data.visible_ms,v),elapsed(data.visible_ms)+' total'],
       ['Distance walked',dist(distance),v ? dist(distance/v)+' per visit' : '–'],
       ['Interactions',count(data.interactions),count(data.interacted)+' visits']].map(([name,value,note]) =>
      `<div><span>${name}</span><strong>${value}</strong><small>${note}</small></div>`).join('')}
    </div>
    ${v ? '' : '<p class="club-empty">No recorded visits in this selection. The maps will fill in as people explore the club.</p>'}
    ${v && data.explorer_durations ? explorerSummary(data) : ''}
    <div class="overview-split">${heatmap()}${areas(data)}</div>
    <div class="detail-split">
      ${history(data)}
      ${durations(data)}
      ${ranking('Interactions',count(data.interactions)+' total',actionsRanked,v,'Action',12)}
      ${discoveries(data)}
    </div>
    ${ranking('Movement between areas','Direct transitions',transitions,v,'Route',8)}
    <p class="club-note about">A visit starts when the club loads at / or /dev/. Visible time excludes hidden tabs. Active time pauses after a minute without input or movement. Distances include guided walks. The maps use each visitor’s standing or seated position, excluding the entrance screen, visual sequences and the Backrooms. Reach is the share of visits that triggered the action. Refresh to see new activity.</p>
  </div>`;
}

export function mountClub(root: HTMLElement, data: ClubReport) {
  const draw = () => attachMap(root,data.cells,plan,measure,crisp);
  draw();
  const report = root.querySelector<HTMLElement>('.club-report')!;
  report.onclick = e => {
    const button = (e.target as Element).closest('button');
    if (!button) return;
    if (button.dataset.duration) {
      durationGroup = button.dataset.duration === 'stood' ? 'stood' : 'all';
      report.querySelector('.visit-durations')!.outerHTML = durations(data);
      report.querySelector<HTMLButtonElement>(`[data-duration="${durationGroup}"]`)?.focus({ preventScroll:true });
      return;
    }
    if (button.dataset.export) {
      const file = new Blob([JSON.stringify({ ...data, plans, action_names: actions, area_names: zones, egg_names: eggs },null,2)], { type:'application/json' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(file);
      link.download = `club-${data.today}-${data.days||'all'}-${data.device}.json`;
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),1000);
      return;
    }
    const key = button.dataset.map ? 'map' : button.dataset.measure ? 'measure' : button.dataset.grid ? 'grid' : '';
    if (!key) return;
    if (key==='map') plan = button.dataset.map as Plan;
    else if (key==='measure') measure = button.dataset.measure as Measure;
    else crisp = !crisp;
    const element = report.querySelector<HTMLElement>('.atlas')!;
    element.outerHTML = heatmap();
    draw();
    report.querySelector<HTMLButtonElement>(`[data-${key}="${button.dataset[key]}"]`)?.focus({ preventScroll:true });
  };
}
