// A page that can play a sound fetches the likeliest ones early (js/on-demand/sound.js). A test that opens
// such a page would do the same for real, against the media host whose plays are counted.
const real = globalThis.fetch;
globalThis.fetch = (address, ...rest) => (/^https:\/\/media(?:-test)?\./.test(String(address?.url ?? address))
  ? Promise.reject(new TypeError('Tests do not reach the media host.'))
  : real(address, ...rest));
