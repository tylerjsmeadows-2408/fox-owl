// Shown in the grown-ups' panel. Keep this complete: several licences below ask for the credit.
const a = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`, BY = a('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0');
export default `
<h3>What is a guess</h3>
<p>Standing on a world is imagined from what the space probes found, because nobody has taken most of those pictures. Uranus’s moons were only photographed on one side, so their other halves are filled in, and some of the blurrier maps were sharpened with invented fine detail. Yuri, Neil, Buzz, Michael, the people in the field, the calf, the rockets, the inside of Vostok and the Venus lander are models made for this app. The words Yuri, Neil and Buzz say on their flights are real, translated where needed. The rest is storytelling.</p>
<h3>Credits</h3>
<p><small>
<b>Maps of the worlds.</b> Mercury, Mars, Ceres, Phobos, Io, Europa, Ganymede, Callisto, Titan, Enceladus, Tethys, Dione, Rhea, Iapetus, Triton, Pluto and Charon: ${a('https://astrogeology.usgs.gov/', 'USGS Astrogeology')} mosaics from NASA, ESA, JPL, SSI, JHUAPL and SwRI missions. The Moon: USGS and Clementine; its relief from NASA’s LRO laser altimeter (LOLA). Mars and Mercury relief: MOLA and MESSENGER. Mimas and Phoebe: NASA/JPL/Space Science Institute. Deimos: USGS and P. Stooke. Pluto colour: NASA/JHUAPL/SwRI. Saturn’s rings: NASA/JPL/SSI (PIA07874).<br>
Jupiter, Saturn, Uranus, Neptune and the ground of Venus: ${a('https://www.solarsystemscope.com/textures/', 'Solar System Scope')}, ${BY}, adjusted.<br>
Clouds of Venus, Hyperion and Proteus: Oleg Pluton (Helleformer). Titania and Umbriel: Kexitt and Oleg Pluton. Ariel, Miranda, Oberon and Nereid: Snowfall and Oleg Pluton. All from ${a('https://stellarium.org/', 'Stellarium')}, ${BY}, adjusted.<br>
Earth by day and night, clouds and heights: NASA Blue Marble and Black Marble, through ${a('https://github.com/vasturiano/three-globe', 'three-globe')} and earth-visualization (MIT).<br>
Small-moon and asteroid tidying: ${a('https://www.npmjs.com/package/@johnmorrisdotca/wakusei-planets', 'wakusei-planets')} (MIT).<br>
Milky Way: ${a('http://home.arcor-online.de/axel.mellinger/', 'Axel Mellinger')}, University of Potsdam, modified with permission. Stars: ${a('https://github.com/ofrohn/d3-celestial', 'd3-celestial')} (BSD-3).<br>
<b>Spacecraft.</b> Lunar Module, Apollo ship, Space Station, Voyager, Cassini, Juno, New Horizons and Viking: ${a('https://science.nasa.gov/3d-resources/', 'NASA 3D Resources')}, some through ${a('https://www.npmjs.com/package/@johnmorrisdotca/uchusen-rockets', 'uchusen-rockets')} (MIT). The real Apollo 11 capsule Columbia: a 3D scan by the ${a('https://3d.si.edu/', 'Smithsonian')} National Air and Space Museum (CC0).<br>
<b>Letters.</b> Andika by SIL International (OFL). <b>3D engine.</b> ${a('https://threejs.org/', 'three.js')} (MIT).<br>
<b>Voices.</b> Computer voices, not recordings of the real people. Russian: ${a('https://github.com/snakers4/silero-models', 'Silero')}, ${a('https://creativecommons.org/licenses/by-nc-sa/4.0/', 'CC BY-NC-SA 4.0')}, so this app may not be sold. English: ${a('https://huggingface.co/hexgrad/Kokoro-82M', 'Kokoro-82M')} by hexgrad (Apache 2.0).<br>
NASA, USGS and the Smithsonian did not make or approve this.
</small></p>`;
