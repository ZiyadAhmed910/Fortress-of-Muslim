// The test site only: /class/sizes?at=/class/teach&w=360,390,412&h=780 shows a page as phones do.
const query = new URLSearchParams(location.search);
const at = /^\/class(\/|$|\?)/.test(query.get('at') ?? '') ? query.get('at') : '/class/teach';
const h = Math.min(1200, Number(query.get('h')) || 780);
for (const w of (query.get('w') ?? '360,390,412').split(',').map(Number).filter((n) => n >= 200 && n <= 2000)) {
  const box = document.createElement('div');
  const label = document.createElement('p');
  label.textContent = `${w} by ${h}`;
  const frame = document.createElement('iframe');
  frame.width = w;
  frame.height = h;
  frame.title = label.textContent;
  frame.src = at;
  box.append(label, frame);
  document.getElementById('frames').append(box);
}
