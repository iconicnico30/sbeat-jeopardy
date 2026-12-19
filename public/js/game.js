(() => {
    'use strict';

    const STORE_KEY = 'jeopardy-game-v1';
    const MAX_TEAMS = 8;
    const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';

    const $ = (sel, root = document) => root.querySelector(sel);
    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const clone = (o) => JSON.parse(JSON.stringify(o));
    const keyOf = (ci, points) => `${ci}:${points}`;
    const fmt = (n) => (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString();

    // S = { board, scores[], used{}, dd{}, turn, finalDone }
    let S = null;
    let cur = null;      // clue being played
    let fin = null;      // final jeopardy state
    let timer = null;
    let draft = null;    // setup dialog draft
    let ed = null;       // editor draft
    let importNote = null;

    const el = {
        title: $('#gameTitle'), board: $('#board'), scores: $('#scores'),
        clue: $('#clueDlg'), final: $('#finalDlg'), setup: $('#setupDlg'), edit: $('#editDlg'),
        toast: $('#toast'), toastBody: $('#toastBody'), btnFinal: $('#btnFinal'),
    };

    // ------------------------------------------------------------ utilities

    const popoverOk = 'popover' in HTMLElement.prototype;
    if (!popoverOk) {
        el.toast.removeAttribute('popover');
        el.toast.hidden = true;
    }

    let toastTimer = null;
    function toast(msg) {
        el.toastBody.textContent = msg;
        try {
            if (popoverOk) {
                if (el.toast.matches(':popover-open')) el.toast.hidePopover();
                el.toast.showPopover();
            } else {
                el.toast.hidden = false;
            }
        } catch (e) { /* toast is optional */ }
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            try {
                if (popoverOk) el.toast.hidePopover();
                else el.toast.hidden = true;
            } catch (e) { /* already hidden */ }
        }, 3200);
    }

    function save() {
        try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { /* storage blocked: game still works */ }
    }

    function beep() {
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = 'square';
            o.frequency.value = 440;
            g.gain.setValueAtTime(0.15, ctx.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
            o.connect(g).connect(ctx.destination);
            o.start();
            o.stop(ctx.currentTime + 0.9);
        } catch (e) { /* no audio */ }
    }

    function pointValues(board) {
        return [...new Set(board.categories.flatMap((c) => c.clues.map((q) => q.points)))].sort((a, b) => a - b);
    }

    function shuffle(a) {
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    function pickDailyDoubles(board) {
        const flagged = {};
        const candidates = [];
        const lowest = Math.min(...pointValues(board));
        board.categories.forEach((c, ci) => c.clues.forEach((q) => {
            if (!q.question) return;
            if (q.dd) flagged[keyOf(ci, q.points)] = true;
            else candidates.push(keyOf(ci, q.points));
        }));
        if (Object.keys(flagged).length) return flagged;

        const lower = candidates.filter((k) => Number(k.split(':')[1]) > lowest);
        const pool = shuffle(lower.length ? lower : candidates);
        const out = {};
        pool.slice(0, board.dailyDoubles).forEach((k) => { out[k] = true; });
        return out;
    }

    function newGame(board) {
        const b = board || S.board;
        S = {
            board: b,
            scores: b.teams.map(() => 0),
            used: {},
            dd: pickDailyDoubles(b),
            turn: 0,
            finalDone: false,
        };
        save();
        renderAll();
    }

    function boardCleared() {
        let open = 0;
        S.board.categories.forEach((c, ci) => c.clues.forEach((q) => {
            if (q.question && !S.used[keyOf(ci, q.points)]) open++;
        }));
        return open === 0;
    }

    // -------------------------------------------------------------- rendering

    function renderAll() {
        el.title.textContent = S.board.title;
        document.title = S.board.title;
        renderBoard();
        renderScores();
    }

    function renderBoard() {
        const b = S.board;
        const pts = pointValues(b);
        el.board.style.gridTemplateColumns = `repeat(${b.categories.length}, minmax(0, 1fr))`;
        el.board.style.gridTemplateRows = `auto repeat(${pts.length}, minmax(3.2rem, 1fr))`;

        let html = b.categories.map((c) => `<div class="cat">${esc(c.name)}</div>`).join('');
        pts.forEach((p) => {
            b.categories.forEach((c, ci) => {
                const q = c.clues.find((x) => x.points === p);
                if (!q || !q.question) html += '<div class="cell empty" aria-hidden="true"></div>';
                else if (S.used[keyOf(ci, p)]) html += '<div class="cell used" aria-hidden="true"></div>';
                else html += `<button class="cell" type="button" data-ci="${ci}" data-p="${p}" aria-label="${esc(c.name)} for ${p}">${p}</button>`;
            });
        });
        el.board.innerHTML = html;
        el.btnFinal.classList.toggle('pulse', boardCleared() && !S.finalDone && !!b.final.clue);
    }

    function renderScores() {
        const step = Math.min(...pointValues(S.board)) || 100;
        el.scores.innerHTML = S.board.teams.map((name, i) => `
            <div class="team ${i === S.turn ? 'turn' : ''}" data-i="${i}">
                <button class="tname" type="button" data-act="turn" title="Set as current team">${esc(name)}</button>
                <input class="tscore ${S.scores[i] < 0 ? 'neg' : ''}" type="number" value="${S.scores[i]}" data-act="score" aria-label="Score for ${esc(name)}">
                <div class="tadj">
                    <button class="btn btn-sm btn-outline-light" type="button" data-act="dec" aria-label="Subtract ${step} from ${esc(name)}">&minus;</button>
                    <button class="btn btn-sm btn-outline-light" type="button" data-act="inc" aria-label="Add ${step} to ${esc(name)}">+</button>
                </div>
            </div>`).join('');
    }

    el.scores.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-act]');
        if (!btn) return;
        const i = Number(btn.closest('.team').dataset.i);
        const step = Math.min(...pointValues(S.board)) || 100;
        if (btn.dataset.act === 'turn') S.turn = i;
        if (btn.dataset.act === 'inc') S.scores[i] += step;
        if (btn.dataset.act === 'dec') S.scores[i] -= step;
        save();
        renderScores();
    });
    el.scores.addEventListener('change', (e) => {
        if (e.target.dataset.act !== 'score') return;
        const i = Number(e.target.closest('.team').dataset.i);
        S.scores[i] = Math.round(Number(e.target.value)) || 0;
        save();
        renderScores();
    });

    // ---------------------------------------------------------------- timer

    function stopTimer() {
        clearInterval(timer);
        timer = null;
    }

    function startTimer(seconds, root) {
        stopTimer();
        const box = $('.timer', root);
        if (!box || seconds <= 0) return;
        const num = $('.timer-num', box);
        const bar = $('.timer-bar > span', box);
        let left = seconds;
        const paint = () => {
            num.textContent = left + 's';
            bar.style.width = (left / seconds) * 100 + '%';
        };
        paint();
        timer = setInterval(() => {
            left -= 1;
            paint();
            if (left <= 0) {
                stopTimer();
                box.classList.add('timeup');
                num.textContent = "Time's up";
                beep();
            }
        }, 1000);
    }

    // ---------------------------------------------------------------- clues

    el.board.addEventListener('click', (e) => {
        const btn = e.target.closest('button.cell');
        if (!btn) return;
        openClue(Number(btn.dataset.ci), Number(btn.dataset.p));
    });

    function openClue(ci, p) {
        const cat = S.board.categories[ci];
        const clue = cat.clues.find((q) => q.points === p);
        const k = keyOf(ci, p);
        cur = {
            ci, k, cat: cat.name, clue, base: p, value: p,
            isDD: !!S.dd[k], team: S.turn, phase: S.dd[k] ? 'wager' : 'show',
            revealed: false, tried: new Set(),
        };
        renderClue();
        if (!el.clue.open) el.clue.showModal();
    }

    function maxWager(team) {
        const top = Math.max(...pointValues(S.board));
        return Math.max(S.scores[team], top);
    }

    function renderClue() {
        const teams = S.board.teams;
        const head = `<div class="clue-head"><span>${esc(cur.cat)}</span><span class="val">${cur.phase === 'wager' ? 'Daily Double' : fmt(cur.value)}</span></div>`;
        let body = '';
        let foot = '';

        if (cur.phase === 'wager') {
            body = `
                <div class="dd-banner">Daily Double!</div>
                <div class="d-flex flex-wrap gap-3 justify-content-center align-items-end text-start">
                    <div>
                        <label class="form-label fw-bold" for="ddTeam">Team</label>
                        <select id="ddTeam" class="form-select form-select-lg">${teams.map((t, i) => `<option value="${i}" ${i === cur.team ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
                    </div>
                    <div>
                        <label class="form-label fw-bold" for="ddWager">Wager (up to <span id="ddMax">${fmt(maxWager(cur.team))}</span>)</label>
                        <input id="ddWager" class="form-control form-control-lg" type="number" min="0" step="1" value="${Math.min(S.scores[cur.team] > 0 ? S.scores[cur.team] : cur.base, maxWager(cur.team))}">
                    </div>
                </div>`;
            foot = `<div class="foot-row">
                <button class="btn btn-warning btn-lg fw-bold" type="button" data-act="showclue">Show clue</button>
                <button class="btn btn-outline-light btn-lg" type="button" data-act="close">Back to board</button></div>`;
        } else {
            const allTried = cur.tried.size >= teams.length;
            const who = cur.isDD ? [cur.team] : teams.map((_, i) => i);
            const timed = S.board.seconds > 0 && !cur.revealed && !allTried;
            body = `
                <p class="clue-text">${esc(cur.clue.question)}</p>
                ${timed ? '<div class="timer"><div class="timer-num"></div><div class="timer-bar"><span></span></div></div>' : ''}
                ${cur.revealed || allTried ? `<p class="answer-text">${esc(cur.clue.answer || '(no answer entered)')}</p>` : ''}`;
            foot = `
                <div class="award">${who.map((i) => `
                    <div class="award-team"><b>${esc(teams[i])}</b>
                        <button class="btn btn-sm btn-success fw-bold" type="button" data-act="right" data-i="${i}">Correct +${cur.value.toLocaleString()}</button>
                        <button class="btn btn-sm btn-danger fw-bold" type="button" data-act="wrong" data-i="${i}" ${cur.tried.has(i) ? 'disabled' : ''}>Wrong &minus;${cur.value.toLocaleString()}</button>
                    </div>`).join('')}</div>
                <div class="foot-row">
                    ${cur.revealed || allTried ? '' : '<button class="btn btn-warning fw-bold" type="button" data-act="reveal">Reveal answer</button>'}
                    <button class="btn btn-outline-warning" type="button" data-act="nobody">No one got it</button>
                    <button class="btn btn-outline-light" type="button" data-act="close">Back to board (keep square)</button>
                </div>`;
        }

        stopTimer();
        el.clue.innerHTML = `${head}<div class="clue-body">${body}</div><div class="clue-foot">${foot}</div>`;
        // The countdown restarts each time the clue is redrawn (a new team gets a fresh try).
        if (cur.phase === 'show' && !cur.revealed && cur.tried.size < teams.length) startTimer(S.board.seconds, el.clue);
    }

    function finishClue(markUsed) {
        stopTimer();
        if (markUsed) S.used[cur.k] = true;
        save();
        el.clue.close();
        renderAll();
        if (markUsed && boardCleared() && S.board.final.clue && !S.finalDone) toast('Board cleared. Time for Final Jeopardy.');
    }

    el.clue.addEventListener('close', () => { stopTimer(); cur = null; });

    el.clue.addEventListener('change', (e) => {
        if (e.target.id === 'ddTeam') {
            cur.team = Number(e.target.value);
            $('#ddMax').textContent = fmt(maxWager(cur.team));
            $('#ddWager').value = Math.min(S.scores[cur.team] > 0 ? S.scores[cur.team] : cur.base, maxWager(cur.team));
        }
    });

    el.clue.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-act]');
        if (!btn || !cur) return;
        const act = btn.dataset.act;
        const i = Number(btn.dataset.i);

        if (act === 'close') { stopTimer(); el.clue.close(); return; }
        if (act === 'showclue') {
            const max = maxWager(cur.team);
            const w = Math.round(Number($('#ddWager').value));
            if (!(w >= 0) || w > max) { toast(`Wager must be between 0 and ${max.toLocaleString()}.`); return; }
            cur.value = w;
            cur.phase = 'show';
            renderClue();
            return;
        }
        if (act === 'reveal') { cur.revealed = true; renderClue(); return; }
        if (act === 'nobody') { cur.revealed = true; finishClue(true); return; }
        if (act === 'right') {
            S.scores[i] += cur.value;
            S.turn = i;
            finishClue(true);
            return;
        }
        if (act === 'wrong') {
            S.scores[i] -= cur.value;
            cur.tried.add(i);
            if (cur.isDD) { finishClue(true); return; }
            save();
            renderScores();
            if (cur.tried.size >= S.board.teams.length) { stopTimer(); cur.revealed = true; }
            renderClue();
        }
    });

    // ------------------------------------------------------- final jeopardy

    el.btnFinal.addEventListener('click', openFinal);

    function openFinal() {
        const f = S.board.final;
        if (!f.clue) {
            toast('No Final Jeopardy is set. Add one in Setup, Edit questions.');
            return;
        }
        fin = { phase: S.finalDone ? 'done' : 'wager', wagers: {}, results: {} };
        renderFinal();
        el.final.showModal();
    }

    el.final.addEventListener('close', () => { stopTimer(); fin = null; });

    function renderFinal() {
        const f = S.board.final;
        const teams = S.board.teams;
        let body = '';
        let foot = '';

        if (fin.phase === 'wager') {
            body = `<div class="dd-banner sm">Final Jeopardy</div>
                <p class="clue-text">${esc(f.category || 'Final category')}</p>
                <div class="list-group">${teams.map((t, i) => S.scores[i] > 0 ? `
                    <div class="list-group-item d-flex align-items-center gap-3">
                        <b class="flex-grow-1">${esc(t)}</b><span class="opacity-75">${fmt(S.scores[i])}</span>
                        <input class="form-control" style="width:8rem" type="number" min="0" max="${S.scores[i]}" step="1" value="${fin.wagers[i] ?? 0}" data-wager="${i}" aria-label="Wager for ${esc(t)}">
                    </div>` : `
                    <div class="list-group-item d-flex align-items-center gap-3">
                        <b class="flex-grow-1">${esc(t)}</b><span class="opacity-75">${fmt(S.scores[i])}</span><span class="opacity-75 small">cannot wager</span>
                    </div>`).join('')}</div>`;
            foot = `<div class="foot-row">
                <button class="btn btn-warning btn-lg fw-bold" type="button" data-act="fclue">Show clue</button>
                <button class="btn btn-outline-light btn-lg" type="button" data-act="fclose">Close</button></div>`;
        } else if (fin.phase === 'clue') {
            body = `<p class="clue-text">${esc(f.clue)}</p>
                ${f.seconds > 0 ? '<div class="timer"><div class="timer-num"></div><div class="timer-bar"><span></span></div></div>' : ''}`;
            foot = `<div class="foot-row"><button class="btn btn-warning btn-lg fw-bold" type="button" data-act="fanswer">Reveal answer</button></div>`;
        } else if (fin.phase === 'answer') {
            const players = teams.map((t, i) => ({ t, i })).filter((x) => S.scores[x.i] > 0);
            body = `<p class="answer-text">${esc(f.answer || '(no answer entered)')}</p>
                <div class="list-group">${players.map(({ t, i }) => `
                    <div class="list-group-item d-flex align-items-center gap-3">
                        <b class="flex-grow-1">${esc(t)}</b><span class="opacity-75 small">wagered ${fmt(fin.wagers[i] ?? 0)}</span>
                        <div class="btn-group" role="group" aria-label="Result for ${esc(t)}">
                            <input type="radio" class="btn-check" name="res${i}" id="res${i}r" value="r" data-res="${i}" ${fin.results[i] === 'r' ? 'checked' : ''}>
                            <label class="btn btn-outline-success" for="res${i}r">Right</label>
                            <input type="radio" class="btn-check" name="res${i}" id="res${i}w" value="w" data-res="${i}" ${fin.results[i] === 'w' ? 'checked' : ''}>
                            <label class="btn btn-outline-danger" for="res${i}w">Wrong</label>
                        </div>
                    </div>`).join('')}</div>`;
            foot = `<div class="foot-row"><button class="btn btn-warning btn-lg fw-bold" type="button" data-act="fapply">Apply scores</button></div>`;
        } else {
            const order = teams.map((t, i) => ({ t, s: S.scores[i] })).sort((a, b) => b.s - a.s);
            const top = order[0].s;
            const tops = order.filter((x) => x.s === top);
            body = `<div class="dd-banner sm">${esc(tops.map((x) => x.t).join(' and '))} ${tops.length > 1 ? 'tie' : 'wins'}!</div>
                <ol class="list-group list-group-numbered">${order.map((x) => `
                    <li class="list-group-item d-flex justify-content-between fw-bold text-uppercase ${x.s === top ? 'bg-warning text-dark' : ''}"><span class="ms-2 me-auto">${esc(x.t)}</span><span>${fmt(x.s)}</span></li>`).join('')}</ol>`;
            foot = `<div class="foot-row"><button class="btn btn-warning btn-lg fw-bold" type="button" data-act="fclose">Close</button></div>`;
        }

        el.final.innerHTML = `<div class="clue-head"><span>Final Jeopardy</span><span class="val">${esc(f.category)}</span></div>
            <div class="clue-body">${body}</div><div class="clue-foot">${foot}</div>`;
        if (fin.phase === 'clue') startTimer(f.seconds, el.final);
    }

    el.final.addEventListener('input', (e) => {
        if (e.target.dataset.wager !== undefined) fin.wagers[e.target.dataset.wager] = Math.round(Number(e.target.value)) || 0;
    });
    el.final.addEventListener('change', (e) => {
        if (e.target.dataset.res !== undefined) fin.results[e.target.dataset.res] = e.target.value;
    });
    el.final.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-act]');
        if (!btn || !fin) return;
        const act = btn.dataset.act;

        if (act === 'fclose') { el.final.close(); return; }
        if (act === 'fclue') {
            for (let i = 0; i < S.board.teams.length; i++) {
                const w = fin.wagers[i] ?? 0;
                if (S.scores[i] > 0 && (w < 0 || w > S.scores[i])) {
                    toast(`${S.board.teams[i]} can wager between 0 and ${S.scores[i].toLocaleString()}.`);
                    return;
                }
            }
            fin.phase = 'clue';
            renderFinal();
            return;
        }
        if (act === 'fanswer') { stopTimer(); fin.phase = 'answer'; renderFinal(); return; }
        if (act === 'fapply') {
            S.board.teams.forEach((_, i) => {
                if (S.scores[i] <= 0) return;
                const w = fin.wagers[i] ?? 0;
                if (fin.results[i] === 'r') S.scores[i] += w;
                else if (fin.results[i] === 'w') S.scores[i] -= w;
            });
            S.finalDone = true;
            save();
            renderAll();
            fin.phase = 'done';
            renderFinal();
        }
    });

    // ---------------------------------------------------------------- setup

    $('#btnSetup').addEventListener('click', openSetup);

    function openSetup() {
        draft = {
            title: S.board.title,
            seconds: S.board.seconds,
            dailyDoubles: S.board.dailyDoubles,
            teams: S.board.teams.map((name, i) => ({ name, score: S.scores[i] })),
        };
        importNote = null;
        renderSetup();
        el.setup.showModal();
    }

    function renderSetup() {
        const note = importNote
            ? `<div class="alert ${importNote.error ? 'alert-danger' : 'alert-success'} mb-0" role="alert">${esc(importNote.message)}${importNote.list && importNote.list.length ? `<ul class="mb-0 mt-2 small" style="max-height:9rem;overflow-y:auto">${importNote.list.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}</div>`
            : '';
        el.setup.innerHTML = `
            <div class="d-flex justify-content-between align-items-center border-bottom px-4 py-3">
                <h2 class="h5 m-0">Setup</h2>
                <button class="btn btn-sm btn-outline-secondary" type="button" data-act="sclose">Close</button>
            </div>
            <div class="panel-body p-4 vstack gap-4">
                <section>
                    <h3 class="h6">Questions from Excel</h3>
                    <p class="text-body-secondary small">Download the template, type your categories and questions, save it, then import it here.</p>
                    <div class="d-flex flex-wrap gap-2">
                        <a class="btn btn-primary" href="/template.xlsx">Download template</a>
                        <a class="btn btn-outline-primary" href="/sample.xlsx">Download example</a>
                        <button class="btn btn-outline-primary" type="button" data-act="pick">Import Excel file</button>
                        <input id="importFile" type="file" accept=".xlsx,.xls" hidden>
                        <button class="btn btn-outline-secondary" type="button" data-act="export">Save current board to Excel</button>
                    </div>
                    ${note ? `<div class="mt-3">${note}</div>` : ''}
                </section>
                <section>
                    <h3 class="h6">Game</h3>
                    <div class="row g-3">
                        <div class="col-12 col-md-6"><label class="form-label" for="setTitle">Game title</label><input id="setTitle" class="form-control" type="text" maxlength="120" value="${esc(draft.title)}"></div>
                        <div class="col-6 col-md-3"><label class="form-label" for="setSeconds">Seconds per question</label><input id="setSeconds" class="form-control" type="number" min="0" max="600" value="${draft.seconds}"></div>
                        <div class="col-6 col-md-3"><label class="form-label" for="setDD">Random Daily Doubles</label><input id="setDD" class="form-control" type="number" min="0" max="5" value="${draft.dailyDoubles}"></div>
                    </div>
                    <div class="form-text">Seconds 0 turns the timer off. Random Daily Doubles are used only when no square is marked as one in the questions.</div>
                </section>
                <section>
                    <h3 class="h6">Teams</h3>
                    <div class="vstack gap-2">
                        ${draft.teams.map((t, i) => `
                        <div class="input-group">
                            <span class="input-group-text">${i + 1}</span>
                            <input class="form-control" type="text" maxlength="40" value="${esc(t.name)}" data-team="${i}" aria-label="Team ${i + 1} name">
                            <button class="btn btn-outline-danger" type="button" data-act="delteam" data-i="${i}" ${draft.teams.length <= 1 ? 'disabled' : ''}>Remove</button>
                        </div>`).join('')}
                        <div><button class="btn btn-sm btn-outline-primary" type="button" data-act="addteam" ${draft.teams.length >= MAX_TEAMS ? 'disabled' : ''}>Add team</button></div>
                    </div>
                </section>
                <section>
                    <h3 class="h6">Questions</h3>
                    <p class="text-body-secondary small">Change questions and answers here without Excel. Saving starts a new game.</p>
                    <button class="btn btn-outline-primary" type="button" data-act="editq">Edit questions</button>
                </section>
            </div>
            <div class="d-flex flex-wrap justify-content-end gap-2 border-top px-4 py-3">
                <button class="btn btn-outline-danger" type="button" data-act="newgame">Start new game (reset scores)</button>
                <button class="btn btn-primary" type="button" data-act="apply">Save settings</button>
            </div>`;
    }

    el.setup.addEventListener('input', (e) => {
        if (e.target.id === 'setTitle') draft.title = e.target.value;
        if (e.target.id === 'setSeconds') draft.seconds = e.target.value;
        if (e.target.id === 'setDD') draft.dailyDoubles = e.target.value;
        if (e.target.dataset.team !== undefined) draft.teams[Number(e.target.dataset.team)].name = e.target.value;
    });

    el.setup.addEventListener('change', async (e) => {
        if (e.target.id !== 'importFile') return;
        const file = e.target.files[0];
        if (!file) return;
        await importFile(file);
    });

    el.setup.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-act]');
        if (!btn) return;
        const act = btn.dataset.act;
        if (act === 'sclose') el.setup.close();
        if (act === 'addteam' && draft.teams.length < MAX_TEAMS) { draft.teams.push({ name: `Team ${draft.teams.length + 1}`, score: 0 }); renderSetup(); }
        if (act === 'delteam') { draft.teams.splice(Number(btn.dataset.i), 1); renderSetup(); }
        if (act === 'apply') { applySetup(); el.setup.close(); toast('Settings saved.'); }
        if (act === 'newgame') { applySetup(); newGame(); el.setup.close(); toast('New game started.'); }
        if (act === 'export') exportBoard();
        if (act === 'pick') $('#importFile').click();
        if (act === 'editq') { applySetup(); el.setup.close(); openEditor(); }
    });

    function applySetup() {
        const b = S.board;
        b.title = draft.title.trim() || 'Jeopardy';
        b.seconds = Math.max(0, Math.min(600, Math.round(Number(draft.seconds)) || 0));
        b.dailyDoubles = Math.max(0, Math.min(5, Math.round(Number(draft.dailyDoubles)) || 0));
        b.teams = draft.teams.map((t, i) => t.name.trim() || `Team ${i + 1}`);
        S.scores = draft.teams.map((t) => t.score);
        S.turn = Math.min(S.turn, b.teams.length - 1);
        save();
        renderAll();
    }

    async function importFile(file) {
        const fd = new FormData();
        fd.append('file', file);
        importNote = { message: 'Reading file...' };
        renderSetup();
        try {
            const res = await fetch('/import', { method: 'POST', body: fd, headers: { 'X-CSRF-TOKEN': csrf, Accept: 'application/json' } });
            let data = {};
            try { data = await res.json(); } catch (err) { /* non-JSON error page */ }
            if (!res.ok) {
                let msg = data.message || 'Import failed.';
                if (res.status === 419) msg = 'This page expired. Refresh the page and try again.';
                if (res.status === 413) msg = 'That file is too large.';
                importNote = { error: true, message: msg, list: data.warnings || [] };
                renderSetup();
                return;
            }
            const board = data.board;
            const cats = board.categories.length;
            const qs = board.categories.reduce((n, c) => n + c.clues.filter((q) => q.question).length, 0);
            newGame(board);
            draft = { title: board.title, seconds: board.seconds, dailyDoubles: board.dailyDoubles, teams: board.teams.map((name) => ({ name, score: 0 })) };
            importNote = {
                message: `Imported ${qs} questions in ${cats} categories. A new game is ready.`,
                list: data.warnings || [],
            };
            renderSetup();
        } catch (err) {
            importNote = { error: true, message: 'Could not reach the server. Check your connection and try again.' };
            renderSetup();
        }
    }

    async function exportBoard() {
        try {
            const res = await fetch('/export', {
                method: 'POST',
                headers: { 'X-CSRF-TOKEN': csrf, 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify(S.board),
            });
            if (!res.ok) throw new Error(String(res.status));
            const blob = await res.blob();
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'jeopardy-board.xlsx';
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        } catch (err) {
            toast(err.message === '419' ? 'This page expired. Refresh and try again.' : 'Could not create the Excel file.');
        }
    }

    // --------------------------------------------------------------- editor

    function openEditor() {
        ed = clone(S.board);
        renderEditor();
        el.edit.showModal();
    }

    function renderEditor() {
        el.edit.innerHTML = `
            <div class="d-flex justify-content-between align-items-center border-bottom px-4 py-3">
                <h2 class="h5 m-0">Edit questions</h2>
                <button class="btn btn-sm btn-outline-secondary" type="button" data-act="ecancel">Cancel</button>
            </div>
            <div class="panel-body p-4 vstack gap-3">
                ${ed.categories.map((c, ci) => `
                <section class="card" data-ci="${ci}">
                    <div class="card-body vstack gap-2">
                        <div class="input-group">
                            <input class="form-control fw-bold" type="text" maxlength="60" value="${esc(c.name)}" data-f="catname" aria-label="Category ${ci + 1} name">
                            <button class="btn btn-outline-danger" type="button" data-act="delcat" ${ed.categories.length <= 1 ? 'disabled' : ''}>Remove category</button>
                        </div>
                        <div class="row g-2 d-none d-md-flex small fw-bold text-uppercase text-body-secondary">
                            <div class="col-md-2">Points</div><div class="col-md-5">Question</div><div class="col-md-3">Answer</div><div class="col-md-1" title="Daily Double">DD</div><div class="col-md-1"></div>
                        </div>
                        ${c.clues.map((q, qi) => `
                        <div class="row g-2 align-items-start" data-qi="${qi}">
                            <div class="col-4 col-md-2"><input class="form-control" type="number" min="1" value="${q.points}" data-f="points" aria-label="Points"></div>
                            <div class="col-8 col-md-5"><textarea class="form-control" rows="2" maxlength="600" data-f="question" aria-label="Question">${esc(q.question)}</textarea></div>
                            <div class="col-12 col-md-3"><textarea class="form-control" rows="2" maxlength="300" data-f="answer" aria-label="Answer">${esc(q.answer)}</textarea></div>
                            <div class="col-6 col-md-1 pt-md-2">
                                <div class="form-check">
                                    <input class="form-check-input" type="checkbox" id="dd${ci}_${qi}" data-f="dd" ${q.dd ? 'checked' : ''}>
                                    <label class="form-check-label" for="dd${ci}_${qi}" title="Daily Double">DD</label>
                                </div>
                            </div>
                            <div class="col-6 col-md-1 text-end"><button class="btn btn-sm btn-outline-danger" type="button" data-act="delclue" aria-label="Delete this square">&times;</button></div>
                        </div>`).join('')}
                        <div><button class="btn btn-sm btn-outline-primary" type="button" data-act="addclue" ${c.clues.length >= 10 ? 'disabled' : ''}>Add square</button></div>
                    </div>
                </section>`).join('')}
                <div><button class="btn btn-outline-primary" type="button" data-act="addcat" ${ed.categories.length >= 8 ? 'disabled' : ''}>Add category</button></div>
                <section class="card">
                    <div class="card-body vstack gap-2">
                        <h3 class="h6 m-0">Final Jeopardy (optional)</h3>
                        <div><label class="form-label" for="edFinCat">Category</label><input id="edFinCat" class="form-control" type="text" maxlength="80" value="${esc(ed.final.category)}" data-f="fcat"></div>
                        <div><label class="form-label" for="edFinClue">Clue</label><textarea id="edFinClue" class="form-control" rows="2" maxlength="600" data-f="fclue">${esc(ed.final.clue)}</textarea></div>
                        <div class="row g-2">
                            <div class="col-12 col-md-8"><label class="form-label" for="edFinAns">Answer</label><input id="edFinAns" class="form-control" type="text" maxlength="300" value="${esc(ed.final.answer)}" data-f="fans"></div>
                            <div class="col-12 col-md-4"><label class="form-label" for="edFinSec">Seconds</label><input id="edFinSec" class="form-control" type="number" min="10" max="300" value="${ed.final.seconds}" data-f="fsec"></div>
                        </div>
                    </div>
                </section>
            </div>
            <div class="d-flex justify-content-end gap-2 border-top px-4 py-3">
                <button class="btn btn-outline-secondary" type="button" data-act="ecancel">Cancel</button>
                <button class="btn btn-primary" type="button" data-act="esave">Save and start new game</button>
            </div>`;
    }

    function edTarget(e) {
        const catEl = e.target.closest('[data-ci]');
        if (!catEl) return {};
        const ci = Number(catEl.dataset.ci);
        const rowEl = e.target.closest('[data-qi]');
        return { ci, qi: rowEl ? Number(rowEl.dataset.qi) : null };
    }

    el.edit.addEventListener('input', (e) => {
        const f = e.target.dataset.f;
        if (!f) return;
        const { ci, qi } = edTarget(e);
        if (f === 'catname') ed.categories[ci].name = e.target.value;
        else if (f === 'fcat') ed.final.category = e.target.value;
        else if (f === 'fclue') ed.final.clue = e.target.value;
        else if (f === 'fans') ed.final.answer = e.target.value;
        else if (f === 'fsec') ed.final.seconds = Math.round(Number(e.target.value)) || 45;
        else if (qi !== null && qi !== undefined) {
            const q = ed.categories[ci].clues[qi];
            if (f === 'points') q.points = Math.round(Number(e.target.value)) || 0;
            if (f === 'question') q.question = e.target.value;
            if (f === 'answer') q.answer = e.target.value;
            if (f === 'dd') q.dd = e.target.checked;
        }
    });

    el.edit.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-act]');
        if (!btn) return;
        const act = btn.dataset.act;
        const { ci, qi } = edTarget(e);

        if (act === 'ecancel') { el.edit.close(); return; }
        if (act === 'delcat') ed.categories.splice(ci, 1);
        else if (act === 'delclue') ed.categories[ci].clues.splice(qi, 1);
        else if (act === 'addclue') {
            const clues = ed.categories[ci].clues;
            const last = clues.length ? Math.max(...clues.map((q) => q.points)) : 0;
            const step = clues.length > 1 ? last - Math.max(...clues.map((q) => q.points).filter((p) => p !== last)) : 100;
            clues.push({ points: last + (step > 0 ? step : 100), question: '', answer: '', dd: false });
        } else if (act === 'addcat') {
            const template = ed.categories[0] ? ed.categories[0].clues.map((q) => q.points) : [100, 200, 300, 400, 500];
            ed.categories.push({ name: `Category ${ed.categories.length + 1}`, clues: template.map((p) => ({ points: p, question: '', answer: '', dd: false })) });
        } else if (act === 'esave') {
            saveEditor();
            return;
        } else return;
        renderEditor();
    });

    function saveEditor() {
        const cats = [];
        ed.categories.forEach((c, i) => {
            const seen = new Set();
            const clues = c.clues
                .filter((q) => q.points > 0 && !seen.has(q.points) && seen.add(q.points))
                .map((q) => ({ points: q.points, question: q.question.trim(), answer: q.answer.trim(), dd: !!q.dd }))
                .sort((a, b) => a.points - b.points);
            if (clues.length) cats.push({ name: c.name.trim() || `Category ${i + 1}`, clues });
        });
        if (!cats.some((c) => c.clues.some((q) => q.question))) {
            toast('Add at least one question before saving.');
            return;
        }
        ed.categories = cats;
        ed.final.category = ed.final.category.trim();
        ed.final.clue = ed.final.clue.trim();
        ed.final.answer = ed.final.answer.trim();
        ed.final.seconds = Math.max(10, Math.min(300, ed.final.seconds || 45));
        el.edit.close();
        newGame(ed);
        toast('Questions saved. New game started.');
    }

    // ----------------------------------------------------------- fullscreen

    $('#btnFull').addEventListener('click', () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen?.().catch(() => toast('Fullscreen is not available in this browser.'));
    });

    // ----------------------------------------------------------------- boot

    async function boot() {
        try {
            const raw = localStorage.getItem(STORE_KEY);
            if (raw) {
                const saved = JSON.parse(raw);
                if (saved && saved.board && Array.isArray(saved.board.categories) && saved.board.categories.length) {
                    S = saved;
                    S.used = S.used || {};
                    S.dd = S.dd || {};
                    S.turn = Math.min(S.turn || 0, S.board.teams.length - 1);
                    renderAll();
                    return;
                }
            }
        } catch (e) { /* ignore corrupt save */ }

        try {
            const res = await fetch('/sample.json', { headers: { Accept: 'application/json' } });
            newGame(await res.json());
        } catch (e) {
            el.board.innerHTML = '<p class="p-4">Could not load the game. Refresh the page.</p>';
        }
    }

    boot();
})();