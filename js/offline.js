// What comes over ahead of time, so that every page and the next lessons open at once, on a slow connection and with none. The service
// worker (sw.js) does the fetching, one file after the other, and stays out of the way of whatever is on screen. The order
// is js/offline-order.js.
import { D, nextId } from './core.js';
import { inCamp } from './camp.js';
import { order } from './offline-order.js';

const net = () => globalThis.navigator?.connection;
let list = null, ready = '', timer = 0;
export async function ahead() {
  const sw = navigator.serviceWorker; if (!sw?.controller || net()?.saveData) return;
  const camp = inCamp(), id = nextId()?.split('.')[0], at = Math.max(0, D.units.findIndex(u => u.id === id)), key = camp ? 'camp' : at + '/' + net()?.type; if (ready === key) return;
  list ||= await fetch('data/files.json').then(r => r.json()).catch(() => null); if (!list) return;
  const type = net()?.type, far = type === 'wifi' || type === 'ethernet' ? 99 : type ? 2 : 6;   // a phone that does not say how it is connected: a middle way
  sent = key; sw.controller.postMessage({ fill: order(list.packs, { units: D.units, at, camp, far }) });
}
let sent = '';
export function start() {
  const sw = navigator.serviceWorker; if (!sw) return;
  sw.addEventListener('message', e => { if (e.data === 'ready') ready = sent; });
  sw.addEventListener('controllerchange', () => setTimeout(ahead, 3000));
  timer ||= setInterval(() => { if (!document.hidden) ahead().catch(() => {}); }, 60000);
  addEventListener('online', () => ahead().catch(() => {}));
  navigator.storage?.persist?.().catch(() => {});
  ahead().catch(() => {});
}
