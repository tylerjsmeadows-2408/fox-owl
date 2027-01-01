/* Sky stories: every word the two stories say, in English and Russian.
   To change the wording, edit the text here, then record that line again:
   the page won't play a recording of different words.
   id is also the name of the line's voice recording, so never rename one.

   Each step is [id, English, Russian, seconds it stays at least, what the pictures do]. The pictures:
     Moon story   cam where the space view looks · th the Moon's place on its path (0 = full, 180 = new, counting on)
     Year story   z 0 = beside the Earth, 1 = the whole trip · H hours gone by (one spin = 24) · Y the trip so far (0 to 1)
                  yard the picture in the window · tag the date shown on it · fx what flies over the whole page
   A value may be a list of [value, seconds] to do one thing after another. */

const day = (m, d) => ([0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334][m - 1] + d - .5) / 365;

const STORIES = {
  moon: {
    title: { en: 'Why the Moon changes shape', ru: 'Почему Луна меняется' },
    chapters: [{ at: 'c0' }],
    steps: [
      ['c0', 'Look up at night. The Moon looks different on different nights!',
        'Посмотри ночью на небо. Луна каждый раз разная!', 5, { cam: 'wide', th: 0, full: 1, nights: [[0, .7], [360, 4]] }],
      ['c1', 'This is the Sun. It is very, very bright.',
        'Это Солнце. Оно очень-очень яркое.', 4.5, { cam: 'sun' }],
      ['c2', 'This is our Earth. We live here!',
        'Это наша Земля. Мы здесь живём!', 4.5, { cam: 'earth' }],
      ['c3', 'This is the Moon. It can’t shine by itself.',
        'Это Луна. Сама она не светит.', 5, { cam: 'moon', lit: [[0, .8]], th: [[0, .8], [48, .5]] }],
      ['c4', 'The Sun shines on the Moon, like a big flashlight.',
        'Солнце светит на Луну, как большой фонарик.', 5.5, { cam: 'wide', rays: 1, lit: [[0, 1.6], [1, 1.2]] }],
      ['c5', 'One side of the Moon is bright. The other side is dark.',
        'Одна сторона Луны светлая, а другая — тёмная.', 5.5, { cam: 'moon' }],
      ['c6', 'The Moon goes around and around the Earth.',
        'Луна летит вокруг Земли, круг за кругом.', 7, { cam: 'wide', th: [[48, .8], [360, 6]], path: 1, sight: 1 }],
      ['c7', 'When the bright side faces us, we see a big, round Moon!',
        'Когда светлая сторона смотрит на нас, мы видим большую круглую Луну!', 6, { th: 360, look: 'yard' }],
      ['c8', 'Now we see only half of the bright side.',
        'Теперь нам видна только половинка.', 6, { th: 450, look: 'yard' }],
      ['c9', 'Now just a little bit. A thin Moon!',
        'А теперь совсем чуть-чуть. Тоненький месяц!', 6, { th: 510, look: 'yard' }],
      ['c10', 'Now the bright side faces away. The Moon is hiding!',
        'Теперь светлая сторона от нас отвернулась. Луна спряталась!', 6.5, { th: 540, look: 'yard' }],
      ['c11', 'Here it comes back, a little bit…',
        'А вот она опять появляется, чуть-чуть…', 5.5, { th: 570, look: 'yard' }],
      ['c12', 'Half again…', 'Снова половинка…', 5, { th: 630, look: 'yard' }],
      ['c13', 'Almost round…', 'Почти круглая…', 5, { th: 690, look: 'yard' }],
      ['c14', 'Big and round again!', 'И опять большая и круглая!', 5.5, { th: 720, look: 'yard' }],
      ['c15', 'The Sun lights up the Moon. We see the bright part!',
        'Солнце освещает Луну, а мы видим её светлую сторону!', 6, { rays: 1 }]
    ]
  },

  year: {
    title: { en: 'A day, a week, a year', ru: 'День, неделя, год' },
    chapters: [
      { at: 'count', en: 'New Year', ru: 'Новый год' },
      { at: 'earth', en: 'One day', ru: 'День' },
      { at: 'week', en: 'One week', ru: 'Неделя' },
      { at: 'orbit', en: 'One year', ru: 'Год' }
    ],
    steps: [
      /* ---------- New Year: 2026 turns into 2027 ---------- */
      ['count', 'Three… two… one…', 'Три… два… один…', 3.6,
        { z: 1, ring: .3, H: -.1, Y: [[0, 3.4]], yard: 'ny', fx: 'count', year: 2026, tag: 'eve' }],
      ['happy', 'Happy New Year!', 'С Новым годом!', 4.5, { H: 0, yard: 'ny', fx: 'party', year: 2027, tag: 'newyear' }],
      ['hello27', 'Goodbye, 2026! Hello, 2027!', 'До свидания, 2026! Здравствуй, 2027!', 6,
        { H: .2, yard: 'ny', fx: 'flip', from: 2026, year: 2027, tag: 'newyear' }],
      ['fly', 'What is a year? Let’s fly up into space and see!', 'А что такое год? Полетели в космос и посмотрим!', 5,
        { z: [[1, .6], [0, 2.8]], ring: 0, H: .4, yard: 'ny' }],

      /* ---------- one day ---------- */
      ['earth', 'This is our Earth. Look, there’s our house!', 'Это наша Земля. Смотри, вот наш дом!', 5,
        { H: [[9, 3.2]], yard: 'play', point: [[0, 1.6], [1, .6]] }],
      ['spin', 'The Earth spins around like a merry-go-round, and we ride along!',
        'Земля крутится, как карусель, а мы на ней катаемся!', 7, { H: [[33, 6.4]], yard: 'play', arc: 1 }],
      ['day', 'When our house faces the Sun, it’s day. Time to play!',
        'Когда наш дом смотрит на Солнце, это день. Пора играть!', 6, { H: [[36, 2.4]], yard: 'play', look: 'yard' }],
      ['night', 'When our house turns away from the Sun, it’s night. Time to sleep!',
        'Когда наш дом отворачивается от Солнца, это ночь. Пора спать!', 6.5, { H: [[48, 2.8]], yard: 'night', look: 'yard', sleep: 1 }],
      ['oneday', 'Good morning! One spin around is one whole day.',
        'Доброе утро! Земля повернулась один раз — прошёл один день.', 7.5, { H: [[55, 1.5], [55, .5], [79, 5]], yard: 'play', arc: 55 }],

      /* ---------- one week ---------- */
      ['week', 'Seven days make one week. Say them with me!', 'Семь дней — это одна неделя. Повторяй за мной!', 5, { yard: 'play' }],
      ['mon', 'Monday!', 'Понедельник!', 3.6, { H: [[103, 3.2]], yard: 'play', big: 1 }],
      ['tue', 'Tuesday!', 'Вторник!', 3.6, { H: [[127, 3.2]], yard: 'play', big: 1 }],
      ['wed', 'Wednesday!', 'Среда!', 3.6, { H: [[151, 3.2]], yard: 'play', big: 1 }],
      ['thu', 'Thursday!', 'Четверг!', 3.6, { H: [[175, 3.2]], yard: 'play', big: 1 }],
      ['fri', 'Friday!', 'Пятница!', 3.6, { H: [[199, 3.2]], yard: 'play', big: 1 }],
      ['sat', 'Saturday!', 'Суббота!', 3.6, { H: [[223, 3.2]], yard: 'play', big: 1 }],
      ['sun', 'Sunday!', 'Воскресенье!', 3.6, { H: [[247, 3.2]], yard: 'play', big: 1 }],
      ['seven', 'Seven spins, seven days. That’s one week!', 'Земля повернулась семь раз. Прошла одна неделя!', 5.5, { yard: 'play' }],

      /* ---------- one year: January 2027 to January 2028 ---------- */
      ['orbit', 'Look! The Earth goes around the Sun, too.', 'Смотри! А ещё Земля летит вокруг Солнца.', 6,
        { z: [[0, .4], [1, 3]], ring: 0, Y: 0, yard: 'winter' }],
      ['year', 'One big trip around the Sun is one year. Let’s go!', 'Один большой круг вокруг Солнца — это один год. Поехали!', 6,
        { ring: [[1, 3.4]], Y: 0, yard: 'winter' }],
      ['jan', 'January. Let’s build a snowman!', 'Январь. Лепим снеговика!', 5, { Y: day(1, 5), yard: 'jan' }],
      ['xmas7', 'It’s Christmas, on January 7! Look, a bright star.', 'Рождество! Смотри, какая яркая звезда.', 5,
        { Y: day(1, 20), yard: 'xmas7', tag: [1, 7] }],
      ['feb', 'February. Down the hill on a sled!', 'Февраль. Катаемся с горки на санках!', 5, { Y: day(2, 10), yard: 'feb' }],
      ['val', 'Happy Valentine’s Day! Red hearts for everyone we love.', 'День святого Валентина! Сердечки всем, кого мы любим.', 5,
        { Y: day(2, 23), yard: 'val', tag: [2, 14] }],
      ['mar', 'March. Drip, drip! The snow is melting.', 'Март. Кап-кап! Снег тает.', 5, { Y: day(3, 5), yard: 'mar' }],
      ['mar8', 'The eighth of March! Flowers for Mommy and Grandma.', 'Восьмое марта! Цветы маме и бабушке.', 5,
        { Y: day(3, 9), yard: 'mar8', tag: [3, 8] }],
      ['masl', 'Maslenitsa! Hot, yummy pancakes. Goodbye, winter!', 'Масленица! Горячие, вкусные блины. Прощай, зима!', 5.5,
        { Y: day(3, 15), yard: 'masl', tag: [3, 8, 14] }],
      ['easter', 'Happy Easter! Let’s find the painted eggs.', 'Пасха! Ищем разноцветные яички.', 5, { Y: day(3, 29), yard: 'easter', tag: [3, 28] }],
      ['apr', 'April. Rain, rain! Jump in the puddles.', 'Апрель. Дождик, дождик! Прыгаем по лужам.', 5, { Y: day(4, 24), yard: 'apr' }],
      ['may', 'May. Flowers everywhere!', 'Май. Кругом цветы!', 5, { Y: day(5, 25), yard: 'may' }],
      ['jun', 'June. Hello, summer! Look at the butterflies.', 'Июнь. Здравствуй, лето! Смотри, бабочки.', 5, { Y: day(6, 24), yard: 'jun' }],
      ['jul', 'July. Happy Canada Day! Look, fireworks!', 'Июль. С Днём Канады! Смотри, салют!', 5.5, { Y: day(7, 4), yard: 'canada', tag: [7, 1] }],
      ['hot', 'It’s so hot! Let’s splash in the water.', 'Как жарко! Идём плескаться в воде.', 5, { Y: day(7, 26), yard: 'jul' }],
      ['aug', 'August. Yummy, juicy watermelon!', 'Август. Сочный, вкусный арбуз!', 5, { Y: day(8, 25), yard: 'aug' }],
      ['sep', 'September. Red apples on the tree.', 'Сентябрь. На дереве красные яблоки.', 5, { Y: day(9, 25), yard: 'sep' }],
      ['oct', 'October. Yellow leaves are falling down.', 'Октябрь. Падают жёлтые листья.', 5, { Y: day(10, 9), yard: 'oct' }],
      ['thanks', 'Happy Thanksgiving! We eat pumpkin pie and say thank you.', 'День благодарения! Едим тыквенный пирог и говорим спасибо.', 5.5,
        { Y: day(10, 20), yard: 'thanks', tag: [10, 11] }],
      ['hall', 'Boo! It’s Halloween! The pumpkins are glowing.', 'Бу! Хэллоуин! Светятся тыквы.', 5, { Y: day(10, 31), yard: 'hall', tag: [10, 31] }],
      ['nov', 'November. Whoosh! The wind is blowing.', 'Ноябрь. У-у-у! Дует ветер.', 5, { Y: day(11, 23), yard: 'nov' }],
      ['dec', 'December. Snow again! We decorate the tree.', 'Декабрь. Снова снег! Наряжаем ёлку.', 5, { Y: day(12, 16), yard: 'dec' }],
      ['xmas', 'Merry Christmas! Presents under the tree.', 'С Рождеством! Под ёлкой подарки.', 5, { Y: day(12, 26), yard: 'xmas', tag: [12, 25] }],
      ['count', 'Three… two… one…', 'Три… два… один…', 3.6, { Y: [[1, 3.4]], yard: 'ny', hod: 23.9, fx: 'count', year: 2027, tag: 'eve' }],
      ['happy', 'Happy New Year!', 'С Новым годом!', 4.5, { hod: 0, yard: 'ny', fx: 'party', year: 2028, tag: 'newyear' }],
      ['hello28', 'Goodbye, 2027! Hello, 2028!', 'До свидания, 2027! Здравствуй, 2028!', 6,
        { yard: 'ny', fx: 'flip', from: 2027, year: 2028, tag: 'newyear' }],
      ['around', 'We went all the way around the Sun! Twelve months make one year.',
        'Мы облетели вокруг Солнца! Двенадцать месяцев — это один год.', 7, { yard: 'ny', glow: 1 }],
      ['recap', 'One spin is a day. One trip around the Sun is a year. Let’s go again!',
        'Один поворот — это день. Один круг вокруг Солнца — это год. Полетели ещё раз!', 9,
        { z: [[0, 1.3], [0, 1.9], [1, 1.5]], spins: [[0, .9], [1, 2.2], [5, 5.5]], Y: [[1, 4], [2, 4.6]], yard: 'winter' }]
    ],
    /* This one is added at the end of the birthday month, once a month is picked under "Record my voice". */
    birthday: ['bday', 'It’s your birthday! One more trip around the Sun, and you’re one year older!',
      'У тебя день рождения! Ещё один круг вокруг Солнца — и ты на год старше!', 7, { yard: 'bday', fx: 'confetti' }]
  }
};

