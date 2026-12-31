import { heading, links, list, para } from '../html.js';

export function pages() {
  return [{
    path: '',
    title: 'Live Islamic quiz for the classroom, joined with a code',
    description: 'Run a live Islamic quiz for a whole class. Students join on their phones with a six-number code, with no accounts and nothing to install.',
    heading: 'Class quiz',
    html: [
      para('A live quiz for a whole class. The teacher opens a room and puts the questions on a big screen or beside a PowerPoint, and everyone answers on their own phone.'),
      heading('How it works'),
      list([
        'The teacher picks the topics and an age, and starts a class quiz.',
        'Students type the six numbers on the big screen to join.',
        'The quickest right answers lead the board.',
        'Or nobody joins: the teacher shows the questions on a smart board or in PowerPoint, and the class guesses.',
      ]),
      para('No accounts. Students give only a nickname, and it is deleted after the quiz.'),
      links([['/class/about', 'How the class quiz works, for teachers'], ['/class', 'Join a class quiz with a code']]),
    ].join(''),
  }];
}
