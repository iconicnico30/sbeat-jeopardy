// SBEAT Jeopardy - Shared UI utilities
(() => {
    'use strict';

    // Single currency prefix setting (keep ₱ by default)
    const CURRENCY = '₱';

    // Shared AudioContext unlocked on first user gesture
    let audioCtx = null;
    let soundMuted = false;
    try {
        soundMuted = localStorage.getItem('jeopardy-muted') === 'true';
    } catch (e) {
        // Storage unavailable
    }

    function getAudioCtx() {
        if (soundMuted) return null;
        try {
            if (!audioCtx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return null;
                audioCtx = new AC();
            }
            if (audioCtx.state === 'suspended') {
                audioCtx.resume().catch(() => {});
            }
            return audioCtx;
        } catch (e) {
            return null;
        }
    }

    function playTone(freq, duration, type = 'sine', volume = 0.12, delay = 0, slideTo = null) {
        const ctx = getAudioCtx();
        if (!ctx) return;
        try {
            const now = ctx.currentTime + delay;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);
            if (slideTo !== null) {
                osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
            }
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, duration * 0.25));
            gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + duration + 0.02);
        } catch (e) {
            // Silent fallback
        }
    }

    function playNoise(duration, volume = 0.05, delay = 0, filterFreq = 900) {
        const ctx = getAudioCtx();
        if (!ctx) return;
        try {
            const now = ctx.currentTime + delay;
            const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
            const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }
            const source = ctx.createBufferSource();
            source.buffer = buffer;
            const filter = ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(filterFreq, now);
            filter.frequency.exponentialRampToValueAtTime(filterFreq * 2.4, now + duration);
            filter.Q.value = 1.4;
            const gain = ctx.createGain();
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.linearRampToValueAtTime(volume, now + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
            source.connect(filter);
            filter.connect(gain);
            gain.connect(ctx.destination);
            source.start(now);
            source.stop(now + duration + 0.02);
        } catch (e) {
            // Silent fallback
        }
    }

    let toastTimer = null;
    let toastClearTimer = null;

    window.GameUI = {
        currency: CURRENCY,

        // Toast notifications
        toast: (message, type = 'info') => {
            const toast = document.getElementById('toast');
            if (!toast) return;

            if (toastTimer) clearTimeout(toastTimer);
            if (toastClearTimer) clearTimeout(toastClearTimer);

            toast.textContent = message;
            toast.className = 'toast show';

            if (type === 'success') toast.classList.add('toast-success');
            else if (type === 'error') toast.classList.add('toast-error');

            toastTimer = setTimeout(() => {
                toast.classList.remove('show');
                toastClearTimer = setTimeout(() => {
                    toast.className = 'toast';
                }, 350);
            }, 3200);
        },

        // Confirm modal
        confirm: (title, message, onConfirm, options = {}) => {
            const modal = document.createElement('div');
            modal.className = 'modal active';
            modal.innerHTML = `
                <div class="modal-backdrop"></div>
                <div class="modal-content">
                    <div class="modal-header">
                        <h3 class="modal-title">${GameUI.esc(title)}</h3>
                    </div>
                    <div class="modal-body">
                        <p>${GameUI.esc(message)}</p>
                    </div>
                    <div class="modal-footer">
                        <button class="btn btn-secondary" data-action="cancel">
                            ${GameUI.esc(options.cancelText || 'Cancel')}
                        </button>
                        <button class="btn ${options.danger ? 'btn-danger' : 'btn-primary'}" data-action="confirm">
                            ${GameUI.esc(options.confirmText || 'Confirm')}
                        </button>
                    </div>
                </div>
            `;

            document.body.appendChild(modal);

            const handleEsc = (e) => {
                if (e.key === 'Escape') {
                    close();
                }
            };

            const close = () => {
                document.removeEventListener('keydown', handleEsc);
                modal.classList.remove('active');
                setTimeout(() => modal.remove(), 350);
            };

            modal.querySelector('[data-action="cancel"]').addEventListener('click', close);
            modal.querySelector('.modal-backdrop').addEventListener('click', close);
            modal.querySelector('[data-action="confirm"]').addEventListener('click', () => {
                close();
                onConfirm();
            });

            // Focus trap
            const focusable = modal.querySelectorAll('button');
            if (focusable.length) {
                focusable[focusable.length - 1].focus();
            }

            // ESC key
            document.addEventListener('keydown', handleEsc);
        },

        // HTML escape
        esc: (str) => {
            const div = document.createElement('div');
            div.textContent = str == null ? '' : String(str);
            return div.innerHTML;
        },

        // Format currency using single setting
        fmt: (n) => {
            const num = Number(n) || 0;
            const prefix = window.GameUI?.currency || CURRENCY;
            return (num < 0 ? '-' + prefix : prefix) + Math.abs(Math.round(num)).toLocaleString();
        },

        // Simple beep sound (time's up / fallback)
        beep: () => {
            playTone(440, 0.35, 'sawtooth', 0.1, 0, 320);
            playTone(330, 0.5, 'square', 0.08, 0.18, 220);
        },

        // Sync mute state with Web Audio engine
        setMuted: (val) => {
            soundMuted = Boolean(val);
            try {
                localStorage.setItem('jeopardy-muted', String(soundMuted));
            } catch (e) {
                // Ignore
            }
        },

        isMuted: () => soundMuted,

        // Unlock audio context after first user interaction
        unlockAudio: () => {
            try {
                if (!audioCtx) {
                    const AC = window.AudioContext || window.webkitAudioContext;
                    if (!AC) return;
                    audioCtx = new AC();
                }
                if (audioCtx.state === 'suspended') {
                    audioCtx.resume().catch(() => {});
                }
            } catch (e) {
                // Ignore
            }
        },

        // Synthesized game-show SFX (zero assets, silent fallback)
        playSound: (name) => {
            if (soundMuted) return;
            switch (name) {
                case 'hover':
                    playTone(720, 0.04, 'sine', 0.035, 0, 960);
                    break;
                case 'select':
                    playNoise(0.18, 0.06, 0, 500);
                    playTone(320, 0.22, 'triangle', 0.09, 0, 680);
                    break;
                case 'reveal':
                    playTone(523.25, 0.28, 'triangle', 0.09, 0);
                    playTone(659.25, 0.32, 'triangle', 0.09, 0.07);
                    playTone(783.99, 0.45, 'sine', 0.1, 0.14);
                    break;
                case 'correct':
                    playTone(587.33, 0.18, 'triangle', 0.12, 0);
                    playTone(880, 0.38, 'sine', 0.14, 0.08);
                    playTone(1174.66, 0.45, 'sine', 0.08, 0.14);
                    break;
                case 'wrong':
                    playTone(185, 0.28, 'sawtooth', 0.09, 0, 140);
                    playTone(138.59, 0.42, 'sawtooth', 0.09, 0.12, 98);
                    break;
                case 'tick':
                    playTone(980, 0.045, 'triangle', 0.05, 0, 760);
                    break;
                case 'tickUrgent':
                    playTone(1240, 0.06, 'square', 0.055, 0, 880);
                    break;
                case 'dailyDouble':
                    playTone(440, 0.12, 'sawtooth', 0.09, 0);
                    playTone(554.37, 0.12, 'sawtooth', 0.09, 0.1);
                    playTone(659.25, 0.12, 'sawtooth', 0.09, 0.2);
                    playTone(880, 0.55, 'triangle', 0.13, 0.3);
                    playTone(1108.73, 0.55, 'sine', 0.09, 0.34);
                    break;
                case 'fanfare':
                    playTone(523.25, 0.16, 'triangle', 0.11, 0);
                    playTone(659.25, 0.16, 'triangle', 0.11, 0.12);
                    playTone(783.99, 0.16, 'triangle', 0.11, 0.24);
                    playTone(1046.5, 0.65, 'triangle', 0.14, 0.36);
                    playTone(783.99, 0.6, 'sine', 0.08, 0.36);
                    playTone(659.25, 0.6, 'sine', 0.07, 0.36);
                    break;
                case 'timesup':
                    GameUI.beep();
                    break;
                default:
                    break;
            }
        },

        // Get CSRF token
        getCsrfToken: () => {
            return document.querySelector('meta[name="csrf-token"]')?.content || '';
        },

        // Fullscreen API
        toggleFullscreen: () => {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(() => {});
            } else {
                document.exitFullscreen().catch(() => {});
            }
        },

        // Safe storage helpers
        safeGetStorage: (store, key) => {
            try {
                return store.getItem(key);
            } catch (e) {
                return null;
            }
        },

        safeSetStorage: (store, key, val) => {
            try {
                store.setItem(key, val);
                return true;
            } catch (e) {
                return false;
            }
        },
    };
})();
