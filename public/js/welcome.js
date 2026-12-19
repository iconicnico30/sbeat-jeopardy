// Welcome Page JavaScript
(function() {
    'use strict';

    // Check for reduced motion preference
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Generate Jeopardy Board
    function generateBoard() {
        const board = document.getElementById('board');
        const values = ['₱200', '₱400', '₱600', '₱800', '₱1000'];
        
        for (let row = 0; row < 5; row++) {
            for (let col = 0; col < 6; col++) {
                const tile = document.createElement('div');
                tile.className = 'board-tile';
                tile.textContent = values[row];
                tile.style.animationDelay = `${Math.random() * 6}s`;
                board.appendChild(tile);
            }
        }

        // Random tile highlights
        if (!prefersReducedMotion) {
            setInterval(() => {
                const tiles = document.querySelectorAll('.board-tile');
                const randomTile = tiles[Math.floor(Math.random() * tiles.length)];
                randomTile.classList.add('highlight');
                setTimeout(() => randomTile.classList.remove('highlight'), 1500);
            }, 3000);
        }
    }

    // Generate Sparkles
    function generateSparkles() {
        const sparklesContainer = document.getElementById('sparkles');
        const sparklePositions = [
            { top: '18%', left: '12%', delay: '0s', size: '28px' },
            { top: '16%', right: '15%', delay: '0.8s', size: '24px' },
            { top: '22%', left: '48%', delay: '1.2s', size: '32px' },
            { top: '24%', right: '10%', delay: '0.4s', size: '26px' },
            { top: '20%', left: '85%', delay: '1.6s', size: '30px' },
            { top: '19%', right: '82%', delay: '0.6s', size: '28px' },
        ];

        sparklePositions.forEach((pos) => {
            const sparkle = document.createElement('div');
            sparkle.className = 'sparkle';
            sparkle.style.top = pos.top;
            if (pos.left) sparkle.style.left = pos.left;
            if (pos.right) sparkle.style.right = pos.right;
            sparkle.style.width = pos.size;
            sparkle.style.height = pos.size;
            sparkle.style.animationDelay = pos.delay;
            
            sparkle.innerHTML = `
                <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                    <path d="M50 0 L60 40 L100 50 L60 60 L50 100 L40 60 L0 50 L40 40 Z" 
                          fill="#ffe9a0" opacity="0.9"/>
                </svg>
            `;
            
            sparklesContainer.appendChild(sparkle);
        });
    }

    // Generate Falling Confetti
    function generateConfetti() {
        const confettiContainer = document.getElementById('confetti');
        const colors = ['#ffd54a', '#ffffff', '#ffc0cb', '#00ffff', '#ffe27a', '#60a5fa'];
        const isMobile = window.innerWidth <= 768;
        const confettiCount = isMobile ? 25 : 60;
        
        for (let i = 0; i < confettiCount; i++) {
            const piece = document.createElement('div');
            piece.className = 'confetti-piece';
            
            const left = Math.random() * 100;
            const swayX = (Math.random() - 0.5) * 100;
            const rotateEnd = 360 + Math.random() * 720;
            const duration = 6 + Math.random() * 8;
            const delay = Math.random() * 5;
            
            piece.style.left = left + '%';
            piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            piece.style.width = (6 + Math.random() * 8) + 'px';
            piece.style.height = (8 + Math.random() * 12) + 'px';
            piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
            piece.style.setProperty('--sway-x', `${swayX}px`);
            piece.style.setProperty('--rotate-end', `${rotateEnd}deg`);
            piece.style.animationDuration = `${duration}s`;
            piece.style.animationDelay = `${delay}s`;
            
            confettiContainer.appendChild(piece);
        }
    }

    // Create Burst Confetti on Click
    function createBurstConfetti(x, y) {
        const burstContainer = document.getElementById('burstConfetti');
        const colors = ['#ffd54a', '#ffffff', '#ffc0cb', '#00ffff', '#ffe27a', '#ff8800'];
        
        for (let i = 0; i < 20; i++) {
            const piece = document.createElement('div');
            piece.className = 'burst-piece';
            
            const angle = (Math.PI * 2 * i) / 20;
            const velocity = 100 + Math.random() * 100;
            const tx = Math.cos(angle) * velocity;
            const ty = Math.sin(angle) * velocity;
            
            piece.style.left = x + 'px';
            piece.style.top = y + 'px';
            piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            piece.style.width = (8 + Math.random() * 6) + 'px';
            piece.style.height = (8 + Math.random() * 6) + 'px';
            piece.style.setProperty('--tx', `${tx}px`);
            piece.style.setProperty('--ty', `${ty}px`);
            piece.style.setProperty('--rotate', `${Math.random() * 720}deg`);
            
            burstContainer.appendChild(piece);
            
            setTimeout(() => piece.remove(), 600);
        }
    }

    // Ring Flash Effect
    function createRingFlash() {
        const rings = document.querySelectorAll('.ring');
        rings.forEach(ring => {
            ring.classList.add('ring-flash');
            setTimeout(() => ring.classList.remove('ring-flash'), 400);
        });
    }

    // Play Button Click Handler
    let audioContext = null;
    let clickSound = null;

    function initAudio() {
        if (audioContext) return;
        
        try {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
            
            // Create a simple click/chime sound
            clickSound = () => {
                const oscillator = audioContext.createOscillator();
                const gainNode = audioContext.createGain();
                
                oscillator.connect(gainNode);
                gainNode.connect(audioContext.destination);
                
                oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(400, audioContext.currentTime + 0.1);
                
                gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
                
                oscillator.start(audioContext.currentTime);
                oscillator.stop(audioContext.currentTime + 0.2);
            };
        } catch (e) {
            // Audio not supported, fail silently
            console.log('Web Audio API not supported');
        }
    }

    function handlePlayButtonClick(event) {
        event.preventDefault();
        
        const button = document.getElementById('playButton');
        const rect = button.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        
        // Initialize audio on first click
        initAudio();
        
        // Play sound
        if (clickSound) {
            try {
                clickSound();
            } catch (e) {
                // Fail silently
            }
        }
        
        if (!prefersReducedMotion) {
            // Create burst effect
            createBurstConfetti(x, y);
            createRingFlash();
        }
        
        // Disable button to prevent double clicks
        button.disabled = true;
        
        // Navigate after animation
        setTimeout(() => {
            const route = button.getAttribute('data-route') || '/games';
            window.location.href = route;
        }, 400);
    }

    // Keyboard Navigation
    function handleKeyPress(event) {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            const playButton = document.getElementById('playButton');
            playButton.click();
        }
    }

    // Initialize everything
    function init() {
        generateBoard();
        generateSparkles();
        
        if (!prefersReducedMotion) {
            generateConfetti();
        }
        
        // Set up play button
        const playButton = document.getElementById('playButton');
        playButton.addEventListener('click', handlePlayButtonClick);
        
        // Keyboard support
        document.addEventListener('keydown', handleKeyPress);
    }

    // Run when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
