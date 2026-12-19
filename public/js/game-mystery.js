// SBEAT Jeopardy - Mystery Tile Mode (30 Numbered Tiles)
(() => {
    'use strict';

    const data = window.mysteryData || {};
    const TEAM_COLORS = ['#4f7cff', '#2ee6a6', '#ffc83d', '#ec4899', '#8b5cf6', '#38bdf8'];
    const MAX_CONFETTI = 80;
    const REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let tiles = Array.isArray(data.tiles) ? data.tiles : [];
    let teamNames = Array.isArray(data.teams) && data.teams.length ? data.teams : ['Team 1', 'Team 2'];
    let scores = teamNames.map((_, i) => Math.max(0, Number(data.scores?.[i]) || 0));
    let displayedScores = [...scores];
    let turn = Math.min(Math.max(0, Number(data.turn) || 0), Math.max(0, teamNames.length - 1));
    let selectedTeam = turn;
    let winners = (data.winners && typeof data.winners === 'object') ? { ...data.winners } : {};
    let streaks = teamNames.map(() => 0);
    let lastLeader = findLeader();
    let currentClue = null;
    let timer = null;
    let muted = GameUI.safeGetStorage(localStorage, 'jeopardy-muted') === 'true';
    let celebrationShown = false;
    let celebrationConfettiTimer = null;
    let hoverTickCooldown = 0;

    const confettiPool = [];
    let confettiCursor = 0;

    function teamColor(i) {
        return TEAM_COLORS[i % TEAM_COLORS.length];
    }

    function findLeader() {
        if (!scores.length) return -1;
        const max = Math.max(...scores);
        return max > 0 ? scores.indexOf(max) : -1;
    }

    // Helper: get count of played tiles (defensive, never throws)
    function getPlayedCount() {
        try {
            if (!Array.isArray(tiles)) return 0;
            return tiles.filter(t => t && t.used).length;
        } catch (e) {
            return 0;
        }
    }

    // Helper: check if game has any progress
    function hasGameProgress() {
        try {
            const playedCount = getPlayedCount();
            const hasScores = Array.isArray(scores) && scores.some(s => s !== 0);
            return playedCount > 0 || hasScores;
        } catch (e) {
            return false;
        }
    }

    function initParticles() {
        const container = document.getElementById('stageParticles');
        if (!container || REDUCED_MOTION) return;
        const colors = ['rgba(79,124,255,0.85)', 'rgba(124,92,255,0.85)', 'rgba(255,200,61,0.9)', 'rgba(255,255,255,0.75)'];
        const frag = document.createDocumentFragment();
        for (let i = 0; i < 30; i++) {
            const isSparkle = i % 4 === 0;
            const el = document.createElement('span');
            el.className = `particle ${isSparkle ? 'particle-sparkle' : 'particle-dot'}`;
            const size = isSparkle ? (8 + Math.random() * 8) : (2.5 + Math.random() * 4);
            const dur = 14 + Math.random() * 16;
            el.style.left = `${Math.random() * 100}%`;
            el.style.setProperty('--p-size', `${size.toFixed(1)}px`);
            el.style.setProperty('--p-dur', `${dur.toFixed(1)}s`);
            el.style.setProperty('--p-delay', `${(-Math.random() * dur).toFixed(1)}s`);
            el.style.setProperty('--p-drift', `${((Math.random() - 0.5) * 80).toFixed(0)}px`);
            el.style.setProperty('--p-alpha', (0.3 + Math.random() * 0.35).toFixed(2));
            el.style.setProperty('--p-color', colors[i % colors.length]);
            frag.appendChild(el);
        }
        container.appendChild(frag);
    }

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

    function launchConfetti(originX, originY, colors, count = 40) {
        if (REDUCED_MOTION || !confettiPool.length) return;
        const n = Math.min(count, MAX_CONFETTI);
        for (let i = 0; i < n; i++) {
            const el = confettiPool[confettiCursor % confettiPool.length];
            confettiCursor++;
            const angle = Math.random() * Math.PI * 2;
            const speed = 110 + Math.random() * 270;
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed - 160;
            const rot = (Math.random() - 0.5) * 720;
            el.style.background = colors[i % colors.length];
            el.style.opacity = '1';
            try {
                el.animate([
                    { transform: `translate3d(${originX}px, ${originY}px, 0) rotate(0deg)`, opacity: 1 },
                    { transform: `translate3d(${originX + vx}px, ${originY + vy + 360}px, 0) rotate(${rot}deg)`, opacity: 0 },
                ], {
                    duration: 1000 + Math.random() * 600,
                    easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
                    fill: 'forwards',
                });
            } catch (e) {
                el.style.opacity = '0';
            }
        }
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

    function updateProgress() {
        const total = tiles.length || 30;
        const used = tiles.filter(t => t.used).length;
        const fill = document.getElementById('progressFill');
        const text = document.getElementById('progressText');
        if (fill) fill.style.transform = `scaleX(${total > 0 ? used / total : 0})`;
        if (text) text.textContent = `${used} / ${total} tiles played`;
    }

    function buildAnsweredMap() {
        const map = {};
        tiles.forEach(t => {
            if (t.used) map[t.id] = true;
        });
        return map;
    }

    async function saveScore() {
        try {
            await fetch(data.urls.score, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': GameUI.getCsrfToken(),
                },
                body: JSON.stringify({ scores, turn }),
            });
        } catch (e) {
            console.error('Failed to save score:', e);
        }
    }

    async function saveState(extra = {}) {
        try {
            await fetch(data.urls.state, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': GameUI.getCsrfToken(),
                },
                body: JSON.stringify({
                    answered_squares: buildAnsweredMap(),
                    current_team: turn,
                    winners,
                    ...extra,
                }),
            });
        } catch (e) {
            console.error('Failed to save state:', e);
        }
    }

    function renderBoard() {
        const boardEl = document.getElementById('mysteryBoard');
        if (!boardEl) return;

        const mode = data.categoryDisplay || 'hidden';

        boardEl.innerHTML = tiles.map((tile, idx) => {
            const row = Math.floor(idx / 6);
            const col = idx % 6;
            const diag = row + col;
            const hasColor = (mode === 'color' || mode === 'name') && tile.category_color;
            const style = `--diag-idx:${diag};${hasColor ? `--tile-accent:${tile.category_color};` : ''}`;

            if (tile.used) {
                const winIdx = tile.winner ?? winners[tile.id];
                const dotColor = Number.isInteger(winIdx) && winIdx >= 0 ? teamColor(winIdx) : 'rgba(154,166,209,0.45)';
                return `
                    <div class="mystery-tile used" style="${style}" aria-label="Tile ${tile.number}, used">
                        <span class="mystery-num">${tile.number}</span>
                        <span class="used-marker"><span class="used-team-dot" style="--winner-color:${dotColor}"></span>✓</span>
                    </div>
                `;
            }

            return `
                <button
                    type="button"
                    class="mystery-tile ${hasColor ? 'has-cat-color' : ''}"
                    style="${style}"
                    data-position="${tile.position}"
                    aria-label="Mystery Tile ${tile.number}${mode === 'name' && tile.category ? ', ' + GameUI.esc(tile.category) : ''}"
                >
                    ${mode === 'color' && tile.category_color ? '<span class="mystery-cat-dot" aria-hidden="true"></span>' : ''}
                    <span class="mystery-num">${tile.number}</span>
                    ${mode === 'name' && tile.category ? `<span class="mystery-cat-label">${GameUI.esc(tile.category)}</span>` : ''}
                </button>
            `;
        }).join('');

        boardEl.querySelectorAll('button.mystery-tile').forEach(btn => {
            if (!REDUCED_MOTION) {
                btn.addEventListener('pointermove', e => {
                    const rect = btn.getBoundingClientRect();
                    const x = (e.clientX - rect.left) / rect.width;
                    const y = (e.clientY - rect.top) / rect.height;
                    btn.style.setProperty('--ry', `${((x - 0.5) * 12).toFixed(2)}deg`);
                    btn.style.setProperty('--rx', `${((0.5 - y) * 12).toFixed(2)}deg`);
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

            btn.addEventListener('click', () => {
                GameUI.unlockAudio();
                openMysteryTile(parseInt(btn.dataset.position, 10), btn);
            });
        });

        updateProgress();
    }

    function renderScoreboard() {
        const sb = document.getElementById('scoreboard');
        if (!sb) return;
        const maxScore = scores.length ? Math.max(...scores) : 0;

        sb.innerHTML = teamNames.map((name, i) => {
            const isLeader = scores[i] === maxScore && maxScore > 0;
            const isActive = i === turn;
            const onFire = (streaks[i] || 0) >= 3;
            const initial = (name || 'T').trim().charAt(0).toUpperCase();
            return `
                <div class="team-card ${isActive ? 'active' : ''} ${isLeader ? 'leader' : ''}" data-team="${i}" style="--team-color:${teamColor(i)}">
                    ${isActive ? '<span class="your-turn-badge">▼ YOUR TURN</span>' : ''}
                    ${onFire ? '<span class="streak-badge">🔥 ON FIRE</span>' : ''}
                    <div class="team-header">
                        <span class="team-avatar">${GameUI.esc(initial)}</span>
                        <span class="team-name" style="border:none;">${GameUI.esc(name)}</span>
                        ${isLeader ? '<span class="team-crown">👑</span>' : ''}
                    </div>
                    <div class="team-score ${displayedScores[i] < 0 ? 'negative' : ''}" data-team="${i}">
                        ${GameUI.fmt(displayedScores[i])}
                    </div>
                    <div class="team-actions">
                        <button type="button" class="score-btn" data-action="dec" data-team="${i}" aria-label="Subtract points">−</button>
                        <button type="button" class="score-btn" data-action="inc" data-team="${i}" aria-label="Add points">+</button>
                    </div>
                </div>
            `;
        }).join('');

        sb.querySelectorAll('.team-card').forEach(card => {
            card.addEventListener('click', e => {
                if (e.target.closest('.score-btn')) return;
                turn = parseInt(card.dataset.team, 10);
                selectedTeam = turn;
                saveScore();
                renderScoreboard();
            });
        });

        sb.querySelectorAll('.score-btn').forEach(btn => {
            btn.addEventListener('click', e => {
                e.stopPropagation();
                GameUI.unlockAudio();
                const i = parseInt(btn.dataset.team, 10);
                const delta = btn.dataset.action === 'inc' ? 100 : -100;
                applyScore(i, delta, false);
            });
        });
    }

    function applyScore(team, delta, fromClue = false) {
        const prevLeader = lastLeader;
        scores[team] = Math.max(0, (Number(scores[team]) || 0) + delta);
        displayedScores[team] = scores[team];

        if (fromClue) {
            streaks[team] = delta > 0 ? (streaks[team] || 0) + 1 : 0;
        }

        const newLeader = findLeader();
        lastLeader = newLeader;
        saveScore();
        renderScoreboard();

        if (delta > 0) {
            GameUI.playSound('correct');
            const card = document.querySelector(`.team-card[data-team="${team}"]`);
            if (card) {
                const r = card.getBoundingClientRect();
                launchConfetti(r.left + r.width / 2, r.top, [teamColor(team), '#ffc83d', '#2ee6a6'], 40);
            }
        } else if (delta < 0) {
            GameUI.playSound('wrong');
        }

        if (newLeader !== -1 && newLeader !== prevLeader) {
            GameUI.toast(`NEW LEADER: ${teamNames[newLeader]}!`, 'success');
        }
    }

    async function openMysteryTile(position, btn) {
        if (currentClue) return;
        
        // Add loading animation to tile
        Loading.addLoadingClass(btn);
        GameUI.playSound('select');

        try {
            const res = await fetch(`${data.urls.tileBase}/${position}`, {
                headers: { 'Accept': 'application/json' },
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                GameUI.toast(err.message || 'Tile unavailable', 'error');
                Loading.showMessage(err.message || 'Tile unavailable', 'error');
                return;
            }
            const clue = await res.json();
            selectedTeam = turn;
            currentClue = {
                ...clue,
                wager: clue.points,
                revealed: false,
                wagerLocked: !clue.daily_double,
            };

            if (clue.daily_double) {
                const flash = document.getElementById('ddFlash');
                flash?.classList.remove('active');
                if (flash) void flash.offsetWidth;
                flash?.classList.add('active');
                GameUI.playSound('dailyDouble');
            }

            renderClueModal();
            document.getElementById('clueModal').classList.add('active');
        } catch (e) {
            console.error('Failed to open tile:', e);
            GameUI.toast('Failed to open tile', 'error');
            Loading.showMessage('Failed to open tile', 'error');
        } finally {
            Loading.removeLoadingClass(btn);
        }
    }

    function formatWords(text) {
        return String(text || '').split(/\s+/).filter(Boolean)
            .map((w, i) => `<span class="clue-word" style="--w-idx:${i}">${GameUI.esc(w)}</span>`)
            .join(' ');
    }

    function renderClueModal() {
        const modal = document.getElementById('clueModal');
        const header = modal.querySelector('.clue-header');
        const body = modal.querySelector('.clue-body');
        const footer = modal.querySelector('.clue-footer');

        header.querySelector('.clue-category').textContent = `Tile #${currentClue.number} · ${currentClue.category}`;
        header.querySelector('.clue-value').textContent = currentClue.daily_double && !currentClue.wagerLocked
            ? 'DAILY DOUBLE'
            : GameUI.fmt(currentClue.daily_double ? currentClue.wager : currentClue.points);

        if (currentClue.daily_double && !currentClue.wagerLocked) {
            const maxWager = Math.max(1000, Number(scores[turn]) || 0);
            body.innerHTML = `
                <div class="dd-banner">
                    <div class="dd-title">DAILY DOUBLE!</div>
                    <p class="text-dim">${GameUI.esc(teamNames[turn] || 'Active team')}, enter your wager (up to ${GameUI.fmt(maxWager)})</p>
                    <div class="dd-wager-row">
                        <input type="number" class="dd-wager-input" id="ddWagerInput" min="0" max="${maxWager}" value="${currentClue.wager}">
                        <button type="button" class="btn btn-accent btn-lg" id="btnLockWager">Lock Wager</button>
                    </div>
                </div>
            `;
            footer.innerHTML = `<div class="clue-footer-actions"><button type="button" class="btn btn-secondary" id="btnClose">Cancel</button></div>`;
            body.querySelector('#btnLockWager').addEventListener('click', () => {
                const v = Math.max(0, Math.min(maxWager, Math.round(Number(body.querySelector('#ddWagerInput').value) || 0)));
                currentClue.wager = v;
                currentClue.wagerLocked = true;
                GameUI.playSound('reveal');
                renderClueModal();
            });
            footer.querySelector('#btnClose').addEventListener('click', () => closeClue(true));
            return;
        }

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

        const timerSeconds = Number(data.timer) || 0;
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
            <div class="team-judge-grid">
                ${teamNames.map((name, i) => `
                    <div class="judge-team-pill ${i === selectedTeam ? 'selected' : ''}" data-team="${i}" style="--team-color:${teamColor(i)}">
                        <span class="judge-key">${i + 1}</span>
                        <span class="judge-team-dot"></span>
                        <span class="judge-team-label">${GameUI.esc(name)}</span>
                        <button type="button" class="judge-btn judge-correct" data-judge="correct" data-team="${i}" aria-label="${GameUI.esc(name)} correct">✓</button>
                        <button type="button" class="judge-btn judge-wrong" data-judge="wrong" data-team="${i}" aria-label="${GameUI.esc(name)} wrong">✗</button>
                    </div>
                `).join('')}
            </div>
            <div class="clue-footer-actions">
                ${!currentClue.revealed ? '<button type="button" class="btn btn-primary btn-reveal" id="btnReveal">Reveal Answer (Space)</button>' : ''}
                <button type="button" class="btn btn-secondary" id="btnNobody">Nobody Got It</button>
                <button type="button" class="btn btn-ghost" id="btnClose">Close (Esc)</button>
            </div>
        `;

        if (timerSeconds > 0 && !currentClue.revealed) startTimer(timerSeconds);

        footer.querySelector('#btnReveal')?.addEventListener('click', revealAnswer);
        footer.querySelector('#btnNobody')?.addEventListener('click', () => closeClue(false));
        footer.querySelector('#btnClose')?.addEventListener('click', () => closeClue(false));
        footer.querySelectorAll('.judge-btn').forEach(btn => {
            btn.addEventListener('click', e => {
                e.stopPropagation();
                GameUI.unlockAudio();
                judgeTeam(parseInt(btn.dataset.team, 10), btn.dataset.judge);
            });
        });
    }

    function judgeTeam(team, action) {
        if (!currentClue) return;
        const amt = currentClue.daily_double ? currentClue.wager : currentClue.points;
        selectedTeam = team;

        if (action === 'correct') {
            turn = team;
            winners[currentClue.id] = team;
            applyScore(team, amt, true);
            stopTimer();
            if (!currentClue.revealed) {
                currentClue.revealed = true;
                renderClueModal();
            }
            setTimeout(() => { if (currentClue) closeClue(false); }, 900);
        } else {
            applyScore(team, -amt, true);
        }
    }

    function revealAnswer() {
        if (!currentClue) return;
        stopTimer();
        currentClue.revealed = true;
        GameUI.playSound('reveal');
        renderClueModal();
    }

    function closeClue(skipMarkUsed = false) {
        if (!currentClue) return;
        stopTimer();
        if (!skipMarkUsed) {
            const tile = tiles.find(t => t.id === currentClue.id);
            if (tile) {
                tile.used = true;
                if (winners[tile.id] !== undefined) tile.winner = winners[tile.id];
            }
            saveState();
        }
        document.getElementById('clueModal').classList.remove('active');
        currentClue = null;
        renderBoard();
        renderScoreboard();
        
        // Update reset button state
        if (typeof updateResetButton === 'function') {
            updateResetButton();
        }

        if (!celebrationShown && tiles.length > 0 && tiles.every(t => t.used)) {
            celebrationShown = true;
            setTimeout(showCelebration, 450);
        }
    }

    function startTimer(seconds) {
        stopTimer();
        const container = document.getElementById('clueTimer');
        if (!container) return;
        const numberEl = container.querySelector('.timer-number');
        const statusEl = container.querySelector('.timer-status-text');
        const circle = container.querySelector('.timer-ring-progress');
        const vignette = document.getElementById('edgeVignette');
        const circumference = 2 * Math.PI * 36;
        let remaining = seconds;

        const update = (initRun = false) => {
            const ratio = Math.max(0, remaining / seconds);
            if (numberEl) numberEl.textContent = String(Math.max(0, remaining));
            if (circle) circle.style.strokeDashoffset = (circumference * (1 - ratio)).toFixed(2);
            if (remaining <= 5 && remaining > 0) {
                container.classList.add('warning');
                vignette?.classList.add('urgent');
                if (statusEl) statusEl.textContent = 'Hurry!';
                if (!initRun) GameUI.playSound('tickUrgent');
            } else if (ratio <= 0.5 && remaining > 5) {
                container.classList.add('amber');
                if (!initRun) GameUI.playSound('tick');
            } else if (!initRun && remaining > 5) {
                GameUI.playSound('tick');
            }
            if (remaining <= 0) {
                stopTimer();
                if (statusEl) statusEl.textContent = "Time's up!";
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

    async function doReshuffle() {
        // Show loading overlay
        Loading.show('Reshuffling', 'Randomizing tile positions...');
        
        try {
            const res = await fetch(data.urls.reshuffle, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': GameUI.getCsrfToken(),
                    'Accept': 'application/json',
                },
            });
            const payload = await res.json();
            if (!res.ok) {
                GameUI.toast(payload.message || 'Reshuffle failed', 'error');
                Loading.showMessage(payload.message || 'Reshuffle failed', 'error');
                return;
            }
            tiles = payload.tiles || [];
            winners = {};
            celebrationShown = false;
            document.getElementById('celebrationOverlay').hidden = true;
            
            // Add slight delay for smooth transition
            await new Promise(resolve => setTimeout(resolve, 400));
            
            renderBoard();
            GameUI.toast('Board reshuffled!', 'success');
            Loading.showMessage('Board reshuffled! Tiles randomized', 'success');
        } catch (e) {
            console.error('Reshuffle error:', e);
            GameUI.toast('Failed to reshuffle board', 'error');
            Loading.showMessage('Failed to reshuffle board', 'error');
        } finally {
            Loading.hide();
        }
    }

    function showCelebration() {
        const overlay = document.getElementById('celebrationOverlay');
        if (!overlay) return;
        const ranked = teamNames.map((name, i) => ({ name, score: scores[i] || 0 })).sort((a, b) => b.score - a.score);
        const winner = ranked[0] || { name: 'Team', score: 0 };
        document.getElementById('winnerName').textContent = winner.name;
        document.getElementById('winnerScore').textContent = GameUI.fmt(winner.score);
        const order = [ranked[1], ranked[0], ranked[2]].filter(Boolean);
        document.getElementById('celebrationPodium').innerHTML = order.map(t => {
            const rank = ranked.indexOf(t) + 1;
            return `<div class="podium-step podium-rank-${rank}"><div class="podium-name">${GameUI.esc(t.name)}</div><div class="podium-pts">${GameUI.fmt(t.score)}</div><div class="podium-bar">${rank}</div></div>`;
        }).join('');
        overlay.hidden = false;
        GameUI.playSound('fanfare');
        launchConfetti(window.innerWidth * 0.5, window.innerHeight * 0.3, ['#ffc83d', '#4f7cff', '#2ee6a6', '#ec4899'], 55);
        if (celebrationConfettiTimer) clearInterval(celebrationConfettiTimer);
        celebrationConfettiTimer = setInterval(() => {
            if (overlay.hidden || document.hidden) return;
            launchConfetti(window.innerWidth * (0.2 + Math.random() * 0.6), window.innerHeight * 0.25, ['#ffc83d', '#4f7cff', '#2ee6a6'], 20);
        }, 1600);
    }

    function attachEvents() {
        document.addEventListener('pointerdown', () => GameUI.unlockAudio(), { once: true });
        document.addEventListener('visibilitychange', () => {
            document.querySelector('.stage-bg')?.classList.toggle('particles-paused', document.hidden);
        });

        document.getElementById('btnReshuffle')?.addEventListener('click', () => {
            const anyUsed = tiles.some(t => t.used);
            if (anyUsed) {
                GameUI.confirm(
                    'Reshuffle tiles?',
                    'Some tiles have already been played. Reshuffling will reset used tiles and randomize all 30 positions.',
                    doReshuffle,
                    { danger: true, confirmText: 'Reshuffle' }
                );
            } else {
                doReshuffle();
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
                    'This clears scores, used tiles, and reshuffles the 30 Mystery Tiles.',
                    async () => {
                        scores = scores.map(() => 0);
                        displayedScores = [...scores];
                        turn = 0;
                        streaks = teamNames.map(() => 0);
                        winners = {};
                        await saveScore();
                        await saveState({ clear_tile_order: true });
                        await doReshuffle();
                        renderScoreboard();
                    },
                    { danger: true, confirmText: 'Reset' }
                );
            });
        }

        // Reset button (clears scores and tiles without reshuffling)
        const btnReset = document.getElementById('btnReset');
        let updateResetButton = () => {};
        
        if (btnReset) {
            const resetGame = async () => {
                scores = scores.map(() => 0);
                displayedScores = [...scores];
                turn = 0;
                streaks = teamNames.map(() => 0);
                winners = {};
                
                // Clear used tiles but keep current layout
                await saveScore();
                await saveState({ answered_squares: {} });
                
                // Update UI
                tiles.forEach(tile => {
                    tile.used = false;
                    tile.winner = null;
                });
                
                renderBoard();
                renderScoreboard();
                updateProgress();
                updateResetButton();
                GameUI.toast('Game reset');
            };

            btnReset.addEventListener('click', () => {
                GameUI.confirm(
                    'Reset this game?',
                    'This clears all scores and marks every tile as unplayed. Your questions are not changed.',
                    resetGame,
                    { danger: true, confirmText: 'Reset' }
                );
            });

            // Update button state based on game progress
            updateResetButton = () => {
                const hasProgress = hasGameProgress();
                btnReset.disabled = !hasProgress;
                btnReset.title = hasProgress ? 'Reset game (Shift+R)' : 'Nothing to reset';
            };

            updateResetButton();

            // Keyboard shortcut: Shift+R
            document.addEventListener('keydown', (e) => {
                if (e.key === 'R' && e.shiftKey && !btnReset.disabled && !document.querySelector('.modal.active')) {
                    e.preventDefault();
                    btnReset.click();
                }
            });
        }

        document.getElementById('btnPlayAgain')?.addEventListener('click', async () => {
            scores = scores.map(() => 0);
            displayedScores = [...scores];
            turn = 0;
            streaks = teamNames.map(() => 0);
            winners = {};
            await saveScore();
            await saveState({ clear_tile_order: true });
            await doReshuffle();
            renderScoreboard();
        });

        document.getElementById('btnCelebrateFinal')?.addEventListener('click', () => {
            window.location.href = data.urls.final;
        });

        document.getElementById('btnFinal')?.addEventListener('click', () => {
            GameUI.confirm('Start Final Jeopardy?', 'Teams will place their final wagers.', () => {
                window.location.href = data.urls.final;
            });
        });

        document.getElementById('btnMute')?.addEventListener('click', () => {
            muted = !muted;
            updateMuteUI();
            GameUI.toast(muted ? 'Sound muted' : 'Sound enabled');
        });

        document.getElementById('btnFullscreen')?.addEventListener('click', () => GameUI.toggleFullscreen());
        document.getElementById('clueModal').querySelector('.modal-backdrop')?.addEventListener('click', () => closeClue(false));

        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && currentClue) {
                closeClue(false);
                return;
            }
            if (!currentClue) return;
            const tag = document.activeElement?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA') return;
            if (e.key === ' ' && !currentClue.revealed && currentClue.wagerLocked) {
                e.preventDefault();
                revealAnswer();
            } else if (/^[1-6]$/.test(e.key)) {
                const idx = parseInt(e.key, 10) - 1;
                if (idx < teamNames.length) {
                    selectedTeam = idx;
                    document.querySelectorAll('.judge-team-pill').forEach(p => {
                        p.classList.toggle('selected', parseInt(p.dataset.team, 10) === selectedTeam);
                    });
                }
            } else if ((e.key === 'c' || e.key === 'C') && currentClue.wagerLocked) {
                judgeTeam(selectedTeam, 'correct');
            } else if ((e.key === 'w' || e.key === 'W') && currentClue.wagerLocked) {
                judgeTeam(selectedTeam, 'wrong');
            }
        });
    }

    function init() {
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
            renderScoreboard();
        } catch (e) {
            console.error('Scoreboard render failed:', e);
        }

        try {
            attachEvents();
        } catch (e) {
            console.error('Events attach failed:', e);
        }

        if (data.ready) {
            try {
                renderBoard();
            } catch (e) {
                console.error('Board render failed:', e);
            }

            try {
                if (tiles.length > 0 && tiles.every(t => t.used)) {
                    celebrationShown = true;
                    setTimeout(showCelebration, 400);
                }
            } catch (e) {
                console.error('Celebration check failed:', e);
            }
        }

        // Safety net: check if board rendered after 1 second
        setTimeout(() => {
            checkBoardRendered();
        }, 1000);
    }

    function checkBoardRendered() {
        const boardEl = document.getElementById('mysteryBoard');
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

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
