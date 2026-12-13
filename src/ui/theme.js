// Shared toy-box look for every screen: cream card, chunky drop edge, orange paint.
export function css(id, text) {
  if (!document.getElementById(id)) document.head.insertAdjacentHTML('beforeend', `<style id="${id}">${text}</style>`);
}

const svg = (body, box = '0 0 24 24') => `<svg viewBox="${box}" aria-hidden="true">${body}</svg>`;
const line = (d) => svg(`<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`);
export const ICONS = {
  menu: line('M5 7h14M5 12h14M5 17h14'),
  pause: line('M9 6v12M15 6v12'),
  play: svg('<path d="M8 5l11 7-11 7z" fill="currentColor"/>'),
  sun: svg('<circle cx="12" cy="12" r="5" fill="#f2a93b"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" stroke="#f2a93b" stroke-width="2" stroke-linecap="round"/>'),
  moon: svg('<path d="M15 3a9 9 0 1 0 6 14A8 8 0 0 1 15 3z" fill="#6678b8"/>'),
  camera: line('M4 8h4l2-2h4l2 2h4v11H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'),
  horn: line('M4 10v4h3l8 5V5l-8 5zM18 9a4 4 0 0 1 0 6'),
  map: line('M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14'),
  left: line('M15 5l-7 7 7 7'),
  right: line('M9 5l7 7-7 7'),
  up: line('M5 15l7-7 7 7'),
  down: line('M5 9l7 7 7-7'),
  close: line('M6 6l12 12M18 6L6 18'),
};

// little side views of the four toys, facing right
const wheels = (a, b) => [a, b].map((x) => `<circle cx="${x}" cy="27" r="6" fill="#2f2a30"/><circle cx="${x}" cy="27" r="2.4" fill="#efe6cd"/>`).join('');
const glass = '#bfe0e6';
const car = (body) => svg(body, '0 0 64 36');
export const CARS = [
  { id: 'pickup', name: 'Pickup', blurb: 'Quick and willing', icon: car(`<path d="M3 15h25v-9h16l8 10 9 2v10H3z" fill="#e2671f"/><path d="M31 9h11l6 8H31z" fill="${glass}"/>${wheels(15, 49)}`) },
  { id: 'taxi', name: 'Taxi', blurb: 'Nippy and sharp', icon: car(`<path d="M4 18l12-2 7-9h19l9 9 9 3v9H4z" fill="#cf3f34"/><path d="M21 16l5-7h7v7zM36 9h5l6 7H36z" fill="${glass}"/><rect x="27" y="3" width="10" height="4" rx="1.5" fill="#f6c445"/>${wheels(16, 49)}`) },
  { id: 'bus', name: 'Mini Bus', blurb: 'Big, calm, steady', icon: car(`<rect x="3" y="5" width="58" height="23" rx="7" fill="#eadbae"/><rect x="3" y="19" width="58" height="4" fill="#bf2f2c"/><path d="M9 9h10v8H9zM22 9h10v8H22zM35 9h10v8H35zM48 9h8l3 8H48z" fill="${glass}"/>${wheels(15, 49)}`) },
  { id: 'camper', name: 'Camper', blurb: 'Takes its time', icon: car(`<path d="M3 8q0-4 4-4h38q6 0 7 6l1 6 8 3v9H3z" fill="#e6e2d4"/><path d="M3 20h58v5H3z" fill="#4f93b4"/><path d="M9 9h12v8H9zM26 9h9v8h-9zM42 9h8l1 8h-9z" fill="${glass}"/>${wheels(15, 49)}`) },
];

css('ui-theme', `
:root{--cream:#f8f1e1;--paper:#fffaf0;--ink:#3c3228;--soft:#8a7a66;--paint:#e2671f;--paint-dk:#a9470f;--teal:#3f8f8a;--edge:#cdb995}
.ui{font-family:ui-rounded,"SF Pro Rounded","Avenir Next",Nunito,system-ui,sans-serif;color:var(--ink);user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
.ui svg{display:block;width:100%;height:100%}
.ui button{font:inherit;color:inherit;cursor:pointer;border:0;background:var(--paper);border-radius:12px;box-shadow:0 3px 0 var(--edge),inset 0 0 0 1px #fff;font-weight:700;touch-action:manipulation}
.ui button:hover{filter:brightness(1.04)}
.ui button:active{transform:translateY(2px);box-shadow:0 1px 0 var(--edge)}
.ui button:focus-visible,.ui input:focus-visible,.ui select:focus-visible{outline:3px solid var(--teal);outline-offset:2px}
.ui button.on{background:var(--paint);color:#fff;box-shadow:0 3px 0 var(--paint-dk)}
.card{background:var(--cream);border:2px solid #fff;border-radius:18px;box-shadow:0 5px 0 var(--edge),0 12px 28px #2a1c1033}
kbd{background:#fff;border-radius:6px;padding:1px 6px;box-shadow:0 2px 0 var(--edge);font:inherit;font-weight:700;white-space:nowrap}
`);
