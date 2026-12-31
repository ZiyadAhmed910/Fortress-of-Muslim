// The way in to the live class quiz: a student types a code, a teacher opens a room.
//
// The quiz itself is not part of the app. Its pages are tiny ones of their own at /class
// (apps/classroom), so that a school phone opening one never downloads this app first.

export async function mount(root, ctx) {
  ctx.setTitle('Classroom', 'A live quiz for a whole class');
  root.innerHTML = `
    <form class="classroom-join o-card">
      <h2>Join your class</h2>
      <p>Type the six numbers on the big screen.</p>
      <input inputmode="numeric" autocomplete="off" maxlength="7" placeholder="000000" aria-label="Class code">
      <button class="o-button">Join</button>
    </form>
    <section class="classroom-teach o-card">
      <h2>Teaching a class?</h2>
      <p>Pick topics and an age, put the questions on a big screen or beside your PowerPoint, and let everyone answer on their phones. The quickest right answers lead the board.</p>
      <a class="o-button is-quiet" href="/class/teach">Start a class quiz</a>
      <p class="classroom-small">No accounts. Students give only a nickname, and it is deleted after the quiz. <a href="/class/about">How it works</a></p>
    </section>`;
  const input = root.querySelector('input');
  input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, 6); }, { signal: ctx.signal });
  root.querySelector('form').addEventListener('submit', (event) => {
    event.preventDefault();
    if (input.value.length === 6) location.assign(`/class/${input.value}`);
    else input.focus();
  }, { signal: ctx.signal });
  return { onRoute() {}, unmount() {} };
}
