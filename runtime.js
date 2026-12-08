/* Tiny runtime for the portfolio page.
   Renders the <template id="view"> with values from the Component class,
   re-renders on setState, and patches the DOM in place with morphdom
   so CSS animations and transitions keep running. */
(function () {
  'use strict';

  var VOID = { area: 1, base: 1, br: 1, col: 1, embed: 1, hr: 1, img: 1, input: 1, link: 1, meta: 1, source: 1, track: 1, wbr: 1 };
  var EVENTS = { onclick: 'click', onpointerenter: 'pointerenter', onpointerleave: 'pointerleave' };
  var handlers = [];

  function esc(v) {
    return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function lookup(ctx, path) {
    var parts = path.split('.'), v = ctx;
    for (var i = 0; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  function interp(text, ctx) {
    return text.replace(/\{\{\s*([\w.$]+)\s*\}\}/g, function (_, p) {
      var v = lookup(ctx, p);
      return v == null || typeof v === 'function' ? '' : esc(v);
    });
  }
  function exact(text) {
    var m = /^\s*\{\{\s*([\w.$]+)\s*\}\}\s*$/.exec(text);
    return m ? m[1] : null;
  }

  function renderNodes(nodes, ctx) {
    var out = '';
    for (var i = 0; i < nodes.length; i++) out += renderNode(nodes[i], ctx);
    return out;
  }

  function renderNode(node, ctx) {
    if (node.nodeType === 3) return interp(esc(node.nodeValue), ctx);
    if (node.nodeType !== 1) return '';
    var tag = node.localName;
    if (tag === 'sc-for') {
      var list = lookup(ctx, exact(node.getAttribute('list')) || '') || [];
      var as = node.getAttribute('as') || 'item', out = '';
      for (var i = 0; i < list.length; i++) {
        var sub = Object.create(ctx); sub[as] = list[i];
        out += renderNodes(node.childNodes, sub);
      }
      return out;
    }
    if (tag === 'sc-if') {
      return lookup(ctx, exact(node.getAttribute('value')) || '') ? renderNodes(node.childNodes, ctx) : '';
    }
    var html = '<' + tag;
    for (var a = 0; a < node.attributes.length; a++) {
      var at = node.attributes[a], name = at.name, val = at.value;
      if (name.indexOf('hint-') === 0) continue;
      var ev = EVENTS[name.toLowerCase()];
      if (ev) {
        var fn = lookup(ctx, exact(val) || '');
        if (typeof fn === 'function') { handlers.push(fn); html += ' data-dc-' + ev + '="' + (handlers.length - 1) + '"'; }
        continue;
      }
      html += ' ' + name + '="' + interp(esc(val), ctx) + '"';
    }
    html += '>';
    if (VOID[tag]) return html;
    return html + renderNodes(node.childNodes, ctx) + '</' + tag + '>';
  }

  function wire(root) {
    ['click', 'pointerenter', 'pointerleave'].forEach(function (ev) {
      var els = root.querySelectorAll('[data-dc-' + ev + ']');
      for (var i = 0; i < els.length; i++) {
        var fn = handlers[+els[i].getAttribute('data-dc-' + ev)];
        els[i]['on' + ev] = fn ? (function (f) { return function (e) { f(e); }; })(fn) : null;
      }
    });
  }

  window.DCLogic = function DCLogic() { this.state = {}; };
  window.DCLogic.prototype.setState = function (patch) {
    this.state = Object.assign({}, this.state || {}, patch);
    schedule();
  };

  var comp, tpl, mount, queued = false;
  function schedule() {
    if (queued) return; queued = true;
    requestAnimationFrame(function () { queued = false; render(); });
  }
  function render() {
    handlers = [];
    var html = renderNodes(tpl.content.childNodes, comp.renderVals() || {});
    var next = document.createElement('div'); next.innerHTML = html;
    window.morphdom(mount, next, { childrenOnly: true });
    wire(mount);
  }

  window.startPage = function (Component) {
    tpl = document.getElementById('view');
    mount = document.getElementById('app');
    comp = new Component();
    if (!comp.state) comp.state = {};
    render();
    if (comp.componentDidMount) comp.componentDidMount();
  };
})();
