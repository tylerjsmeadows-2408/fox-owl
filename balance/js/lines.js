// Every line that is spoken: key: [Russian, English]. Fox says the Russian, Owl the English. tools/make-voice.py records them all.
import { LEVELS, equations, eqKey } from './levels.js';
export const RU = ['ноль', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять', 'десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать', 'двадцать'];
const DAT = ['нулю', 'одному', 'двум', 'трём', 'четырём', 'пяти', 'шести', 'семи', 'восьми', 'девяти', 'десяти', 'одиннадцати', 'двенадцати', 'тринадцати', 'четырнадцати', 'пятнадцати', 'шестнадцати', 'семнадцати', 'восемнадцати', 'девятнадцати', 'двадцати'];
export const EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const Cap = s => s[0].toUpperCase() + s.slice(1);
/** “left = right” in words. The whole first: “three is two plus one”; the sum first: “two plus one equals three”; two sums: “… the same as …” */
function equation(l, r) {
  const ru = a => a.map(n => RU[n]).join(' плюс '), en = a => a.map(n => EN[n]).join(' plus ');
  if (l.length === 1 && r.length === 1) return [`Слева ${RU[l[0]]} и справа ${RU[r[0]]}. Значит, поровну!`, `${Cap(EN[l[0]])} on the left, and ${EN[r[0]]} on the right. The same!`];
  if (l.length === 1) return [`${Cap(RU[l[0]])} — это ${ru(r)}.`, `${Cap(EN[l[0]])} equals ${en(r)}.`];
  if (r.length === 1) return [`${Cap(ru(l))} равно ${DAT[r[0]]}.`, `${Cap(en(l))} equals ${EN[r[0]]}.`];
  return [`${Cap(ru(l))} — столько же, сколько ${ru(r)}.`, `${Cap(en(l))} is the same as ${en(r)}.`];
}
export const L = {
  hello: ['Привет! Пойдём на стройку!', 'Hi! Let’s go to the building site!'],
  pick: ['Выбирай машину!', 'Pick a machine!'],
  m_bridge: ['Мост для машин!', 'The truck bridge!'], m_crane: ['Подъёмный кран!', 'The crane!'], m_rocket: ['Ракета!', 'The rocket!'], m_ferry: ['Паром!', 'The car ferry!'],
  // the sign in the middle of the board
  s_eq: ['Равно! Слева и справа поровну.', 'Equals! The same on both sides.'], s_gt: ['Слева больше.', 'There is more on the left.'], s_lt: ['Справа больше.', 'There is more on the right.'],
  level: ['Ровно! Значит, равно!', 'It’s level! That means equal!'],
  yes2: ['Получилось!', 'You did it!'], yes3: ['Точно!', 'That’s it!'], yes4: ['Значит, поровну!', 'The same!'],
  more_R: ['Справа мало. Добавь ещё!', 'Not enough on the right. Add some more!'], more_L: ['Слева мало. Добавь ещё!', 'Not enough on the left. Add some more!'],
  less_R: ['Справа много. Убери лишнее!', 'Too much on the right. Take some off!'], less_L: ['Слева много. Убери лишнее!', 'Too much on the left. Take some off!'],
  other: ['Давай попробуем по-другому! Убери этот груз.', 'Let’s try another way! Take this block off.'],
  done: ['Всё готово! Отличная работа!', 'All done! Great work!'], again: ['Хочешь ещё? Нажми на стрелку!', 'Want some more? Tap the arrow!'],
  rest: ['Как много мы сегодня построили! Пора отдохнуть. А завтра построим ещё!', 'We built so much today! Time for a rest. Tomorrow we can build some more!'],
  free: ['Играй, как хочешь! Клади грузы на обе стороны.', 'Play any way you like! Put blocks on both sides.'],
  // truck bridge
  br_intro: ['Ой, мост наклонился! Машина не может проехать. Положи грузы справа, чтобы мост стал ровным.', 'Uh-oh, the bridge is tipping! The truck can’t cross. Put blocks on the right to make it level.'],
  br_ask: ['Сделай мост ровным!', 'Make the bridge level!'], br_left: ['А теперь клади грузы слева!', 'Now put the blocks on the left!'], br_go: ['Мост ровный. Проезжайте!', 'The bridge is level. Off you go!'],
  // crane
  cr_ask: ['Повесь груз справа, чтобы балка стала ровной.', 'Hang a block on the right to make the beam level.'], cr_free: ['Выбери два груза сам. Каждый этаж — новый!', 'Pick two blocks yourself. Every floor is new!'],
  cr_up: ['Вира! Поднимаем!', 'Up it goes!'], cr_same: ['Такой этаж уже есть. Давай по-другому!', 'We already have that floor. Try another way!'], cr_lamps: ['Включаем свет!', 'Lights on!'],
  // rocket
  ro_intro: ['Ракета наклонилась! Заправь второй бак, чтобы она стояла прямо.', 'The rocket is leaning! Fill the other tank so it stands up straight.'], ro_ask: ['Сколько нужно справа, чтобы было поровну?', 'How many go on the right to make it the same?'],
  ro_ready: ['Ракета стоит прямо! Жми на кнопку!', 'The rocket is standing straight! Press the button!'], ro_hold: ['Подумай, сколько не хватает. Потом жми на кнопку — проверим!', 'Think: how many are missing? Then press the button, and we’ll see!'], ro_test: ['Готово? Жми на кнопку — проверим!', 'Ready? Press the button, and we’ll see!'], ro_lean: ['Ой, накренилась! Проверь баки.', 'Oops, it’s leaning! Check the tanks.'], ro_go: ['Пуск!', 'Lift-off!'], ro_up: ['Полетела!', 'There it goes!'],
  // ferry
  fe_intro: ['Паром наклонился! Нажимай на машины, пусть заедут справа. Считай вместе со мной!', 'The ferry is tipping! Tap the cars to park them on the right. Count with me!'], fe_ask: ['Сделай так, чтобы паром стоял ровно!', 'Make the ferry level!'], fe_go: ['Паром стоит ровно. Отплываем!', 'The ferry is level. Off we go!'], fe_drag: ['Теперь машины едут колоннами! Поставь их справа.', 'Now the cars come in groups! Park them on the right.'],
  fe_more: ['Справа мало. Нужны ещё машины!', 'Not enough on the right. We need more cars!'], fe_less: ['Справа много. Пусть лишние машины уедут!', 'Too many on the right. Send some cars back!'], fe_other: ['Давай попробуем по-другому! Пусть эти машины уедут.', 'Let’s try another way! Send these cars back.'], fe_free: ['Играй, как хочешь! Машины могут заехать и слева, и справа.', 'Play any way you like! The cars can park on both sides.'],
  // who is driving over the bridge
  v_mixer: ['Едет бетономешалка!', 'Here comes the concrete mixer!'], v_ural: ['Едет самосвал!', 'Here comes the dump truck!'], v_belaz: ['Едет БелАЗ, огромный самосвал!', 'Here comes the giant dump truck!'], v_loader: ['Едет погрузчик!', 'Here comes the loader!'], v_roller: ['Едет каток!', 'Here comes the road roller!'], v_digger: ['Едет экскаватор!', 'Here comes the digger!'], v_kamaz: ['Едет грузовик!', 'Here comes the truck!'], v_tractor: ['Едет трактор!', 'Here comes the tractor!'],
  v_fire: ['Едет пожарная машина!', 'Here comes the fire engine!'], v_gazel: ['Едет скорая помощь!', 'Here comes the ambulance!'], v_policecar: ['Едет полиция!', 'Here come the police!'], v_garbage: ['Едет мусоровоз!', 'Here comes the garbage truck!'], v_bus: ['Едет автобус!', 'Here comes the bus!'], v_school: ['Едет школьный автобус!', 'Here comes the school bus!'], v_tow: ['Едет эвакуатор!', 'Here comes the tow truck!'], v_post: ['Едет почта!', 'Here comes the mail van!'], v_taxi: ['Едет такси!', 'Here comes the taxi!'], v_racer: ['Едет гоночная машина!', 'Here comes the race car!'],
};
RU.forEach((w, i) => { L['n' + i] = [Cap(w) + '.', Cap(EN[i]) + '.']; });
for (let n = 3; n <= 10; n++) L['house' + n] = [`Строим дом числа ${RU[n]}!`, `Let’s build the house of ${EN[n]}!`];
for (let n = 3; n <= 10; n++) L['ready' + n] = [`Дом числа ${RU[n]} готов! Посмотри на этажи.`, `The house of ${EN[n]} is ready! Look at the floors.`];
for (let n = 2; n <= 10; n++) for (let a = 1; a < n; a++) L[`b${n}_${a}`] = [`${Cap(RU[n])} — это ${RU[a]} и ${RU[n - a]}.`, `${Cap(EN[n])} is ${EN[a]} and ${EN[n - a]}.`];
for (let n = 11; n <= 20; n++) L['ten' + n] = [`${Cap(RU[n])} — это десять и ещё ${RU[n - 10]}.`, `${Cap(EN[n])} is ten and ${EN[n - 10]} more.`];
for (const [k, [l, r]] of equations()) L[k] = equation(l, r);
for (let n = 1; n <= 20; n++) L[eqKey([n], [n])] = equation([n], [n]);
/** which of the numbers are said, in this order (so that the board can light them up) */
export const numbersIn = key => { let m; if ((m = key.match(/^e([\d_]+)=([\d_]+)$/))) return [...m[1].split('_').map((n, i) => ['L', i, +n]), ...m[2].split('_').map((n, i) => ['R', i, +n])]; if ((m = key.match(/^b(\d+)_(\d+)$/))) return [['L', 0, +m[1]], ['R', 0, +m[2]], ['R', 1, m[1] - m[2]]]; if ((m = key.match(/^ten(\d+)$/))) return [['L', 0, +m[1]], ['R', 0, 10], ['R', 1, m[1] - 10]]; return null; };
export { LEVELS };
