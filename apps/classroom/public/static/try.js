// The teacher's screen and a student's phone side by side, with a pretend class, so one person can see a whole lesson. The
// pretend students are real connections from this page to a real room: nothing here is a mock-up.
import { pretendClass } from './pretend.js';

const byId = (id) => document.getElementById(id);
const say = (text) => { byId('say').textContent = text; };

document.querySelector('nav').addEventListener('click', ({ target }) => {
  if (!target.dataset.view) return;
  document.querySelector('main').dataset.view = target.dataset.view;
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('on', b === target));
});

pretendClass((room) => {
  byId('teacher').src = `/class/teach#try=${room.key}`;
  byId('phone').src = `/class/${room.code}`;
}, say);
