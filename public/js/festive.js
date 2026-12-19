/**
 * Festive Theme System
 * Handles theme switching, decorations, confetti bursts, and sound effects
 */

const FestiveTheme = (() => {
    'use strict';

    // Configuration
    const CONFIG = {
        storageKey: 'jeopardy-theme',
        effectsKey: 'jeopardy-festive-effects',
        confettiCount: 40,
        confettiBurstDuration: 3000,
        soundVolume: 0.3,
        maxConfettiNodes: 60,
        decorationCheckInterval: 5000
    };

    // State
    let currentTheme = 'festive';
    let effectsEnabled = true;
    let audioContext = null;
    let activeConfetti = [];
    let decorationsInitialized = false;
    let prefersReducedMotion = false;

    /**
     * Initialize the festive theme system
     */
    function init() {
        // Check for reduced motion preference
        const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        prefersReducedMotion = motionQuery.matches;
        motionQuery.addEventListener('change', (e) => {
            prefersReducedMotion = e.matches;
            if (prefersReducedMotion) {
                clearAllConfetti();
            }
        });

        // Load saved preferences
        loadThemePreferences();

        // Apply theme to document
        applyTheme(currentTheme, effectsEnabled);

        // Initialize decorations if festive theme
        if (currentTheme === 'festive' && effectsEnabled) {
            initDecorations();
        }

        // Set up visibility change listener to pause animations
        document.addEventListener('visibilitychange', handleVisibilityChange);

        // Initialize audio context on first user interaction
        document.addEventListener('click', initAudioContext, { once: true });

        console.log('[Festive] Theme system initialized', { theme: currentTheme, effects: effectsEnabled });
    }

    /**
     * Load theme preferences from localStorage
     */
    function loadThemePreferences() {
        const savedTheme = localStorage.getItem(CONFIG.storageKey);
        const savedEffects = localStorage.getItem(CONFIG.effectsKey);

        if (savedTheme && ['default', 'festive'].includes(savedTheme)) {
            currentTheme = savedTheme;
        }

        if (savedEffects !== null) {
            effectsEnabled = savedEffects === 'true';
        }
    }

    /**
     * Apply theme to document root
     */
    function applyTheme(theme, effects) {
        const html = document.documentElement;
        html.setAttribute('data-theme', theme);
        html.setAttribute('data-festive-effects', effects ? 'true' : 'false');

        // Update body class for backward compatibility
        document.body.classList.toggle('theme-festive', theme === 'festive');
        document.body.classList.toggle('theme-default', theme === 'default');
    }

    /**
     * Switch to a different theme
     */
    function setTheme(theme) {
        if (!['default', 'festive'].includes(theme)) {
            console.warn('[Festive] Invalid theme:', theme);
            return;
        }

        currentTheme = theme;
        localStorage.setItem(CONFIG.storageKey, theme);
        applyTheme(theme, effectsEnabled);

        // Initialize or remove decorations
        if (theme === 'festive' && effectsEnabled) {
            initDecorations();
        } else {
            removeDecorations();
        }

        // Dispatch custom event for other components
        window.dispatchEvent(new CustomEvent('themechange', { 
            detail: { theme, effects: effectsEnabled } 
        }));

        console.log('[Festive] Theme changed to:', theme);
    }

    /**
     * Toggle festive effects on/off
     */
    function toggleEffects(enabled) {
        effectsEnabled = enabled;
        localStorage.setItem(CONFIG.effectsKey, String(enabled));
        applyTheme(currentTheme, enabled);

        if (currentTheme === 'festive') {
            if (enabled) {
                initDecorations();
            } else {
                removeDecorations();
                clearAllConfetti();
            }
        }

        window.dispatchEvent(new CustomEvent('effectschange', { 
            detail: { effects: enabled } 
        }));

        console.log('[Festive] Effects toggled:', enabled);
    }

    /**
     * Initialize decorations
     */
    function initDecorations() {
        if (decorationsInitialized || prefersReducedMotion) {
            return;
        }

        // Check if decoration containers exist
        const bunting = document.querySelector('.festive-bunting');
        const lights = document.querySelector('.festive-lights');
        const sparkles = document.querySelector('.festive-sparkles');

        if (!bunting && !lights && !sparkles) {
            return;
        }

        decorationsInitialized = true;

        // Initialize decorations with proper positioning
        try {
            if (bunting) initBunting();
            if (lights) initStringLights();
            if (sparkles) initSparkles();
            if (currentTheme === 'festive' && effectsEnabled) {
                startAmbientConfetti();
            }
        } catch (e) {
            console.warn('[Festive] Decoration init error:', e);
        }

        // Reinitialize on resize (debounced)
        let resizeTimeout;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(() => {
                try {
                    if (bunting) initBunting();
                    if (lights) initStringLights();
                    if (sparkles) initSparkles();
                } catch (e) {
                    console.warn('[Festive] Resize error:', e);
                }
            }, 150);
        });

        console.log('[Festive] Decorations initialized');
    }

    /**
     * Initialize bunting across top
     */
    function initBunting() {
        const container = document.querySelector('.festive-bunting');
        if (!container) return;

        const width = window.innerWidth;
        const flagCount = Math.ceil(width / 70);
        const colors = ['#ff4d8d', '#ff9f1c', '#ffc83d', '#1ed6c0', '#8b5cf6', '#4f9dff'];

        container.innerHTML = '';
        
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('width', '100%');
        svg.setAttribute('height', '60');
        svg.setAttribute('viewBox', `0 0 ${width} 60`);
        svg.setAttribute('preserveAspectRatio', 'none');
        svg.style.position = 'absolute';
        svg.style.top = '0';
        svg.style.left = '0';
        
        // Wire
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        let d = `M 0,10 `;
        for (let i = 0; i <= flagCount; i++) {
            const x = (i / flagCount) * width;
            const y = 10 + Math.sin((i / flagCount) * Math.PI * 3) * 5;
            d += `L ${x},${y} `;
        }
        path.setAttribute('d', d);
        path.setAttribute('stroke', 'rgba(255, 255, 255, 0.2)');
        path.setAttribute('stroke-width', '2');
        path.setAttribute('fill', 'none');
        svg.appendChild(path);
        
        // Flags
        for (let i = 0; i < flagCount; i++) {
            const x = ((i + 0.5) / flagCount) * width;
            const y = 10 + Math.sin(((i + 0.5) / flagCount) * Math.PI * 3) * 5;
            const color = colors[i % colors.length];
            
            const flag = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
            flag.setAttribute('points', `${x-15},${y} ${x+15},${y} ${x},${y+30}`);
            flag.setAttribute('fill', color);
            flag.setAttribute('opacity', '0.9');
            flag.style.animation = `flagWave 2s ease-in-out ${i * 0.1}s infinite`;
            svg.appendChild(flag);
        }
        
        container.appendChild(svg);
    }

    /**
     * Initialize string lights
     */
    function initStringLights() {
        const container = document.querySelector('.festive-lights');
        if (!container) return;

        const width = window.innerWidth;
        const bulbSpacing = 60;
        const bulbCount = Math.floor(width / bulbSpacing);
        const colors = ['#ff4d8d', '#ff9f1c', '#ffc83d', '#1ed6c0', '#4f9dff'];

        container.innerHTML = '';
        
        for (let i = 0; i < bulbCount; i++) {
            const bulb = document.createElement('div');
            bulb.className = 'light-bulb';
            bulb.style.position = 'absolute';
            bulb.style.left = `${(i / (bulbCount - 1)) * 100}%`;
            bulb.style.top = '20px';
            bulb.style.width = '10px';
            bulb.style.height = '10px';
            bulb.style.borderRadius = '50%';
            bulb.style.background = colors[i % colors.length];
            bulb.style.boxShadow = `0 0 10px ${colors[i % colors.length]}`;
            bulb.style.animation = `bulbTwinkle 2s ease-in-out ${i * 0.2}s infinite`;
            container.appendChild(bulb);
        }
    }

    /**
     * Initialize sparkles
     */
    function initSparkles() {
        const container = document.querySelector('.festive-sparkles');
        if (!container) return;

        const sparkleCount = 30;
        container.innerHTML = '';
        
        for (let i = 0; i < sparkleCount; i++) {
            const sparkle = document.createElement('div');
            sparkle.className = 'sparkle';
            sparkle.style.left = `${Math.random() * 100}%`;
            sparkle.style.top = `${Math.random() * 100}%`;
            sparkle.style.width = `${6 + Math.random() * 12}px`;
            sparkle.style.height = sparkle.style.width;
            sparkle.style.animationDelay = `${Math.random() * 3}s`;
            sparkle.style.animationDuration = `${2 + Math.random() * 2}s`;
            container.appendChild(sparkle);
        }
    }

    /**
     * Remove decorations
     */
    function removeDecorations() {
        decorationsInitialized = false;
        clearAllConfetti();
        stopAmbientConfetti();
    }

    /**
     * Start ambient confetti drizzle
     */
    let ambientInterval = null;
    function startAmbientConfetti() {
        if (ambientInterval || prefersReducedMotion) return;

        const container = document.querySelector('.festive-confetti');
        if (!container) return;

        ambientInterval = setInterval(() => {
            if (!document.hidden && currentTheme === 'festive' && effectsEnabled) {
                createConfettiPiece(container);
            }
        }, 2000); // One piece every 2 seconds
    }

    function stopAmbientConfetti() {
        if (ambientInterval) {
            clearInterval(ambientInterval);
            ambientInterval = null;
        }
    }

    /**
     * Create a single confetti piece
     */
    function createConfettiPiece(container) {
        if (activeConfetti.length >= CONFIG.maxConfettiNodes) {
            // Remove oldest confetti
            const oldest = activeConfetti.shift();
            if (oldest && oldest.parentNode) {
                oldest.remove();
            }
        }

        const piece = document.createElement('div');
        piece.className = 'confetti-piece';
        
        // Random position and properties
        const left = Math.random() * 100;
        const rotation = Math.random() * 360;
        const delay = Math.random() * 2;
        const duration = 3 + Math.random() * 2;
        const drift = -20 + Math.random() * 40;

        piece.style.left = `${left}%`;
        piece.style.setProperty('--confetti-rotation', `${rotation}deg`);
        piece.style.setProperty('--confetti-drift', `${drift}px`);
        piece.style.animationDelay = `${delay}s`;
        piece.style.animationDuration = `${duration}s`;

        container.appendChild(piece);
        activeConfetti.push(piece);

        // Remove after animation
        setTimeout(() => {
            if (piece.parentNode) {
                piece.remove();
                const index = activeConfetti.indexOf(piece);
                if (index > -1) {
                    activeConfetti.splice(index, 1);
                }
            }
        }, (duration + delay) * 1000);
    }

    /**
     * Trigger confetti burst (for correct answers, game completion)
     */
    function confettiBurst(options = {}) {
        if (prefersReducedMotion || currentTheme !== 'festive' || !effectsEnabled) {
            return;
        }

        const container = document.querySelector('.festive-confetti');
        if (!container) return;

        const count = options.count || CONFIG.confettiCount;
        const origin = options.origin || { x: 50, y: 50 }; // Percentage

        for (let i = 0; i < count; i++) {
            setTimeout(() => {
                const piece = document.createElement('div');
                piece.className = 'confetti-piece confetti-burst';
                
                const angle = (Math.random() * 360);
                const velocity = 100 + Math.random() * 100;
                const rotation = Math.random() * 720;
                const scale = 0.5 + Math.random() * 0.5;

                piece.style.left = `${origin.x}%`;
                piece.style.top = `${origin.y}%`;
                piece.style.setProperty('--burst-angle', `${angle}deg`);
                piece.style.setProperty('--burst-velocity', `${velocity}px`);
                piece.style.setProperty('--confetti-rotation', `${rotation}deg`);
                piece.style.transform = `scale(${scale})`;

                container.appendChild(piece);
                activeConfetti.push(piece);

                // Remove after burst animation
                setTimeout(() => {
                    if (piece.parentNode) {
                        piece.remove();
                        const index = activeConfetti.indexOf(piece);
                        if (index > -1) {
                            activeConfetti.splice(index, 1);
                        }
                    }
                }, CONFIG.confettiBurstDuration);
            }, i * 10); // Stagger creation
        }

        // Play sound
        playSound('burst');
    }

    /**
     * Clear all active confetti
     */
    function clearAllConfetti() {
        activeConfetti.forEach(piece => {
            if (piece.parentNode) {
                piece.remove();
            }
        });
        activeConfetti = [];
        stopAmbientConfetti();
    }

    /**
     * Initialize Web Audio context
     */
    function initAudioContext() {
        if (audioContext) return;

        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            audioContext = new AudioContext();
            console.log('[Festive] Audio context initialized');
        } catch (e) {
            console.warn('[Festive] Audio not supported:', e);
        }
    }

    /**
     * Play sound effect using Web Audio API
     */
    function playSound(type) {
        if (!audioContext || prefersReducedMotion || !effectsEnabled) {
            return;
        }

        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);

        // Different sounds for different events
        switch (type) {
            case 'burst':
                // Celebratory chime
                oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(1200, audioContext.currentTime + 0.1);
                gainNode.gain.setValueAtTime(CONFIG.soundVolume, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
                oscillator.start(audioContext.currentTime);
                oscillator.stop(audioContext.currentTime + 0.3);
                break;

            case 'correct':
                // Pleasant ding
                oscillator.frequency.setValueAtTime(1000, audioContext.currentTime);
                gainNode.gain.setValueAtTime(CONFIG.soundVolume * 0.5, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
                oscillator.start(audioContext.currentTime);
                oscillator.stop(audioContext.currentTime + 0.2);
                break;

            case 'reveal':
                // Swoosh
                oscillator.type = 'sine';
                oscillator.frequency.setValueAtTime(400, audioContext.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(100, audioContext.currentTime + 0.15);
                gainNode.gain.setValueAtTime(CONFIG.soundVolume * 0.3, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);
                oscillator.start(audioContext.currentTime);
                oscillator.stop(audioContext.currentTime + 0.15);
                break;
        }
    }

    /**
     * Handle page visibility change
     */
    function handleVisibilityChange() {
        if (document.hidden) {
            // Pause animations when page is hidden
            document.documentElement.style.setProperty('--animation-play-state', 'paused');
        } else {
            document.documentElement.style.setProperty('--animation-play-state', 'running');
        }
    }

    /**
     * Get current theme
     */
    function getTheme() {
        return currentTheme;
    }

    /**
     * Get effects enabled state
     */
    function getEffectsEnabled() {
        return effectsEnabled;
    }

    /**
     * Create theme switcher UI
     */
    function createThemeSwitcher(container) {
        if (!container) return;

        const switcher = document.createElement('div');
        switcher.className = 'theme-switcher';
        switcher.innerHTML = `
            <label class="theme-switcher-label">
                <span>🎉 Theme:</span>
                <select class="theme-select">
                    <option value="default" ${currentTheme === 'default' ? 'selected' : ''}>Classic</option>
                    <option value="festive" ${currentTheme === 'festive' ? 'selected' : ''}>Festive</option>
                </select>
            </label>
            <label class="theme-switcher-label effects-toggle">
                <input type="checkbox" class="effects-checkbox" ${effectsEnabled ? 'checked' : ''}>
                <span>Festive effects</span>
            </label>
        `;

        const select = switcher.querySelector('.theme-select');
        const checkbox = switcher.querySelector('.effects-checkbox');

        select.addEventListener('change', (e) => {
            setTheme(e.target.value);
        });

        checkbox.addEventListener('change', (e) => {
            toggleEffects(e.target.checked);
        });

        container.appendChild(switcher);
        return switcher;
    }

    // Public API
    return {
        init,
        setTheme,
        toggleEffects,
        getTheme,
        getEffectsEnabled,
        confettiBurst,
        playSound,
        createThemeSwitcher
    };
})();

// Auto-initialize on DOM ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => FestiveTheme.init());
} else {
    FestiveTheme.init();
}

// Expose globally
window.FestiveTheme = FestiveTheme;
