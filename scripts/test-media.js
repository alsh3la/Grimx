// Check that posts with several photos stay within the media width, and that the rail has a settings button, using the shipped preload and CSS.
const { app, BrowserWindow, ipcMain, session } = require('electron');
const { readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const src = path.join(__dirname, '..', 'src');
const MAX = 620;
const settings = {
  theme: 'dark', accent: 'zinc', radius: 8, fontSize: 15, density: 'comfortable', feedWidth: 'fill', mediaMax: MAX,
  fontFamily: 'geist', lineHeight: 'normal', caps: 'none', hideRightRail: true, hideAds: true, nav: {}, uiZoom: 100,
};
const photo = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200"><rect width="900" height="1200" fill="#667"/><circle cx="450" cy="600" r="300" fill="#99a"/></svg>');
const img = `<img alt="Photo" src="${photo}" style="width:100%;height:100%;object-fit:cover;display:block">`;
const tile = '<div class="tile" data-slot="xds-context-menu-trigger"><a data-engagement-action="media">' + img + '</a></div>';
const oldTile = `<div class="tile"><div data-testid="tweetPhoto" style="height:100%">${img}</div></div>`;
const row = (tiles, style = '') => `<div class="row" style="${style}">${tiles.join('')}</div>`;
const wide = 'aspect-ratio:16/9';
const fill = 'position:absolute;inset:0';
const three = t => [t, `<div class="stack">${t}${t}</div>`];
const four = t => [`<div class="stack">${t}${t}</div>`, `<div class="stack">${t}${t}</div>`];
// Where the grid's height comes from differs: the row itself, a wrapper, or a padding spacer beside it.
const posts = {
  two: row([tile, tile], wide),
  twoWrapped: `<div style="${wide};position:relative">${row([tile, tile], fill)}</div>`,
  three: row(three(tile), wide),
  four: row(four(tile), wide),
  oldTwo: `<div style="position:relative"><div style="padding-bottom:56.25%"></div>${row([oldTile, oldTile], fill)}</div>`,
  quoted: `<div data-slot="embedded-tweet-frame"><article><div lang="en">Quoted post</div>${row([tile, tile], wide)}</article></div>`,
};
// X's sliding strip. Its height follows its own width ('strip') or the whole column ('tallStrip', as on a wide window).
const slide = (ratio, height) => `<div role="listitem" style="flex:none;height:${height};aspect-ratio:${ratio}">${tile}</div>`;
const strip = height => `<div class="group/carousel" style="position:relative;container-type:inline-size"><div><div role="list" class="scroller">${slide('3/2', height)}${slide('3/4', height)}</div></div><button class="arrow" aria-label="Next"><svg></svg></button></div>`;
// A strip whose slides X has cropped: the photos inside are wider or taller than their slides.
const sized = (w, h) => tile.replace(photo, 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#446"/><circle cx="60" cy="${h / 2}" r="60" fill="#c96"/><circle cx="${w - 60}" cy="${h / 2}" r="60" fill="#6c9"/></svg>`));
const cropped = photos => strip('1230px').replace(/<div role="listitem"[\s\S]*(?=<\/div><\/div><button)/, photos.map(([w, h]) => `<div role="listitem" style="flex:none;height:1230px;aspect-ratio:1.18">${sized(w, h)}</div>`).join(''));
const wholes = { wide: [[1920, 1080], [900, 1200]], extreme: [[3000, 600], [1200, 1200]] };
const strips = { strip: strip('68cqw'), tallStrip: strip('68vw'), fixedStrip: strip('1230px') };
const single = `<div class="single">${tile}</div>`;
const inline = `<div class="prose"><p>First paragraph</p>${tile}<p>Second paragraph</p>${tile}</div>`;
const article = (id, media) => `<div role="link" data-href="/reader/status/1"><article id="${id}"><div lang="en">A post with photos</div><div class="media">${media}</div><div role="group"><button>Like</button></div></article></div>`;
const page = `<!doctype html><html><head><style>
  body{margin:0} .row{display:flex;gap:4px} .stack{display:flex;flex-direction:column;gap:4px;flex:1;min-width:0}
  .tile{flex:1;min-width:0;min-height:0} .tile a{display:block;height:100%} .single .tile{aspect-ratio:3/4}
  .scroller{scrollbar-width:none;display:flex;gap:4px;overflow-x:auto} .scroller .tile{height:100%} .arrow{position:absolute;right:8px;top:50%;width:32px;height:32px;padding:0}
  .prose .tile{height:200px}
  #rail nav{display:flex;flex-direction:column} #grid{flex:1} #desktop{display:flex}
</style></head><body><div><div id="desktop"><div><div id="rail"><div data-rail-overflow><nav aria-label="Primary"><a href="/home" aria-label="Home"><span></span></a></nav></div><div><button aria-label="Account menu">A</button></div></div></div>
<div id="grid"><main><div id="urt:home:for-you">${Object.entries(posts).map(([id, media]) => article(id, media)).join('')}${Object.entries(strips).map(([id, media]) => article(id, media)).join('')}${Object.entries(wholes).map(([id, photos]) => article(id, cropped(photos))).join('')}${article('single', single)}${article('inline', inline)}</div></main></div></div></div></body></html>`;

app.whenReady().then(async () => {
  const names = ['tokens', 'shell', 'nav', 'feed', 'cards', 'composer', 'overlays', 'pages', 'search', 'motion', 'hide', 'x-layout', 'loading'];
  const css = names.map(name => readFileSync(path.join(src, 'theme', `${name}.css`), 'utf8')).join('\n');
  ipcMain.on('exiter:get-css', event => { event.returnValue = css; });
  ipcMain.on('exiter:get-settings-sync', event => { event.returnValue = settings; });
  ipcMain.on('exiter:get-fonts', event => { event.returnValue = []; });
  ipcMain.handle('exiter:get-settings', () => settings);
  let settingsOpened = 0;
  ipcMain.on('exiter:open-settings', () => { settingsOpened++; });
  ipcMain.handle('exiter:workspace', () => ({ pins: [] }));
  const testSession = session.fromPartition('grim-media-test');
  testSession.protocol.handle('https', () => new Response(page, { headers: { 'content-type': 'text/html' } }));
  const win = new BrowserWindow({ show: false, width: 1885, height: 946, webPreferences: {
    sandbox: true, session: testSession, backgroundThrottling: false, preload: path.join(src, 'preload.js'),
  } });
  try {
    await win.loadURL('https://x.com/home');
    for (const width of [700, 1260, 1885]) {
      win.setContentSize(width, 946);
      await win.webContents.executeJavaScript('new Promise(resolve => setTimeout(() => requestAnimationFrame(resolve), 400))');
      const sizes = await win.webContents.executeJavaScript(`Object.fromEntries([...document.querySelectorAll('article[id]')].map(post => {
        const boxes = [...post.querySelectorAll('.tile')].map(tile => tile.getBoundingClientRect());
        const left = Math.min(...boxes.map(b => b.left)), top = Math.min(...boxes.map(b => b.top));
        return [post.id, { width: Math.round(Math.max(...boxes.map(b => b.right)) - left), height: Math.round(Math.max(...boxes.map(b => b.bottom)) - top),
          tiles: boxes.map(b => Math.round(b.width)), tagged: !!post.querySelector('[data-exiter-media-grid]') }];
      }))`);
      if (process.env.GRIM_TEST_VERBOSE) console.log(width, JSON.stringify(sizes));
      if (process.env.GRIM_TEST_SHOT) await win.webContents.executeJavaScript(`document.getElementById('wide').scrollIntoView(); new Promise(r => setTimeout(r, 200))`);
      if (process.env.GRIM_TEST_SHOT && width === 1885) writeFileSync(process.env.GRIM_TEST_SHOT, (await win.webContents.capturePage()).toPNG());
      for (const id of Object.keys(posts)) {
        const actual = sizes[id];
        assert.ok(actual.width <= MAX && actual.width > 400, `${id} at ${width}: grid is ${actual.width}px wide`);
        assert.ok(Math.abs(actual.height - actual.width * 9 / 16) < 3, `${id} at ${width}: grid keeps its shape (${actual.width}x${actual.height})`);
        assert.ok(actual.tiles.every(w => Math.abs(w - (actual.width - 4) / 2) < 2), `${id} at ${width}: tiles share the grid evenly (${actual.tiles})`);
      }
      const stripSizes = await win.webContents.executeJavaScript(`Object.fromEntries(${JSON.stringify(Object.keys(strips))}.map(id => {
        const post = document.getElementById(id), rect = el => el.getBoundingClientRect();
        const frame = rect(post.querySelector('[class~="group/carousel"]')), arrow = rect(post.querySelector('.arrow')), list = post.querySelector('.scroller');
        return [id, { width: frame.width, height: frame.height, forced: !!post.querySelector('[data-exiter-media-strip]'), arrowInside: arrow.right <= frame.right && arrow.bottom <= frame.bottom,
          scrolls: list.scrollWidth > list.clientWidth, slides: [...post.querySelectorAll('.tile')].map(t => rect(t).width / rect(t).height),
          photos: [...post.querySelectorAll('.tile img')].map(t => rect(t).height) }];
      }))`);
      if (process.env.GRIM_TEST_VERBOSE) console.log(width, JSON.stringify(stripSizes));
      for (const [id, actual] of Object.entries(stripSizes)) {
        assert.ok(actual.width <= MAX && actual.width > 400, `${id} at ${width}: strip is ${actual.width}px wide`);
        assert.ok(actual.height <= actual.width && actual.height > 200, `${id} at ${width}: strip is ${actual.height}px tall`);
        assert.ok(actual.arrowInside && actual.scrolls, `${id} at ${width}: the arrow stays on the strip and it still scrolls`);
        // X sizes 'strip' itself. The others follow the photo, which is 3:4 in both slides.
        assert.ok(Math.abs(actual.slides[0] - (actual.forced ? 0.75 : 1.5)) < 0.16 && Math.abs(actual.slides[1] - 0.75) < 0.05, `${id} at ${width}: slides keep their proportions (${actual.slides})`);
        assert.ok(actual.photos.every(h => Math.abs(h - actual.height) < 20), `${id} at ${width}: photos fill the strip (${actual.photos})`);
      }
      const whole = await win.webContents.executeJavaScript(`Object.fromEntries(${JSON.stringify(Object.keys(wholes))}.map(id => {
        const post = document.getElementById(id), frame = post.querySelector('[class~="group/carousel"]').getBoundingClientRect();
        return [id, { height: frame.height, width: frame.width, photos: [...post.querySelectorAll('.tile img')].map(img => {
          const box = img.getBoundingClientRect();
          return { shown: box.width / box.height, real: img.naturalWidth / img.naturalHeight, fit: getComputedStyle(img).objectFit };
        }) }];
      }))`);
      if (process.env.GRIM_TEST_VERBOSE) console.log(width, JSON.stringify(whole));
      for (const [id, actual] of Object.entries(whole)) {
        assert.ok(actual.height > 200 && actual.height <= actual.width * 0.75, `${id} at ${width}: strip is ${actual.height}px tall`);
        // At 700px the column is narrower than the media width, so a slide may lose a few percent.
        for (const p of actual.photos) assert.ok(p.fit === 'contain' || Math.abs(p.shown / p.real - 1) < (width === 700 ? 0.08 : 0.02), `${id} at ${width}: the whole photo shows (${p.shown} vs ${p.real})`);
      }
      assert.ok(sizes.single.width <= MAX && !sizes.single.tagged, 'a single photo keeps its own limit');
      assert.equal(sizes.inline.tagged, false, 'photos between paragraphs are not treated as a grid');
    }
    // X's newer rail, then the older one: one button, directly above the account button, that opens GrimX's settings.
    const rail = async (selector, name) => {
      const found = await win.webContents.executeJavaScript(`new Promise(resolve => setTimeout(() => {
        const account = document.querySelector('${selector}'), all = [...document.querySelectorAll('[data-exiter-settings]')];
        const a = account.getBoundingClientRect(), b = all[0]?.getBoundingClientRect();
        all[0]?.click();
        resolve({ count: all.length, above: !!b && b.bottom <= a.top && a.top - b.bottom < 24, centred: !!b && Math.abs((b.left + b.right) - (a.left + a.right)) < 3, width: b?.width });
      }, 300))`);
      assert.deepEqual(found, { count: 1, above: true, centred: true, width: 40 }, `settings button in ${name}`);
    };
    await rail('button[aria-label="Account menu"]', 'the newer rail');
    await win.webContents.executeJavaScript(`document.querySelector('#rail').remove();
      document.body.insertAdjacentHTML('afterbegin', '<header role="banner"><div><button aria-label="Account menu" data-testid="SideNav_AccountSwitcher_Button"><div data-testid="UserAvatar-Container-user"></div></button></div></header>')`);
    await rail('[data-testid="SideNav_AccountSwitcher_Button"]', 'the older rail');
    assert.equal(settingsOpened, 2, 'the button opens settings');
    console.log('Photo and settings button checks passed.');
    app.exit(0);
  } catch (error) {
    console.error(error);
    app.exit(1);
  }
});
