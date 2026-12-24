/* Makes the balance app work without internet. Written by tools/make-sw.mjs; do not edit sw.js by hand. */
const CACHE = 'balance-files', FILES = {
  "cards/bridge.webp": '84867b374b94',
  "cards/crane.webp": 'f823ff4c6d32',
  "cards/ferry.webp": 'a65a00c4b8f0',
  "cards/rocket.webp": 'f1dbcbc95840',
  "fonts/andika-cyrillic-400-normal.woff2": 'e47365ddff65',
  "fonts/andika-cyrillic-700-normal.woff2": '19c12d02bdbf',
  "fonts/andika-latin-400-normal.woff2": 'dd6bb7266c94',
  "fonts/andika-latin-700-normal.woff2": '61c90acb5f96',
  "icons/icon-192.png": '1fd6a1a2f6eb',
  "icons/icon-512.png": '09d25fb930a0',
  "icons/icon-maskable-512.png": '142298c01c8d',
  "index.html": 'd312971c15c9',
  "js/blocks.js": 'eea7232d01ba',
  "js/bridge.js": 'f95d67fc283c',
  "js/cars.js": 'c48769284f6b',
  "js/crane.js": '90c38df3985a',
  "js/credits.js": 'cae606566176',
  "js/ferry.js": 'b342e6fd8aea',
  "js/gl.js": 'dc50c7f7a01e',
  "js/grown.js": '5afa7f648188',
  "js/guide.js": '4a00b7219f63',
  "js/home.js": '8d1dec7c10a4',
  "js/house.js": 'c66a297df732',
  "js/input.js": '33037d7b42b1',
  "js/kit.js": '2b270c615bb2',
  "js/levels.js": '5c23d2f0f05f',
  "js/lines.js": 'a4a964f0c099',
  "js/main.js": '8d8fd24d6109',
  "js/play.js": '2ac1dae623c8',
  "js/props.js": '98349fb3878c',
  "js/rocket.js": 'bd99f3afd5a5',
  "js/sound.js": '275a2144214e',
  "js/trees.js": 'e9c60d81dc84',
  "js/ui.js": 'cfba74190830',
  "js/vehicles.js": '1b0f2be7e990',
  "js/voice.js": '38dd4c9c42f2',
  "js/world.js": '4152f18308e6',
  "manifest.webmanifest": 'ed242c037d38',
  "models/b_flat.glb": '24df4a34adac',
  "models/belaz.glb": 'a060b05b9bb7',
  "models/bus.glb": '9990633192be',
  "models/compact.glb": '87373b47e765',
  "models/digger.glb": '054faa01476f',
  "models/fire.glb": 'e7faa09449b3',
  "models/fox.glb": 'dfd110fa681a',
  "models/garbage.glb": 'aaf1fbc1dc39',
  "models/gazel.glb": 'e95829add64f',
  "models/hatch.glb": 'c32d0ae569a6',
  "models/kamaz.glb": '3bb408b6cd1e',
  "models/loader.glb": '6bf25da7e26c',
  "models/minivan.glb": '5c05cfa06a7b',
  "models/mixer.glb": '40f33c1f4dbe',
  "models/owl.glb": 'b2d4714ee751',
  "models/p_cone.glb": 'fa44fb29f9c9',
  "models/p_lights.glb": '6b9d6bb2b9f8',
  "models/p_mixer.glb": '89aa48dd2750',
  "models/p_scaffold.glb": '76393ae79095',
  "models/p_striped.glb": '4cff4826b07b',
  "models/pickup.glb": '9245082b19e5',
  "models/policecar.glb": '3e1a507aa2f3',
  "models/post.glb": '6b0fc608c783',
  "models/racer.glb": 'b75072e44158',
  "models/roller.glb": '6de89f431ecd',
  "models/s_gull.glb": '6500776fba31',
  "models/s_gull2.glb": '67d1cd7c7503',
  "models/s_helmet.glb": 'df657fdc1743',
  "models/s_helmet2.glb": 'b4cea5dc807d',
  "models/s_tug.glb": '1c8390ee78bf',
  "models/school.glb": '9fe94e47007c',
  "models/sedan.glb": 'c1f62ea8e7d4',
  "models/sport.glb": '9859993b352b',
  "models/taxi.glb": 'cf8effa6a843',
  "models/tow.glb": 'cc380891aa6f',
  "models/tractor.glb": '4d8443971596',
  "models/ural.glb": '6624906d719e',
  "models/wagon.glb": '11fa4957d4f1',
  "style.css": '43b3e3009df1',
  "tex/asphalt.webp": '813d9865ca13',
  "tex/asphalt_n.webp": 'a94255ad0a48',
  "tex/concrete.webp": '0daf263d8a38',
  "tex/concrete_n.webp": '01e9261de0a9',
  "tex/corr.webp": 'be206e427d44',
  "tex/corr_n.webp": 'e85fb6fe7fa6',
  "tex/grass.webp": 'adbb1c77a909',
  "tex/grass_n.webp": '5fc862c20437',
  "tex/gravel.webp": '46256539e41e',
  "tex/gravel_n.webp": 'cb14abf8d6fb',
  "tex/light_clear.hdr": 'e252fa3b15b5',
  "tex/light_day.hdr": '1f51ce24108c',
  "tex/light_dusk.hdr": 'd3db6548dda4',
  "tex/pave.webp": '01ca5f6fd710',
  "tex/pave_n.webp": '15d94b0a2faf',
  "tex/planks.webp": '1930b0babc99',
  "tex/planks_n.webp": '7ab43596d520',
  "tex/sky_clear.webp": '29e6f697d038',
  "tex/sky_day.webp": 'd6978c0ee869',
  "tex/sky_dusk.webp": 'fa0cc8e40269',
  "tex/slab.webp": '70add3315f8d',
  "tex/slab_n.webp": '44f466231a52',
  "tex/steel.webp": '84bcf5ce018f',
  "tex/steel_n.webp": 'f7bdbc9c90da',
  "tex/tread.webp": 'c1ad36d97693',
  "tex/tread_n.webp": '204721396787',
  "tex/water_n.webp": 'f666a6e409fe',
  "vendor/LICENSE-three.txt": 'bfe119ea4fd4',
  "vendor/addons/geometries/RoundedBoxGeometry.js": 'c1b7c9bd2cdd',
  "vendor/addons/libs/meshopt_decoder.module.js": '784315b6959c',
  "vendor/addons/loaders/GLTFLoader.js": '67ac5551fdaf',
  "vendor/addons/utils/BufferGeometryUtils.js": 'fda7e946b8e0',
  "vendor/three.core.min.js": '61ba0df005b0',
  "vendor/three.module.min.js": 'e2b5ee6bccd3',
  "voice/en/balance1.mp3": '5797c54d556b',
  "voice/en/bridge1.mp3": '219a53e7f8dd',
  "voice/en/count1.mp3": 'f7870cd5ab0e',
  "voice/en/crane1.mp3": 'f96ea942bdaa',
  "voice/en/crane2.mp3": '4e1123d2c6fe',
  "voice/en/ferry1.mp3": 'cb9b0f259b18',
  "voice/en/ferry2.mp3": '9396465144e0',
  "voice/en/home1.mp3": '9a966eec2ee5',
  "voice/en/rocket1.mp3": '55f02fe204f7',
  "voice/en/sums1.mp3": 'c374f0171561',
  "voice/en/sums2.mp3": '202cc3509d44',
  "voice/en/sums3.mp3": '56dbe3a12438',
  "voice/en/sums4.mp3": '20f76a4d8e75',
  "voice/en/sums5.mp3": '3ef1919458d4',
  "voice/ru/balance1.mp3": '29e337c9c591',
  "voice/ru/bridge1.mp3": '1e3cc7493dad',
  "voice/ru/count1.mp3": 'e7b10c44093c',
  "voice/ru/crane1.mp3": '671d69fa4d82',
  "voice/ru/crane2.mp3": 'ffbc27382fd5',
  "voice/ru/crane3.mp3": '75c65a91a42c',
  "voice/ru/ferry1.mp3": '6c5143fbfc34',
  "voice/ru/ferry2.mp3": '317760c28bbf',
  "voice/ru/ferry3.mp3": '830bb7fa9713',
  "voice/ru/home1.mp3": 'c0eb70fbd69e',
  "voice/ru/rocket1.mp3": '6f3c3864845a',
  "voice/ru/sums1.mp3": '8b9292aaabe4',
  "voice/ru/sums2.mp3": '11d5ef5f39f3',
  "voice/ru/sums3.mp3": '81265e999217',
  "voice/ru/sums4.mp3": 'fbc46dbab28a',
  "voice/ru/sums5.mp3": '0838d5357680',
  "voice/ru/sums6.mp3": 'a0bcdeb8c57f',
  "voice/ru/sums7.mp3": '75d37bf381d6',
  "voice/voice.json": '724f0b53da3d'
};
const names = Object.keys(FILES), base = self.registration.scope, key = f => `${base}@${FILES[f]}/${f}`; // the version is part of the path: the worker of the main app looks through all caches and ignores what follows a “?”
let done = 0, ok = false, bad = false, busy = false;
const tell = async () => { for (const c of await self.clients.matchAll({ includeUncontrolled: true })) if (c.url.startsWith(base)) c.postMessage({ balance: { n: done, of: names.length, ok, bad } }); };
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
/** fetch one file and keep it only if it is exactly the version in the list */
async function keep(cache, f) {
  if (await cache.match(key(f))) return;
  for (let t = 0; ; t++) {
    try {
      const r = await fetch(base + f, { cache: t ? 'reload' : 'no-cache' }); if (!r.ok) throw new Error(f + ' ' + r.status); const b = await r.arrayBuffer();
      if (!hex(await crypto.subtle.digest('SHA-256', b)).startsWith(FILES[f])) throw new Error(f + ' is another version');
      await cache.put(key(f), new Response(b, { headers: { 'content-type': r.headers.get('content-type') || 'application/octet-stream', 'content-length': b.byteLength } })); return;
    } catch (e) { if (t >= 2) throw e; await new Promise(r => setTimeout(r, 800 * (t + 1))); }
  }
}
async function fill() {
  const cache = await caches.open(CACHE), todo = names.slice(); done = 0; bad = false; busy = true; let told = 0;
  const work = async () => { while (todo.length) { await keep(cache, todo.shift()); done++; if (Date.now() - told > 400) { told = Date.now(); tell(); } } };
  try { await Promise.all([work(), work(), work(), work()]); ok = true; } catch (e) { bad = true; throw e; } finally { busy = false; await tell(); }
}
self.addEventListener('install', e => e.waitUntil(fill()));
// a new version waits until the app has been closed, so that one visit never mixes two versions
self.addEventListener('activate', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE), want = new Set(names.map(key)); for (const r of await cache.keys()) if (!want.has(r.url)) await cache.delete(r); ok = true; await self.clients.claim(); await tell();
})()));
// the page asks how much is saved
self.addEventListener('message', e => { if (e.data === 'balance?') e.waitUntil((async () => {
  if (!busy) { const have = new Set((await (await caches.open(CACHE)).keys()).map(r => r.url)); done = names.filter(f => have.has(key(f))).length; ok = done === names.length; }
  await tell(); if (!ok && !busy) await fill().catch(() => {}); // something is missing (storage was cleared, or the first visit was cut short): fetch the rest
})()); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(base)) return;
  let f = decodeURIComponent(u.href.slice(base.length).split(/[?#]/)[0]); if (!f) f = 'index.html'; if (!FILES[f]) return;
  e.respondWith((async () => (await (await caches.open(CACHE)).match(key(f))) || fetch(e.request))());
});
