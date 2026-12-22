import { cellId, plans, type Plan } from '../dev/src/club/places';

export type HeatCells = Record<string, [milliseconds: number, passes: number, visits: number]>;
export const measures = { time: 'Time spent', passes: 'Passes', reach: 'Visits', average: 'Avg. time' };
export type Measure = keyof typeof measures;

export const count = (n: number) => n.toLocaleString('en-US');
export function elapsed(ms: number) {
  if (ms > 0 && ms < 1000) return ms < 100 ? '<0.1s' : (ms / 1000).toFixed(1) + 's';
  const s = Math.round(ms / 1000);
  if (s < 60) return s + 's';
  if (s < 3600) return Math.floor(s / 60) + 'm ' + String(s % 60).padStart(2, '0') + 's';
  return Math.floor(s / 3600) + 'h ' + String(Math.floor(s / 60) % 60).padStart(2, '0') + 'm';
}

export function intensity([ms, passes, visits]: HeatCells[string], measure: Measure) {
  return measure === 'time' ? ms : measure === 'passes' ? passes : measure === 'reach' ? visits : ms / (visits || 1);
}

const times = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('');
const label = (x: number, y: number, name: string) => `<text x="${x}" y="${y}">${name}</text>`;
const rect = (x: number, y: number, w: number, h: number, r = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;

// One SVG unit is 5 cm. Club coordinates are (z+4, 48-x) scaled by 2.5.
// Warehouse coordinates are (x+9.5, z+18.5) scaled by 20 on both levels.
function drawing(plan: Plan) {
  if (plan === 'club') return `
    <path class="walls" d="M5 7H424V233H216V305H199V233H5Z"/>
    <path d="M32 46H66V194H32 M7 98H23V142H7 M240 35H310V205H240
      M312 36V95M312 145V204 M341 32V208 M418 60H390V180H418"/>
    ${[13, 199].map(y => `<g transform="translate(35 ${y})">${rect(0,0,72,28)}
       ${times(15, i => `<path d="M${4.5*(i+1)} 0v28"/>`)}</g>`).join('')}
    ${[37, 203].map(y => times(3, i => rect(126+60*i,y-4,8,8,1))).join('')}
    ${[55,159].map(y => rect(251,y,18,26,2) + rect(255,y+4,10,18,1)).join('')}
    ${rect(74,97,24,46,1)}${rect(70,93,32,54,2)}
    ${rect(257,94,12,52,1)}${rect(259,96,8,13)}${rect(259,131,8,13)}
    ${times(4,i => rect(390,60+i*30,28,30))}${times(5,i => rect(344,54+28*i,9,16,3))}
    ${label(32,117,'Desk')}${label(46,153,'Gallery')}${label(86,123,'Podium')}
    ${label(176,123,'Dance floor')}${label(277,123,'DJ booth')}${label(373,123,'WC')}
    ${label(71,30,'Stairs')}${label(71,216,'Stairs')}${label(207,275,'Passage')}
    <path d="M207 282v15m-4-4 4 4 4-4"/>`;
  const steps = `${rect(3,142,36,120)}
      ${times(17, i=> `<path d="M3 ${148.7+i*6.66}h36"/>`)}`;
  if (plan === 'loft') return `
    <path class="walls" d="M3 262V6H173V110H106V143H39V262Z"/>
    <path d="M3 110H48 M68 110H173 M22 6V51H45 M69 6V51H57"/>
    ${steps}${rect(4,58,14,44)}${rect(85,10,40,52,2)}
    ${rect(87,12,17,10,2)}${rect(106,12,17,10,2)}
    ${rect(155,49,14,32,1)}${rect(72,10,10,10)}${rect(129,10,10,10)}
    ${label(45,28,'Bath')}${label(31,82,'Closet')}${label(111,76,'Bedroom')}
    ${label(60,129,'Landing')}${label(21,205,'Stairs')}`;
  return `
    <path class="walls" d="M3 368V6H173V110H377V368Z"/>
    <path d="M3 110H59 M151 110H173 M6 28H167V8H6Z"/>
    ${rect(66,50,68,31,2)}${rect(156,30,15,17,1)}${label(96,68,'Kitchen')}
    ${steps}${label(21,206,'Stairs')}${rect(43,142,12,99,1)}${label(21,315,'Hi-fi')}
    ${rect(73,275,37,67,3)}${rect(52,291,19,32,4)}${rect(7,271,17,70,2)}
    ${label(78,313,'Lounge')}${rect(218,162,20,9,2)}
    ${[186,223].map(x => `<g transform="translate(${x} 141) rotate(31)">${rect(-4,-20,8,40,3)}
      ${rect(-6,-9,12,20,4)}<path d="M-9 10h18"/></g>`).join('')}
    ${label(202,177,'Street bikes')}${rect(249,112,123,12)}${rect(362,186,14,84)}
    ${label(316,144,'Workbench')}
    <g transform="translate(235 255) rotate(55)">
      ${rect(-17,-44,34,88,7)}${rect(-15,-24,30,42,4)}
      <path d="M-15-9H15M-15 9H15M-30 0H30"/>${rect(-34,-6,5,12)}${rect(29,-6,5,12)}
    </g>${label(235,258,'RX-7')}
    ${[302,318].map((y,i)=>`<g transform="translate(${331+i*7} ${y}) rotate(104)">${rect(-4,-21,8,42,2)}
      <path d="M-8 9H8"/></g>`).join('')}
    ${rect(246,354,72,12)}${rect(334,343,39,14)}
    ${label(329,290,'Supermotos')}${label(192,356,'Entry')}`;
}

const palette = [
  [91, 61, 219], [126, 78, 250], [199, 66, 207], [244, 79, 132], [255, 146, 76], [255, 226, 116], [255, 253, 211],
];

export function mapShell(plan: Plan) {
  const { cols, rows, name } = plans[plan];
  const w = plan === 'loft' ? 190 : cols * 10, h = plan === 'loft' ? 270 : rows * 10;
  return `<div class="plan-field">
    <div class="footprint ${plan}" style="aspect-ratio:${w}/${h};--cols:${w/10};--rows:${h/10}"
        tabindex="0" role="group" aria-label="${name} heatmap. Use arrow keys to inspect a square and Home to return to the busiest one.">
      <canvas width="${w}" height="${h}" aria-hidden="true"></canvas>
      <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${name} floor plan">${drawing(plan)}</svg>
      <span class="probe" hidden></span>
    </div>
    <div class="key"><span>0</span><i></i><span data-peak></span></div>
    <span class="ruler"><span>1 m</span></span>
  </div>
  <div class="probe-stats" aria-live="polite"></div>`;
}

// Use a bounded kernel for the glow. An isolated cell cannot flood the whole
// map. The overlay and the inspector always use the exact underlying grid.
function drawHeat(canvas: HTMLCanvasElement, values: number[], peak: number, crisp: boolean) {
  const ctx = canvas.getContext('2d');
  if (!ctx || !peak) return;
  const w = canvas.width, h = canvas.height;
  const field = new Float32Array(w * h);
  const weights = new Float32Array(w * h);
  const buffer = ctx.createImageData(w,h);
  const radius = crisp ? 5 : 19;
  values.forEach((value,i) => {
    if (!value) return;
    const cx = (i % (w / 10)) * 10 + 5, cy = Math.floor(i / (w / 10)) * 10 + 5;
    const k = Math.log1p(value / peak * 10000) / Math.log1p(10000);
    for (let y = Math.max(0,cy-radius); y < Math.min(h,cy+radius); y++) {
      for (let x = Math.max(0,cx-radius); x < Math.min(w,cx+radius); x++) {
        const d2 = (x-cx+.5) ** 2 + (y-cy+.5) ** 2;
        const weight = crisp ? 1 : Math.exp(-d2 / 87);
        field[y*w+x] += k * weight;
        weights[y*w+x] += weight;
      }
    }
  });
  field.forEach((t,i) => {
    if (t <= 0) return;
    // Normalise overlapping kernels in busy areas, leaving the edge of a
    // path soft without creating a separate bright dot at every cell centre.
    t = Math.min(1,t / Math.max(1, weights[i]));
    const p = t * (palette.length-1);
    const a = Math.min(Math.floor(p),palette.length-2);
    for (let j=0; j<3; j++) buffer.data[i*4+j] = palette[a][j]+(palette[a+1][j]-palette[a][j])*(p-a);
    buffer.data[i*4+3] = 241 * Math.min(1, Math.pow(t*1.6,.6));
  });
  ctx.putImageData(buffer,0,0);
}

export function attachMap(root: HTMLElement, cells: HeatCells, plan: Plan, measure: Measure, crisp: boolean) {
  const map = root.querySelector<HTMLElement>('.footprint')!;
  const canvas = map.querySelector('canvas')!;
  const probe = map.querySelector<HTMLElement>('.probe')!;
  const stats = root.querySelector<HTMLElement>('.probe-stats')!;
  const cols = canvas.width/10, rows = canvas.height/10;
  const bin = (i: number) => cells[cellId(plan, i % cols, Math.floor(i/cols))];
  const values = Array.from({ length: cols * rows }, (_,i) => bin(i) ? intensity(bin(i),measure) : 0);
  const peak = Math.max(...values), hottest = values.indexOf(peak);
  root.querySelector<HTMLElement>('[data-peak]')!.textContent =
    (measure === 'time' || measure === 'average') ? elapsed(peak) : count(peak);
  drawHeat(canvas,values,peak,crisp);
  if (!peak) {
    stats.textContent = 'No activity on this map for the selected period and device.';
    return;
  }
  let target = hottest, pinned = -1;
  function show(i: number) {
    target = i;
    const x = i % cols, y = Math.floor(i / cols);
    probe.hidden = false;
    probe.style.left = 100*x/cols + '%';
    probe.style.top = 100*y/rows + '%';
    const [ms,passes,visits] = bin(i) ?? [0,0,0];
    stats.innerHTML = `<span>${pinned===i?'Pinned':i===hottest?'Peak':'Cell'} <b>${x+1} · ${y+1}</b></span>
      <span>Time <b>${elapsed(ms)}</b></span><span>Passes <b>${count(passes)}</b></span>
      <span>Visits <b>${count(visits)}</b></span><span>Avg. <b>${elapsed(ms/(visits||1))}</b></span>`;
  }
  function pointer(e: PointerEvent) {
    const rect = map.getBoundingClientRect();
    const x = Math.max(0, Math.min(cols - 1, Math.floor((e.clientX-rect.left)*cols/rect.width)));
    const y = Math.max(0, Math.min(rows - 1, Math.floor((e.clientY-rect.top)*rows/rect.height)));
    return y*cols+x;
  }
  map.onpointermove = e => { if (pinned < 0 && target !== pointer(e)) show(pointer(e)); };
  map.onpointerleave = () => { if (pinned < 0) show(hottest); };
  map.onpointerdown = e => {
    const i = pointer(e);
    pinned = pinned === i ? -1 : i;
    show(i);
  };
  map.onkeydown = e => {
    let i = target;
    if (e.key === 'Home' || e.key === 'Escape') { pinned = -1; show(hottest); e.preventDefault(); return; }
    if (e.key === 'ArrowUp') i = Math.max(i-cols, i % cols);
    else if (e.key === 'ArrowDown') i = Math.min(i+cols,(rows-1)*cols+i%cols);
    else if (e.key === 'ArrowLeft') i -= Number(i%cols>0);
    else if (e.key === 'ArrowRight') i += Number(i%cols<cols-1);
    else return;
    e.preventDefault();
    pinned = i;
    show(i);
  };
  show(hottest);
}
