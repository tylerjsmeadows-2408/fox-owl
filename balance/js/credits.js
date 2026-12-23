// Shown in the grown-ups' panel. Keep this complete: several licences below ask for the credit.
const a = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`, BY = a('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0');
const MODELS = [
  ['Truck Mixer', 'PolyLabs', '08f91e9c1fd543b4a28bfe6e9fcae229'],
  ['Ural 55571 Dump truck', 'Basic Hsu', '1e989a8ce0d54975a14bef386b29a1a7'],
  ['Белаз', 'ZIKZAGis', '214612fab04843599ef87e773ae64b9f'],
  ['Excavator Animation', 'tori1243', '940258497f9f4eba9710bb359a9e777e'],
  ['Bulldozer', 'RobbyHollister', '2137d93b5a804161bc65b44d583aa68e'],
  ['Road Roller', 'Lassi Kaukonen', '02c2ffa7c88f40fca1718e568adebda6'],
  ['ГАЗ-3221 Скорая помощь', 'Yo.Ri', 'f3daf79ea4e843c8a159e8ead7af6e74'],
  ['RaceCar RC-13', 'Dahie', '09b4b84a869c4726bab6687513b422ca'],
  ['Tractor_231220', '3D Error 404', 'f000c34e5d2a4d2399ccf1ebb83f956c'],
  ['Kamaz 55111', 'Lertys245', '2bdbff4d6ac94fd4bce3435c7e77ace3'],
  ['Generic civil service vehicles pack', 'Comrade1280', '8ff2a13f30914932a70c7950cfa58465'],
  ['Generic passenger car pack', 'Comrade1280', '20f9af9b8a404d5cb022ac6fe87f21f5'],
  ['Traffic cone', 'PT34', '8cdac192abd044988c314eeb6377a3a0'],
  ['Concrete Barrier', 'Funny_Bear2', 'b2dd789e69bd401da49a94790d119079'],
  ['Scaffolding', 'Gunnar Correa', '56c63eb16e5b479883cf3189932b38c9'],
  ['Construction Lights', 'Caboose3d', 'fbc50a68b5b84abbb6fa67be74b39369'],
  ['Concrete Mixer', 'gorzi', '7e282605bdc74e15bcd02edd4b84637c'],
  ['Building', 'Mateusz Woliński', '3bac35744c344c00b63d681c58fa27f1'],
  ['Safety Helmet', 'jura', '17725e7ba38d4e4fadde777f4a9ba930'],
  ['Safety Helmet', 'Hovo Muradyan', 'f9c17905f17a45d885442ebace25a66f'],
  ['Seagull', 'Dayvable', 'dc42ffc81c86480e9e7f7752fa134174'],
  ['Seagull', 'Bwinji Shamutete', 'dd79fddb754f47caa3145e7d184e3e58'],
  ['Rastar 3200 tugboat', 'Brout', '1bbadbe4ab0a4b2599cd3f450942e6fe'],
];
export default `
<h3>Credits</h3>
<p><small>
<b>Machines and buildings</b>, from Sketchfab, ${BY}, made smaller and lighter for this app: ${MODELS.map(([t, by, id]) => `${a('https://sketchfab.com/3d-models/' + id, t)} by ${by}`).join('; ')}.<br>
<b>Skies and ground.</b> ${a('https://polyhaven.com', 'Poly Haven')} (CC0). Water ripples: ${a('https://threejs.org', 'three.js')} examples.<br>
<b>Voices.</b> Fox: ${a('https://github.com/snakers4/silero-models', 'Silero')} text-to-speech (CC BY-NC-SA 4.0, so this app must not be sold). Owl: ${a('https://huggingface.co/hexgrad/Kokoro-82M', 'Kokoro')} (Apache 2.0).<br>
<b>Software.</b> three.js (MIT). <b>Letters.</b> Andika by SIL (Open Font License).<br>
Fox and Owl, the bridge, the crane, the rocket, the ferry, the house, all sounds and the music were made for this app.
</small></p>`;
