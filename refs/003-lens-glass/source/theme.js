/* Runs in <head>, before the first paint, so a saved theme never flashes. It holds the list of
   themes (the registry), reads the choice saved on this device and puts it on <html>:
   data-theme (the theme shown), data-look (its recipe), data-accent and data-glass.
   Storage can be missing or blocked (private mode, strict settings): the page then follows the
   system and nothing breaks. docs/ui/THEMES.md says how to add a theme or a look. */
"use strict";
(function () {
  var root = document.documentElement;
  var KEY_THEME = "dg8045.theme";
  var KEY_ACCENT = "dg8045.accent";
  var KEY_GLASS = "dg8045.glass";

  /* ---- the registry ----------------------------------------------------------------------
     A look is a recipe for surfaces, bars and navigation; its rules live in one stylesheet.
     light and dark name the two themes "Auto" switches between. glass: the look draws glass. */
  var LOOKS = [
    { id: "classic", name: "Classic", light: "light", dark: "dark" },
    { id: "lens", name: "Lens", light: "daybreak", dark: "nocturne", glass: true }
  ];
  /* A theme is one block of tokens in its look's stylesheet plus one line here.
     canvas: the page colour, for the status bar. wall: the name of its wallpaper in index.html
     (<symbol id="wall-NAME"> and <symbol id="wall-NAME-wide">). accents: the three accent colours
     apply. key: a string in app.js. */
  var THEMES = [
    { id: "light", name: "Light", key: "set.light", look: "classic", canvas: "#e7e7f1", accents: true },
    { id: "dark", name: "Dark", key: "set.dark", look: "classic", canvas: "#0b0b1c", accents: true },
    { id: "nocturne", name: "Nocturne", look: "lens", canvas: "#05061c", wall: "nocturne" },
    { id: "daybreak", name: "Daybreak", look: "lens", canvas: "#f6f0ff", wall: "daybreak" },
    { id: "tide", name: "Tide", look: "lens", canvas: "#02121a", wall: "tide" },
    { id: "ember", name: "Ember", look: "lens", canvas: "#0e0408", wall: "ember" }
  ];
  var ACCENTS = { violet: true, cobalt: true, green: true };
  var AUTO = "auto-";             /* "auto-lens": follow the system inside the Lens family */
  var FIRST = "auto-classic";     /* what a device with nothing saved shows */
  var OLD = { system: "auto-classic" };  /* values saved by the page before it had families */

  function find(list, id) {
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) { return list[i]; } }
    return null;
  }
  function media(query) {
    try { return window.matchMedia ? window.matchMedia(query) : null; } catch (e) { return null; }
  }
  var darkMedia = media("(prefers-color-scheme: dark)");
  var calmMedia = media("(prefers-reduced-transparency: reduce)");

  function read(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function save(key, value) {
    try { window.localStorage.setItem(key, value); return true; } catch (e) { return false; }
  }
  /* Asked once, so Settings can say at once that this device cannot keep a choice. */
  function probe() {
    var key = "dg8045.probe";
    if (!save(key, "1")) { return false; }
    try { window.localStorage.removeItem(key); } catch (e) { return false; }
    return true;
  }

  /* ---- glass: which of the three ways to draw it -------------------------------------------
     lens: an SVG filter in backdrop-filter. Only Blink draws that, and no script can see what a
     filter painted, so this asks two things: the syntax is accepted, and the engine is Blink.
     The engine comes from the brand list when the browser gives one (not on plain HTTP), else
     from V8's own Intl.v8BreakIterator. Never from the browser's name alone. */
  function supports(prop, value) {
    try { return !!(window.CSS && window.CSS.supports && window.CSS.supports(prop, value)); }
    catch (e) { return false; }
  }
  function blink() {
    try {
      var data = window.navigator && window.navigator.userAgentData;
      if (data && data.brands && data.brands.length) {
        for (var i = 0; i < data.brands.length; i++) {
          if (data.brands[i].brand === "Chromium") { return true; }
        }
        return false;
      }
      return typeof Intl === "object" && "v8BreakIterator" in Intl;
    } catch (e) { return false; }
  }
  var canBlur = supports("backdrop-filter", "blur(1px)") || supports("-webkit-backdrop-filter", "blur(1px)");
  var canLens = supports("backdrop-filter", "url(#a)") && blink();

  function glassPath() {
    if (!canBlur || (calmMedia && calmMedia.matches)) { return "solid"; }
    return canLens && state.glass !== "simple" ? "lens" : "blur";
  }

  /* ---- the choice --------------------------------------------------------------------------- */
  var state = { theme: FIRST, accent: "violet", glass: "full" };

  function valid(choice) {
    if (typeof choice !== "string") { return false; }
    if (choice.indexOf(AUTO) === 0) { return !!find(LOOKS, choice.slice(AUTO.length)); }
    return !!find(THEMES, choice);
  }
  /* The theme on screen now: the choice itself, or for "Auto" the family's light or dark one.
     A list with a mistake in it (a family whose light theme does not exist) still shows a page. */
  function shown() {
    var id = state.theme;
    if (id.indexOf(AUTO) === 0) {
      var look = find(LOOKS, id.slice(AUTO.length));
      id = darkMedia && darkMedia.matches ? look.dark : look.light;
    }
    return find(THEMES, id) || THEMES[0];
  }

  /* A wallpaper is two pictures, wall-NAME (tall) and wall-NAME-wide. Both are set; the look's
     stylesheet shows the one that fits the window. The page has the wide slot first, so when
     the tall slot is there, both are. */
  function paintWall() {
    var use = document.getElementById ? document.getElementById("wall-use") : null;
    if (!use) { return false; }
    var wide = document.getElementById("wall-use-wide");
    var theme = shown();
    if (theme.wall) {
      use.setAttribute("href", "#wall-" + theme.wall);
      if (wide) { wide.setAttribute("href", "#wall-" + theme.wall + "-wide"); }
    } else {
      use.removeAttribute("href");
      if (wide) { wide.removeAttribute("href"); }
    }
    return true;
  }

  function apply() {
    var theme = shown();
    root.setAttribute("data-theme", theme.id);
    root.setAttribute("data-look", theme.look);
    root.setAttribute("data-accent", state.accent);
    root.setAttribute("data-glass", glassPath());
    var auto = state.theme.indexOf(AUTO) === 0 ? find(LOOKS, theme.look) : null;
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < metas.length; i++) {  /* the status bar matches the page */
      var scheme = metas[i].getAttribute("data-scheme") || "light";
      var at = auto ? find(THEMES, scheme === "dark" ? auto.dark : auto.light) : theme;
      metas[i].setAttribute("content", at.canvas);
    }
    paintWall();
  }

  function choose(theme, accent, glass) {
    if (OLD[theme]) { theme = OLD[theme]; }
    state.theme = valid(theme) ? theme : FIRST;
    state.accent = ACCENTS[accent] ? accent : "violet";
    state.glass = glass === "simple" ? "simple" : "full";
    apply();
  }

  choose(read(KEY_THEME), read(KEY_ACCENT), read(KEY_GLASS));

  /* The wallpaper is in <body>, which is not parsed yet: set it the moment it arrives, before
     the first paint. */
  if (!paintWall() && window.MutationObserver) {
    var seen = new window.MutationObserver(function () {
      if (paintWall()) { seen.disconnect(); }
    });
    seen.observe(root, { childList: true, subtree: true });
  }

  /* The system went dark or light, or its transparency setting changed. */
  var watchers = [];
  function changed() {
    apply();
    for (var i = 0; i < watchers.length; i++) { watchers[i](); }
  }
  function listen(list) {
    if (!list) { return; }
    if (list.addEventListener) { list.addEventListener("change", changed); }
    else if (list.addListener) { list.addListener(changed); }
  }
  listen(darkMedia);
  listen(calmMedia);

  /* Used by the Settings screen in app.js. set() answers false when the device cannot keep it. */
  window.RouterTheme = {
    canSave: probe(),
    looks: LOOKS,
    themes: THEMES,
    canLens: canLens,
    /* theme: the choice ("auto-lens", "tide"). shown: the theme on screen. glass: "full" or
       "simple". path: how glass is drawn now, "lens", "blur" or "solid". */
    get: function () {
      var theme = shown();
      return { theme: state.theme, accent: state.accent, glass: state.glass, shown: theme.id,
               look: theme.look, accents: !!theme.accents, path: glassPath() };
    },
    set: function (theme, accent, glass) {
      choose(theme, accent, glass === undefined ? state.glass : glass);
      var a = save(KEY_THEME, state.theme);
      var b = save(KEY_ACCENT, state.accent);
      var c = save(KEY_GLASS, state.glass);
      return a && b && c;
    },
    watch: function (fn) { watchers.push(fn); }
  };
}());
