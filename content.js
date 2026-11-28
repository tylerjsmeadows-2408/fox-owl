/* Fox and Owl: everything the app teaches and says.
   To change wording, edit the text here. Each line becomes one recording in the parent area. */
window.CONTENT = {
  ru: {
    name: 'Русский',
    friend: 'fox',
    letters: [
      { ch: 'А', sound: 'а-а-а', tip: 'Hold the sound for about one second.', words: [['арбуз', '1f349'], ['акула', '1f988'], ['автобус', '1f68c']] },
      { ch: 'О', sound: 'о-о-о', tip: 'Hold the sound for about one second.', words: [['облако', '2601'], ['ослик', '1facf'], ['огурец', '1f952']] },
      { ch: 'У', sound: 'у-у-у', tip: 'Hold the sound for about one second.', words: [['утка', '1f986'], ['улитка', '1f40c'], ['ухо', '1f442']] },
      { ch: 'М', sound: 'м-м-м', tip: 'Hold the sound. Say «м», not «эм».', words: [['мама', '1f469'], ['машина', '1f697'], ['муха', '1fab0']] },
      { ch: 'Л', sound: 'л-л-л', tip: 'Hold the sound. Say «л», not «эль».', words: [['луна', '1f319'], ['лодка', '26f5'], ['ложка', '1f944']] },
      { ch: 'Н', sound: 'н-н-н', tip: 'Hold the sound. Say «н», not «эн».', words: [['нос', '1f443'], ['нога', '1f9b5'], ['ножницы', '2702']] },
      { ch: 'С', sound: 'с-с-с', tip: 'Hold the sound. Say «с», not «эс».', words: [['сова', '1f989'], ['собака', '1f415'], ['солнце', '2600']] },
      { ch: 'Т', sound: 'т', tip: 'Short and clipped, once. Say «т», not «тэ».', words: [['торт', '1f382'], ['тыква', '1f383'], ['трактор', '1f69c']] }
    ],
    say: {
      hello: 'Привет!',
      thisLetter: 'Это буква…',
      trace: 'Обведи букву пальчиком.',
      startDot: 'Начни с жёлтой точки.',
      findLetter: 'Найди букву…',
      whichWord: 'Какое слово начинается на звук…',
      tryAgain: 'Попробуй ещё раз.',
      star: 'Вот твоя звёздочка!',
      done: 'Ты справился!'
    },
    praise: ['Молодец!', 'Умница!', 'Отлично!', 'Здорово!', 'Получилось!', 'Вот это да!']
  },
  en: {
    name: 'English',
    friend: 'owl',
    letters: [
      { ch: 'A', sound: 'a (as in apple)', tip: 'The short sound, not the letter name «ay».', words: [['apple', '1f34e'], ['ant', '1f41c'], ['anchor', '2693']] },
      { ch: 'O', sound: 'o (as in octopus)', tip: 'The short sound, not the letter name «oh».', words: [['octopus', '1f419'], ['olive', '1fad2'], ['ox', '1f402']] },
      { ch: 'M', sound: 'mmm', tip: 'Hold the sound. Say «mmm», not «em».', words: [['moon', '1f319'], ['mouse', '1f42d'], ['milk', '1f95b']] },
      { ch: 'T', sound: 't', tip: 'Short and clipped, once. Not «tee» or «tuh».', words: [['tree', '1f333'], ['turtle', '1f422'], ['tent', '26fa']] },
      { ch: 'L', sound: 'lll', tip: 'Hold the sound. Say «lll», not «el».', words: [['lion', '1f981'], ['leaf', '1f343'], ['lemon', '1f34b']] }
    ],
    say: {
      hello: 'Hi!',
      thisLetter: 'This is the letter…',
      trace: 'Trace the letter with your finger.',
      startDot: 'Start at the yellow dot.',
      findLetter: 'Find the letter…',
      whichWord: 'Which picture starts with the sound…',
      tryAgain: 'Try again.',
      star: 'Here’s your star!',
      done: 'You did it!'
    },
    praise: ['Great job!', 'Well done!', 'Awesome!', 'You got it!', 'Super!', 'Wow!']
  }
};

/* When each phrase plays, shown to the grown-up in the recorder. */
window.SAY_WHEN = {
  hello: 'When he taps the fox or owl',
  thisLetter: 'Before the letter sound, when a letter is introduced',
  trace: 'When tracing starts',
  startDot: 'If he waits without tracing',
  findLetter: 'Before the sound, in Find the letter',
  whichWord: 'Before the sound, in the picture game',
  tryAgain: 'After a wrong tap',
  star: 'When he earns a star',
  done: 'At the end of a lesson'
};
