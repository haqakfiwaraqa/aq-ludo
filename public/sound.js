/* القعدة — الصوت: دوشة قهوة خفيفة + مؤثرات النرد والحجر + تشجيع.
   نفس الكود بيشتغل مباشر (AudioContext) أو أوفلاين (OfflineAudioContext) عشان نطلّع صوت الفيديو. */
(function (root) {
  'use strict';

  function noiseBuffer(ctx, seconds, kind) {
    var len = Math.floor(ctx.sampleRate * seconds);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    var last = 0;
    for (var i = 0; i < len; i++) {
      var w = Math.random() * 2 - 1;
      if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
      else d[i] = w;
    }
    return buf;
  }

  function clink(ctx, dest, t, gain, freq) {
    var o = ctx.createOscillator(), g = ctx.createGain(), o2 = ctx.createOscillator();
    o.type = 'sine'; o.frequency.value = freq || 2100;
    o2.type = 'sine'; o2.frequency.value = (freq || 2100) * 1.51;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.35);
    var g2 = ctx.createGain(); g2.gain.value = 0.45;
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(dest);
    o.start(t); o2.start(t); o.stop(t + 0.4); o2.stop(t + 0.4);
  }

  function murmurSwell(ctx, dest, t, dur, gain) {
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx, dur + 0.2, 'pink');
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(420, t);
    bp.frequency.linearRampToValueAtTime(900, t + dur * 0.45);
    bp.frequency.linearRampToValueAtTime(380, t + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    src.connect(bp); bp.connect(g); g.connect(dest);
    src.start(t); src.stop(t + dur + 0.1);
  }

  function chairScrape(ctx, dest, t, gain) {
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx, 0.3, 'white');
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 6;
    bp.frequency.setValueAtTime(1400, t);
    bp.frequency.linearRampToValueAtTime(600, t + 0.28);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0004, t + 0.3);
    src.connect(bp); bp.connect(g); g.connect(dest);
    src.start(t); src.stop(t + 0.32);
  }


  // راديو بعيد في القهوة: نغمة منخفضة بتتردد، زي حد مشغّل أغنية على راديو قديم
  function radio(ctx, dest, t, dur, gain) {
    var out = ctx.createGain(); out.gain.value = gain; out.connect(dest);
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3.2; bp.frequency.value = 620;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1700;
    bp.connect(lp); lp.connect(out);
    var notes = [196, 220, 247, 294];
    var tt = t;
    for (var i = 0; i < 26 && tt < t + dur; i++) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = notes[i % notes.length] * (Math.random() < .2 ? 2 : 1);
      var len = 0.5 + Math.random() * 0.7;
      g.gain.setValueAtTime(0.0001, tt);
      g.gain.linearRampToValueAtTime(0.35, tt + 0.06);
      g.gain.linearRampToValueAtTime(0.22, tt + len * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0005, tt + len);
      o.connect(g); g.connect(bp);
      o.start(tt); o.stop(tt + len + 0.05);
      tt += len * (0.7 + Math.random() * 0.5);
    }
    // تذبذب الراديو (فيدينج)
    var lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.13;
    var lg = ctx.createGain(); lg.gain.value = 0.012;
    lfo.connect(lg); lg.connect(out.gain);
    lfo.start(t); lfo.stop(t + dur);
    return out;
  }

  // ضحكة بعيدة
  function laugh(ctx, dest, t, gain) {
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx, 0.7, 'pink');
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.4;
    var g = ctx.createGain();
    for (var k = 0; k < 4; k++) {
      var tt = t + k * 0.13;
      bp.frequency.setValueAtTime(700 + Math.random() * 500, tt);
      g.gain.setValueAtTime(0.0001, tt);
      g.gain.linearRampToValueAtTime(gain * (0.8 + Math.random() * 0.4), tt + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0004, tt + 0.1);
    }
    src.connect(bp); bp.connect(g); g.connect(dest);
    src.start(t); src.stop(t + 0.8);
  }

  // تقليب الشاي بالملعقة
  function stir(ctx, dest, t, gain) {
    for (var i = 0; i < 5; i++) clink(ctx, dest, t + i * 0.17, gain, 2600 + Math.random() * 500);
  }

  // فقاقيع الشيشة
  function bubbles(ctx, dest, t, gain) {
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx, 0.9, 'brown');
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
    var g = ctx.createGain(); g.gain.value = 0.0001;
    var lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 9 + Math.random() * 5;
    var lg = ctx.createGain(); lg.gain.value = gain;
    lfo.connect(lg); lg.connect(g.gain);
    src.connect(lp); lp.connect(g); g.connect(dest);
    src.start(t); src.stop(t + 0.9); lfo.start(t); lfo.stop(t + 0.9);
  }

  // دوشة القهوة: ضوضاء منخفضة + كلام مش مفهوم + كوبايات + كراسي، كلها تحت الكلام
  function ambience(ctx, dest, opts) {
    opts = opts || {};
    var level = opts.level == null ? 0.5 : opts.level;
    var dur = opts.duration || 40;          // مدة جدولة الأصوات
    var loopSec = 8;                         // طول البَف اللي بيلف (ذاكرة خفيفة)
    var out = ctx.createGain(); out.gain.value = level; out.connect(dest);

    // أرضية الضوضاء
    var bed = ctx.createBufferSource();
    bed.buffer = noiseBuffer(ctx, loopSec, 'brown');
    bed.loop = true;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 0.6;
    var bedG = ctx.createGain(); bedG.gain.value = 0.10;
    bed.connect(lp); lp.connect(bedG); bedG.connect(out);
    bed.start(0); bed.stop(dur + 0.5);

    // كلام ناس مش مفهوم: طبقات باند-باس بمعدلات مختلفة
    var voices = [0.9, 1.35, 1.7, 2.2];
    voices.forEach(function (rate, i) {
      var v = ctx.createBufferSource();
      v.buffer = noiseBuffer(ctx, loopSec, 'pink');
      v.loop = true;
      v.playbackRate.value = rate;
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3.5;
      bp.frequency.value = 300 + i * 190;
      var lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.18 + i * 0.11;
      var lfoG = ctx.createGain(); lfoG.gain.value = 120 + i * 40;
      lfo.connect(lfoG); lfoG.connect(bp.frequency);
      var g = ctx.createGain(); g.gain.value = 0.055;
      v.connect(bp); bp.connect(g); g.connect(out);
      v.start(0); v.stop(dur + 0.5);
      lfo.start(0); lfo.stop(dur + 0.5);
    });

    // راديو بعيد تحت الدوشة
    radio(ctx, out, 0.5, dur, 0.020);

    // كوبايات وكراسي وضحك وتقليب شاي وفقاقيع على فترات
    var t = 1.2;
    while (t < dur) {
      var r = Math.random();
      if (r < 0.50) clink(ctx, out, t, 0.05 + Math.random() * 0.03, 1900 + Math.random() * 900);
      if (Math.random() < 0.12) chairScrape(ctx, out, t + 0.2, 0.035);
      if (Math.random() < 0.30) murmurSwell(ctx, out, t + 0.4, 1.4 + Math.random(), 0.05);
      if (Math.random() < 0.16) stir(ctx, out, t + 0.3, 0.028);
      if (Math.random() < 0.10) laugh(ctx, out, t + 0.7, 0.030);
      if (Math.random() < 0.10) bubbles(ctx, out, t + 0.5, 0.030);
      t += 1.5 + Math.random() * 2.1;
    }
    return out;
  }

  var SFX = {
    dice: function (ctx, dest, t) {
      // رعشة النرد في الطاسة
      for (var i = 0; i < 7; i++) {
        var tt = t + i * 0.075 + Math.random() * 0.02;
        var src = ctx.createBufferSource();
        src.buffer = noiseBuffer(ctx, 0.09, 'white');
        var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 4;
        bp.frequency.value = 1600 + Math.random() * 1800;
        var g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, tt);
        g.gain.linearRampToValueAtTime(0.16 - i * 0.012, tt + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0004, tt + 0.08);
        src.connect(bp); bp.connect(g); g.connect(dest);
        src.start(tt); src.stop(tt + 0.1);
      }
      // خبطة النرد على الخشب
      var o = ctx.createOscillator(), g2 = ctx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(190, t + 0.52);
      o.frequency.exponentialRampToValueAtTime(120, t + 0.62);
      g2.gain.setValueAtTime(0.0001, t + 0.52);
      g2.gain.linearRampToValueAtTime(0.22, t + 0.53);
      g2.gain.exponentialRampToValueAtTime(0.0004, t + 0.75);
      o.connect(g2); g2.connect(dest); o.start(t + 0.52); o.stop(t + 0.8);
    },
    step: function (ctx, dest, t) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(620, t);
      o.frequency.exponentialRampToValueAtTime(430, t + 0.06);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.13, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.09);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.1);
      var src = ctx.createBufferSource(); src.buffer = noiseBuffer(ctx, 0.04, 'white');
      var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2600;
      var g2 = ctx.createGain(); g2.gain.setValueAtTime(0.05, t); g2.gain.exponentialRampToValueAtTime(0.0003, t + 0.04);
      src.connect(hp); hp.connect(g2); g2.connect(dest); src.start(t); src.stop(t + 0.05);
    },
    capture: function (ctx, dest, t) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(300, t);
      o.frequency.exponentialRampToValueAtTime(90, t + 0.28);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.3, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.3);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.32);
      murmurSwell(ctx, dest, t + 0.02, 0.9, 0.13); // تفاعل القعدة
      clink(ctx, dest, t + 0.05, 0.05, 2400);
    },
    cheer: function (ctx, dest, t) {
      murmurSwell(ctx, dest, t, 1.3, 0.15);
      var notes = [523, 659, 784, 1046];
      notes.forEach(function (f, i) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + i * 0.09);
        g.gain.linearRampToValueAtTime(0.09, t + i * 0.09 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0004, t + i * 0.09 + 0.4);
        o.connect(g); g.connect(dest); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.45);
      });
    },
    win: function (ctx, dest, t) {
      var notes = [523, 659, 784, 1046, 1318];
      notes.forEach(function (f, i) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        var tt = t + i * 0.11;
        g.gain.setValueAtTime(0.0001, tt);
        g.gain.linearRampToValueAtTime(0.12, tt + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0004, tt + 0.6);
        o.connect(g); g.connect(dest); o.start(tt); o.stop(tt + 0.65);
      });
      murmurSwell(ctx, dest, t + 0.1, 2.2, 0.17);
      clink(ctx, dest, t + 0.3, 0.05, 2600);
    },
    shuffle: function (ctx, dest, t) {
      // عكش الورق/الحجر على الخشب: طقطقة خشب متتابعة
      for (var i = 0; i < 16; i++) {
        var tt = t + i * 0.062 + Math.random() * 0.025;
        var src = ctx.createBufferSource();
        src.buffer = noiseBuffer(ctx, 0.06, 'white');
        var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 6;
        bp.frequency.value = 700 + Math.random() * 900;
        var g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, tt);
        g.gain.linearRampToValueAtTime(0.085 + Math.random() * 0.05, tt + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0003, tt + 0.055);
        src.connect(bp); bp.connect(g); g.connect(dest);
        src.start(tt); src.stop(tt + 0.07);
      }
      // لمّة الحجر في النص
      var o = ctx.createOscillator(), g2 = ctx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(260, t + 1.0);
      o.frequency.exponentialRampToValueAtTime(150, t + 1.16);
      g2.gain.setValueAtTime(0.0001, t + 1.0);
      g2.gain.linearRampToValueAtTime(0.16, t + 1.01);
      g2.gain.exponentialRampToValueAtTime(0.0004, t + 1.25);
      o.connect(g2); g2.connect(dest); o.start(t + 1.0); o.stop(t + 1.3);
    },
    ui: function (ctx, dest, t) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.06, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0003, t + 0.07);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.08);
    }
  };

  var Kit = {
    ctx: null, master: null, amb: null, muted: false, events: [],
    init: function () {
      if (this.ctx) return this.ctx;
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.ctx.destination);
      this.amb = this.ctx.createGain();
      this.amb.gain.value = 1;
      this.amb.connect(this.master);
      return this.ctx;
    },
    startAmbience: function () {
      var ctx = this.init(); if (!ctx) return;
      if (this._ambStarted) return;
      this._ambStarted = true;
      ambience(ctx, this.amb, { duration: 600, level: 0.55 });
    },
    play: function (name) {
      var ctx = this.init(); if (!ctx || this.muted) return;
      if (ctx.state === 'suspended') ctx.resume();
      var f = SFX[name]; if (!f) return;
      f(ctx, this.master, ctx.currentTime + 0.02);
      this.events.push({ name: name, t: ctx.currentTime });
    },
    setMuted: function (m) {
      this.muted = m;
      if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.05);
    },
    // توليد الصوت أوفلاين بنفس المؤثرات (للفيديو)
    renderTimeline: function (events, duration) {
      var OAC = root.OfflineAudioContext || root.webkitOfflineAudioContext;
      if (!OAC) return Promise.resolve(null);
      var ctx = new OAC(2, Math.ceil(duration * 44100), 44100);
      var master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      var amb = ctx.createGain(); amb.gain.value = 1; amb.connect(master);
      ambience(ctx, amb, { duration: duration, level: 0.55 });
      events.forEach(function (e) {
        var f = SFX[e.name]; if (f) f(ctx, master, Math.max(0, e.t));
      });
      return ctx.startRendering().then(function (buf) { return encodeWav(buf); });
    }
  };

  function encodeWav(buf) {
    var ch = buf.numberOfChannels, len = buf.length, sr = buf.sampleRate;
    var data = new DataView(new ArrayBuffer(44 + len * ch * 2));
    function str(o, s) { for (var i = 0; i < s.length; i++) data.setUint8(o + i, s.charCodeAt(i)); }
    str(0, 'RIFF'); data.setUint32(4, 36 + len * ch * 2, true); str(8, 'WAVE');
    str(12, 'fmt '); data.setUint32(16, 16, true); data.setUint16(20, 1, true);
    data.setUint16(22, ch, true); data.setUint32(24, sr, true);
    data.setUint32(28, sr * ch * 2, true); data.setUint16(32, ch * 2, true); data.setUint16(34, 16, true);
    str(36, 'data'); data.setUint32(40, len * ch * 2, true);
    var off = 44, chans = [];
    for (var c = 0; c < ch; c++) chans.push(buf.getChannelData(c));
    for (var i = 0; i < len; i++) {
      for (var c2 = 0; c2 < ch; c2++) {
        var s = Math.max(-1, Math.min(1, chans[c2][i]));
        data.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true); off += 2;
      }
    }
    var bytes = new Uint8Array(data.buffer), bin = '';
    for (var j = 0; j < bytes.length; j++) bin += String.fromCharCode(bytes[j]);
    return btoa(bin);
  }

  root.SoundKit = Kit;
})(typeof self !== 'undefined' ? self : this);
