// ==UserScript==
// @name         TypeRacer: Tape Mode
// @namespace    http://tampermonkey.net/
// @version      1.4
// @description  A highly customizable, tape mode for TypeRacer
// @author       miyakejima / polka7 / misstheoretical
// @match        *://play.typeracer.com/*
// @match        *://staging.typeracer.com/*
// @match        *://data.typeracer.com/*
// @grant        GM_addStyle
// @grant        GM_setValue
// @grant        GM_getValue
// ==/UserScript==

(function() {
    'use strict';

    const GOOGLE_FONTS_URL = "https://fonts.googleapis.com/css2?family=Courier+Prime:ital,wght@0,400;0,700;1,400&family=Fira+Code:wght@300..700&family=IBM+Plex+Mono:wght@100..700&family=Inconsolata:wght@200..900&family=Inter:wght@100..900&family=JetBrains+Mono:wght@100..800&family=Merriweather:wght@300..900&family=Montserrat:wght@100..900&family=Nunito:wght@200..1000&family=Open+Sans:wght@300..800&family=Oxygen+Mono&family=PT+Mono&family=Playfair+Display:wght@400..900&family=Raleway:wght@100..900&family=Roboto+Mono:wght@100..700&family=Roboto+Slab:wght@100..900&family=Roboto:wght@100..900&family=Source+Code+Pro:wght@200..900&family=Space+Mono:ital,wght@0,400;0,700;1,400&family=Ubuntu+Mono:wght@400;700&display=swap";

    const DEFAULTS = {
        coverMode: true, smartLock: false, hideInput: true, hideRaceTrack: false,
        tapeWidth: 900, tapeHeight: 80, fontSize: 32, fontWeight: 400, letterSpacing: 0,
        fontFamily: "'Roboto Mono', monospace", showCaret: true, cursorWidth: 2,
        manualPositioning: false, manualX: 100, manualY: 100,
        smoothness: 1.0, blinkSpeed: 1.0, windowOpacity: 100,
        showLiveWpm: true, wpmFontSize: 40, wpmRainbow: true, wpmUpdateInterval: 100,
        pacemakerMode: true, pacemakerWpm: 100, pacemakerColor: "#444444",
        bg: "#000000", textMain: "#555555", textCorrect: "#ffffff",
        textError: "#999999", cursorColor: "#dddddd",
        showProgressBar: true, focusMode: false, focusOpacity: 0.8,
        particleMode: false, dynamicLighting: false,
        soundEnabled: false, soundVolume: 60,
        keymapMode: 'off',
        keymapScale: 80, keymapOpacity: 90,
        keymapBg: '#0d0d0d', keymapKeyColor: '#1c1c1c',
        keymapKeyBorder: '#2e2e2e', keymapKeyTextColor: '#4a4a4a',
        keymapPressColor: '#e0e0e0', keymapErrorColor: '#cc3333',
        keymapNextColor: '#5566ee', keymapBorderRadius: 6, keymapPressDepth: 3,
    };

    const FONT_OPTIONS = [
        { name: "Roboto Mono",              val: "'Roboto Mono', monospace" },
        { name: "JetBrains Mono",           val: "'JetBrains Mono', monospace" },
        { name: "Fira Code",                val: "'Fira Code', monospace" },
        { name: "Source Code Pro",          val: "'Source Code Pro', monospace" },
        { name: "IBM Plex Mono",            val: "'IBM Plex Mono', monospace" },
        { name: "Space Mono",               val: "'Space Mono', monospace" },
        { name: "Ubuntu Mono",              val: "'Ubuntu Mono', monospace" },
        { name: "Inconsolata",              val: "'Inconsolata', monospace" },
        { name: "PT Mono",                  val: "'PT Mono', monospace" },
        { name: "Courier Prime",            val: "'Courier Prime', monospace" },
        { name: "Oxygen Mono",              val: "'Oxygen Mono', monospace" },
        { name: "Inter (Sans)",             val: "'Inter', sans-serif" },
        { name: "Roboto (Sans)",            val: "'Roboto', sans-serif" },
        { name: "Open Sans (Sans)",         val: "'Open Sans', sans-serif" },
        { name: "Montserrat (Sans)",        val: "'Montserrat', sans-serif" },
        { name: "Nunito (Sans)",            val: "'Nunito', sans-serif" },
        { name: "Raleway (Sans)",           val: "'Raleway', sans-serif" },
        { name: "Merriweather (Serif)",     val: "'Merriweather', serif" },
        { name: "Roboto Slab (Serif)",      val: "'Roboto Slab', serif" },
        { name: "Playfair Display (Serif)", val: "'Playfair Display', serif" }
    ];

    // ── Config (GM storage + legacy localStorage migration) ──────────────────
    function loadConfig() {
        try { const l = localStorage.getItem('tr_tape_config'); if (l) { GM_setValue('tr_tape_config', l); localStorage.removeItem('tr_tape_config'); } } catch(e) {}
        try {
            const raw = GM_getValue('tr_tape_config', null);
            if (raw) {
                const saved = JSON.parse(raw);
                if ('wpmColorMatch' in saved && !('wpmRainbow' in saved)) { saved.wpmRainbow = !saved.wpmColorMatch; delete saved.wpmColorMatch; }
                return { ...DEFAULTS, ...saved };
            }
        } catch(e) {}
        return { ...DEFAULTS };
    }
    let CFG = loadConfig();
    function saveConfig() { GM_setValue('tr_tape_config', JSON.stringify(CFG)); }

    function hexToRgba(hex, alphaPercent) {
        const alpha = alphaPercent / 100;
        if (/^#([A-Fa-f0-9]{3}){1,2}$/.test(hex)) {
            let c = hex.substring(1).split('');
            if (c.length === 3) c = [c[0],c[0],c[1],c[1],c[2],c[2]];
            c = '0x' + c.join('');
            return `rgba(${(c>>16)&255},${(c>>8)&255},${c&255},${alpha})`;
        }
        return hex;
    }

    function shiftColor(hex, delta) {
        if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) return hex;
        const r = Math.min(255, Math.max(0, parseInt(hex.slice(1,3),16) + delta));
        const g = Math.min(255, Math.max(0, parseInt(hex.slice(3,5),16) + delta));
        const b = Math.min(255, Math.max(0, parseInt(hex.slice(5,7),16) + delta));
        return '#' + [r,g,b].map(v => v.toString(16).padStart(2,'0')).join('');
    }

    function loadFonts() {
        if (!document.getElementById('tr-google-fonts')) {
            const l = document.createElement('link');
            l.id = 'tr-google-fonts'; l.rel = 'stylesheet'; l.href = GOOGLE_FONTS_URL;
            document.head.appendChild(l);
        }
    }

    // ── NK Cream Sound Synthesis ──────────────────────────────────────────────
    // NK Cream = warm mid-range "thock". Built from filtered broadband noise:
    //   1. Highpass  → strips sub-bass rumble
    //   2. Lowpass   → sweeps down over the decay (warmth rolloff)
    //   3. Peaking   → resonant body bump at ~255 Hz (the thock)
    //   4. Peaking   → upper warmth at ~510 Hz
    //   + A separate transient click burst at attack onset
    // Error keys get a lower-pitched, slightly heavier version (~155 Hz).
    let _audioCtx = null;
    let _noiseBuffer = null;

    function getAudioCtx() {
        if (!_audioCtx) _audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        return _audioCtx;
    }

    function getNoiseBuffer(ctx) {
        if (_noiseBuffer) return _noiseBuffer;
        const len = Math.floor(ctx.sampleRate * 0.15);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        _noiseBuffer = buf;
        return buf;
    }

    function playKeystrokeSound(isError) {
        if (!CFG.soundEnabled) return;
        try {
            const ctx = getAudioCtx(), now = ctx.currentTime;
            const vol = (CFG.soundVolume / 100) * (isError ? 0.50 : 0.62);
            const decay = isError ? 0.090 : 0.065;

            const master = ctx.createGain();
            master.gain.setValueAtTime(0, now);
            master.gain.linearRampToValueAtTime(vol, now + 0.002);
            master.gain.exponentialRampToValueAtTime(0.0001, now + decay);
            master.connect(ctx.destination);

            const noise = ctx.createBufferSource();
            noise.buffer = getNoiseBuffer(ctx);

            const hp = ctx.createBiquadFilter();
            hp.type = 'highpass'; hp.frequency.value = isError ? 55 : 80;

            const lp = ctx.createBiquadFilter();
            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(isError ? 600 : 950, now);
            lp.frequency.exponentialRampToValueAtTime(isError ? 160 : 240, now + decay);
            lp.Q.value = 0.65;

            const body = ctx.createBiquadFilter();
            body.type = 'peaking'; body.frequency.value = isError ? 155 : 255;
            body.gain.value = isError ? 11 : 9.5; body.Q.value = 2.0;

            const warm = ctx.createBiquadFilter();
            warm.type = 'peaking'; warm.frequency.value = isError ? 310 : 510;
            warm.gain.value = 4.5; warm.Q.value = 1.3;

            noise.connect(hp); hp.connect(lp); lp.connect(body); body.connect(warm); warm.connect(master);
            noise.start(now); noise.stop(now + decay + 0.02);

            // Transient click at leading edge
            const cg = ctx.createGain();
            cg.gain.setValueAtTime(0, now);
            cg.gain.linearRampToValueAtTime(vol * 0.38, now + 0.0008);
            cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);
            cg.connect(ctx.destination);
            const click = ctx.createBufferSource();
            click.buffer = getNoiseBuffer(ctx);
            const cbp = ctx.createBiquadFilter();
            cbp.type = 'bandpass'; cbp.frequency.value = isError ? 380 : 720; cbp.Q.value = 0.6;
            click.connect(cbp); cbp.connect(cg);
            click.start(now); click.stop(now + 0.015);
        } catch(e) {}
    }

    // ── Keymap ────────────────────────────────────────────────────────────────
    const KEYMAP_LAYOUT = [
        ['`','1','2','3','4','5','6','7','8','9','0','-','='],
        ['q','w','e','r','t','y','u','i','o','p','[',']','\\'],
        ['a','s','d','f','g','h','j','k','l',';',"'"],
        ['z','x','c','v','b','n','m',',','.','/'],
        [' ']
    ];
    const ROW_OFFSETS = [0, 0.5, 0.75, 1.25, 3.75];

    function buildKeymapUI() {
        const ex = document.getElementById('tr-keymap');
        if (ex) ex.remove();
        state.dom.keymap = null;
        if (CFG.keymapMode === 'off') return;

        const s    = CFG.keymapScale / 100;
        const kw   = Math.round(36 * s);
        const kh   = Math.round(32 * s);
        const gap  = Math.round(4  * s);
        const fs   = Math.round(10 * s);
        const br   = Math.round(CFG.keymapBorderRadius * s);
        const pad  = Math.round(10 * s);
        const depth = CFG.keymapPressDepth;

        const wrap = document.createElement('div');
        wrap.id = 'tr-keymap';
        Object.assign(wrap.style, {
            position: 'fixed', bottom: '18px', left: '50%',
            transform: 'translateX(-50%)', zIndex: '999997',
            pointerEvents: 'none', userSelect: 'none',
            opacity: String(CFG.keymapOpacity / 100),
        });

        const board = document.createElement('div');
        Object.assign(board.style, {
            display: 'inline-flex', flexDirection: 'column', gap: gap + 'px',
            background: hexToRgba(CFG.keymapBg, 96),
            border: '1px solid ' + shiftColor(CFG.keymapBg, 22),
            borderRadius: (br + 4) + 'px',
            padding: pad + 'px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.85)',
        });

        KEYMAP_LAYOUT.forEach((row, rIdx) => {
            const rowEl = document.createElement('div');
            Object.assign(rowEl.style, {
                display: 'flex', gap: gap + 'px',
                marginLeft: (ROW_OFFSETS[rIdx] * (kw + gap)) + 'px',
            });

            row.forEach(ch => {
                const isSpace = ch === ' ';
                const w     = isSpace ? kw * 6 + gap * 5 : kw;
                const label = isSpace ? 'space' : ch.toUpperCase();
                const key   = document.createElement('div');
                key.dataset.kmKey = ch;
                const edgeColor = shiftColor(CFG.keymapKeyColor, -18);
                Object.assign(key.style, {
                    width: w + 'px', height: kh + 'px',
                    background: CFG.keymapKeyColor,
                    border: '1px solid ' + CFG.keymapKeyBorder,
                    borderBottom: depth + 'px solid ' + edgeColor,
                    borderRadius: br + 'px',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontFamily: "'Segoe UI', Roboto, system-ui, sans-serif",
                    fontSize: fs + 'px', fontWeight: '500',
                    color: CFG.keymapKeyTextColor,
                    letterSpacing: '0.03em',
                    boxSizing: 'border-box', flexShrink: '0',
                    transition: 'background 0.07s, color 0.07s, transform 0.05s, border-bottom-width 0.05s, border-bottom-color 0.07s',
                    willChange: 'transform',
                });
                key.textContent = label;
                rowEl.appendChild(key);
            });
            board.appendChild(rowEl);
        });

        wrap.appendChild(board);
        document.body.appendChild(wrap);
        state.dom.keymap = wrap;

        if (CFG.keymapMode === 'next' && state.activeText) highlightNextKey();
    }

    function getKeyEl(ch) {
        if (!state.dom.keymap || !ch) return null;
        const lookup = ch === ' ' ? ' ' : ch.toLowerCase();
        try { return state.dom.keymap.querySelector('[data-km-key="' + CSS.escape(lookup) + '"]'); }
        catch(e) { return null; }
    }

    function resetAllKeys() {
        if (!state.dom.keymap) return;
        const depth = CFG.keymapPressDepth;
        const edge  = shiftColor(CFG.keymapKeyColor, -18);
        state.dom.keymap.querySelectorAll('[data-km-key]').forEach(el => {
            el.style.background        = CFG.keymapKeyColor;
            el.style.color             = CFG.keymapKeyTextColor;
            el.style.transform         = '';
            el.style.borderBottomColor = edge;
            el.style.borderBottomWidth = depth + 'px';
        });
    }

    function reactFlashKey(ch, isError) {
        if (CFG.keymapMode !== 'react' || !state.dom.keymap) return;
        const el = getKeyEl(ch); if (!el) return;
        const pressColor = isError ? CFG.keymapErrorColor : CFG.keymapPressColor;
        const depth = CFG.keymapPressDepth;
        el.style.background        = shiftColor(pressColor, -35);
        el.style.color             = pressColor;
        el.style.borderBottomColor = shiftColor(pressColor, -55);
        el.style.borderBottomWidth = '1px';
        el.style.transform         = 'translateY(' + (depth - 1) + 'px)';
        clearTimeout(el._trFlash);
        el._trFlash = setTimeout(() => {
            el.style.background        = CFG.keymapKeyColor;
            el.style.color             = CFG.keymapKeyTextColor;
            el.style.borderBottomColor = shiftColor(CFG.keymapKeyColor, -18);
            el.style.borderBottomWidth = depth + 'px';
            el.style.transform         = '';
        }, 115);
    }

    function highlightNextKey() {
        if (CFG.keymapMode !== 'next' || !state.dom.keymap) return;
        resetAllKeys();
        if (!state.activeText) return;
        const totalTyped = state.committedIndex + (state.dom.input ? normalize(state.dom.input.value).length : 0);
        const ch = state.activeText[totalTyped]; if (!ch) return;
        const el = getKeyEl(ch); if (!el) return;
        el.style.background        = shiftColor(CFG.keymapNextColor, -35);
        el.style.color             = CFG.keymapNextColor;
        el.style.borderBottomColor = shiftColor(CFG.keymapNextColor, -55);
    }

    function updateKeymap(pressedChar, isError) {
        if (CFG.keymapMode === 'off' || !state.dom.keymap) return;
        if (CFG.keymapMode === 'react') reactFlashKey(pressedChar, isError);
        if (CFG.keymapMode === 'next')  highlightNextKey();
    }

    // ── Game Styles ───────────────────────────────────────────────────────────
    function updateGameStyles() {
        const widthVal     = CFG.tapeWidth + 'px';
        const hideInputCSS = CFG.hideInput ? `.txtInput{opacity:0!important;color:transparent!important;caret-color:transparent!important}` : '';
        const hideTrackCSS = CFG.hideRaceTrack ? `.scoreboard,.progressBar{display:none!important}` : '';
        const bgRgba       = hexToRgba(CFG.bg, CFG.coverMode ? 100 : CFG.windowOpacity);
        const caretDisplay = CFG.showCaret ? 'block' : 'none';
        let posCSS;
        if (!CFG.coverMode) {
            if (!CFG.manualPositioning) posCSS = CFG.smartLock ? `position:absolute;z-index:999999;` : `position:absolute;left:50%;transform:translateX(-50%);width:${widthVal};z-index:999999;`;
            else posCSS = `position:absolute;z-index:999999;width:${widthVal};`;
        } else posCSS = `position:absolute;z-index:999999;transform:none;display:flex;align-items:center;justify-content:center;`;
        const pe = (CFG.manualPositioning && !CFG.coverMode) ? 'auto'  : 'none';
        const cs = (CFG.manualPositioning && !CFG.coverMode) ? 'grab'  : 'default';
        const css = `
            ${hideInputCSS}${hideTrackCSS}
            .countdownPopup,.raceAgainLink,.gwt-PopupPanel{z-index:2147483647!important}
            .cursor,.caret,.blink{opacity:0!important;visibility:hidden!important;display:none!important}
            #tr-focus-dimmer{position:fixed;top:0;left:0;width:100vw;height:100vh;background:rgba(0,0,0,${CFG.focusOpacity});z-index:999900;opacity:0;pointer-events:none;transition:opacity .5s}
            #tr-focus-dimmer.active{opacity:1;pointer-events:auto}
            #tr-tape-overlay{${posCSS}background:${bgRgba};border-radius:6px;display:none;pointer-events:${pe};cursor:${cs};user-select:none;box-sizing:border-box;overflow:visible;will-change:transform,left,top;border:3px solid transparent;transition:border-color .2s,box-shadow .2s;box-shadow:0 4px 15px rgba(0,0,0,.5)}
            #tr-tape-overlay.sema-red{border-color:#ff3333!important}
            #tr-tape-overlay.sema-yellow{border-color:#ffcc00!important}
            #tr-tape-overlay.sema-green{border-color:#33ff33!important}
            #tr-tape-window{width:100%;height:${CFG.tapeHeight}px;position:relative;overflow:visible;border-radius:4px;border:none;box-sizing:border-box;background:transparent;display:flex;align-items:center}
            #tr-tape-mask{width:100%;height:100%;overflow:hidden;position:relative;contain:strict}
            #tr-tape-strip{position:absolute;left:50%;top:0;bottom:0;display:flex;align-items:center;white-space:pre;font-family:${CFG.fontFamily};font-size:${CFG.fontSize}px;font-weight:${CFG.fontWeight};letter-spacing:${CFG.letterSpacing}px;color:${CFG.textMain};text-shadow:0 1px 2px rgba(0,0,0,.3);will-change:transform;transform:translate3d(0,0,0);transition:transform ${CFG.smoothness}s cubic-bezier(.25,1,.5,1)}
            #tr-tape-cursor{display:${caretDisplay};position:absolute;left:50%;top:25%;bottom:25%;height:auto;width:${CFG.cursorWidth}px;background-color:${CFG.cursorColor};z-index:20;border-radius:2px;box-shadow:0 0 10px ${CFG.cursorColor};animation:tr-blink ${CFG.blinkSpeed}s infinite;transform:translateX(-50%)}
            #tr-tape-ghost{position:absolute;left:0;top:25%;bottom:25%;height:auto;width:${CFG.cursorWidth}px;background-color:${CFG.pacemakerColor};z-index:10;opacity:.6;border-radius:2px;will-change:transform;pointer-events:none}
            #tr-live-wpm{position:absolute;left:50%;bottom:100%;transform:translateX(-50%) translateY(-10px);color:#eee;font-family:'Segoe UI',Roboto,sans-serif;font-size:${CFG.wpmFontSize}px;font-weight:800;white-space:nowrap;opacity:0;transition:opacity .2s,color .2s;z-index:1000005;pointer-events:none;text-shadow:0 2px 4px rgba(0,0,0,.8);background:transparent;border:none;box-shadow:none;padding:0}
            #tr-progress-bar{position:absolute;bottom:0;left:0;height:3px;background:#4caf50;width:0%;transition:width .1s linear;z-index:25}
            .tr-particle{position:absolute;width:4px;height:4px;background:${CFG.textCorrect};border-radius:50%;pointer-events:none;z-index:100}
            @keyframes tr-blink{0%,100%{opacity:1}50%{opacity:0}}
            .tr-char{display:inline-block;transform:translateZ(0)}
            .tr-char.c{color:${CFG.textCorrect}}
            .tr-char.e{color:${CFG.textError};text-decoration:underline}
        `;
        let s = document.getElementById('tr-tape-css');
        if (!s) { s = document.createElement('style'); s.id = 'tr-tape-css'; document.head.appendChild(s); }
        s.textContent = css;
    }

    // ── State ─────────────────────────────────────────────────────────────────
    let state = {
        activeText: '', charWidths: [],
        dom: { tape:null,window:null,strip:null,input:null,target:null,ghost:null,wpm:null,spans:[],progress:null,dimmer:null,keymap:null },
        committedIndex:0, lastInputVal:'', lastInputType:'',
        isReady:false, startTime:null, isRacing:false,
        lastWpmUpdate:0, currentWpm:0, semaphoreState:'idle',
        tempFocusDisabled:false, inputListenerAbort:null,
    };

    // ── Config Schema (drives save handler) ───────────────────────────────────
    const CFG_SCHEMA = [
        ['cfg-coverMode','coverMode','bool'],['cfg-smartLock','smartLock','bool'],
        ['cfg-hideInput','hideInput','bool'],['cfg-hideRaceTrack','hideRaceTrack','bool'],
        ['cfg-showProgressBar','showProgressBar','bool'],['cfg-manualPositioning','manualPositioning','bool'],
        ['cfg-showCaret','showCaret','bool'],['cfg-pacemakerMode','pacemakerMode','bool'],
        ['cfg-showLiveWpm','showLiveWpm','bool'],['cfg-wpmRainbow','wpmRainbow','bool'],
        ['cfg-particleMode','particleMode','bool'],['cfg-dynamicLighting','dynamicLighting','bool'],
        ['cfg-focusMode','focusMode','bool'],['cfg-soundEnabled','soundEnabled','bool'],
        ['cfg-tapeWidth','tapeWidth','int'],['cfg-tapeHeight','tapeHeight','int'],
        ['cfg-fontSize','fontSize','int'],['cfg-fontWeight','fontWeight','int'],
        ['cfg-cursorWidth','cursorWidth','int'],['cfg-wpmFontSize','wpmFontSize','int'],
        ['cfg-wpmUpdateInterval','wpmUpdateInterval','int'],['cfg-pacemakerWpm','pacemakerWpm','int'],
        ['cfg-soundVolume','soundVolume','int'],
        ['cfg-keymapScale','keymapScale','int'],['cfg-keymapOpacity','keymapOpacity','int'],
        ['cfg-keymapBorderRadius','keymapBorderRadius','int'],['cfg-keymapPressDepth','keymapPressDepth','int'],
        ['cfg-smoothness','smoothness','float'],['cfg-windowOpacity','windowOpacity','int'],
        ['cfg-focusOpacity','focusOpacity','float'],
        ['cfg-fontFamily','fontFamily','str'],['cfg-bg','bg','str'],
        ['cfg-textMain','textMain','str'],['cfg-textCorrect','textCorrect','str'],
        ['cfg-textError','textError','str'],['cfg-cursorColor','cursorColor','str'],
        ['cfg-pacemakerColor','pacemakerColor','str'],['cfg-keymapMode','keymapMode','str'],
        ['cfg-keymapBg','keymapBg','str'],['cfg-keymapKeyColor','keymapKeyColor','str'],
        ['cfg-keymapKeyBorder','keymapKeyBorder','str'],['cfg-keymapKeyTextColor','keymapKeyTextColor','str'],
        ['cfg-keymapPressColor','keymapPressColor','str'],['cfg-keymapErrorColor','keymapErrorColor','str'],
        ['cfg-keymapNextColor','keymapNextColor','str'],
    ];

    function readConfigFromUI() {
        CFG_SCHEMA.forEach(([id,key,type]) => {
            const el = document.getElementById(id); if (!el) return;
            if (type==='bool')  CFG[key] = el.checked;
            if (type==='int')   CFG[key] = parseInt(el.value)   || 0;
            if (type==='float') CFG[key] = parseFloat(el.value) || 0;
            if (type==='str')   CFG[key] = el.value;
        });
    }

    // ── UI ────────────────────────────────────────────────────────────────────
    function buildUI() {
        if (document.getElementById('tr-ui-btn')) return;
        const btn = document.createElement('div');
        btn.id='tr-ui-btn'; btn.innerHTML='⚙️'; btn.title='Tape Mode Settings'; btn.onclick=toggleMenu;
        document.body.appendChild(btn);

        const overlay = document.createElement('div');
        overlay.id = 'tr-ui-overlay';
        overlay.onclick = e => { if (e.target === overlay) toggleMenu(); };

        const fontOpts = FONT_OPTIONS.map(f => `<option value="${f.val}" ${CFG.fontFamily===f.val?'selected':''}>${f.name}</option>`).join('');

        overlay.innerHTML = `<div id="tr-ui-modal">
<div class="tr-sidebar">
  <div class="tr-sidebar-header">Tape Mode</div>
  <div class="tr-tab-btn active" data-tab="tab-layout">Layout</div>
  <div class="tr-tab-btn" data-tab="tab-typography">Typography</div>
  <div class="tr-tab-btn" data-tab="tab-colors">Colors</div>
  <div class="tr-tab-btn" data-tab="tab-visuals">Visuals</div>
  <div class="tr-tab-btn" data-tab="tab-keymap">Keymap</div>
  <div class="tr-tab-btn" data-tab="tab-behavior">Behavior</div>
  <div class="tr-tab-btn" data-tab="tab-about">About</div>
</div>
<div class="tr-main-view"><div class="tr-content">

<div id="tab-layout" class="tr-tab-pane active">
  <div class="tr-group"><div class="tr-group-title">Sizing Mode</div>
    <div class="tr-row"><div><div class="tr-label">Cover Mode</div><span class="tr-sublabel">Masks original text completely</span></div><label class="tr-switch"><input type="checkbox" id="cfg-coverMode" ${CFG.coverMode?'checked':''}><span class="tr-slider"></span></label></div>
    <div class="tr-row"><div><div class="tr-label">Smart Lock</div><span class="tr-sublabel">Matches text width</span></div><label class="tr-switch"><input type="checkbox" id="cfg-smartLock" ${CFG.smartLock?'checked':''}><span class="tr-slider"></span></label></div>
  </div>
  <div class="tr-group"><div class="tr-group-title">Visibility</div>
    <div class="tr-row"><div><div class="tr-label">Hide Input Box</div></div><label class="tr-switch"><input type="checkbox" id="cfg-hideInput" ${CFG.hideInput?'checked':''}><span class="tr-slider"></span></label></div>
    <div class="tr-row"><div><div class="tr-label">Hide Racetrack</div><span class="tr-sublabel">Hides cars and scoreboard</span></div><label class="tr-switch"><input type="checkbox" id="cfg-hideRaceTrack" ${CFG.hideRaceTrack?'checked':''}><span class="tr-slider"></span></label></div>
    <div class="tr-row"><div><div class="tr-label">Show Progress Bar</div></div><label class="tr-switch"><input type="checkbox" id="cfg-showProgressBar" ${CFG.showProgressBar?'checked':''}><span class="tr-slider"></span></label></div>
  </div>
  <div class="tr-group"><div class="tr-group-title">Dimensions</div>
    <div class="tr-row"><div><div class="tr-label">Tape Height</div></div><div class="tr-slider-container"><input type="range" class="tr-range" id="cfg-tapeHeight" min="40" max="250" value="${CFG.tapeHeight}" oninput="document.getElementById('val-h').innerText=this.value"><span id="val-h" class="tr-range-val">${CFG.tapeHeight}</span></div></div>
    <div class="tr-row"><div><div class="tr-label">Tape Width</div></div><div class="tr-slider-container"><input type="range" class="tr-range" id="cfg-tapeWidth" min="200" max="1500" value="${CFG.tapeWidth}" oninput="document.getElementById('val-w').innerText=this.value"><span id="val-w" class="tr-range-val">${CFG.tapeWidth}</span></div></div>
  </div>
  <div class="tr-group"><div class="tr-group-title">Positioning</div>
    <div class="tr-row"><div><div class="tr-label">Enable Dragging</div></div><label class="tr-switch"><input type="checkbox" id="cfg-manualPositioning" ${CFG.manualPositioning?'checked':''}><span class="tr-slider"></span></label></div>
  </div>
</div>

<div id="tab-typography" class="tr-tab-pane">
  <div class="tr-group"><div class="tr-group-title">Font</div>
    <div class="tr-row"><div class="tr-label">Family</div><select class="tr-select" id="cfg-fontFamily">${fontOpts}</select></div>
    <div class="tr-row"><div><div class="tr-label">Weight</div></div><div class="tr-slider-container"><input type="range" class="tr-range" id="cfg-fontWeight" min="100" max="900" step="100" value="${CFG.fontWeight}" oninput="document.getElementById('val-fw').innerText=this.value"><span id="val-fw" class="tr-range-val">${CFG.fontWeight}</span></div></div>
    <div class="tr-row"><div><div class="tr-label">Size</div></div><div class="tr-slider-container"><input type="range" class="tr-range" id="cfg-fontSize" min="12" max="64" value="${CFG.fontSize}" oninput="document.getElementById('val-fs').innerText=this.value"><span id="val-fs" class="tr-range-val">${CFG.fontSize}</span></div></div>
  </div>
  <div class="tr-group"><div class="tr-group-title">Cursor</div>
    <div class="tr-row"><div><div class="tr-label">Show Caret</div></div><label class="tr-switch"><input type="checkbox" id="cfg-showCaret" ${CFG.showCaret?'checked':''}><span class="tr-slider"></span></label></div>
    <div class="tr-row"><div><div class="tr-label">Width</div></div><div class="tr-slider-container"><input type="range" class="tr-range" id="cfg-cursorWidth" min="1" max="10" step="1" value="${CFG.cursorWidth}" oninput="document.getElementById('val-cw').innerText=this.value"><span id="val-cw" class="tr-range-val">${CFG.cursorWidth}</span></div></div>
  </div>
</div>

<div id="tab-colors" class="tr-tab-pane">
  <div class="tr-group"><div class="tr-group-title">Interface</div>
    <div class="tr-row"><div class="tr-label">Background</div><input type="color" class="tr-input-color" id="cfg-bg" value="${CFG.bg}"></div>
    <div class="tr-row"><div class="tr-label">Cursor</div><input type="color" class="tr-input-color" id="cfg-cursorColor" value="${CFG.cursorColor}"></div>
  </div>
  <div class="tr-group"><div class="tr-group-title">Text</div>
    <div class="tr-row"><div class="tr-label">Untyped</div><input type="color" class="tr-input-color" id="cfg-textMain" value="${CFG.textMain}"></div>
    <div class="tr-row"><div class="tr-label">Correct</div><input type="color" class="tr-input-color" id="cfg-textCorrect" value="${CFG.textCorrect}"></div>
    <div class="tr-row"><div class="tr-label">Error</div><input type="color" class="tr-input-color" id="cfg-textError" value="${CFG.textError}"></div>
  </div>
</div>

<div id="tab-visuals" class="tr-tab-pane">
  <div class="tr-group"><div class="tr-group-title">Effects</div>
    <div class="tr-row"><div><div class="tr-label">Particle Effects</div><span class="tr-sublabel">Sparks on keypress</span></div><label class="tr-switch"><input type="checkbox" id="cfg-particleMode" ${CFG.particleMode?'checked':''}><span class="tr-slider"></span></label></div>
    <div class="tr-row"><div><div class="tr-label">Dynamic Lighting</div><span class="tr-sublabel">Glow follows WPM</span></div><label class="tr-switch"><input type="checkbox" id="cfg-dynamicLighting" ${CFG.dynamicLighting?'checked':''}><span class="tr-slider"></span></label></div>
  </div>
  <div class="tr-group"><div class="tr-group-title">Focus Mode</div>
    <div class="tr-row"><div><div class="tr-label">Enable</div><span class="tr-sublabel">Dims background while racing (ESC to exit)</span></div><label class="tr-switch"><input type="checkbox" id="cfg-focusMode" ${CFG.focusMode?'checked':''}><span class="tr-slider"></span></label></div>
    <div class="tr-row"><div><div class="tr-label">Dimmer Opacity</div></div><div class="tr-slider-container"><input type="range" class="tr-range" id="cfg-focusOpacity" min="0.1" max="1.0" step="0.1" value="${CFG.focusOpacity}" oninput="document.getElementById('val-fo').innerText=Math.round(this.value*100)+'%'"><span id="val-fo" class="tr-range-val">${Math.round(CFG.focusOpacity*100)}%</span></div></div>
  </div>
</div>

<div id="tab-keymap" class="tr-tab-pane">
  <div class="tr-group"><div class="tr-group-title">Mode</div>
    <div class="tr-row"><div class="tr-label">Keymap Mode</div>
      <select class="tr-select" id="cfg-keymapMode">
        <option value="off"    ${CFG.keymapMode==='off'   ?'selected':''}>Off</option>
        <option value="static" ${CFG.keymapMode==='static'?'selected':''}>Static — visible, no highlights</option>
        <option value="react"  ${CFG.keymapMode==='react' ?'selected':''}>React — flashes key you pressed</option>
        <option value="next"   ${CFG.keymapMode==='next'  ?'selected':''}>Next — highlights next key to press</option>
      </select>
    </div>
  </div>
  <div class="tr-group"><div class="tr-group-title">Size &amp; Shape</div>
    <div class="tr-row"><div><div class="tr-label">Scale</div></div><div class="tr-slider-container"><input type="range" class="tr-range" id="cfg-keymapScale" min="40" max="130" step="5" value="${CFG.keymapScale}" oninput="document.getElementById('val-ks').innerText=this.value+'%'"><span id="val-ks" class="tr-range-val">${CFG.keymapScale}%</span></div></div>
    <div class="tr-row"><div><div class="tr-label">Key Radius</div><span class="tr-sublabel">Corner rounding</span></div><div class="tr-slider-container"><input type="range" class="tr-range" id="cfg-keymapBorderRadius" min="0" max="14" step="1" value="${CFG.keymapBorderRadius}" oninput="document.getElementById('val-kr').innerText=this.value+'px'"><span id="val-kr" class="tr-range-val">${CFG.keymapBorderRadius}px</span></div></div>
    <div class="tr-row"><div><div class="tr-label">Press Depth</div><span class="tr-sublabel">3D push distance</span></div><div class="tr-slider-container"><input type="range" class="tr-range" id="cfg-keymapPressDepth" min="0" max="8" step="1" value="${CFG.keymapPressDepth}" oninput="document.getElementById('val-kd').innerText=this.value+'px'"><span id="val-kd" class="tr-range-val">${CFG.keymapPressDepth}px</span></div></div>
    <div class="tr-row"><div><div class="tr-label">Opacity</div></div><div class="tr-slider-container"><input type="range" class="tr-range" id="cfg-keymapOpacity" min="10" max="100" step="5" value="${CFG.keymapOpacity}" oninput="document.getElementById('val-ko').innerText=this.value+'%'"><span id="val-ko" class="tr-range-val">${CFG.keymapOpacity}%</span></div></div>
  </div>
  <div class="tr-group"><div class="tr-group-title">Colors</div>
    <div class="tr-row"><div class="tr-label">Background</div><input type="color" class="tr-input-color" id="cfg-keymapBg" value="${CFG.keymapBg}"></div>
    <div class="tr-row"><div class="tr-label">Key face</div><input type="color" class="tr-input-color" id="cfg-keymapKeyColor" value="${CFG.keymapKeyColor}"></div>
    <div class="tr-row"><div class="tr-label">Key border</div><input type="color" class="tr-input-color" id="cfg-keymapKeyBorder" value="${CFG.keymapKeyBorder}"></div>
    <div class="tr-row"><div class="tr-label">Key label text</div><input type="color" class="tr-input-color" id="cfg-keymapKeyTextColor" value="${CFG.keymapKeyTextColor}"></div>
    <div class="tr-row"><div><div class="tr-label">Press highlight</div><span class="tr-sublabel">Correct keypress color</span></div><input type="color" class="tr-input-color" id="cfg-keymapPressColor" value="${CFG.keymapPressColor}"></div>
    <div class="tr-row"><div><div class="tr-label">Error highlight</div><span class="tr-sublabel">Wrong keypress color</span></div><input type="color" class="tr-input-color" id="cfg-keymapErrorColor" value="${CFG.keymapErrorColor}"></div>
    <div class="tr-row"><div><div class="tr-label">Next highlight</div><span class="tr-sublabel">Next-mode key color</span></div><input type="color" class="tr-input-color" id="cfg-keymapNextColor" value="${CFG.keymapNextColor}"></div>
  </div>
</div>

<div id="tab-behavior" class="tr-tab-pane">
  <div class="tr-group"><div class="tr-group-title">Live WPM</div>
    <div class="tr-row"><div><div class="tr-label">Show Live WPM</div></div><label class="tr-switch"><input type="checkbox" id="cfg-showLiveWpm" ${CFG.showLiveWpm?'checked':''}><span class="tr-slider"></span></label></div>
    <div class="tr-row"><div><div class="tr-label">Rainbow Colors</div><span class="tr-sublabel">Color shifts with speed</span></div><label class="tr-switch"><input type="checkbox" id="cfg-wpmRainbow" ${CFG.wpmRainbow?'checked':''}><span class="tr-slider"></span></label></div>
    <div class="tr-row"><div><div class="tr-label">WPM Size</div></div><div class="tr-slider-container"><input type="range" class="tr-range" id="cfg-wpmFontSize" min="10" max="80" value="${CFG.wpmFontSize}" oninput="document.getElementById('val-wf').innerText=this.value"><span id="val-wf" class="tr-range-val">${CFG.wpmFontSize}</span></div></div>
    <div class="tr-row"><div><div class="tr-label">Update Rate (ms)</div></div><div class="tr-slider-container"><input type="range" class="tr-range" id="cfg-wpmUpdateInterval" min="0" max="5000" step="100" value="${CFG.wpmUpdateInterval}" oninput="document.getElementById('val-wr').innerText=this.value"><span id="val-wr" class="tr-range-val">${CFG.wpmUpdateInterval}</span></div></div>
  </div>
  <div class="tr-group"><div class="tr-group-title">Sound — NK Cream</div>
    <div class="tr-row"><div><div class="tr-label">Keystroke Sounds</div><span class="tr-sublabel">Synthesised NK Cream thock</span></div><label class="tr-switch"><input type="checkbox" id="cfg-soundEnabled" ${CFG.soundEnabled?'checked':''}><span class="tr-slider"></span></label></div>
    <div class="tr-row"><div><div class="tr-label">Volume</div></div><div class="tr-slider-container"><input type="range" class="tr-range" id="cfg-soundVolume" min="0" max="100" step="5" value="${CFG.soundVolume}" oninput="document.getElementById('val-sv').innerText=this.value+'%'"><span id="val-sv" class="tr-range-val">${CFG.soundVolume}%</span></div></div>
  </div>
  <div class="tr-group"><div class="tr-group-title">Pacemaker</div>
    <div class="tr-row"><div><div class="tr-label">Enable</div></div><label class="tr-switch"><input type="checkbox" id="cfg-pacemakerMode" ${CFG.pacemakerMode?'checked':''}><span class="tr-slider"></span></label></div>
    <div class="tr-row"><div class="tr-label">Ghost Speed (WPM)</div><input type="number" class="tr-input-num-small" id="cfg-pacemakerWpm" value="${CFG.pacemakerWpm}"></div>
    <div class="tr-row"><div class="tr-label">Ghost Color</div><input type="color" class="tr-input-color" id="cfg-pacemakerColor" value="${CFG.pacemakerColor}"></div>
  </div>
  <div class="tr-group"><div class="tr-group-title">Animation</div>
    <div class="tr-row"><div><div class="tr-label">Smoothness</div></div><div class="tr-slider-container"><input type="range" class="tr-range" id="cfg-smoothness" min="0" max="50" step="0.1" value="${CFG.smoothness}" oninput="document.getElementById('val-sm').innerText=this.value"><span id="val-sm" class="tr-range-val">${CFG.smoothness}</span></div></div>
    <div class="tr-row"><div><div class="tr-label">Opacity</div></div><div class="tr-slider-container"><input type="range" class="tr-range" id="cfg-windowOpacity" min="0" max="100" step="1" value="${CFG.windowOpacity}" oninput="document.getElementById('val-op').innerText=this.value"><span id="val-op" class="tr-range-val">${CFG.windowOpacity}</span></div></div>
  </div>
  <div class="tr-group"><div class="tr-group-title">Reset</div><div class="tr-row"><button class="tr-btn tr-btn-ghost" id="tr-btn-reset" style="width:100%">Reset All Settings</button></div></div>
</div>

<div id="tab-about" class="tr-tab-pane">
  <div class="tr-group"><div class="tr-group-title">Credits</div>
    <div onclick="window.open('https://www.youtube.com/@miyakejima1','_blank')" class="tr-credit-card"><div class="tr-credit-role">Creator</div><div class="tr-credit-name">miyakejima</div><div class="tr-credit-sub">Concept &amp; Design</div></div>
    <div onclick="window.open('https://github.com/PoemOnTyperacer/','_blank')" class="tr-credit-card"><div class="tr-credit-role">Pacemaker Concept</div><div class="tr-credit-name">PoemOnTyperacer</div><div class="tr-credit-sub">Ghost Logic Inspiration</div></div>
    <div onclick="window.open('https://github.com/altrocality','_blank')" class="tr-credit-card"><div class="tr-credit-role">Countdown Logic</div><div class="tr-credit-name">Altrocality</div><div class="tr-credit-sub">Semaphore Timing</div></div>
  </div>
</div>

</div>
<div class="tr-footer"><button class="tr-btn tr-btn-ghost" id="tr-btn-cancel">Cancel</button><button class="tr-btn tr-btn-primary" id="tr-btn-save">Save</button></div>
</div></div>`;

        document.body.appendChild(overlay);
        overlay.querySelectorAll('.tr-tab-btn').forEach(tab => {
            tab.addEventListener('click', () => {
                overlay.querySelectorAll('.tr-tab-btn').forEach(t => t.classList.remove('active'));
                overlay.querySelectorAll('.tr-tab-pane').forEach(p => p.classList.remove('active'));
                tab.classList.add('active');
                document.getElementById(tab.dataset.tab).classList.add('active');
            });
        });
        document.getElementById('tr-btn-save').onclick = () => {
            readConfigFromUI(); saveConfig(); updateGameStyles(); buildKeymapUI();
            if (state.activeText && state.dom.strip) buildStrip(state.activeText);
            toggleMenu();
        };
        document.getElementById('tr-btn-cancel').onclick = toggleMenu;
        document.getElementById('tr-btn-reset').onclick  = () => { if (confirm('Reset all settings?')) { GM_setValue('tr_tape_config','{}'); location.reload(); } };
    }

    function applyMenuStyles() {
        const css = `::-webkit-scrollbar{width:8px;height:8px}::-webkit-scrollbar-track{background:#050505}::-webkit-scrollbar-thumb{background:#333;border-radius:4px}::-webkit-scrollbar-thumb:hover{background:#555}#tr-ui-btn{position:fixed;bottom:30px;right:30px;width:50px;height:50px;background:#111;color:#eee;border-radius:50%;border:2px solid #333;display:flex;justify-content:center;align-items:center;font-size:24px;cursor:pointer;z-index:1000000;opacity:.5;transition:all .2s;box-shadow:0 4px 10px rgba(0,0,0,.3)}#tr-ui-btn:hover{opacity:1;transform:scale(1.1) rotate(90deg);border-color:#fff}#tr-ui-overlay{position:fixed;top:0;left:0;width:100vw;height:100vh;background:rgba(0,0,0,.7);backdrop-filter:blur(3px);z-index:1000001;display:none;justify-content:center;align-items:center}#tr-ui-modal{box-sizing:border-box;width:830px;max-width:90vw;height:620px;max-height:85vh;background:#0a0a0a;border:1px solid #333;border-radius:12px;display:flex;flex-direction:row;box-shadow:0 20px 50px rgba(0,0,0,.9);font-family:'Segoe UI',Roboto,Helvetica,sans-serif;color:#eee;font-size:14px;overflow:hidden}.tr-sidebar{box-sizing:border-box;flex:0 0 180px;background:#050505;border-right:1px solid #222;padding:1rem 0;display:flex;flex-direction:column;overflow-y:auto}.tr-sidebar-header{padding:0 1.2rem 1.2rem;font-size:1.1rem;font-weight:bold;color:#fff;border-bottom:1px solid #222;margin-bottom:.5rem}.tr-tab-btn{padding:.8rem 1.2rem;cursor:pointer;color:#666;transition:.2s;font-size:.9rem;border-left:3px solid transparent}.tr-tab-btn:hover{background:#111;color:#fff}.tr-tab-btn.active{background:#111;color:#fff;border-left-color:#fff}.tr-main-view{flex:1;display:flex;flex-direction:column;min-width:0;overflow:hidden}.tr-content{box-sizing:border-box;flex:1;padding:2rem;overflow-y:auto}.tr-tab-pane{display:none;width:100%}.tr-tab-pane.active{display:block;animation:tr-fade .3s}@keyframes tr-fade{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}.tr-group{margin-bottom:1.5rem}.tr-group-title{font-size:.75rem;text-transform:uppercase;color:#444;letter-spacing:1px;margin-bottom:1rem;border-bottom:1px solid #222;padding-bottom:.3rem}.tr-row{display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;flex-wrap:wrap;gap:10px}.tr-label{font-size:.9rem;color:#ccc}.tr-sublabel{font-size:.7rem;color:#666;display:block;margin-top:2px}.tr-slider-container{display:flex;align-items:center;gap:10px;flex:1;min-width:150px;justify-content:flex-end}.tr-range{flex:1;max-width:150px;cursor:pointer;accent-color:#fff}.tr-range-val{font-family:monospace;font-size:.8rem;color:#fff;width:42px;text-align:right}.tr-select{background:#111;border:1px solid #444;color:#fff;padding:5px;border-radius:4px;width:100%;max-width:260px}.tr-input-color{-webkit-appearance:none;border:none;width:30px;height:30px;background:none;cursor:pointer}.tr-input-color::-webkit-color-swatch-wrapper{padding:0}.tr-input-color::-webkit-color-swatch{border:2px solid #444;border-radius:50%}.tr-switch{position:relative;display:inline-block;width:40px;height:20px}.tr-switch input{opacity:0;width:0;height:0}.tr-slider{position:absolute;cursor:pointer;top:0;left:0;right:0;bottom:0;background:#333;transition:.4s;border-radius:34px}.tr-slider:before{position:absolute;content:"";height:14px;width:14px;left:3px;bottom:3px;background:white;transition:.4s;border-radius:50%}input:checked + .tr-slider{background:#888}input:checked + .tr-slider:before{transform:translateX(20px)}.tr-footer{flex:0 0 auto;padding:1rem 2rem;border-top:1px solid #222;display:flex;justify-content:flex-end;gap:10px;background:#0a0a0a}.tr-btn{padding:.5rem 1.2rem;border-radius:4px;cursor:pointer;font-size:.85rem;border:1px solid transparent;font-weight:600}.tr-btn-ghost{background:transparent;color:#888;border-color:#333}.tr-btn-ghost:hover{border-color:#666;color:#fff}.tr-btn-primary{background:#eee;color:#000}.tr-btn-primary:hover{background:#fff}.tr-input-num-small{background:#222;border:1px solid #444;color:#fff;padding:4px;width:60px;text-align:center;border-radius:4px}.tr-credit-card{background:#111;border:1px solid #333;border-radius:8px;padding:1rem;margin-bottom:1rem;cursor:pointer;transition:all .2s;display:flex;flex-direction:column;gap:4px}.tr-credit-card:hover{background:#161616;border-color:#666;transform:translateY(-2px);box-shadow:0 4px 15px rgba(0,0,0,.5)}.tr-credit-role{font-size:.75rem;text-transform:uppercase;letter-spacing:1px;color:#666}.tr-credit-name{font-size:1.1rem;font-weight:bold;color:#fff}.tr-credit-sub{font-size:.85rem;color:#888;font-style:italic}`;
        let s = document.getElementById('tr-menu-css');
        if (!s) { s = document.createElement('style'); s.id='tr-menu-css'; document.head.appendChild(s); }
        s.textContent = css;
    }

    function toggleMenu() {
        const m = document.getElementById('tr-ui-overlay');
        m.style.display = m.style.display === 'flex' ? 'none' : 'flex';
    }

    function normalize(str) { return str.replace(/\u00A0/g,' ').replace(/&nbsp;/g,' '); }

    function makeDraggable(el) {
        let dragging=false, ox, oy;
        el.addEventListener('mousedown', e => {
            if (CFG.coverMode||!CFG.manualPositioning||e.target.tagName==='INPUT') return;
            dragging=true; el.style.cursor='grabbing';
            const r=el.getBoundingClientRect(); ox=e.clientX-r.left; oy=e.clientY-r.top;
            window.addEventListener('mousemove',onM); window.addEventListener('mouseup',onE); e.preventDefault();
        });
        function onM(e) { if(!dragging)return; requestAnimationFrame(()=>{ el.style.left=(e.clientX-ox+scrollX)+'px'; el.style.top=(e.clientY-oy+scrollY)+'px'; el.style.transform='none'; }); }
        function onE() {
            if(!dragging)return; dragging=false; el.style.cursor='grab';
            const r=el.getBoundingClientRect(); CFG.manualX=r.left+scrollX; CFG.manualY=r.top+scrollY; saveConfig();
            window.removeEventListener('mousemove',onM); window.removeEventListener('mouseup',onE);
            if(state.dom.input)state.dom.input.focus();
        }
    }

    function createTapeUI() {
        if (document.getElementById('tr-tape-overlay')) return;
        const dimmer=document.createElement('div'); dimmer.id='tr-focus-dimmer'; document.body.appendChild(dimmer); state.dom.dimmer=dimmer;
        const o=document.createElement('div'); o.id='tr-tape-overlay';
        const w=document.createElement('div'); w.id='tr-tape-window';
        const wpm=document.createElement('div'); wpm.id='tr-live-wpm'; wpm.innerText='0';
        const mask=document.createElement('div'); mask.id='tr-tape-mask';
        const prog=document.createElement('div'); prog.id='tr-progress-bar'; prog.style.display=CFG.showProgressBar?'block':'none';
        const cur=document.createElement('div'); cur.id='tr-tape-cursor';
        const strip=document.createElement('div'); strip.id='tr-tape-strip';
        const ghost=document.createElement('div'); ghost.id='tr-tape-ghost'; ghost.style.display=CFG.pacemakerMode?'block':'none';
        o.appendChild(w); o.appendChild(wpm); w.appendChild(mask); w.appendChild(prog);
        mask.appendChild(cur); mask.appendChild(strip); strip.appendChild(ghost);
        document.body.appendChild(o);
        state.dom.tape=o; state.dom.window=w; state.dom.wpm=wpm;
        state.dom.progress=prog; state.dom.strip=strip; state.dom.ghost=ghost;
        makeDraggable(o);
    }

    function buildStrip(text) {
        const strip=state.dom.strip, ghost=state.dom.ghost;
        strip.innerHTML=''; if(ghost)strip.appendChild(ghost);
        state.charWidths=[]; state.dom.spans=[];
        strip.style.fontFamily=CFG.fontFamily; strip.style.fontSize=CFG.fontSize+'px';
        strip.style.fontWeight=CFG.fontWeight; strip.style.letterSpacing=CFG.letterSpacing+'px';
        strip.style.transition=`transform ${CFG.smoothness}s cubic-bezier(.25,1,.5,1)`;
        const frag=document.createDocumentFragment();
        text.split('').forEach(ch=>{ const s=document.createElement('span'); s.textContent=ch; s.className='tr-char'; frag.appendChild(s); state.dom.spans.push(s); });
        strip.appendChild(frag);
        requestAnimationFrame(()=>{ state.dom.spans.forEach(c=>state.charWidths.push(c.getBoundingClientRect().width)); update(true); sync(); });
    }

    function sync() {
        if(!state.dom.target||!state.dom.tape||!state.dom.input)return;
        const tr=state.dom.target.getBoundingClientRect();
        if(tr.width<10){state.dom.tape.style.display='none';return;}
        state.dom.tape.style.display='flex';
        if(state.dom.ghost)state.dom.ghost.style.display=CFG.pacemakerMode?'block':'none';
        if(state.dom.progress)state.dom.progress.style.display=CFG.showProgressBar?'block':'none';
        if(state.dom.wpm)state.dom.wpm.style.opacity=(CFG.showLiveWpm&&state.isRacing)?1:0;
        const br=document.body.getBoundingClientRect();
        const at=tr.top-br.top, al=tr.left-br.left, h=CFG.tapeHeight;
        if(CFG.coverMode){
            Object.assign(state.dom.tape.style,{left:al+'px',top:at+'px',width:tr.width+'px',height:tr.height+'px',transform:'none'});
            state.dom.window.style.height=h+'px'; state.dom.window.style.display='flex'; state.dom.window.style.alignItems='center';
            state.dom.wpm.style.bottom='100%';
        } else if(CFG.manualPositioning){
            Object.assign(state.dom.tape.style,{left:CFG.manualX+'px',top:CFG.manualY+'px',transform:'none',height:h+'px',width:(CFG.smartLock?tr.width+'px':CFG.tapeWidth+'px')});
            state.dom.window.style.height='100%';
        } else {
            if(CFG.smartLock){state.dom.tape.style.left=al+'px';state.dom.tape.style.width=tr.width+'px';state.dom.tape.style.transform='none';}
            else{state.dom.tape.style.left='50%';state.dom.tape.style.transform='translateX(-50%)';state.dom.tape.style.width=CFG.tapeWidth+'px';}
            state.dom.tape.style.top=(at+tr.height/2-h/2)+'px'; state.dom.tape.style.height=h+'px';
            state.dom.window.style.height='100%';
        }
    }

    function spawnParticles(){
        if(!state.dom.window)return;
        const r=state.dom.window.getBoundingClientRect(), cx=r.width/2, cy=r.height/2;
        for(let i=0;i<3+Math.floor(Math.random()*3);i++){
            const p=document.createElement('div'); p.className='tr-particle';
            p.style.left=(cx+(Math.random()-.5)*10)+'px'; p.style.top=(cy+(Math.random()-.5)*20)+'px';
            const a=Math.random()*Math.PI*2, v=20+Math.random()*30;
            p.style.transition='transform .5s ease-out,opacity .5s ease-out'; state.dom.window.appendChild(p);
            requestAnimationFrame(()=>{p.style.transform=`translate(${Math.cos(a)*v}px,${Math.sin(a)*v}px) scale(0)`;p.style.opacity='0';});
            setTimeout(()=>p.remove(),500);
        }
    }

    function updateDynamicLighting(){
        const o=state.dom.tape; if(!o)return;
        if(!CFG.dynamicLighting){o.style.boxShadow='';return;}
        let col='#fff';
        if(state.semaphoreState==='green')col='#33ff33';
        else if(state.semaphoreState==='red')col='#ff3333';
        else if(state.semaphoreState==='yellow')col='#ffcc00';
        o.style.boxShadow=`0 0 ${Math.min(state.currentWpm/4,50)}px ${col},0 4px 15px rgba(0,0,0,.5)`;
    }

    function updateFocusMode(){
        if(!state.dom.dimmer)return;
        state.dom.dimmer.style.backgroundColor=`rgba(0,0,0,${CFG.focusOpacity})`;
        if(CFG.focusMode&&state.isRacing&&!state.tempFocusDisabled)state.dom.dimmer.classList.add('active');
        else state.dom.dimmer.classList.remove('active');
    }

    document.addEventListener('keydown',e=>{
        if(e.key==='Escape'&&CFG.focusMode&&state.isRacing&&!state.tempFocusDisabled){state.tempFocusDisabled=true;updateFocusMode();}
    });

    function countGreenChars(t){
        if(!t)return 0; let n=0;
        t.querySelectorAll('span').forEach(s=>{ const st=(s.getAttribute('style')||'').toLowerCase(); if(st.includes('color')&&!st.includes('red')&&(st.includes('green')||st.includes('#00')))n+=s.textContent.length; });
        return n;
    }

    function update(forceReset=false){
        if(!state.dom.input||!state.dom.strip)return;
        let iv=normalize(state.dom.input.value);
        if(!state.isReady&&!forceReset){
            if(iv===''){state.isReady=true;state.isRacing=false;state.startTime=null;if(state.dom.ghost)state.dom.ghost.style.transform='translateX(0px)';if(state.dom.wpm)state.dom.wpm.innerText='0';if(state.dom.progress)state.dom.progress.style.width='0%';}
            else{state.dom.strip.style.transform='translateX(0px)';return;}
        }
        if(state.isReady&&iv.length>0&&!state.isRacing){state.isRacing=true;state.startTime=Date.now();state.lastWpmUpdate=Date.now();}
        if(forceReset){state.committedIndex=0;state.lastInputVal='';iv='';state.isRacing=false;state.startTime=null;if(state.dom.wpm)state.dom.wpm.innerText='0';if(state.dom.progress)state.dom.progress.style.width='0%';state.currentWpm=0;}
        if(iv.length>state.lastInputVal.length){
            if(CFG.particleMode)spawnParticles();
            const newCh=iv[iv.length-1], expCh=state.activeText[state.committedIndex+iv.length-1], isErr=newCh!==expCh;
            playKeystrokeSound(isErr); updateKeymap(newCh,isErr);
        } else if(iv.length<state.lastInputVal.length&&CFG.keymapMode==='next'){highlightNextKey();}
        if(iv.length===0&&state.lastInputVal.length>0){
            if(state.committedIndex+state.lastInputVal.trim().length>=state.activeText.length){state.committedIndex=state.activeText.length;}
            else{const rem=state.activeText.substring(state.committedIndex),ni=rem.indexOf(' '),we=ni===-1?rem.length:ni+1,exp=rem.substring(0,we);if(state.lastInputVal.trim()===exp.trim()){state.committedIndex+=exp.length;}else{const c=countGreenChars(state.dom.target);if(c>state.committedIndex)state.committedIndex=c;}}
        } else if(iv.length<state.lastInputVal.length){
            const isManDel=state.lastInputType&&state.lastInputType.toLowerCase().includes('delete');
            if(!isManDel){const seg=state.activeText.substring(state.committedIndex);if(seg.startsWith(state.lastInputVal)||seg.startsWith(state.lastInputVal.trim())){let ns=state.activeText.indexOf(' ',state.committedIndex);state.committedIndex=ns===-1?state.activeText.length:ns+1;}}
        }
        state.lastInputVal=iv;
        const ti=state.committedIndex+iv.length, spans=state.dom.spans;
        let op=0;
        for(let i=0;i<spans.length;i++){
            const w=state.charWidths[i]||15;
            if(i<ti){let ok=true;if(i>=state.committedIndex){if(iv[i-state.committedIndex]!==state.activeText[i])ok=false;}const nc=ok?'tr-char c':'tr-char e';if(spans[i].className!==nc)spans[i].className=nc;op+=w;}
            else{if(spans[i].className!=='tr-char')spans[i].className='tr-char';}
        }
        for(let k=0;k<state.committedIndex;k++){if(spans[k]&&spans[k].className!=='tr-char c')spans[k].className='tr-char c';}
        state.dom.strip.style.transform=`translate3d(-${op}px,0,0)`;
        if(state.dom.progress&&state.activeText.length>0)state.dom.progress.style.width=(ti/state.activeText.length*100)+'%';
    }

    function setPhase(p){
        if(state.semaphoreState===p)return; state.semaphoreState=p;
        const t=state.dom.tape; if(!t)return;
        t.classList.remove('sema-red','sema-yellow','sema-green');
        if(p==='red')t.classList.add('sema-red');
        if(p==='yellow')t.classList.add('sema-yellow');
        if(p==='green')t.classList.add('sema-green');
    }

    function updateSemaphore(){
        if(state.isRacing){setPhase('idle');return;}
        const input=state.dom.input;
        if(input&&!input.disabled){setPhase('green');return;}
        const popup=document.querySelector('.countdownPopup');
        if(popup){const t=popup.innerText||'';if(t.includes('3')||t.includes(':03')||t.includes('2')||t.includes(':02'))setPhase('red');else if(t.includes('1')||t.includes(':01')||t.includes('Go')||t.includes(':00'))setPhase('yellow');else setPhase('red');}
        else setPhase('idle');
    }

    function loop(){
        requestAnimationFrame(loop);
        try{
            const input=document.querySelector('.txtInput'), atom=document.querySelector('span[unselectable="on"]');
            const gs=document.querySelector('.gameStatusLabel');
            if(gs&&(gs.innerText.includes('You finished')||gs.innerText.includes('The race has ended'))){
                if(state.dom.tape)state.dom.tape.style.display='none';
                if(state.dom.dimmer)state.dom.dimmer.classList.remove('active');
                if(state.dom.target)state.dom.target.style.opacity='1';
                state.isRacing=false; return;
            }
            if(input&&atom){
                const textDiv=atom.parentNode, curText=normalize(textDiv.textContent);
                if(curText!==state.activeText&&curText.length>5){
                    state.activeText=curText; state.dom.target=textDiv; state.dom.input=input;
                    state.committedIndex=0; state.lastInputVal=''; state.isReady=false;
                    state.lastInputType=''; state.isRacing=false; state.semaphoreState='idle'; state.tempFocusDisabled=false;
                    createTapeUI(); buildStrip(curText); sync();
                    if(state.inputListenerAbort)state.inputListenerAbort.abort();
                    state.inputListenerAbort=new AbortController();
                    input.addEventListener('input',e=>{state.lastInputType=e.inputType||'insertText';update();},{signal:state.inputListenerAbort.signal});
                    if(CFG.keymapMode==='next')highlightNextKey();
                }
                if(state.activeText){
                    update(); updateSemaphore(); updateFocusMode(); updateDynamicLighting();
                    if(CFG.pacemakerMode&&state.isRacing&&state.startTime){
                        const now=Date.now(), el=(now-state.startTime)/60000, ti=CFG.pacemakerWpm*5*el;
                        let gp=0; const wh=Math.floor(ti),fr=ti-wh;
                        for(let i=0;i<wh&&i<state.charWidths.length;i++)gp+=state.charWidths[i];
                        if(wh<state.charWidths.length)gp+=state.charWidths[wh]*fr;
                        if(state.dom.ghost)state.dom.ghost.style.transform=`translate3d(${gp}px,0,0)`;
                    } else if(!state.isRacing&&state.dom.ghost){state.dom.ghost.style.transform='translate3d(0px,0,0)';}
                    const now=Date.now();
                    if(CFG.showLiveWpm&&state.isRacing&&now-state.lastWpmUpdate>CFG.wpmUpdateInterval){
                        const em=(now-state.startTime)/60000;
                        if(em>0){const wv=Math.round((state.committedIndex/5)/em);state.currentWpm=wv;
                            if(state.dom.wpm){state.dom.wpm.innerText=wv;
                                if(CFG.wpmRainbow){if(wv<60)state.dom.wpm.style.color='#fff';else if(wv<100)state.dom.wpm.style.color='#ffeb3b';else if(wv<150)state.dom.wpm.style.color='#00e5ff';else state.dom.wpm.style.color='#d500f9';}
                                else state.dom.wpm.style.color='#eee';}}
                        state.lastWpmUpdate=now;
                    }
                }
            } else {
                if(state.dom.tape)state.dom.tape.style.display='none';
                if(state.dom.dimmer)state.dom.dimmer.classList.remove('active');
                if(state.dom.target)state.dom.target.style.opacity='1';
            }
        } catch(err){console.error('TapeMod Loop Error:',err);}
    }

    let lastPR=window.devicePixelRatio;
    (function checkZoom(){requestAnimationFrame(checkZoom);if(window.devicePixelRatio!==lastPR){lastPR=window.devicePixelRatio;if(state.activeText)sync();}})();
    setInterval(()=>{if(state.activeText&&state.dom.tape&&(CFG.coverMode||CFG.smartLock)){const gs=document.querySelector('.gameStatusLabel');if(gs&&(gs.innerText.includes('You finished')||gs.innerText.includes('The race has ended')))return;sync();}},200);
    window.addEventListener('resize',()=>{if(state.activeText)sync();});

    loadFonts(); updateGameStyles(); applyMenuStyles(); buildUI(); buildKeymapUI(); loop();

})();
