/* ===== ONE WAY - Sound Notification System ===== */

const SoundFX = {
    audioContext: null,
    enabled: true,

    init() {
        if (this.audioContext) return;
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.warn('Audio not supported');
        }
    },

    // Generate notification sound programmatically
    playNotification(type = 'default') {
        this.init();
        if (!this.audioContext || !this.enabled) return;

        try {
            const ctx = this.audioContext;
            const now = ctx.currentTime;

            const configs = {
                'new-order': [
                    { freq: 523, dur: 0.15, delay: 0 },
                    { freq: 659, dur: 0.15, delay: 0.15 },
                    { freq: 784, dur: 0.25, delay: 0.3 }
                ],
                'assigned': [
                    { freq: 440, dur: 0.12, delay: 0 },
                    { freq: 554, dur: 0.12, delay: 0.12 },
                    { freq: 659, dur: 0.2, delay: 0.24 }
                ],
                'accepted': [
                    { freq: 392, dur: 0.1, delay: 0 },
                    { freq: 523, dur: 0.1, delay: 0.1 },
                    { freq: 659, dur: 0.15, delay: 0.2 },
                    { freq: 784, dur: 0.2, delay: 0.35 }
                ],
                'delivered': [
                    { freq: 523, dur: 0.1, delay: 0 },
                    { freq: 659, dur: 0.1, delay: 0.1 },
                    { freq: 784, dur: 0.1, delay: 0.2 },
                    { freq: 1047, dur: 0.3, delay: 0.3 }
                ],
                'error': [
                    { freq: 330, dur: 0.15, delay: 0 },
                    { freq: 262, dur: 0.25, delay: 0.15 }
                ],
                'default': [
                    { freq: 440, dur: 0.15, delay: 0 },
                    { freq: 554, dur: 0.2, delay: 0.15 }
                ]
            };

            const notes = configs[type] || configs['default'];

            notes.forEach(note => {
                const oscillator = ctx.createOscillator();
                const gainNode = ctx.createGain();

                oscillator.connect(gainNode);
                gainNode.connect(ctx.destination);

                oscillator.type = 'sine';
                oscillator.frequency.setValueAtTime(note.freq, now + note.delay);

                gainNode.gain.setValueAtTime(0, now + note.delay);
                gainNode.gain.linearRampToValueAtTime(0.3, now + note.delay + 0.02);
                gainNode.gain.exponentialRampToValueAtTime(0.001, now + note.delay + note.dur);

                oscillator.start(now + note.delay);
                oscillator.stop(now + note.delay + note.dur + 0.05);
            });
        } catch (e) {
            console.warn('Sound play error:', e);
        }
    },

    toggle() {
        this.enabled = !this.enabled;
        return this.enabled;
    }
};

// Initialize on first user interaction
document.addEventListener('click', function initAudio() {
    SoundFX.init();
    document.removeEventListener('click', initAudio);
}, { once: true });
