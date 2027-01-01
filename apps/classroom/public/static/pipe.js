// The connection between a page and its room, used by every page here (the server copies this file
// into the student's page, so keep it to plain, older JavaScript and to one export).
//
// It is a WebSocket wherever that works. Some school networks and office programs block those, so a
// socket that cannot open is replaced by ordinary requests that wait for news: a little slower, the
// same game. on.open(), on.message(text) and on.close(code) are called the same way for both.
export function openPipe(room, on) {
  var path = '/class/live/' + room, ws = null, sid = '', ended = false, opened = false;
  function remember(set) {
    try { return set ? sessionStorage.setItem('classPipe', 'ask') : sessionStorage.getItem('classPipe') === 'ask'; } catch (e) { return false; }
  }
  function end(code) {
    if (ended) return;
    ended = true;
    if (ws) try { ws.close(); } catch (e) { /* already closed */ }
    on.close(code || 1006);
  }
  function post(body) {
    return fetch(path + '/poll', { method: 'POST', keepalive: !!body.bye, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) {
      if (!r.ok) throw new Error('refused');
      return r.json();
    });
  }
  function ask() {
    post({ open: true }).then(function (d) {
      if (ended) return;
      sid = d.sid;
      remember(true);
      on.open();
      (function next() {
        if (ended) return;
        post({ sid: sid }).then(function (news) {
          for (var i = 0; i < news.hear.length && !ended; i += 1) on.message(news.hear[i]);
          if (news.shut) end(news.shut); else next();
        }).catch(function () { end(); });
      })();
    }).catch(function () { end(); });
  }
  if (remember() || typeof WebSocket === 'undefined') ask();
  else {
    var give = setTimeout(function () { if (!opened) swap(); }, 5000);
    var swap = function () {
      clearTimeout(give);
      if (opened || ended || !ws) return;
      var dead = ws;
      ws = null;
      try { dead.close(); } catch (e) { /* never opened */ }
      ask();
    };
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + path);
    ws.onopen = function () { if (!ws) return; opened = true; clearTimeout(give); on.open(); };
    ws.onmessage = function (e) { if (!ended) on.message(e.data); };
    ws.onclose = function (e) { if (opened) end(e.code); else swap(); };
  }
  return {
    send: function (text) {
      if (ended) return;
      if (ws) ws.send(text);
      // Asking is itself the sign of life, so a ping needs no trip to the server.
      else if (text === 'ping') setTimeout(function () { if (!ended) on.message('pong'); }, 0);
      else if (sid) post({ sid: sid, say: text }).catch(function () { end(); });
    },
    close: function () { if (!ws && sid) post({ sid: sid, bye: true }).catch(function () {}); end(1000); },
  };
}