/* Notes for the person reading aloud. Only the recorder shows them. */
const HINTS = {
  count: { any: 'Count slowly: the numbers follow your voice. It plays again at the end.' },
  happy: { any: 'Big party voice! This plays twice, too.' },
  hello27: { en: 'Say: twenty twenty-six, twenty twenty-seven.', ru: 'Say: две тысячи двадцать шестой, две тысячи двадцать седьмой.' },
  hello28: { en: 'Say: twenty twenty-seven, twenty twenty-eight.', ru: 'Say: две тысячи двадцать седьмой, две тысячи двадцать восьмой.' },
  mon: { any: 'Just the day, nice and clear. The story waits after each one so your child can say it too.' },
  jan: { any: 'Say the month first, take a tiny pause, then the rest.' },
  masl: { en: 'Say: MAS-le-nit-sa.' },
  hall: { any: 'Start with a big, friendly Boo!' },
  bday: { any: 'Plays at the end of the birthday month you pick below.' },
  c6: { any: 'Take your time. The Moon goes all the way around while you talk.' }
};

/* How the device voice should say a line, where reading the text as written would sound wrong. */
const ALOUD = {
  ru: {
    hello27: 'До свидания, две тысячи двадцать шестой! Здравствуй, две тысячи двадцать седьмой!',
    hello28: 'До свидания, две тысячи двадцать седьмой! Здравствуй, две тысячи двадцать восьмой!'
  }
};

