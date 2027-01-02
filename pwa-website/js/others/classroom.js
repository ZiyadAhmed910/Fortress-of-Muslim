// The way in to the live class quiz: a student types a code, a teacher opens a room.
//
// The quiz itself is not part of the app. Its pages are tiny ones of their own at /class
// (apps/classroom), so that a school phone opening one never downloads this app first.

export async function mount(root, ctx) {
  ctx.setTitle('Class quiz', 'A live quiz for a whole class');
  root.innerHTML = `
    <form class="classroom-join o-card">
      <h2>Join your class</h2>
      <p>Enter the six digits from your teacher.</p>
      <input inputmode="numeric" autocomplete="off" maxlength="7" placeholder="000000" aria-label="Class code" aria-describedby="code-help">
      <p class="classroom-small" id="code-help" role="alert" hidden>Enter all six digits to join.</p>
      <button class="o-button">Join</button>
      <p class="classroom-small" id="join-offline" role="alert" hidden>The class quiz needs the internet. Connect, then try again.</p>
    </form>
    <section class="classroom-teach o-card">
      <h2>Teaching a class?</h2>
      <p>Use phones, a smart board or PowerPoint. For a class without phones, choose Smart board only.</p>
      <a class="o-button is-quiet" href="/class/teach">Set up a class quiz</a>
      <p class="classroom-small">No accounts. Students give only a nickname, and it is deleted after the quiz. <a href="/class/about">How it works</a></p>
    </section>`;
  const help = root.querySelector('#code-help');
  const input = root.querySelector('input');
  // The quiz's pages are not kept on the device, so offline they would only be the browser's error.
  const offline = root.querySelector('#join-offline');
  const online = () => { offline.hidden = navigator.onLine; return navigator.onLine; };
  root.addEventListener('click', (event) => { if (event.target.closest('a[href^="/class"]') && !online()) event.preventDefault(); }, { signal: ctx.signal });
  input.addEventListener('input', () => { help.hidden = true; input.removeAttribute('aria-invalid'); input.value = input.value.replace(/\D/g, '').slice(0, 6); }, { signal: ctx.signal });
  root.querySelector('form').addEventListener('submit', (event) => {
    event.preventDefault();
    if (!online()) return;
    if (input.value.length === 6) location.assign(`/class/${input.value}`);
    else {
      help.hidden = false;
      input.setAttribute('aria-invalid', 'true');
      input.focus();
    }
  }, { signal: ctx.signal });
  return { onRoute() {}, unmount() {} };
}
