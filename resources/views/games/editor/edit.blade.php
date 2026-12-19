@extends('layouts.game')

@section('title', $game->title . ' - Edit')

@section('content')
<div style="min-height: 100vh; display: flex; flex-direction: column; position: relative; z-index: 1;">
    <header class="header">
        <div class="flex items-center gap-4">
            <a href="{{ route('games.index') }}" class="btn btn-ghost btn-sm">← Back</a>
            <h1 class="header-title">Edit Game</h1>
        </div>
        <div class="flex items-center gap-2" style="flex-wrap: wrap;">
            <label class="btn btn-secondary btn-sm" style="cursor: pointer;">
                Import Excel
                <input type="file" id="importFile" accept=".xlsx,.xls" style="display: none;">
            </label>
            <a href="{{ url('/sample.xlsx') }}" class="btn btn-secondary btn-sm" title="Download a filled sample Excel file">Sample Excel</a>
            <a href="{{ route('games.template', $game) }}" class="btn btn-secondary btn-sm">Template</a>
            <a href="{{ route('games.export', $game) }}" class="btn btn-secondary btn-sm">Export</a>
            <button type="button" id="btnSave" class="btn btn-secondary btn-sm">Save</button>
            <button type="button" id="btnSavePlay" class="btn btn-primary btn-sm">Save &amp; Play →</button>
        </div>
    </header>

    <main style="flex: 1; max-width: 1200px; width: 100%; margin: 0 auto; padding: 1.5rem;">
        @if(session('success'))
            <div style="background: rgba(46, 230, 166, 0.15); border: 1px solid var(--good); color: var(--good); padding: 0.75rem 1rem; border-radius: var(--radius-sm); margin-bottom: 1.5rem;">
                {{ session('success') }}
            </div>
        @endif

        @if($errors->any())
            <div style="background: rgba(255, 93, 115, 0.15); border: 1px solid var(--bad); color: var(--bad); padding: 0.75rem 1rem; border-radius: var(--radius-sm); margin-bottom: 1.5rem;">
                {{ $errors->first() }}
            </div>
        @endif

        <form id="editorForm" method="POST" action="{{ route('games.update', $game) }}">
            @csrf
            @method('PUT')
            <input type="hidden" name="board_data" id="boardDataInput">
            <input type="hidden" name="save_and_play" id="saveAndPlayInput" value="0">

            <div style="background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 1.5rem; margin-bottom: 1.5rem;">
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 1rem;">
                    <div>
                        <label class="label" for="gameTitleInput">Game Title *</label>
                        <input type="text" name="title" id="gameTitleInput" class="input" required maxlength="150" value="{{ old('title', $game->title) }}">
                    </div>
                    <div>
                        <label class="label" for="modeSelect">Game Mode</label>
                        <select name="mode" id="modeSelect" class="select">
                            <option value="classic" {{ old('mode', $game->mode ?? 'classic') === 'classic' ? 'selected' : '' }}>Classic Jeopardy</option>
                            <option value="mystery_tile" {{ old('mode', $game->mode) === 'mystery_tile' ? 'selected' : '' }}>Mystery Tile (30 Tiles)</option>
                        </select>
                    </div>
                    <div>
                        <label class="label" for="themeSelect">Theme</label>
                        <select name="theme" id="themeSelect" class="select">
                            <option value="festive" {{ old('theme', $game->theme ?? 'festive') === 'festive' ? 'selected' : '' }}>🎉 Festive</option>
                            <option value="default" {{ old('theme', $game->theme) === 'default' ? 'selected' : '' }}>Classic</option>
                        </select>
                    </div>
                    <div>
                        <label class="label" for="timerInput">Timer (seconds)</label>
                        <input type="number" id="timerInput" class="input" min="5" max="300" value="30">
                    </div>
                    <div>
                        <label class="label" for="dailyDoublesInput">Daily Doubles</label>
                        <input type="number" id="dailyDoublesInput" class="input" min="0" max="5" value="2">
                    </div>
                </div>

                <!-- Mystery Tile Settings -->
                <div id="mysterySettingsRow" style="display: none; margin-top: 1.15rem; padding: 1rem; border-radius: 12px; background: rgba(79, 124, 255, 0.08); border: 1px solid rgba(79, 124, 255, 0.25);">
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; align-items: end;">
                        <div>
                            <label class="label" for="categoryDisplaySelect">Category Display</label>
                            <select name="category_display" id="categoryDisplaySelect" class="select">
                                <option value="hidden" {{ old('category_display', $game->category_display ?? 'hidden') === 'hidden' ? 'selected' : '' }}>Hidden until opened</option>
                                <option value="color" {{ old('category_display', $game->category_display) === 'color' ? 'selected' : '' }}>Number + colored dot/border</option>
                                <option value="name" {{ old('category_display', $game->category_display) === 'name' ? 'selected' : '' }}>Number + small category name</option>
                            </select>
                        </div>
                        <div>
                            <label class="label" for="pointsRevealSelect">Points Reveal</label>
                            <select name="points_reveal" id="pointsRevealSelect" class="select">
                                <option value="on_open" {{ old('points_reveal', $game->points_reveal ?? 'on_open') === 'on_open' ? 'selected' : '' }}>After choosing a tile</option>
                                <option value="visible" {{ old('points_reveal', $game->points_reveal) === 'visible' ? 'selected' : '' }}>Visible on tiles</option>
                            </select>
                        </div>
                        <div style="font-size: 13px; color: var(--text-dim);">
                            Switching mode keeps all your questions and categories.
                        </div>
                    </div>
                </div>

                <div style="margin-top: 1.25rem;">
                    <div class="flex items-center justify-between" style="margin-bottom: 0.5rem;">
                        <label class="label" style="margin: 0;">Teams</label>
                        <button type="button" id="btnAddTeam" class="btn btn-secondary btn-sm">+ Add Team</button>
                    </div>
                    <div id="teamsContainer" style="display: flex; flex-wrap: wrap; gap: 0.5rem;"></div>
                </div>
            </div>

            <!-- Classic Mode Editor -->
            <div id="classicEditorSection" style="background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 1.5rem; margin-bottom: 1.5rem;">
                <div class="flex items-center justify-between" style="margin-bottom: 1rem;">
                    <h3>Categories &amp; Clues</h3>
                    <button type="button" id="btnAddCategory" class="btn btn-secondary btn-sm">+ Add Category</button>
                </div>
                <div id="categoriesContainer" style="display: grid; gap: 1.25rem;"></div>
            </div>

            <!-- Mystery Tile Mode Editor -->
            <div id="mysteryEditorSection" style="display: none; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 1.5rem; margin-bottom: 1.5rem;">
                <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem; margin-bottom: 1rem;">
                    <div>
                        <h3 style="margin-bottom: 0.25rem;">Mystery Tile Clues</h3>
                        <p style="font-size: 13px; color: var(--text-dim);">Players won't see points until they pick a tile. Exactly 30 filled clues are required to play.</p>
                    </div>
                    <div style="min-width: 220px;">
                        <div style="display: flex; justify-content: space-between; align-items: center; font-size: 13px; font-weight: 700; margin-bottom: 6px;">
                            <span id="clueCounterText">0 / 30 clues</span>
                            <span id="clueCounterBadge" class="chip">Setup</span>
                        </div>
                        <div style="height: 8px; border-radius: 999px; background: rgba(255,255,255,0.1); overflow: hidden;">
                            <div id="clueCounterBar" style="height: 100%; width: 0%; border-radius: 999px; background: var(--brand); transition: width 0.25s ease, background 0.25s ease;"></div>
                        </div>
                    </div>
                </div>

                <!-- Category Manager -->
                <div style="background: var(--surface-dark); border: 1px solid var(--border); border-radius: var(--radius); padding: 1rem; margin-bottom: 1.25rem;">
                    <div class="flex items-center justify-between" style="margin-bottom: 0.75rem; flex-wrap: wrap; gap: 0.5rem;">
                        <strong style="font-size: 14px;">Category Manager</strong>
                        <button type="button" id="btnMysteryAddCat" class="btn btn-secondary btn-sm">+ Add Category</button>
                    </div>
                    <div id="mysteryCatManager" style="display: flex; flex-wrap: wrap; gap: 0.6rem;"></div>
                </div>

                <!-- Clues Table -->
                <div style="overflow-x: auto;">
                    <table style="width: 100%; border-collapse: collapse; min-width: 720px;">
                        <thead>
                            <tr style="text-align: left; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-dim); border-bottom: 1px solid var(--border);">
                                <th style="padding: 8px 6px; width: 34px;">#</th>
                                <th style="padding: 8px 6px; width: 170px;">Category</th>
                                <th style="padding: 8px 6px;">Clue</th>
                                <th style="padding: 8px 6px;">Answer</th>
                                <th style="padding: 8px 6px; width: 92px;">Points</th>
                                <th style="padding: 8px 6px; width: 58px; text-align: center;">DD</th>
                                <th style="padding: 8px 6px; width: 44px;"></th>
                            </tr>
                        </thead>
                        <tbody id="mysteryCluesBody"></tbody>
                    </table>
                </div>

                <div style="margin-top: 1rem; display: flex; gap: 0.75rem; flex-wrap: wrap;">
                    <button type="button" id="btnMysteryAddClue" class="btn btn-secondary btn-sm">+ Add Clue Row</button>
                </div>
            </div>

            <div style="background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 1.5rem;">
                <h3 style="margin-bottom: 1rem;">Final Jeopardy</h3>
                <div style="display: grid; gap: 1rem;">
                    <div>
                        <label class="label" for="finalCategory">Final Category</label>
                        <input type="text" id="finalCategory" class="input" placeholder="e.g., World History">
                    </div>
                    <div>
                        <label class="label" for="finalClue">Final Clue</label>
                        <textarea id="finalClue" class="input" rows="2" placeholder="Enter Final Jeopardy clue..."></textarea>
                    </div>
                    <div>
                        <label class="label" for="finalAnswer">Final Answer</label>
                        <input type="text" id="finalAnswer" class="input" placeholder="Enter Final Jeopardy answer...">
                    </div>
                </div>
            </div>
        </form>
    </main>