/* Everything else on the screen. */
const UI = {
  en: {
    stories: 'Sky stories', yard: 'What we see from Earth', again: 'Watch again', more: 'More stories',
    play: 'Play', pause: 'Pause', next: 'Next', back: 'Back', restart: 'Start again', home: 'All stories', watch: 'Watch the story', whole: 'The Sun, the Earth and the Moon, seen from space',
    voiceOn: 'Voice is on', voiceOff: 'Voice is off', say: 'Tap to hear it again',
    parts: ['Night', 'Morning', 'Day', 'Evening'], seasons: ['Winter', 'Spring', 'Summer', 'Fall'],
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    date: (m, d, to) => `${UI.en.months[m - 1]} ${d}${to ? '–' + to : ''}`,
    eve: y => `December 31, ${y}`, newyear: y => `January 1, ${y}`
  },
  ru: {
    stories: 'Истории про небо', yard: 'Что мы видим с Земли', again: 'Ещё раз', more: 'Другие истории',
    play: 'Смотреть', pause: 'Пауза', next: 'Дальше', back: 'Назад', restart: 'Сначала', home: 'Все истории', watch: 'Смотреть историю', whole: 'Солнце, Земля и Луна из космоса',
    voiceOn: 'Голос включён', voiceOff: 'Голос выключен', say: 'Нажми, чтобы послушать ещё раз',
    parts: ['Ночь', 'Утро', 'День', 'Вечер'], seasons: ['Зима', 'Весна', 'Лето', 'Осень'],
    days: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
    months: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
    of: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
    date: (m, d, to) => `${d}${to ? '–' + to : ''} ${UI.ru.of[m - 1]}`,
    eve: y => `31 декабря ${y}`, newyear: y => `1 января ${y}`
  }
};
