// Quiet radio sound made in the browser with Web Audio. No audio files.
// Off by default; only starts after the visitor presses the Sound button.

export function createRadioSound() {
  let ctx = null;
  let noiseGain, toneGain, master;
  let clarity = 0.15;
  let on = false;

  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    // Two seconds of looping noise, shaped like a far-away sea.
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04; // soft brown-ish noise
      data[i] = last * 3.2 + white * 0.25;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 900;
    band.Q.value = 0.6;
    noiseGain = ctx.createGain();
    noise.connect(band).connect(noiseGain).connect(master);
    noise.start();

    // A low, warm carrier hum that comes through as the signal clears.
    toneGain = ctx.createGain();
    toneGain.gain.value = 0;
    toneGain.connect(master);
    [196, 293.66].forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = f + i * 0.4;
      const g = ctx.createGain();
      g.gain.value = i ? 0.35 : 0.6;
      osc.connect(g).connect(toneGain);
      osc.start();
    });
    apply();
  }

  function apply() {
    if (!ctx) return;
    const t = ctx.currentTime;
    noiseGain.gain.setTargetAtTime(0.5 * Math.pow(1 - clarity, 1.4) + 0.03, t, 0.12);
    toneGain.gain.setTargetAtTime(0.16 * clarity * clarity, t, 0.2);
  }

  return {
    get on() { return on; },
    async toggle() {
      on = !on;
      if (on && !ctx) build();
      if (!ctx) return on;
      if (on) await ctx.resume();
      master.gain.setTargetAtTime(on ? 0.12 : 0, ctx.currentTime, 0.25);
      return on;
    },
    setClarity(c) { clarity = Math.max(0, Math.min(1, c)); apply(); },
    chime() {
      if (!ctx || !on) return;
      const t = ctx.currentTime;
      [523.25, 783.99].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.frequency.value = f;
        g.gain.setValueAtTime(0, t + i * 0.18);
        g.gain.linearRampToValueAtTime(0.18, t + i * 0.18 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.18 + 1.6);
        osc.connect(g).connect(master);
        osc.start(t + i * 0.18);
        osc.stop(t + i * 0.18 + 1.7);
      });
    },
  };
}