</div>

<script>
    window.initialBoard = @json($game->board_data ?? []);
    window.importUrl = @json(route('games.import', $game));
</script>
@endsection

@push('scripts')
<script>
(() => {
    'use strict';

    const DEFAULT_POINTS = [100, 200, 300, 400, 500];
    const PALETTE = ['#4f7cff', '#8b5cf6', '#14b8a6', '#ec4899', '#f59e0b', '#38bdf8'];
    const board = normalizeBoard(window.initialBoard || {});

    function makeId(prefix = 'cl') {
        return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
    }

    function normalizeBoard(raw) {
        const categories = Array.isArray(raw.categories) && raw.categories.length
            ? raw.categories.map((cat, cIdx) => ({
                name: cat?.name || `Category ${cIdx + 1}`,
                color: cat?.color || PALETTE[cIdx % PALETTE.length],
                clues: (Array.isArray(cat?.clues) && cat.clues.length ? cat.clues : DEFAULT_POINTS.map(p => ({ points: p, question: '', answer: '' })))
                    .map((clue, idx) => ({
                        id: clue?.id || `c${cIdx}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
                        points: Number(clue?.points) || DEFAULT_POINTS[idx] || (idx + 1) * 100,
                        question: clue?.question || '',
                        answer: clue?.answer || '',
                        dd: Boolean(clue?.dd || clue?.dailyDouble || clue?.daily_double)
                    }))
            }))
            : Array.from({ length: 6 }, (_, i) => ({
                name: `Category ${i + 1}`,
                color: PALETTE[i % PALETTE.length],
                clues: DEFAULT_POINTS.map(p => ({ id: makeId('cl'), points: p, question: '', answer: '', dd: false }))
            }));

        return {
            title: document.getElementById('gameTitleInput')?.value || raw.title || 'New Jeopardy Game',
            categories,
            teams: Array.isArray(raw.teams) && raw.teams.length ? [...raw.teams] : ['Team 1', 'Team 2'],
            timer: Number(raw.timer) || 30,
            dailyDoubles: Number(raw.dailyDoubles ?? 2),
            final: {
                category: raw.final?.category || '',
                clue: raw.final?.clue || '',
                answer: raw.final?.answer || ''
            }
        };
    }

    const modeSelect = document.getElementById('modeSelect');
    const mysterySettingsRow = document.getElementById('mysterySettingsRow');
    const classicEditorSection = document.getElementById('classicEditorSection');
    const mysteryEditorSection = document.getElementById('mysteryEditorSection');
    const teamsContainer = document.getElementById('teamsContainer');
    const categoriesContainer = document.getElementById('categoriesContainer');
    const mysteryCatManager = document.getElementById('mysteryCatManager');
    const mysteryCluesBody = document.getElementById('mysteryCluesBody');
    const timerInput = document.getElementById('timerInput');
    const dailyDoublesInput = document.getElementById('dailyDoublesInput');
    const finalCategory = document.getElementById('finalCategory');
    const finalClue = document.getElementById('finalClue');
    const finalAnswer = document.getElementById('finalAnswer');

    function isMysteryMode() {
        return modeSelect.value === 'mystery_tile';
    }

    function applyModeUI() {
        const mystery = isMysteryMode();
        mysterySettingsRow.style.display = mystery ? 'block' : 'none';
        classicEditorSection.style.display = mystery ? 'none' : 'block';
        mysteryEditorSection.style.display = mystery ? 'block' : 'none';
        if (mystery) {
            renderMysteryEditor();
        } else {
            renderCategories();
        }
    }

    function renderAll() {
        timerInput.value = board.timer;
        dailyDoublesInput.value = board.dailyDoubles;
        finalCategory.value = board.final.category;
        finalClue.value = board.final.clue;
        finalAnswer.value = board.final.answer;
        renderTeams();
        applyModeUI();
    }

    function renderTeams() {
        teamsContainer.innerHTML = '';
        board.teams.forEach((team, idx) => {
            const wrap = document.createElement('div');
            wrap.style.cssText = 'display:flex;align-items:center;gap:0.35rem;';

            const input = document.createElement('input');
            input.type = 'text';
            input.className = 'input';
            input.style.width = '160px';
            input.value = team;
            input.placeholder = `Team ${idx + 1}`;
            input.addEventListener('input', () => { board.teams[idx] = input.value; });

            const removeBtn = document.createElement('button');
            removeBtn.type = 'button';
            removeBtn.className = 'btn btn-ghost btn-sm';
            removeBtn.textContent = '×';
            removeBtn.title = 'Remove team';
            removeBtn.disabled = board.teams.length <= 1;
            removeBtn.addEventListener('click', () => {
                if (board.teams.length > 1) {
                    board.teams.splice(idx, 1);
                    renderTeams();
                }
            });

            wrap.append(input, removeBtn);
            teamsContainer.appendChild(wrap);
        });
    }

    // Classic editor
    function renderCategories() {
        categoriesContainer.innerHTML = '';
        board.categories.forEach((cat, catIdx) => {
            const card = document.createElement('div');
            card.style.cssText = 'background: var(--surface-dark); border: 1px solid var(--border); border-radius: var(--radius); padding: 1rem;';

            const header = document.createElement('div');
            header.style.cssText = 'display:flex;gap:0.75rem;align-items:center;margin-bottom:0.75rem;';

            const nameInput = document.createElement('input');
            nameInput.type = 'text';
            nameInput.className = 'input';
            nameInput.placeholder = `Category ${catIdx + 1} Name`;
            nameInput.value = cat.name;
            nameInput.addEventListener('input', () => { cat.name = nameInput.value; });

            const removeCatBtn = document.createElement('button');
            removeCatBtn.type = 'button';
            removeCatBtn.className = 'btn btn-danger btn-sm';
            removeCatBtn.textContent = 'Remove';
            removeCatBtn.disabled = board.categories.length <= 1;
            removeCatBtn.addEventListener('click', () => {
                if (board.categories.length > 1) {
                    board.categories.splice(catIdx, 1);
                    renderCategories();
                }
            });

            header.append(nameInput, removeCatBtn);
            card.appendChild(header);

            const cluesGrid = document.createElement('div');
            cluesGrid.style.cssText = 'display:grid;gap:0.5rem;';

            cat.clues.forEach((clue) => {
                const row = document.createElement('div');
                row.style.cssText = 'display:grid;grid-template-columns:100px 1fr 1fr;gap:0.5rem;';

                const ptsInput = document.createElement('input');
                ptsInput.type = 'number';
                ptsInput.className = 'input';
                ptsInput.min = '50';
                ptsInput.step = '50';
                ptsInput.value = clue.points;
                ptsInput.addEventListener('input', () => { clue.points = Number(ptsInput.value) || 100; });

                const qInput = document.createElement('input');
                qInput.type = 'text';
                qInput.className = 'input';
                qInput.placeholder = 'Question / Clue';
                qInput.value = clue.question;
                qInput.addEventListener('input', () => { clue.question = qInput.value; });

                const aInput = document.createElement('input');
                aInput.type = 'text';
                aInput.className = 'input';
                aInput.placeholder = 'Answer';
                aInput.value = clue.answer;
                aInput.addEventListener('input', () => { clue.answer = aInput.value; });

                row.append(ptsInput, qInput, aInput);
                cluesGrid.appendChild(row);
            });

            card.appendChild(cluesGrid);
            categoriesContainer.appendChild(card);
        });
    }

    // Mystery Tile editor helpers
    function updateClueCounter() {
        let filled = 0;
        board.categories.forEach(cat => {
            cat.clues.forEach(clue => {
                if ((clue.question || '').trim() !== '') filled++;
            });
        });
        const text = document.getElementById('clueCounterText');
        const badge = document.getElementById('clueCounterBadge');
        const bar = document.getElementById('clueCounterBar');
        const pct = Math.min(100, Math.round((filled / 30) * 100));

        if (text) text.textContent = `${filled} / 30 clues`;
        if (bar) {
            bar.style.width = `${pct}%`;
            bar.style.background = filled === 30 ? 'var(--good)' : (filled > 30 ? 'var(--bad)' : 'var(--brand)');
        }
        if (badge) {
            if (filled === 30) {
                badge.textContent = 'Ready';
                badge.style.cssText = 'background:rgba(46,230,166,0.16);border-color:rgba(46,230,166,0.45);color:var(--good);';
            } else if (filled > 30) {
                badge.textContent = `${filled - 30} over`;
                badge.style.cssText = 'background:rgba(255,93,115,0.16);border-color:rgba(255,93,115,0.45);color:var(--bad);';
            } else {
                badge.textContent = `${30 - filled} needed`;
                badge.style.cssText = 'background:rgba(255,200,61,0.14);border-color:rgba(255,200,61,0.4);color:var(--accent);';
            }
        }
    }

    function renderMysteryEditor() {
        // Category Manager
        mysteryCatManager.innerHTML = '';
        board.categories.forEach((cat, catIdx) => {
            const pill = document.createElement('div');
            pill.style.cssText = 'display:inline-flex;align-items:center;gap:6px;padding:6px 8px;border-radius:10px;background:var(--surface);border:1px solid var(--border);';

            const colorInput = document.createElement('input');
            colorInput.type = 'color';
            colorInput.value = cat.color || PALETTE[catIdx % PALETTE.length];
            colorInput.title = 'Category color';
            colorInput.style.cssText = 'width:26px;height:26px;padding:0;border:none;background:none;cursor:pointer;';
            colorInput.addEventListener('input', () => { cat.color = colorInput.value; });

            const nameInput = document.createElement('input');
            nameInput.type = 'text';
            nameInput.className = 'input';
            nameInput.style.cssText = 'width:130px;padding:4px 8px;font-size:13px;';
            nameInput.value = cat.name;
            nameInput.addEventListener('input', () => {
                cat.name = nameInput.value;
                // Update category select labels in table
                mysteryCluesBody.querySelectorAll(`option[value="${catIdx}"]`).forEach(opt => {
                    opt.textContent = cat.name || `Category ${catIdx + 1}`;
                });
            });

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'btn btn-ghost btn-sm';
            delBtn.style.padding = '2px 6px';
            delBtn.textContent = '×';
            delBtn.title = 'Delete category';
            delBtn.disabled = board.categories.length <= 1;
            delBtn.addEventListener('click', () => {
                if (board.categories.length > 1) {
                    board.categories.splice(catIdx, 1);
                    renderMysteryEditor();
                }
            });

            pill.append(colorInput, nameInput, delBtn);
            mysteryCatManager.appendChild(pill);
        });

        // Flattened Clues Table
        mysteryCluesBody.innerHTML = '';
        let rowNum = 0;

        board.categories.forEach((cat, catIdx) => {
            cat.clues.forEach((clue, clueIdx) => {
                rowNum++;
                const tr = document.createElement('tr');
                tr.style.borderBottom = '1px solid rgba(255,255,255,0.06)';

                const tdNum = document.createElement('td');
                tdNum.style.cssText = 'padding:6px;font-size:12px;color:var(--text-dim);font-variant-numeric:tabular-nums;';
                tdNum.textContent = String(rowNum);

                const tdCat = document.createElement('td');
                tdCat.style.padding = '6px';
                const sel = document.createElement('select');
                sel.className = 'select';
                sel.style.cssText = 'padding:6px 8px;font-size:13px;';
                board.categories.forEach((c, i) => {
                    const opt = document.createElement('option');
                    opt.value = String(i);
                    opt.textContent = c.name || `Category ${i + 1}`;
                    if (i === catIdx) opt.selected = true;
                    sel.appendChild(opt);
                });
                sel.addEventListener('change', () => {
                    const targetIdx = parseInt(sel.value, 10);
                    if (targetIdx !== catIdx && board.categories[targetIdx]) {
                        const [moved] = cat.clues.splice(clueIdx, 1);
                        board.categories[targetIdx].clues.push(moved);
                        renderMysteryEditor();
                    }
                });
                tdCat.appendChild(sel);

                const tdQ = document.createElement('td');
                tdQ.style.padding = '6px';
                const qInput = document.createElement('input');
                qInput.type = 'text';
                qInput.className = 'input';
                qInput.style.cssText = 'padding:6px 8px;font-size:13px;';
                qInput.placeholder = 'Clue / Question';
                qInput.value = clue.question;
                qInput.addEventListener('input', () => {
                    clue.question = qInput.value;
                    updateClueCounter();
                });
                tdQ.appendChild(qInput);

                const tdA = document.createElement('td');
                tdA.style.padding = '6px';
                const aInput = document.createElement('input');
                aInput.type = 'text';
                aInput.className = 'input';
                aInput.style.cssText = 'padding:6px 8px;font-size:13px;';
                aInput.placeholder = 'Answer';
                aInput.value = clue.answer;
                aInput.addEventListener('input', () => { clue.answer = aInput.value; });
                tdA.appendChild(aInput);

                const tdPts = document.createElement('td');
                tdPts.style.padding = '6px';
                const ptsInput = document.createElement('input');
                ptsInput.type = 'number';
                ptsInput.className = 'input';
                ptsInput.style.cssText = 'padding:6px 8px;font-size:13px;';
                ptsInput.min = '50';
                ptsInput.step = '50';
                ptsInput.value = clue.points;
                ptsInput.addEventListener('input', () => { clue.points = Number(ptsInput.value) || 100; });
                tdPts.appendChild(ptsInput);

                const tdDD = document.createElement('td');
                tdDD.style.cssText = 'padding:6px;text-align:center;';
                const ddCheck = document.createElement('input');
                ddCheck.type = 'checkbox';
                ddCheck.checked = Boolean(clue.dd);
                ddCheck.title = 'Daily Double';
                ddCheck.addEventListener('change', () => { clue.dd = ddCheck.checked; });
                tdDD.appendChild(ddCheck);

                const tdDel = document.createElement('td');
                tdDel.style.padding = '6px';
                const delBtn = document.createElement('button');
                delBtn.type = 'button';
                delBtn.className = 'btn btn-ghost btn-sm';
                delBtn.style.padding = '4px 8px';
                delBtn.textContent = '×';
                delBtn.title = 'Remove clue row';
                delBtn.addEventListener('click', () => {
                    cat.clues.splice(clueIdx, 1);
                    renderMysteryEditor();
                });
                tdDel.appendChild(delBtn);

                tr.append(tdNum, tdCat, tdQ, tdA, tdPts, tdDD, tdDel);
                mysteryCluesBody.appendChild(tr);
            });
        });

        updateClueCounter();
    }

    function syncAndSubmit(saveAndPlay) {
        board.title = document.getElementById('gameTitleInput').value.trim() || 'Untitled Game';
        board.timer = Number(timerInput.value) || 30;
        board.dailyDoubles = Number(dailyDoublesInput.value) || 0;
        board.final = {
            category: finalCategory.value,
            clue: finalClue.value,
            answer: finalAnswer.value
        };

        document.getElementById('boardDataInput').value = JSON.stringify(board);
        document.getElementById('saveAndPlayInput').value = saveAndPlay ? '1' : '0';
        
        // Show loading animation
        Loading.show('Saving Game', 'Updating game board...');
        
        document.getElementById('editorForm').submit();
    }

    modeSelect.addEventListener('change', applyModeUI);

    document.getElementById('btnAddTeam').addEventListener('click', () => {
        board.teams.push(`Team ${board.teams.length + 1}`);
        renderTeams();
    });

    document.getElementById('btnAddCategory').addEventListener('click', () => {
        if (board.categories.length >= 6) {
            GameUI.toast('Maximum 6 categories allowed', 'error');
            return;
        }
        board.categories.push({
            name: `Category ${board.categories.length + 1}`,
            color: PALETTE[board.categories.length % PALETTE.length],
            clues: DEFAULT_POINTS.map(p => ({ id: makeId('cl'), points: p, question: '', answer: '', dd: false }))
        });
        renderCategories();
    });

    document.getElementById('btnMysteryAddCat').addEventListener('click', () => {
        board.categories.push({
            name: `Category ${board.categories.length + 1}`,
            color: PALETTE[board.categories.length % PALETTE.length],
            clues: []
        });
        renderMysteryEditor();
    });

    document.getElementById('btnMysteryAddClue').addEventListener('click', () => {
        if (!board.categories.length) {
            board.categories.push({ name: 'Category 1', color: PALETTE[0], clues: [] });
        }
        const target = board.categories[board.categories.length - 1];
        const nextPts = DEFAULT_POINTS[target.clues.length % DEFAULT_POINTS.length] || 100;
        target.clues.push({ id: makeId('cl'), points: nextPts, question: '', answer: '', dd: false });
        renderMysteryEditor();
    });

    document.getElementById('btnSave').addEventListener('click', () => syncAndSubmit(false));
    document.getElementById('btnSavePlay').addEventListener('click', () => syncAndSubmit(true));

    document.getElementById('importFile').addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('file', file);

        // Show loading overlay
        Loading.show('Importing Excel', 'Reading file and parsing questions...');

        try {
            const res = await fetch(window.importUrl, {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': GameUI.getCsrfToken(),
                    'Accept': 'application/json'
                },
                body: formData
            });
            const data = await res.json();
            
            if (!res.ok) {
                GameUI.toast(data.message || 'Import failed', 'error');
                Loading.showMessage(data.message || 'Import failed', 'error');
                return;
            }
            
            const imported = normalizeBoard(data.board || {});
            board.categories = imported.categories;
            board.teams = imported.teams;
            board.timer = imported.timer;
            board.dailyDoubles = imported.dailyDoubles;
            board.final = imported.final;
            
            if (data.board?.title) {
                document.getElementById('gameTitleInput').value = data.board.title;
            }
            
            renderAll();
            GameUI.toast('Excel imported! Click Save to persist changes.', 'success');
            Loading.showMessage(`Imported ${data.board.categories?.length || 0} categories successfully`, 'success');
        } catch (err) {
            console.error('Import error:', err);
            GameUI.toast('Failed to import Excel file', 'error');
            Loading.showMessage('Failed to import Excel file', 'error');
        } finally {
            e.target.value = '';
            Loading.hide();
        }
    });

    renderAll();
})();
</script>
@endpush
