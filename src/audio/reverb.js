/**
 * Procedurally generates a lush, warm stereo reverb impulse response
 * tailored for felt-piano ambient music (soft high-frequency damping).
 */
export function createAmbientImpulse(audioCtx, durationSec = 3.4, decay = 2.8) {
  const sampleRate = audioCtx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const impulse = audioCtx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lpState = 0;
    const lpCoeff = 0.22; // gentle warm low-pass smoothing

    for (let i = 0; i < length; i++) {
      const t = i / length;
      // Soft fade-in over first 25ms to avoid harsh pre-echo
      const fadeIn = Math.min(1, i / (sampleRate * 0.025));
      const env = fadeIn * Math.pow(1 - t, decay);
      const white = Math.random() * 2 - 1;
      lpState = lpState + lpCoeff * (white - lpState);
      data[i] = lpState * env * 0.85;
    }
  }

  return impulse;
}
