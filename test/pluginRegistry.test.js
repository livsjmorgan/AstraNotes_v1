const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const eventBus = require('../src/eventBus');
const {
  registerPlugin,
  registerView,
  getPlugins,
  getRegisteredViews,
  setPluginApiProvider,
  __resetForTests,
} = require('../src/pluginRegistry');

describe('pluginRegistry', () => {
  beforeEach(() => {
    __resetForTests();
    global.emit = eventBus.emit;
    global.on = eventBus.on;
    global.off = eventBus.off;
    setPluginApiProvider(() => ({ version: 'test' }));
  });

  function createPanel(id) {
    const dom = new JSDOM('<div></div>');
    const panel = dom.window.document.createElement('section');
    panel.id = id;
    return panel;
  }

  it('registers a plugin with views', () => {
    const panel = createPanel('plugin-panel');
    registerPlugin({
      id: 'demo',
      name: 'Demo Plugin',
      views: [{ id: 'demo-view', label: 'Demo', panel }],
    });

    const plugins = getPlugins();
    assert.equal(plugins.length, 1);
    assert.equal(plugins[0].id, 'demo');

    const views = getRegisteredViews();
    assert.equal(views.length, 1);
    assert.equal(views[0].id, 'demo-view');
    assert.equal(views[0].panel.getAttribute('data-view-panel'), 'demo-view');
  });

  it('rejects duplicate plugin ids', () => {
    registerPlugin({ id: 'dup', name: 'First' });
    assert.throws(
      () => registerPlugin({ id: 'dup', name: 'Second' }),
      /already registered/
    );
  });

  it('registers a standalone view', () => {
    const panel = createPanel('standalone-panel');
    registerView({ id: 'extra', label: 'Extra', panel });
    const views = getRegisteredViews();
    assert.ok(views.some((view) => view.id === 'extra'));
  });
});
