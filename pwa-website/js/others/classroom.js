// The way in to the live class quiz: a student types a code, a teacher opens a room.
//
// The quiz itself is not part of the app. Its pages are tiny ones of their own at /class
// (apps/classroom), so that a school phone opening one never downloads this app first.

export async function mount(root, ctx) {
  ctx.setTitle('Class quiz', 'A live quiz for a whole class');
  root.innerHTML = `
    <form class="classroom-join o-card">
      <h2>Join your class</h2>
      <p>Type the six numbers on the big screen.</p>
      <input inputmode="numeric" autocomplete="off" maxlength="7" placeholder="000000" aria-label="Class code">
      <button class="o-button">Join</button>
      <p class="classroom-small" role="alert" hidden>The class quiz needs the internet. Connect, then try again.</p>
    </form>
    <section class="classroom-teach o-card">
      <h2>Teaching a class?</h2>
      <p>Let students join on their phones with a code, or just show the questions on a smart board or in PowerPoint and let the class guess. You pick the topics and the age.</p>
      <a class="o-button is-quiet" href="/class/teach">Set up a class quiz</a>
      <p class="classroom-small">No accounts. Students give only a nickname, and it is deleted after the quiz. <a href="/class/about">How it works</a></p>
    </section>`;
  const input = root.querySelector('input');
  // The quiz's pages are not kept on the device, so offline they would only be the browser's error.
  const offline = root.querySelector('[role="alert"]');
  const online = () => { offline.hidden = navigator.onLine; return navigator.onLine; };
  root.addEventListener('click', (event) => { if (event.target.closest('a[href^="/class"]') && !online()) event.preventDefault(); }, { signal: ctx.signal });
  input.addEventListener('input', () => { input.value = input.value.replace(/\D/g, '').slice(0, 6); }, { signal: ctx.signal });
  root.querySelector('form').addEventListener('submit', (event) => {
    event.preventDefault();
    if (!online()) return;
    if (input.value.length === 6) location.assign(`/class/${input.value}`);
    else input.focus();
  }, { signal: ctx.signal });
  return { onRoute() {}, unmount() {} };
}
