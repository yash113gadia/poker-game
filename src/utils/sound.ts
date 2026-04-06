// Simple Web Audio API synthesizer for game sounds

const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();

export const playChipSound = () => {
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }

  const oscillator = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioCtx.destination);

  // Short "click" sound
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(2000, audioCtx.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.05);

  gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);

  oscillator.start();
  oscillator.stop(audioCtx.currentTime + 0.05);
};

export const playBetSound = () => {
   if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  
  // Two quick clicks
  playChipSound();
  setTimeout(playChipSound, 100);
};

export const playWinSound = () => {
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }

  const notes = [440, 554, 659, 880]; // A major arpeggio
  notes.forEach((freq, i) => {
    setTimeout(() => {
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      oscillator.type = 'triangle';
      oscillator.frequency.value = freq;

      gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);

      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.5);
    }, i * 100);
  });
};
