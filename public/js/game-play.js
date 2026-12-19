// SBEAT Jeopardy - Play Mode (Game-Show Edition)
(() => {
    'use strict';

    const STORE_KEY = `jeopardy-play-${window.gameData.id}`;
    const INTRO_KEY = `jeopardy-intro-seen-${window.gameData.id}`;
    const MAX_CONFETTI = 80;
    const TEAM_COLORS = ['#4f7cff', '#2ee6a6', '#ffc83d', '#ec4899', '#8b5cf6', '#38bdf8'];
    const REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // State
    let state = null;
    let currentClue = null;
    let timer = null;
    let muted = GameUI.safeGetStorage(localStorage, 'jeopardy-muted') === 'true';
    let selectedTeam = 0;
    let lastLeader = -1;
    let displayedScores = [];
    let scoreAnimFrames = {};
    let twinkleInterval = null;
    let celebrationConfettiTimer = null;
    let celebrationShown = false;
    let introDone = false;
    let introTimers = [];
    let fullscreenIdleTimer = null;
    let lastFlipRect = null;
    let hoverTickCooldown = 0;

    // Reusable confetti node pool
    const confettiPool = [];
    let confettiCursor = 0;

    // Helper: team color
    function teamColor(i) {
        return TEAM_COLORS[i % TEAM_COLORS.length];
    }

    // Helper: compute/persist Daily Doubles when board specifies dailyDoubles count
    function ensureDailyDoubles() {
        if (!state.dd || typeof state.dd !== 'object') {
            state.dd = {};
            const board = state.board || {};
            const explicitKeys = [];
            const candidates = [];
            (board.categories || []).forEach((cat, colIdx) => {
                (cat.clues || []).forEach((clue, rowIdx) => {
                    if (!clue || !clue.question || !clue.points) return;
                    const key = `${colIdx}:${clue.points}`;
                    if (clue.dd || clue.dailyDouble || clue.daily_double) {
                        explicitKeys.push(key);
                    } else if (rowIdx > 0) {
                        candidates.push(key);
                    }
                });
            });
            if (explicitKeys.length > 0) {
                explicitKeys.forEach(k => { state.dd[k] = true; });
            } else {
                const count = Math.max(0, Math.min(5, Number(board.dailyDoubles) || 0));
                for (let i = candidates.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
                }
                candidates.slice(0, count).forEach(k => { state.dd[k] = true; });
            }
        }
    }

    // Helper: count clues
    function getClueCounts() {
        try {
            let total = 0;
            let used = 0;
            const board = state?.board || { categories: [] };
            (board.categories || []).forEach((cat, colIdx) => {
                (cat.clues || []).forEach(clue => {
                    if (clue && clue.question && clue.points) {
                        total++;
                        if (state?.used?.[`${colIdx}:${clue.points}`]) used++;
                    }
                });
            });
            return { total, used };
        } catch (e) {
            return { total: 0, used: 0 };
        }
    }

    // Helper: get count of played clues (defensive, never throws)
    function getPlayedCount() {
        try {
            const { used } = getClueCounts();
            return used;
        } catch (e) {
            return 0;
        }
    }

    // Helper: check if game has any progress
    function hasGameProgress() {
        try {
            const playedCount = getPlayedCount();
            const hasScores = Array.isArray(state?.scores) && state.scores.some(s => s !== 0);
            return playedCount > 0 || hasScores;
        } catch (e) {
            return false;
        }
    }

    function updateProgress() {
        const { total, used } = getClueCounts();
        const fill = document.getElementById('progressFill');
        const text = document.getElementById('progressText');
        const ratio = total > 0 ? Math.min(1, used / total) : 0;
        if (fill) fill.style.transform = `scaleX(${ratio})`;
        if (text) text.textContent = `${used} / ${total} clues played`;
    }

    function updateMuteUI() {
        const btn = document.getElementById('btnMute');
        const onIcon = document.getElementById('iconSoundOn');
        const offIcon = document.getElementById('iconSoundOff');
        if (btn) btn.setAttribute('aria-pressed', String(muted));
        if (onIcon) onIcon.hidden = muted;
        if (offIcon) offIcon.hidden = !muted;
        GameUI.setMuted(muted);
    }

    // Initialize
    function init() {
        try {
            loadState();
        } catch (e) {
            console.error('Load state failed:', e);
        }

        try {
            ensureDailyDoubles();
        } catch (e) {
            console.error('Daily Doubles init failed:', e);
        }

        try {
            displayedScores = state.scores.map(s => Number(s) || 0);
            lastLeader = findLeader();
            selectedTeam = Math.min(Math.max(0, state.turn || 0), Math.max(0, state.teamNames.length - 1));
        } catch (e) {
            console.error('State init failed:', e);
        }

        try {
            updateMuteUI();
        } catch (e) {
            console.error('Mute UI init failed:', e);
        }

        try {
            initParticles();
        } catch (e) {
            console.error('Particles init failed:', e);
        }

        try {
            initConfettiPool();
        } catch (e) {
            console.error('Confetti pool init failed:', e);
        }

        try {
            renderBoard();
        } catch (e) {
            console.error('Board render failed:', e);
        }

        try {
            renderScoreboard();
        } catch (e) {
            console.error('Scoreboard render failed:', e);
        }

        try {
            updateProgress();
        } catch (e) {
            console.error('Progress update failed:', e);
        }

        try {
            attachEventListeners();
        } catch (e) {
            console.error('Event listeners attach failed:', e);
        }

        try {
            startIdleTwinkle();
        } catch (e) {
            console.error('Idle twinkle init failed:', e);
        }

        try {
            maybePlayIntro();
        } catch (e) {
            console.error('Intro play failed:', e);
        }

        // If game was already completed on load, show celebration
        try {
            const counts = getClueCounts();
            if (counts.total > 0 && counts.used >= counts.total) {
                celebrationShown = true;
                setTimeout(() => showCelebration(), 400);
            }
        } catch (e) {
            console.error('Celebration check failed:', e);
        }

        // Safety net: check if board rendered after 1 second
        setTimeout(() => {
            checkBoardRendered();
        }, 1000);
    }

    function checkBoardRendered() {
        const boardEl = document.getElementById('board');
        const boardContainer = document.querySelector('.board-container');
        
        if (!boardEl && boardContainer && !boardContainer.querySelector('.board-error')) {
            const errorDiv = document.createElement('div');
            errorDiv.className = 'board-error';
            errorDiv.innerHTML = `
                <div style="text-align: center; padding: 60px 20px; color: var(--text-secondary);">
                    <div style="font-size: 48px; margin-bottom: 16px;">⚠️</div>
                    <h3 style="margin: 0 0 12px; color: var(--text-primary);">Board failed to load</h3>
                    <p style="margin: 0 0 24px;">There was a problem loading the game board.</p>
                    <button onclick="window.location.reload()" style="
                        background: var(--brand);
                        color: white;
                        border: none;
                        border-radius: 8px;
                        padding: 12px 24px;
                        font-size: 16px;
                        font-weight: 600;
                        cursor: pointer;
                    ">Reload Page</button>
                </div>
            `;
            boardContainer.innerHTML = '';
            boardContainer.appendChild(errorDiv);
        }
    }

    // Load state from localStorage or server
    function loadState() {
        const stored = GameUI.safeGetStorage(localStorage, STORE_KEY);
        if (stored) {
            try {
                state = JSON.parse(stored);
            } catch (e) {
                state = null;
            }
        }
        if (!state) {
            const serverState = window.gameData.state || {};
            const teams = window.gameData.board?.teams || [];
            state = {
                board: window.gameData.board,
                scores: (serverState.teams?.scores) || teams.map(() => 0),
                teamNames: teams,
                used: serverState.answered_squares || {},
                turn: (serverState.teams?.turn) || 0,
                finalDone: serverState.final_jeopardy_started || false,
                winners: {},
                streaks: teams.map(() => 0),
                dd: null,
            };
        }
        if (!state.winners || typeof state.winners !== 'object') state.winners = {};
        if (!Array.isArray(state.streaks) || state.streaks.length !== state.teamNames.length) {
            state.streaks = state.teamNames.map(() => 0);
        }
        if (!Array.isArray(state.scores) || state.scores.length !== state.teamNames.length) {
            state.scores = state.teamNames.map((_, i) => Math.max(0, Number(state.scores?.[i]) || 0));
        } else {
            state.scores = state.scores.map(s => Math.max(0, Number(s) || 0));
        }
        if (!state.used || typeof state.used !== 'object') state.used = {};
    }

    // Save state
    function save() {
        GameUI.safeSetStorage(localStorage, STORE_KEY, JSON.stringify(state));
        saveToServer();
    }

    async function saveToServer() {
        try {
            await fetch(`/games/${window.gameData.id}/play/state`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': GameUI.getCsrfToken(),
                },
                body: JSON.stringify({
                    answered_squares: state.used,
                    current_team: state.turn,
                }),
            });
        } catch (e) {
            console.error('Failed to save state:', e);
        }
    }

    // Get point values
    function pointValues(board) {
        const pts = new Set();
        (board.categories || []).forEach(cat => {
            (cat.clues || []).forEach(clue => {
                if (clue.points) pts.add(clue.points);
            });
        });
        return Array.from(pts).sort((a, b) => a - b);
    }

    // Helper: find current sole/top leader (returns -1 if max <= 0)
    function findLeader() {
        if (!state || !state.scores.length) return -1;
        const max = Math.max(...state.scores);
        if (max <= 0) return -1;
        return state.scores.indexOf(max);
    }

    // Build background particles (32 dots + 4-point sparkles)
    function initParticles() {
        const container = document.getElementById('stageParticles');
        if (!container || REDUCED_MOTION) return;
        container.innerHTML = '';
        const colors = [
            'rgba(79, 124, 255, 0.85)',
            'rgba(124, 92, 255, 0.85)',
            'rgba(255, 200, 61, 0.9)',
            'rgba(255, 255, 255, 0.75)',
        ];
        const frag = document.createDocumentFragment();
        const total = 32;
        for (let i = 0; i < total; i++) {
            const isSparkle = i % 4 === 0;
            const el = document.createElement('span');
            el.className = `particle ${isSparkle ? 'particle-sparkle' : 'particle-dot'}`;
            const size = isSparkle ? (8 + Math.random() * 8) : (2.5 + Math.random() * 4);
            const dur = 14 + Math.random() * 16;
            const delay = -Math.random() * dur;
            const drift = (Math.random() - 0.5) * 80;
            const alpha = isSparkle ? (0.35 + Math.random() * 0.35) : (0.25 + Math.random() * 0.35);
            el.style.left = `${Math.random() * 100}%`;
            el.style.setProperty('--p-size', `${size.toFixed(1)}px`);
            el.style.setProperty('--p-dur', `${dur.toFixed(1)}s`);
            el.style.setProperty('--p-delay', `${delay.toFixed(1)}s`);
            el.style.setProperty('--p-drift', `${drift.toFixed(0)}px`);
            el.style.setProperty('--p-alpha', alpha.toFixed(2));
            el.style.setProperty('--p-color', colors[i % colors.length]);
            frag.appendChild(el);
        }
        container.appendChild(frag);
    }

    // Reusable confetti node pool (capped at MAX_CONFETTI)
    function initConfettiPool() {
        const fx = document.getElementById('fxLayer');
        if (!fx) return;
        for (let i = 0; i < MAX_CONFETTI; i++) {
            const el = document.createElement('div');
            el.className = 'confetti-piece';
            fx.appendChild(el);
            confettiPool.push(el);
        }
    }

    function launchConfetti(originX, originY, colorList, count = 40) {
        if (REDUCED_MOTION || !confettiPool.length) return;
        const n = Math.min(count, MAX_CONFETTI);
        const colors = colorList && colorList.length ? colorList : ['#4f7cff', '#ffc83d', '#2ee6a6', '#ec4899', '#8b5cf6'];
        for (let i = 0; i < n; i++) {
            const el = confettiPool[confettiCursor % confettiPool.length];
            confettiCursor++;
            const angle = Math.random() * Math.PI * 2;
            const speed = 110 + Math.random() * 290;
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed - 170;
            const rot = (Math.random() - 0.5) * 720;
            const color = colors[i % colors.length];
            const w = 6 + Math.random() * 6;
            const h = 9 + Math.random() * 8;
            el.style.width = `${w}px`;
            el.style.height = `${h}px`;
            el.style.background = color;
            el.style.opacity = '1';
            el.style.transition = 'none';
            el.style.transform = `translate3d(${originX}px, ${originY}px, 0) rotate(0deg)`;

            // Trigger animation via Web Animations API
            try {
                el.animate([
                    { transform: `translate3d(${originX}px, ${originY}px, 0) rotate(0deg)`, opacity: 1 },
                    { transform: `translate3d(${originX + vx * 0.6}px, ${originY + vy * 0.55}px, 0) rotate(${rot * 0.5}deg)`, opacity: 1, offset: 0.45 },
                    { transform: `translate3d(${originX + vx}px, ${originY + vy + 360}px, 0) rotate(${rot}deg)`, opacity: 0 },
                ], {
                    duration: 1000 + Math.random() * 650,
                    easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
                    fill: 'forwards',
                });
            } catch (e) {
                el.style.opacity = '0';
            }
        }
    }

    function spawnRingBurst(x, y, color = '#2ee6a6') {
        const fx = document.getElementById('fxLayer');
        if (!fx || REDUCED_MOTION) return;
        const ring = document.createElement('div');
        ring.className = 'ring-burst';
        ring.style.left = `${x}px`;
        ring.style.top = `${y}px`;
        ring.style.borderColor = color;
        fx.appendChild(ring);
        setTimeout(() => ring.remove(), 700);
    }

    function spawnFlyingScore(text, startX, startY, endX, endY, isNegative = false) {
        const fx = document.getElementById('fxLayer');
        if (!fx) return;
        const el = document.createElement('div');
        el.className = `flying-score ${isNegative ? 'negative' : ''}`;
        el.textContent = text;
        el.style.left = `${startX}px`;
        el.style.top = `${startY}px`;
        fx.appendChild(el);
        try {
            const anim = el.animate([
                { transform: 'translate(-50%, -50%) scale(0.7)', opacity: 0 },
                { transform: 'translate(-50%, -50%) scale(1.25)', opacity: 1, offset: 0.2 },
                { transform: `translate(calc(-50% + ${endX - startX}px), calc(-50% + ${endY - startY}px)) scale(0.85)`, opacity: 0 },
            ], {
                duration: isNegative ? 850 : 760,
                easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
                fill: 'forwards',
            });
            anim.onfinish = () => el.remove();
        } catch (e) {
            setTimeout(() => el.remove(), 900);
        }
    }

    function spawnFlyingCrown(fromIdx, toIdx) {
        const fx = document.getElementById('fxLayer');
        const fromCard = document.querySelector(`.team-card[data-team="${fromIdx}"]`);
        const toCard = document.querySelector(`.team-card[data-team="${toIdx}"]`);
        if (!fx || !toCard || REDUCED_MOTION) return;
        const toRect = toCard.getBoundingClientRect();
        const fromRect = fromCard ? fromCard.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight * 0.3, width: 0, height: 0 };
        const startX = fromRect.left + fromRect.width / 2;
        const startY = fromRect.top;
        const endX = toRect.left + toRect.width - 28;
        const endY = toRect.top + 8;

        const crown = document.createElement('div');
        crown.className = 'flying-crown';
        crown.textContent = '👑';
        crown.style.left = '0';
        crown.style.top = '0';
        fx.appendChild(crown);
        try {
            const anim = crown.animate([
                { transform: `translate3d(${startX}px, ${startY}px, 0) scale(1.2) rotate(-14deg)`, opacity: 1 },
                { transform: `translate3d(${(startX + endX) / 2}px, ${Math.min(startY, endY) - 70}px, 0) scale(1.6) rotate(8deg)`, opacity: 1, offset: 0.5 },
                { transform: `translate3d(${endX}px, ${endY}px, 0) scale(1) rotate(0deg)`, opacity: 0.9 },
            ], {
                duration: 720,
                easing: 'cubic-bezier(0.34, 1.4, 0.64, 1)',
                fill: 'forwards',
            });
            anim.onfinish = () => crown.remove();
        } catch (e) {
            setTimeout(() => crown.remove(), 750);
        }
        launchConfetti(endX, endY, ['#ffc83d', '#ffe27a', teamColor(toIdx)], 22);
    }

    // Intro Sequence (2.5s, once per game per session, skippable)
    function maybePlayIntro() {
        const overlay = document.getElementById('introOverlay');
        const boardEl = document.getElementById('board');
        const alreadySeen = GameUI.safeGetStorage(sessionStorage, INTRO_KEY) === '1';

        if (!overlay || REDUCED_MOTION || alreadySeen) {
            introDone = true;
            if (boardEl) {
                boardEl.classList.add('board-animate');
                setTimeout(() => boardEl.classList.remove('board-animate'), 900);
            }
            return;
        }

        overlay.hidden = false;
        const numEl = document.getElementById('introNum');
        const ringEl = document.getElementById('introRing');

        const showCount = (n) => {
            if (introDone) return;
            if (numEl) {
                numEl.textContent = String(n);
                numEl.classList.remove('pop');
                void numEl.offsetWidth;
                numEl.classList.add('pop');
            }
            if (ringEl) {
                ringEl.classList.remove('pulse');
                void ringEl.offsetWidth;
                ringEl.classList.add('pulse');
            }
        };

        showCount(3);
        introTimers.push(setTimeout(() => showCount(2), 700));
        introTimers.push(setTimeout(() => showCount(1), 1400));
        introTimers.push(setTimeout(() => finishIntro(), 2200));

        const skipHandler = () => {
            GameUI.unlockAudio();
            finishIntro();
        };
        overlay.addEventListener('click', skipHandler, { once: true });
        document.addEventListener('keydown', skipHandler, { once: true });
    }

    function finishIntro() {
        if (introDone) return;
        introDone = true;
        introTimers.forEach(t => clearTimeout(t));
        introTimers = [];
        GameUI.safeSetStorage(sessionStorage, INTRO_KEY, '1');

        const overlay = document.getElementById('introOverlay');
        if (overlay && !overlay.hidden) {
            overlay.classList.add('exit');
            setTimeout(() => {
                overlay.hidden = true;
                overlay.classList.remove('exit');
            }, 560);
        }

        const boardEl = document.getElementById('board');
        if (boardEl) {
            boardEl.classList.remove('board-animate');
            void boardEl.offsetWidth;
            boardEl.classList.add('board-animate');
            setTimeout(() => boardEl.classList.remove('board-animate'), 1100);
        }
    }

    // Idle random tile twinkle every few seconds
    function startIdleTwinkle() {
        if (twinkleInterval) clearInterval(twinkleInterval);
        if (REDUCED_MOTION) return;
        twinkleInterval = setInterval(() => {
            if (document.hidden || currentClue) return;
            const tiles = Array.from(document.querySelectorAll('#board button.clue-tile'));
            if (!tiles.length) return;
            const target = tiles[Math.floor(Math.random() * tiles.length)];
            target.classList.remove('twinkle');
            void target.offsetWidth;
            target.classList.add('twinkle');
            setTimeout(() => target.classList.remove('twinkle'), 1450);
        }, 4200);
    }

    // Render board
    function renderBoard() {
        const board = state.board;
        const pts = pointValues(board);
        const boardEl = document.getElementById('board');
        const colCount = (board.categories || []).length || 1;

        boardEl.style.gridTemplateColumns = `repeat(${colCount}, minmax(0, 1fr))`;
        boardEl.style.gridTemplateRows = `auto repeat(${pts.length}, minmax(0, 1fr))`;

        let html = '';

        // Category headers
        (board.categories || []).forEach((cat, colIdx) => {
            const hueClass = `col-hue-${colIdx % 6}`;
            html += `<div class="category-header ${hueClass}" style="--col-idx:${colIdx}" role="columnheader">${GameUI.esc(cat.name || '')}</div>`;
        });

        // Clue tiles
        pts.forEach((p, rowIndex) => {
            (board.categories || []).forEach((cat, colIndex) => {
                const clue = (cat.clues || []).find(c => c.points === p);
                const key = `${colIndex}:${p}`;
                const hueClass = `col-hue-${colIndex % 6}`;
                const diagIdx = rowIndex + colIndex;
                const tileIndex = (rowIndex * colCount) + colIndex;

                if (!clue || !clue.question) {
                    html += `<div class="clue-tile empty ${hueClass}" style="--tile-index:${tileIndex};--diag-idx:${diagIdx}" aria-hidden="true"></div>`;
                } else if (state.used[key]) {
                    const winnerIdx = state.winners?.[key];
                    const dotStyle = Number.isInteger(winnerIdx) && winnerIdx >= 0
                        ? `--winner-color:${teamColor(winnerIdx)};`
                        : '--winner-color:rgba(154,166,209,0.4);';
                    html += `<div class="clue-tile answered ${hueClass}" style="--tile-index:${tileIndex};--diag-idx:${diagIdx};${dotStyle}" aria-label="${GameUI.esc(cat.name)} for ${p} points, answered"><span class="used-marker"><span class="used-team-dot"></span>✓</span></div>`;
                } else {
                    html += `<button type="button" class="clue-tile ${hueClass}" data-col="${colIndex}" data-row="${rowIndex}" data-points="${p}" style="--tile-index:${tileIndex};--diag-idx:${diagIdx}" aria-label="${GameUI.esc(cat.name)} for ${p} points">${GameUI.fmt(p)}</button>`;
                }
            });
        });

        boardEl.innerHTML = html;

        // Attach hover tilt, hover tick, and click pop + ripple + FLIP
        boardEl.querySelectorAll('button.clue-tile').forEach(btn => {
            if (!REDUCED_MOTION) {
                btn.addEventListener('pointermove', e => {
                    const rect = btn.getBoundingClientRect();
                    const x = (e.clientX - rect.left) / rect.width;
                    const y = (e.clientY - rect.top) / rect.height;
                    const ry = (x - 0.5) * 12; // max ±6deg
                    const rx = (0.5 - y) * 12; // max ±6deg
                    btn.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
                    btn.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
                });

                btn.addEventListener('pointerleave', () => {
                    btn.style.setProperty('--rx', '0deg');
                    btn.style.setProperty('--ry', '0deg');
                });
            }

            btn.addEventListener('pointerenter', () => {
                const now = performance.now();
                if (now - hoverTickCooldown > 70) {
                    hoverTickCooldown = now;
                    GameUI.playSound('hover');
                }
            });

            btn.addEventListener('click', e => {
                GameUI.unlockAudio();
                const rect = btn.getBoundingClientRect();
                lastFlipRect = rect;

                // Click ripple
                const ripple = document.createElement('span');
                ripple.className = 'tile-ripple';
                ripple.style.left = `${(e.clientX ? e.clientX - rect.left : rect.width / 2)}px`;
                ripple.style.top = `${(e.clientY ? e.clientY - rect.top : rect.height / 2)}px`;
                btn.appendChild(ripple);
                setTimeout(() => ripple.remove(), 520);

                // Pop then open
                btn.classList.add('popping');
                GameUI.playSound('select');
                const col = parseInt(btn.dataset.col, 10);
                const points = parseInt(btn.dataset.points, 10);
                setTimeout(() => {
                    btn.classList.remove('popping');
                    openClue(col, points);
                }, REDUCED_MOTION ? 0 : 120);
            });
        });

        updateProgress();
    }

    // Update sliding turn glow bar position
    function updateTurnSlider() {
        const scoreboardEl = document.getElementById('scoreboard');
        if (!scoreboardEl) return;
        let slider = scoreboardEl.querySelector('.turn-glow-slider');
        if (!slider) {
            slider = document.createElement('div');
            slider.className = 'turn-glow-slider';
            scoreboardEl.appendChild(slider);
        }
        const activeCard = scoreboardEl.querySelector('.team-card.active');
        if (!activeCard) {
            slider.style.opacity = '0';
            return;
        }
        const sbRect = scoreboardEl.getBoundingClientRect();
        const cRect = activeCard.getBoundingClientRect();
        slider.style.opacity = '1';
        slider.style.width = `${cRect.width}px`;
        slider.style.transform = `translate3d(${cRect.left - sbRect.left}px, 0, 0)`;
    }

    // Render scoreboard
    function renderScoreboard() {
        const scoreboardEl = document.getElementById('scoreboard');
        const maxScore = state.scores.length ? Math.max(...state.scores) : 0;

        const html = state.teamNames.map((name, i) => {
            const isLeader = state.scores[i] === maxScore && maxScore > 0;
            const isActive = i === state.turn;
            const streak = state.streaks?.[i] || 0;
            const onFire = streak >= 3;
            const initial = (name || 'T').trim().charAt(0).toUpperCase();
            const color = teamColor(i);
            const shownScore = displayedScores[i] ?? state.scores[i];

            return `
                <div class="team-card ${isActive ? 'active' : ''} ${isLeader ? 'leader' : ''}" data-team="${i}" style="--team-color:${color}" tabindex="0" role="button" aria-label="Set ${GameUI.esc(name)} as active team">
                    ${isActive ? '<span class="your-turn-badge">▼ YOUR TURN</span>' : ''}
                    ${onFire ? '<span class="streak-badge">🔥 ON FIRE</span>' : ''}
                    <div class="team-header">
                        <span class="team-avatar" aria-hidden="true">${GameUI.esc(initial)}</span>
                        <input type="text" class="team-name" value="${GameUI.esc(name)}" data-team="${i}" aria-label="Team ${i + 1} name">
                        ${isLeader ? '<span class="team-crown" title="Leader">👑</span>' : ''}
                    </div>
                    <div class="team-score ${shownScore < 0 ? 'negative' : ''}" data-team="${i}">
                        ${GameUI.fmt(shownScore)}
                    </div>
                    <div class="team-actions">
                        <button type="button" class="score-btn" data-action="dec" data-team="${i}" aria-label="Subtract points from ${GameUI.esc(name)}">−</button>
                        <button type="button" class="score-btn" data-action="inc" data-team="${i}" aria-label="Add points to ${GameUI.esc(name)}">+</button>
                    </div>
                </div>
            `;
        }).join('');

        scoreboardEl.innerHTML = html;

        // Attach handlers
        scoreboardEl.querySelectorAll('.team-name').forEach(input => {
            input.addEventListener('click', e => e.stopPropagation());
            input.addEventListener('change', e => {
                const team = parseInt(e.target.dataset.team, 10);
                state.teamNames[team] = e.target.value;
                save();
                renderScoreboard();
            });
        });

        scoreboardEl.querySelectorAll('.team-card').forEach(card => {
            card.addEventListener('click', e => {
                if (e.target.closest('.score-btn') || e.target.closest('.team-name')) return;
                GameUI.unlockAudio();
                state.turn = parseInt(card.dataset.team, 10);
                selectedTeam = state.turn;
                save();
                renderScoreboard();
            });
            card.addEventListener('keydown', e => {
                if (e.target.closest('.team-name') || e.target.closest('.score-btn')) return;
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    state.turn = parseInt(card.dataset.team, 10);
                    selectedTeam = state.turn;
                    save();
                    renderScoreboard();
                }
            });
        });

        scoreboardEl.querySelectorAll('.score-btn').forEach(btn => {
            btn.addEventListener('click', e => {
                e.stopPropagation();
                GameUI.unlockAudio();
                const team = parseInt(btn.dataset.team, 10);
                const pts = pointValues(state.board);
                const step = (pts.length ? Math.min(...pts) : 100) || 100;
                const delta = btn.dataset.action === 'inc' ? step : -step;
                applyScoreChange(team, delta, false, btn);
            });
        });

        requestAnimationFrame(updateTurnSlider);
    }

    // Smoothly count score up/down (500ms) + check lead change
    function animateScore(team) {
        const target = Number(state.scores[team]) || 0;
        const start = Number(displayedScores[team]) || 0;
        const scoreEl = document.querySelector(`.team-score[data-team="${team}"]`);

        if (scoreAnimFrames[team]) cancelAnimationFrame(scoreAnimFrames[team]);

        if (scoreEl) {
            scoreEl.classList.remove('animated');
            void scoreEl.offsetWidth;
            scoreEl.classList.add('animated');
            setTimeout(() => scoreEl.classList.remove('animated'), 360);
        }

        if (REDUCED_MOTION || start === target) {
            displayedScores[team] = target;
            if (scoreEl) {
                scoreEl.textContent = GameUI.fmt(target);
                scoreEl.classList.toggle('negative', target < 0);
            }
            return;
        }

        const startTime = performance.now();
        const duration = 500;
        const step = (now) => {
            const t = Math.min(1, (now - startTime) / duration);
            const eased = 1 - Math.pow(1 - t, 3);
            const val = Math.round(start + (target - start) * eased);
            displayedScores[team] = val;
            const el = document.querySelector(`.team-score[data-team="${team}"]`);
            if (el) {
                el.textContent = GameUI.fmt(val);
                el.classList.toggle('negative', val < 0);
            }
            if (t < 1) {
                scoreAnimFrames[team] = requestAnimationFrame(step);
            } else {
                displayedScores[team] = target;
                delete scoreAnimFrames[team];
            }
        };
        scoreAnimFrames[team] = requestAnimationFrame(step);
    }

    // Centralized score mutation with celebrations, streaks, and lead-change detection
    function applyScoreChange(team, delta, fromClue = false, sourceEl = null) {
        const prevLeader = lastLeader;
        const prevScore = Number(state.scores[team]) || 0;
        const nextScore = Math.max(0, prevScore + delta);
        const appliedDelta = nextScore - prevScore;
        state.scores[team] = nextScore;

        if (fromClue) {
            if (delta > 0) {
                state.streaks[team] = (state.streaks[team] || 0) + 1;
            } else if (delta < 0) {
                state.streaks[team] = 0;
            }
        }

        const newLeader = findLeader();
        lastLeader = newLeader;

        save();
        renderScoreboard();
        animateScore(team);

        const card = document.querySelector(`.team-card[data-team="${team}"]`);
        const cRect = card ? card.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight - 100, width: 0, height: 0 };
        const endX = cRect.left + cRect.width / 2;
        const endY = cRect.top + cRect.height / 2;

        if (delta > 0) {
            GameUI.playSound('correct');
            if (card) {
                card.classList.add('happy-bounce');
                setTimeout(() => card.classList.remove('happy-bounce'), 560);
            }
            let startX = endX;
            let startY = endY - 80;
            if (sourceEl) {
                const sRect = sourceEl.getBoundingClientRect();
                startX = sRect.left + sRect.width / 2;
                startY = sRect.top + sRect.height / 2;
            } else if (fromClue) {
                startX = window.innerWidth / 2;
                startY = window.innerHeight * 0.45;
            }
            spawnRingBurst(startX, startY, '#2ee6a6');
            spawnFlyingScore(`+${appliedDelta}`, startX, startY, endX, endY, false);
            launchConfetti(endX, cRect.top, [teamColor(team), '#ffc83d', '#2ee6a6', '#ffffff'], 40);
        } else if (delta < 0) {
            GameUI.playSound('wrong');
            if (card) {
                card.classList.add('wrong-shake');
                setTimeout(() => card.classList.remove('wrong-shake'), 480);
            }
            if (appliedDelta < 0) {
                spawnFlyingScore(`${appliedDelta}`, endX, endY, endX, endY + 75, true);
            }
        }

        if (newLeader !== -1 && newLeader !== prevLeader) {
            setTimeout(() => {
                spawnFlyingCrown(prevLeader, newLeader);
                GameUI.toast(`NEW LEADER: ${state.teamNames[newLeader]}!`, 'success');
            }, 220);
        }
    }

    // Open clue
    function openClue(col, points) {
        const cat = state.board.categories[col];
        const clue = cat.clues.find(c => c.points === points);
        if (!clue) return;
        const key = `${col}:${points}`;
        const isDD = Boolean(state.dd && state.dd[key]);

        selectedTeam = Math.min(Math.max(0, state.turn || 0), Math.max(0, state.teamNames.length - 1));

        currentClue = {
            col,
            points,
            wager: points,
            key,
            category: cat.name,
            question: clue.question,
            answer: clue.answer,
            revealed: false,
            isDailyDouble: isDD,
            wagerLocked: !isDD,
        };

        if (isDD) {
            const flash = document.getElementById('ddFlash');
            if (flash) {
                flash.classList.remove('active');
                void flash.offsetWidth;
                flash.classList.add('active');
            }
            GameUI.playSound('dailyDouble');
        }

        renderClueModal();

        const modal = document.getElementById('clueModal');
        const card = document.getElementById('clueCard');
        if (card && lastFlipRect && !REDUCED_MOTION) {
            const cx = window.innerWidth / 2;
            const cy = window.innerHeight / 2;
            const fromX = (lastFlipRect.left + lastFlipRect.width / 2) - cx;
            const fromY = (lastFlipRect.top + lastFlipRect.height / 2) - cy;
            const fromS = Math.max(0.18, Math.min(0.6, lastFlipRect.width / Math.min(1140, window.innerWidth * 0.92)));
            card.style.setProperty('--from-x', `${fromX.toFixed(1)}px`);
            card.style.setProperty('--from-y', `${fromY.toFixed(1)}px`);
            card.style.setProperty('--from-s', fromS.toFixed(2));
        }
        if (card) {
            card.classList.remove('flip-enter');
            void card.offsetWidth;
            card.classList.add('flip-enter');
        }
        modal.classList.add('active');
    }

    // Format clue text into word-by-word spans
    function formatWords(text) {
        const words = String(text || '').split(/\s+/).filter(Boolean);
        return words.map((w, i) => `<span class="clue-word" style="--w-idx:${i}">${GameUI.esc(w)}</span>`).join(' ');
    }

    // Build team judge buttons HTML
    function renderJudgeButtons() {
        return `
            <div class="team-judge-grid" role="group" aria-label="Score teams">
                ${state.teamNames.map((name, i) => `
                    <div class="judge-team-pill ${i === selectedTeam ? 'selected' : ''}" data-team="${i}" style="--team-color:${teamColor(i)}">
                        <span class="judge-key">${i + 1}</span>
                        <span class="judge-team-dot"></span>
                        <span class="judge-team-label" title="${GameUI.esc(name)}">${GameUI.esc(name)}</span>
                        <button type="button" class="judge-btn judge-correct" data-judge="correct" data-team="${i}" title="Correct (C)" aria-label="${GameUI.esc(name)} correct">✓</button>
                        <button type="button" class="judge-btn judge-wrong" data-judge="wrong" data-team="${i}" title="Wrong (W)" aria-label="${GameUI.esc(name)} wrong">✗</button>
                    </div>
                `).join('')}
            </div>
        `;
    }

    // Render clue modal
    function renderClueModal() {
        const modal = document.getElementById('clueModal');
        const header = modal.querySelector('.clue-header');
        const body = modal.querySelector('.clue-body');
        const footer = modal.querySelector('.clue-footer');

        const activeValue = currentClue.isDailyDouble && currentClue.wagerLocked ? currentClue.wager : currentClue.points;

        header.querySelector('.clue-category').textContent = currentClue.category;
        header.querySelector('.clue-value').textContent = currentClue.isDailyDouble && !currentClue.wagerLocked
            ? 'DAILY DOUBLE'
            : GameUI.fmt(activeValue);

        // Daily Double wager step before clue is shown
        if (currentClue.isDailyDouble && !currentClue.wagerLocked) {
            const pts = pointValues(state.board);
            const boardMax = pts.length ? Math.max(...pts) : 1000;
            const teamScore = Number(state.scores[state.turn]) || 0;
            const maxWager = Math.max(boardMax, teamScore);

            body.innerHTML = `
                <div class="dd-banner">
                    <div class="dd-title">DAILY DOUBLE!</div>
                    <p class="text-dim">${GameUI.esc(state.teamNames[state.turn] || 'Active team')}, enter your wager (up to ${GameUI.fmt(maxWager)})</p>
                    <div class="dd-wager-row">
                        <input type="number" class="dd-wager-input" id="ddWagerInput" min="0" max="${maxWager}" value="${currentClue.wager}" aria-label="Daily Double wager">
                        <button type="button" class="btn btn-accent btn-lg" id="btnLockWager">Lock Wager</button>
                    </div>
                </div>
            `;
            footer.innerHTML = `
                <div class="clue-footer-actions">
                    <button type="button" class="btn btn-secondary" id="btnClose">Cancel</button>
                </div>
            `;
            const wagerInput = body.querySelector('#ddWagerInput');
            const lockBtn = body.querySelector('#btnLockWager');
            const lockWager = () => {
                const v = Math.max(0, Math.min(maxWager, Math.round(Number(wagerInput.value) || 0)));
                currentClue.wager = v;
                currentClue.wagerLocked = true;
                GameUI.playSound('reveal');
                renderClueModal();
            };
            lockBtn.addEventListener('click', lockWager);
            wagerInput.addEventListener('keydown', e => {
                if (e.key === 'Enter') lockWager();
            });
            footer.querySelector('#btnClose').addEventListener('click', () => closeClue(true));
            setTimeout(() => wagerInput?.select(), 60);
            return;
        }

        // Clue + optional flip answer
        body.innerHTML = `
            <div class="clue-text">${REDUCED_MOTION ? GameUI.esc(currentClue.question) : formatWords(currentClue.question)}</div>
            ${currentClue.revealed ? `
                <div class="answer-flip-wrap">
                    <div class="answer-text">
                        <span class="answer-label">Correct Answer</span>
                        ${GameUI.esc(currentClue.answer || '—')}
                    </div>
                </div>
            ` : ''}
        `;

        const timerSeconds = Number(state.board.timer) || 0;
        const circumference = 2 * Math.PI * 36;

        footer.innerHTML = `
            ${timerSeconds > 0 && !currentClue.revealed ? `
                <div class="timer-container" id="clueTimer">
                    <div class="timer-ring-wrap">
                        <svg class="timer-ring-svg" viewBox="0 0 84 84" aria-hidden="true">
                            <circle class="timer-ring-bg" cx="42" cy="42" r="36"></circle>
                            <circle class="timer-ring-progress" cx="42" cy="42" r="36" stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="0"></circle>
                        </svg>
                        <div class="timer-number">${timerSeconds}</div>
                    </div>
                    <div class="timer-status-text">Seconds Left</div>
                </div>
            ` : ''}
            ${renderJudgeButtons()}
            <div class="clue-footer-actions">
                ${!currentClue.revealed ? `
                    <button type="button" class="btn btn-primary btn-reveal" id="btnReveal">Reveal Answer (Space)</button>
                ` : ''}
                <button type="button" class="btn btn-secondary" id="btnNobody">Nobody Got It</button>
                <button type="button" class="btn btn-ghost" id="btnClose">Close (Esc)</button>
            </div>
        `;

        // Start timer if applicable
        if (timerSeconds > 0 && !currentClue.revealed) {
            startTimer(timerSeconds);
        } else {
            document.getElementById('edgeVignette')?.classList.remove('urgent');
        }

        // Attach modal action handlers
        const btnReveal = footer.querySelector('#btnReveal');
        if (btnReveal) {
            btnReveal.addEventListener('click', () => {
                btnReveal.classList.add('charging');
                setTimeout(revealAnswer, REDUCED_MOTION ? 0 : 120);
            });
        }

        footer.querySelector('#btnNobody')?.addEventListener('click', () => {
            closeClue(false);
        });

        footer.querySelector('#btnClose')?.addEventListener('click', () => {
            closeClue(false);
        });

        footer.querySelectorAll('.judge-team-pill').forEach(pill => {
            pill.addEventListener('click', e => {
                if (e.target.closest('.judge-btn')) return;
                selectedTeam = parseInt(pill.dataset.team, 10);
                footer.querySelectorAll('.judge-team-pill').forEach(p => {
                    p.classList.toggle('selected', parseInt(p.dataset.team, 10) === selectedTeam);
                });
            });
        });

        footer.querySelectorAll('.judge-btn').forEach(btn => {
            btn.addEventListener('click', e => {
                e.stopPropagation();
                GameUI.unlockAudio();
                const team = parseInt(btn.dataset.team, 10);
                const action = btn.dataset.judge;
                judgeTeam(team, action, btn);
            });
        });
    }

    // Score a team from the clue modal
    function judgeTeam(team, action, sourceEl = null) {
        if (!currentClue) return;
        const amt = currentClue.isDailyDouble ? currentClue.wager : currentClue.points;
        selectedTeam = team;

        if (action === 'correct') {
            state.turn = team;
            state.winners[currentClue.key] = team;
            applyScoreChange(team, amt, true, sourceEl);
            stopTimer();
            document.getElementById('edgeVignette')?.classList.remove('urgent');
            if (!currentClue.revealed) {
                currentClue.revealed = true;
                renderClueModal();
            }
            setTimeout(() => {
                if (currentClue) closeClue(false);
            }, 950);
        } else {
            applyScoreChange(team, -amt, true, sourceEl);
        }
    }

    // Reveal answer
    function revealAnswer() {
        if (!currentClue) return;
        stopTimer();
        document.getElementById('edgeVignette')?.classList.remove('urgent');
        currentClue.revealed = true;
        GameUI.playSound('reveal');
        renderClueModal();
        // Small celebration burst on reveal
        const card = document.getElementById('clueCard');
        if (card) {
            const rect = card.getBoundingClientRect();
            launchConfetti(rect.left + rect.width / 2, rect.top + rect.height * 0.55, ['#2ee6a6', '#ffc83d', '#ffffff'], 16);
        }
    }

    // Close clue
    function closeClue(skipMarkUsed = false) {
        if (!currentClue) return;
        stopTimer();
        document.getElementById('edgeVignette')?.classList.remove('urgent');
        if (!skipMarkUsed) {
            state.used[currentClue.key] = true;
        }
        save();
        renderBoard();
        renderScoreboard();
        document.getElementById('clueModal').classList.remove('active');
        currentClue = null;

        // Check if board is now complete
        const counts = getClueCounts();
        if (!celebrationShown && counts.total > 0 && counts.used >= counts.total) {
            celebrationShown = true;
            setTimeout(() => showCelebration(), 480);
        }
    }

    // Timer functions (circular SVG ring + heartbeat + red edge vignette + tick SFX)
    function startTimer(seconds) {
        stopTimer();
        const container = document.getElementById('clueTimer');
        if (!container) return;

        const numberEl = container.querySelector('.timer-number');
        const statusEl = container.querySelector('.timer-status-text');
        const progressCircle = container.querySelector('.timer-ring-progress');
        const vignette = document.getElementById('edgeVignette');
        const circumference = 2 * Math.PI * 36;
        let remaining = seconds;

        const update = (isInitial = false) => {
            const ratio = Math.max(0, remaining / seconds);
            if (numberEl) numberEl.textContent = remaining > 0 ? String(remaining) : '0';
            if (progressCircle) {
                progressCircle.style.strokeDashoffset = (circumference * (1 - ratio)).toFixed(2);
            }

            if (remaining <= 5 && remaining > 0) {
                container.classList.remove('amber');
                container.classList.add('warning');
                vignette?.classList.add('urgent');
                if (statusEl) statusEl.textContent = 'Hurry!';
                if (!isInitial) GameUI.playSound('tickUrgent');
            } else if (ratio <= 0.5 && remaining > 5) {
                container.classList.add('amber');
                container.classList.remove('warning');
                vignette?.classList.remove('urgent');
                if (!isInitial) GameUI.playSound('tick');
            } else if (remaining > 5) {
                container.classList.remove('amber', 'warning');
                vignette?.classList.remove('urgent');
                if (!isInitial) GameUI.playSound('tick');
            }

            if (remaining <= 0) {
                stopTimer();
                if (numberEl) numberEl.textContent = '0';
                if (statusEl) statusEl.textContent = "Time's up!";
                vignette?.classList.remove('urgent');
                if (!muted) GameUI.beep();
            } else {
                remaining--;
            }
        };

        update(true);
        timer = setInterval(() => update(false), 1000);
    }

    function stopTimer() {
        if (timer) {
            clearInterval(timer);
            timer = null;
        }
        document.getElementById('edgeVignette')?.classList.remove('urgent');
    }

    // End-of-game celebration screen
    function showCelebration() {
        const overlay = document.getElementById('celebrationOverlay');
        if (!overlay) return;

        const ranked = state.teamNames
            .map((name, i) => ({ name, score: Number(state.scores[i]) || 0, color: teamColor(i), index: i }))
            .sort((a, b) => b.score - a.score);

        const winner = ranked[0] || { name: 'Team', score: 0 };
        document.getElementById('winnerName').textContent = winner.name;
        document.getElementById('winnerScore').textContent = GameUI.fmt(winner.score);

        const finalBtn = document.getElementById('btnCelebrateFinal');
        if (finalBtn) finalBtn.style.display = state.finalDone ? 'none' : '';

        // Podium order: 2nd, 1st, 3rd
        const podiumOrder = [ranked[1], ranked[0], ranked[2]].filter(Boolean);
        const podiumEl = document.getElementById('celebrationPodium');
        podiumEl.innerHTML = podiumOrder.map(team => {
            const rank = ranked.indexOf(team) + 1;
            return `
                <div class="podium-step podium-rank-${rank}">
                    <div class="podium-name" title="${GameUI.esc(team.name)}">${GameUI.esc(team.name)}</div>
                    <div class="podium-pts">${GameUI.fmt(team.score)}</div>
                    <div class="podium-bar">${rank}</div>
                </div>
            `;
        }).join('');

        overlay.hidden = false;
        GameUI.playSound('fanfare');

        // Continuous celebration confetti
        launchConfetti(window.innerWidth * 0.5, window.innerHeight * 0.3, ['#ffc83d', '#4f7cff', '#2ee6a6', '#ec4899', '#ffffff'], 55);
        if (celebrationConfettiTimer) clearInterval(celebrationConfettiTimer);
        celebrationConfettiTimer = setInterval(() => {
            if (overlay.hidden || document.hidden) return;
            launchConfetti(
                window.innerWidth * (0.2 + Math.random() * 0.6),
                window.innerHeight * 0.28,
                ['#ffc83d', '#4f7cff', '#2ee6a6', '#ec4899', '#8b5cf6'],
                24
            );
        }, 1600);
    }

    function hideCelebration() {
        const overlay = document.getElementById('celebrationOverlay');
        if (overlay) overlay.hidden = true;
        if (celebrationConfettiTimer) {
            clearInterval(celebrationConfettiTimer);
            celebrationConfettiTimer = null;
        }
    }

    function resetGame() {
        state.scores = state.scores.map(() => 0);
        state.used = {};
        state.winners = {};
        state.streaks = state.teamNames.map(() => 0);
        state.turn = 0;
        state.dd = null;
        ensureDailyDoubles();
        displayedScores = state.scores.map(() => 0);
        lastLeader = -1;
        celebrationShown = false;
        hideCelebration();
        save();
        renderBoard();
        renderScoreboard();
        GameUI.toast('Game reset', 'success');
    }

    // Arrow key navigation across active board tiles
    function moveTileFocus(key) {
        const buttons = Array.from(document.querySelectorAll('#board button.clue-tile'));
        if (!buttons.length) return;
        const active = document.activeElement;
        if (!active || !buttons.includes(active)) {
            buttons[0].focus();
            return;
        }
        const curCol = parseInt(active.dataset.col, 10);
        const curRow = parseInt(active.dataset.row, 10);
        let best = null;
        let bestScore = Infinity;

        buttons.forEach(btn => {
            if (btn === active) return;
            const c = parseInt(btn.dataset.col, 10);
            const r = parseInt(btn.dataset.row, 10);
            const dc = c - curCol;
            const dr = r - curRow;
            let valid = false;
            if (key === 'ArrowRight' && dc > 0) valid = true;
            if (key === 'ArrowLeft' && dc < 0) valid = true;
            if (key === 'ArrowDown' && dr > 0) valid = true;
            if (key === 'ArrowUp' && dr < 0) valid = true;
            if (!valid) return;
            const score = (key === 'ArrowLeft' || key === 'ArrowRight')
                ? Math.abs(dc) * 10 + Math.abs(dr) * 100
                : Math.abs(dr) * 10 + Math.abs(dc) * 100;
            if (score < bestScore) {
                bestScore = score;
                best = btn;
            }
        });
        if (best) best.focus();
    }

    // Event listeners
    function attachEventListeners() {
        // Unlock Web Audio on first user interaction
        const unlockOnce = () => GameUI.unlockAudio();
        document.addEventListener('pointerdown', unlockOnce, { once: true });
        document.addEventListener('keydown', unlockOnce, { once: true });

        // Pause background particles when tab is hidden
        document.addEventListener('visibilitychange', () => {
            const bg = document.querySelector('.stage-bg');
            if (bg) bg.classList.toggle('particles-paused', document.hidden);
        });

        // Keep turn glow slider aligned on resize
        window.addEventListener('resize', () => requestAnimationFrame(updateTurnSlider));

        // Final Jeopardy
        document.getElementById('btnFinal')?.addEventListener('click', () => {
            GameUI.confirm(
                'Start Final Jeopardy?',
                'The board will be cleared and teams will make their wagers.',
                () => {
                    window.location.href = `/games/${window.gameData.id}/final`;
                }
            );
        });

        // Celebration overlay buttons
        document.getElementById('btnPlayAgain')?.addEventListener('click', resetGame);
        document.getElementById('btnCelebrateFinal')?.addEventListener('click', () => {
            window.location.href = `/games/${window.gameData.id}/final`;
        });

        // Mute
        document.getElementById('btnMute')?.addEventListener('click', () => {
            muted = !muted;
            updateMuteUI();
            GameUI.toast(muted ? 'Sound muted' : 'Sound enabled');
        });

        // Fullscreen
        document.getElementById('btnFullscreen')?.addEventListener('click', () => {
            GameUI.toggleFullscreen();
        });

        // Fullscreen idle header auto-hide
        const wakeHeader = () => {
            const header = document.getElementById('playHeader');
            if (!header) return;
            header.classList.remove('controls-idle');
            if (fullscreenIdleTimer) clearTimeout(fullscreenIdleTimer);
            if (document.fullscreenElement) {
                fullscreenIdleTimer = setTimeout(() => {
                    header.classList.add('controls-idle');
                }, 2200);
            }
        };
        document.addEventListener('mousemove', wakeHeader);
        document.addEventListener('fullscreenchange', wakeHeader);

        // Help popover toggle
        const btnHelp = document.getElementById('btnHelp');
        const popover = document.getElementById('shortcutsPopover');
        const toggleHelp = (forceState) => {
            if (!btnHelp || !popover) return;
            const willOpen = typeof forceState === 'boolean' ? forceState : popover.hidden;
            popover.hidden = !willOpen;
            btnHelp.setAttribute('aria-expanded', String(willOpen));
        };
        btnHelp?.addEventListener('click', e => {
            e.stopPropagation();
            toggleHelp();
        });
        document.addEventListener('click', e => {
            if (popover && !popover.hidden && !e.target.closest('.help-popover-wrap')) {
                toggleHelp(false);
            }
        });

        // Menu Dropdown
        const btnMenu = document.getElementById('btnMenu');
        const menuDropdown = document.getElementById('menuDropdown');
        
        if (btnMenu && menuDropdown) {
            // Toggle menu
            btnMenu.addEventListener('click', (e) => {
                e.stopPropagation();
                const isHidden = menuDropdown.hidden;
                menuDropdown.hidden = !isHidden;
                btnMenu.setAttribute('aria-expanded', !isHidden);
            });

            // Close menu on outside click
            document.addEventListener('click', (e) => {
                if (!menuDropdown.hidden && !e.target.closest('.menu-dropdown-wrap')) {
                    menuDropdown.hidden = true;
                    btnMenu.setAttribute('aria-expanded', 'false');
                }
            });

            // Theme radio buttons
            const themeRadios = menuDropdown.querySelectorAll('input[name="theme"]');
            themeRadios.forEach(radio => {
                radio.addEventListener('change', (e) => {
                    if (e.target.checked && window.FestiveTheme) {
                        window.FestiveTheme.setTheme(e.target.value);
                        
                        // Update game theme in database
                        fetch(`/games/${window.gameData?.id}/theme`, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content || ''
                            },
                            body: JSON.stringify({ theme: e.target.value })
                        }).catch(err => console.warn('Failed to save theme:', err));
                    }
                });
            });

            // Effects toggle
            const effectsToggle = document.getElementById('menuEffectsToggle');
            if (effectsToggle && window.FestiveTheme) {
                effectsToggle.checked = window.FestiveTheme.getEffectsEnabled();
                effectsToggle.addEventListener('change', (e) => {
                    window.FestiveTheme.toggleEffects(e.target.checked);
                });
            }

            // Reset button
            document.getElementById('menuReset')?.addEventListener('click', () => {
                menuDropdown.hidden = true;
                btnMenu.setAttribute('aria-expanded', 'false');
                
                GameUI.confirm(
                    'Reset Game?',
                    'This will clear all scores and answered clues. The questions will remain.',
                    resetGame,
                    { danger: true, confirmText: 'Reset' }
                );
            });
        }

        // Modal backdrop click
        document.getElementById('clueModal').querySelector('.modal-backdrop')?.addEventListener('click', () => closeClue(false));

        // Keyboard shortcuts
        document.addEventListener('keydown', e => {
            const tag = document.activeElement?.tagName;
            const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

            if (e.key === '?' && !typing) {
                e.preventDefault();
                toggleHelp();
                return;
            }

            if (e.key === 'Escape') {
                if (popover && !popover.hidden) {
                    toggleHelp(false);
                    return;
                }
                if (currentClue) {
                    closeClue(false);
                }
                return;
            }

            if (typing) return;

            if (currentClue) {
                // Team select 1-6
                if (/^[1-6]$/.test(e.key)) {
                    const idx = parseInt(e.key, 10) - 1;
                    if (idx < state.teamNames.length) {
                        selectedTeam = idx;
                        document.querySelectorAll('.judge-team-pill').forEach(p => {
                            p.classList.toggle('selected', parseInt(p.dataset.team, 10) === selectedTeam);
                        });
                    }
                    return;
                }
                if (e.key === ' ' && !currentClue.revealed && currentClue.wagerLocked) {
                    e.preventDefault();
                    revealAnswer();
                    return;
                }
                if ((e.key === 'c' || e.key === 'C') && currentClue.wagerLocked) {
                    e.preventDefault();
                    judgeTeam(selectedTeam, 'correct');
                    return;
                }
                if ((e.key === 'w' || e.key === 'W') && currentClue.wagerLocked) {
                    e.preventDefault();
                    judgeTeam(selectedTeam, 'wrong');
                    return;
                }
                return;
            }

            // Board navigation
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
                e.preventDefault();
                moveTileFocus(e.key);
            }
        });
    }

    // Start
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // ============================================
    // SIDE PANELS MANAGEMENT
    // ============================================

    function initSidePanels() {
        const leftPanel = document.getElementById('leftPanel');
        const rightPanel = document.getElementById('rightPanel');
        const leftToggle = document.getElementById('leftPanelToggle');
        const rightToggle = document.getElementById('rightPanelToggle');
        
        if (!leftPanel || !rightPanel) return;

        // Load saved state from localStorage
        try {
            if (localStorage.getItem('leftPanelCollapsed') === 'true') {
                leftPanel.classList.add('collapsed');
            }
            if (localStorage.getItem('rightPanelCollapsed') === 'true') {
                rightPanel.classList.add('collapsed');
            }
        } catch (e) {
            console.warn('Panel state not loaded');
        }

        // Toggle handlers
        leftToggle?.addEventListener('click', () => {
            const collapsed = leftPanel.classList.toggle('collapsed');
            try {
                localStorage.setItem('leftPanelCollapsed', collapsed);
            } catch (e) {}
        });

        rightToggle?.addEventListener('click', () => {
            const collapsed = rightPanel.classList.toggle('collapsed');
            try {
                localStorage.setItem('rightPanelCollapsed', collapsed);
            } catch (e) {}
        });

        // Hide in fullscreen
        document.addEventListener('fullscreenchange', updatePanelsVisibility);
        document.addEventListener('webkitfullscreenchange', updatePanelsVisibility);
        document.addEventListener('mozfullscreenchange', updatePanelsVisibility);

        function updatePanelsVisibility() {
            const container = document.getElementById('sidePanelsContainer');
            if (!container) return;
            
            const isFullscreen = !!(document.fullscreenElement || 
                document.webkitFullscreenElement || 
                document.mozFullScreenElement);
            
            container.style.display = isFullscreen ? 'none' : '';
        }
    }

    // Update Progress Ring
    function updateProgressRing(played, total) {
        const circle = document.getElementById('progressCircle');
        const text = document.getElementById('progressRingText');
        if (!circle || !text) return;

        const progress = total > 0 ? (played / total) : 0;
        const circumference = 2 * Math.PI * 45; // radius = 45
        const offset = circumference * (1 - progress);

        circle.style.strokeDashoffset = offset;
        text.textContent = `${played}/${total}`;
    }

    // Update Current Team Display
    function updateCurrentTeamDisplay(teamName, teamIndex, teamColor) {
        const display = document.getElementById('currentTeamDisplay');
        if (!display) return;

        const avatar = display.querySelector('.team-avatar');
        const name = display.querySelector('.team-name');

        if (avatar && name) {
            avatar.textContent = teamName ? teamName.charAt(0).toUpperCase() : '?';
            avatar.style.background = teamColor || 'var(--brand)';
            name.textContent = teamName || 'Not started';
        }
    }

    // Add Activity Item
    function addActivityItem(icon, text, time = 'Just now') {
        const feed = document.getElementById('activityFeed');
        if (!feed) return;

        // Remove empty state
        const empty = feed.querySelector('.activity-empty');
        if (empty) empty.remove();

        const item = document.createElement('div');
        item.className = 'activity-item';
        item.innerHTML = `
            <div class="activity-icon">${icon}</div>
            <div class="activity-content">
                <div class="activity-text">${text}</div>
                <div class="activity-time">${time}</div>
            </div>
        `;

        feed.prepend(item);

        // Keep only last 6 items
        const items = feed.querySelectorAll('.activity-item');
        if (items.length > 6) {
            items[items.length - 1].remove();
        }
    }

    // Update Mini Leaderboard with rank reordering
    function updateMiniLeaderboard(teams, scores) {
        const container = document.getElementById('miniLeaderboard');
        if (!container) return;

        // Rank teams by score
        const ranked = teams.map((team, i) => ({
            team,
            score: scores[i] || 0,
            index: i
        }))
        .filter(r => r.team) // Filter out empty team names
        .sort((a, b) => b.score - a.score)
        .slice(0, 3);

        // Check if all scores are 0
        if (ranked.length === 0 || ranked.every(r => r.score === 0)) {
            container.innerHTML = '<div class="leaderboard-empty">No scores yet</div>';
            return;
        }

        const medals = ['🥇', '🥈', '🥉'];

        container.innerHTML = ranked.map((r, i) => `
            <div class="leaderboard-item" data-team="${r.index}" style="order: ${i}">
                <div class="medal medal-${i + 1}">${medals[i]}</div>
                <div class="leaderboard-name">${GameUI.esc(r.team)}</div>
                <div class="leaderboard-score">${r.score}</div>
            </div>
        `).join('');
    }

    // Custom Event System for Activity Feed
    function dispatchGameEvent(type, data) {
        try {
            window.dispatchEvent(new CustomEvent('gameevent', {
                detail: { type, data }
            }));
        } catch (e) {
            console.warn('Game event dispatch failed:', e);
        }
    }

    // Listen for game events
    window.addEventListener('gameevent', (e) => {
        const { type, data } = e.detail;

        try {
            switch (type) {
                case 'score':
                    if (data.team && typeof data.points !== 'undefined') {
                        const sign = data.points > 0 ? '+' : '';
                        const category = data.category ? ` on ${data.category}` : '';
                        addActivityItem('✓', `${data.team} ${sign}${data.points}${category}`);
                        
                        if (data.teams && data.scores) {
                            updateMiniLeaderboard(data.teams, data.scores);
                        }
                    }
                    break;

                case 'tile':
                    if (typeof data.number !== 'undefined') {
                        addActivityItem('?', `Tile ${data.number} opened`);
                    }
                    if (typeof data.played !== 'undefined' && typeof data.total !== 'undefined') {
                        updateProgressRing(data.played, data.total);
                    }
                    break;

                case 'clue':
                    if (data.category && data.points) {
                        addActivityItem('❓', `${data.category} for ${data.points}`);
                    }
                    if (typeof data.played !== 'undefined' && typeof data.total !== 'undefined') {
                        updateProgressRing(data.played, data.total);
                    }
                    break;

                case 'reset':
                    addActivityItem('↻', 'Game reset');
                    updateProgressRing(0, data.total || 0);
                    if (data.teams && data.scores) {
                        updateMiniLeaderboard(data.teams, data.scores);
                    }
                    break;

                case 'teamchange':
                    if (data.team && typeof data.index !== 'undefined') {
                        updateCurrentTeamDisplay(data.team, data.index, data.color);
                    }
                    break;
            }
        } catch (err) {
            console.warn('Game event handler error:', err);
        }
    });

    // ============================================
    // IDLE ATTRACT ANIMATION
    // ============================================

    let idleTimeout;
    let isIdle = false;

    function resetIdleTimer() {
        clearTimeout(idleTimeout);
        isIdle = false;
        
        idleTimeout = setTimeout(() => {
            isIdle = true;
            triggerIdleAnimation();
        }, 8000);
    }

    function triggerIdleAnimation() {
        if (!isIdle) return;

        const boardEl = document.getElementById('board') || document.getElementById('mysteryBoard');
        if (!boardEl) return;

        // Check if game is in progress (not on a modal)
        if (document.querySelector('.modal:not([hidden])')) {
            resetIdleTimer();
            return;
        }

        // Get all unplayed tiles
        const tiles = Array.from(boardEl.querySelectorAll('.board-tile:not(.revealed), .mystery-tile:not(.used)'));
        
        if (tiles.length === 0) {
            resetIdleTimer();
            return;
        }

        // Diagonal sweep effect
        tiles.forEach((tile, i) => {
            setTimeout(() => {
                tile.classList.add('board-tile-sweep', 'mystery-tile-sweep');
                setTimeout(() => {
                    tile.classList.remove('board-tile-sweep', 'mystery-tile-sweep');
                }, 300);
            }, i * 25);
        });

        // Random tile wiggle with sparkle
        setTimeout(() => {
            const randomTile = tiles[Math.floor(Math.random() * tiles.length)];
            randomTile.classList.add('board-tile-wiggle', 'mystery-tile-wiggle');
            
            // Add sparkle effect
            addTileSparkle(randomTile);
            
            setTimeout(() => {
                randomTile.classList.remove('board-tile-wiggle', 'mystery-tile-wiggle');
            }, 500);
        }, tiles.length * 25 + 100);

        // Reset timer for next idle period
        resetIdleTimer();
    }

    function addTileSparkle(tile) {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const sparkleContainer = document.createElement('div');
        sparkleContainer.className = 'tile-sparkle';

        // Create 6 sparkle particles
        const angles = [0, 60, 120, 180, 240, 300];
        const distance = 40;

        angles.forEach(angle => {
            const particle = document.createElement('div');
            particle.className = 'tile-sparkle-particle';
            
            const rad = (angle * Math.PI) / 180;
            const tx = Math.cos(rad) * distance;
            const ty = Math.sin(rad) * distance;
            
            particle.style.setProperty('--tx', `${tx}px`);
            particle.style.setProperty('--ty', `${ty}px`);
            particle.style.animationDelay = `${Math.random() * 100}ms`;
            
            sparkleContainer.appendChild(particle);
        });

        tile.style.position = 'relative';
        tile.appendChild(sparkleContainer);

        setTimeout(() => {
            sparkleContainer.remove();
        }, 1000);
    }

    // Set up idle detection
    function initIdleDetection() {
        // Reset on any user interaction
        ['click', 'keydown', 'mousemove', 'touchstart'].forEach(event => {
            document.addEventListener(event, resetIdleTimer, { passive: true });
        });

        // Start the timer
        resetIdleTimer();
    }

    // ============================================
    // STAGE DECORATIONS (Margins)
    // ============================================

    function initStageDecorations() {
        if (document.documentElement.dataset.festiveEffects === 'false') return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        if (window.innerWidth < 1500) return;

        try {
            const fxLayer = document.getElementById('fxLayer');
            if (!fxLayer) return;

            // Add curtains
            const leftCurtain = document.createElement('div');
            leftCurtain.className = 'stage-curtains stage-curtains-left';
            
            // Add curtain lights
            const leftLights = document.createElement('div');
            leftLights.className = 'curtain-lights';
            const colors = ['#ff4d8d', '#ff9f1c', '#ffc83d', '#1ed6c0', '#8b5cf6', '#4f9dff'];
            for (let i = 0; i < 8; i++) {
                const bulb = document.createElement('div');
                bulb.className = 'curtain-bulb';
                bulb.style.background = colors[i % colors.length];
                bulb.style.boxShadow = `0 0 10px ${colors[i % colors.length]}`;
                bulb.style.animationDelay = `${i * 0.2}s`;
                leftLights.appendChild(bulb);
            }
            leftCurtain.appendChild(leftLights);

            const rightCurtain = document.createElement('div');
            rightCurtain.className = 'stage-curtains stage-curtains-right';
            
            const rightLights = leftLights.cloneNode(true);
            rightLights.className = 'curtain-lights';
            rightCurtain.appendChild(rightLights);

            fxLayer.appendChild(leftCurtain);
            fxLayer.appendChild(rightCurtain);

            // Add spotlight beams
            const leftBeam = document.createElement('div');
            leftBeam.className = 'spotlight-beam spotlight-beam-left';
            
            const rightBeam = document.createElement('div');
            rightBeam.className = 'spotlight-beam spotlight-beam-right';

            fxLayer.appendChild(leftBeam);
            fxLayer.appendChild(rightBeam);

            // Add stage floor glow (under scoreboard)
            const scoreboard = document.getElementById('scoreboard');
            if (scoreboard) {
                const floorGlow = document.createElement('div');
                floorGlow.className = 'stage-floor-glow';
                scoreboard.style.position = 'relative';
                scoreboard.appendChild(floorGlow);

                // Add sparkles
                const sparkles = document.createElement('div');
                sparkles.className = 'stage-sparkles';
                for (let i = 0; i < 12; i++) {
                    const sparkle = document.createElement('div');
                    sparkle.className = 'stage-sparkle';
                    sparkle.style.animationDelay = `${i * 0.15}s`;
                    sparkles.appendChild(sparkle);
                }
                floorGlow.appendChild(sparkles);
            }
        } catch (e) {
            console.warn('Stage decorations init error:', e);
        }
    }

    // Initialize everything when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initEnhancements);
    } else {
        initEnhancements();
    }

    function initEnhancements() {
        // Wrap each module in its own try-catch
        try {
            initSidePanels();
        } catch (e) {
            console.error('Side panels init failed:', e);
        }

        try {
            initIdleDetection();
        } catch (e) {
            console.error('Idle detection init failed:', e);
        }

        // Delay decorations to not block initial render
        setTimeout(() => {
            try {
                initStageDecorations();
            } catch (e) {
                console.error('Stage decorations init failed:', e);
            }
        }, 500);

        // Safety net: check if board rendered after 1 second
        setTimeout(() => {
            checkBoardRendered();
        }, 1000);
    }

    function checkBoardRendered() {
        const boardEl = document.getElementById('board') || document.getElementById('mysteryBoard');
        const boardContainer = document.querySelector('.board-container');
        
        if (!boardEl && boardContainer && !boardContainer.querySelector('.board-error')) {
            const errorDiv = document.createElement('div');
            errorDiv.className = 'board-error';
            errorDiv.innerHTML = `
                <div style="text-align: center; padding: 60px 20px; color: var(--text-secondary);">
                    <div style="font-size: 48px; margin-bottom: 16px;">⚠️</div>
                    <h3 style="margin: 0 0 12px; color: var(--text-primary);">Board failed to load</h3>
                    <p style="margin: 0 0 24px;">There was a problem loading the game board.</p>
                    <button onclick="window.location.reload()" style="
                        background: var(--brand);
                        color: white;
                        border: none;
                        border-radius: 8px;
                        padding: 12px 24px;
                        font-size: 16px;
                        font-weight: 600;
                        cursor: pointer;
                    ">Reload Page</button>
                </div>
            `;
            boardContainer.innerHTML = '';
            boardContainer.appendChild(errorDiv);
        }
    }

    // Export functions for integration
    window.GameEnhancements = {
        dispatchGameEvent,
        updateProgressRing,
        updateCurrentTeamDisplay,
        addActivityItem,
        updateMiniLeaderboard,
        resetIdleTimer
    };

})();
