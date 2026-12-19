@extends('layouts.game')

@section('title', $game->title . ' - Play')

@push('styles')
<link rel="stylesheet" href="{{ asset('css/game-play.css') }}?v={{ filemtime(public_path('css/game-play.css')) }}">
@endpush

@section('content')
@include('partials.festive-decorations')

<!-- Animated Stage Atmosphere -->
<div class="stage-bg" aria-hidden="true">
    <div class="stage-blob stage-blob-blue"></div>
    <div class="stage-blob stage-blob-violet"></div>
    <div class="stage-blob stage-blob-gold"></div>
    <div class="stage-spotlight"></div>
    <div class="stage-particles" id="stageParticles"></div>
</div>

<!-- Urgent Timer Edge Vignette -->
<div class="edge-vignette" id="edgeVignette" aria-hidden="true"></div>

<!-- Reusable FX Layer (confetti, flying scores, ring bursts, flying crown) -->
<div class="fx-layer" id="fxLayer" aria-hidden="true"></div>

<!-- Side Panels Container -->
<div class="side-panels-container" id="sidePanelsContainer">
    <!-- Left Panel: Game Info -->
    <aside class="side-panel side-panel-left glass" id="leftPanel">
        <button type="button" class="panel-toggle" id="leftPanelToggle" aria-label="Toggle left panel">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="m15 18-6-6 6-6"/>
            </svg>
        </button>
        
        <div class="panel-content">
            <h3 class="panel-title">Game Info</h3>
            
            <div class="info-block">
                <div class="info-label">Game</div>
                <div class="info-value">{{ $game->title }}</div>
                <div class="mode-chip chip chip-sm">Classic</div>
            </div>

            <div class="info-block">
                <div class="info-label">Progress</div>
                <div class="progress-ring" id="progressRing">
                    <svg viewBox="0 0 100 100">
                        <circle class="ring-bg" cx="50" cy="50" r="45"/>
                        <circle class="ring-fill" cx="50" cy="50" r="45" id="progressCircle"/>
                    </svg>
                    <div class="ring-text" id="progressRingText">0/0</div>
                </div>
            </div>

            <div class="info-block">
                <div class="info-label">Current Turn</div>
                <div class="current-team" id="currentTeamDisplay">
                    <div class="team-avatar"></div>
                    <div class="team-name">Not started</div>
                </div>
            </div>

            <div class="info-block">
                <div class="info-label">Timer</div>
                <div class="info-value">30 seconds</div>
            </div>

            <div class="info-block">
                <div class="info-label">Shortcuts</div>
                <div class="shortcuts-mini">
                    <div class="shortcut-item"><kbd>↑↓←→</kbd> Move</div>
                    <div class="shortcut-item"><kbd>Enter</kbd> Open</div>
                    <div class="shortcut-item"><kbd>1-6</kbd> Team</div>
                    <div class="shortcut-item"><kbd>Space</kbd> Reveal</div>
                    <div class="shortcut-item"><kbd>Shift+R</kbd> Reset</div>
                    <div class="shortcut-item"><kbd>Esc</kbd> Close</div>
                </div>
            </div>
        </div>
    </aside>

    <!-- Right Panel: Live Activity -->
    <aside class="side-panel side-panel-right glass" id="rightPanel">
        <button type="button" class="panel-toggle" id="rightPanelToggle" aria-label="Toggle right panel">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="m9 18 6-6-6-6"/>
            </svg>
        </button>
        
        <div class="panel-content">
            <h3 class="panel-title">Live Activity</h3>
            
            <div class="activity-feed" id="activityFeed">
                <div class="activity-empty">No activity yet</div>
            </div>

            <h4 class="panel-subtitle">Leaderboard</h4>
            <div class="mini-leaderboard" id="miniLeaderboard">
                <div class="leaderboard-empty">No scores yet</div>
            </div>
        </div>
    </aside>
</div>

<div class="play-container" id="playContainer">
    <!-- Header -->
    <header class="play-header glass" id="playHeader">
        <div class="header-left">
            <a href="{{ route('games.index') }}" class="btn btn-ghost btn-sm header-back">← Back</a>
            <div class="title-block">
                <div class="title-row">
                    <h1 class="game-title">{{ $game->title }}</h1>
                    <span class="chip chip-good live-chip">
                        <span class="live-dot" aria-hidden="true"></span>
                        LIVE
                    </span>
                </div>
            </div>
        </div>

        <div class="header-center">
            <div class="progress-wrap" aria-label="Game progress">
                <div class="progress-track">
                    <div class="progress-fill" id="progressFill"></div>
                </div>
                <span class="progress-text" id="progressText">0 / 0 clues played</span>
            </div>
        </div>

        <div class="header-right header-actions" id="headerActions">
            <div class="help-popover-wrap">
                <button type="button" class="btn-icon btn-secondary" id="btnHelp" title="Keyboard shortcuts (?)" aria-label="Keyboard shortcuts" aria-expanded="false" aria-controls="shortcutsPopover">
                    <span class="help-q">?</span>
                </button>
                <div class="shortcuts-popover glass" id="shortcutsPopover" role="dialog" aria-label="Keyboard shortcuts" hidden>
                    <div class="shortcuts-title">Keyboard Shortcuts</div>
                    <ul class="shortcuts-list">
                        <li><kbd>↑↓←→</kbd><span>Move tile focus</span></li>
                        <li><kbd>Enter</kbd><span>Open focused tile</span></li>
                        <li><kbd>Space</kbd><span>Reveal answer</span></li>
                        <li><kbd>1</kbd>–<kbd>6</kbd><span>Select team</span></li>
                        <li><kbd>C</kbd><span>Mark Correct</span></li>
                        <li><kbd>W</kbd><span>Mark Wrong</span></li>
                        <li><kbd>Esc</kbd><span>Close overlay</span></li>
                        <li><kbd>?</kbd><span>Toggle this help</span></li>
                    </ul>
                </div>
            </div>
            <button type="button" class="btn-icon btn-secondary" id="btnFinal" title="Final Jeopardy" aria-label="Final Jeopardy">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                </svg>
            </button>
            <button type="button" class="btn-icon btn-secondary" id="btnMute" title="Toggle sound" aria-label="Toggle sound" aria-pressed="false">
                <svg id="iconSoundOn" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
                    <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
                </svg>
                <svg id="iconSoundOff" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true" hidden>
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                    <line x1="23" y1="9" x2="17" y2="15"/>
                    <line x1="17" y1="9" x2="23" y2="15"/>
                </svg>
            </button>
            <button type="button" class="btn-icon btn-secondary" id="btnFullscreen" title="Fullscreen" aria-label="Toggle fullscreen">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
                </svg>
            </button>
            <a href="{{ route('games.edit', $game) }}" class="btn btn-ghost btn-sm header-edit">Edit Game</a>
            
            <!-- Game Menu Dropdown -->
            <div class="menu-dropdown-wrap">
                <button type="button" class="btn btn-ghost btn-sm" id="btnMenu" title="Game menu" aria-label="Game menu" aria-expanded="false" aria-haspopup="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                        <circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/>
                    </svg>
                </button>
                <div class="menu-dropdown glass" id="menuDropdown" hidden>
                    <div class="menu-section">
                        <div class="menu-label">Theme</div>
                        <label class="menu-item menu-radio">
                            <input type="radio" name="theme" value="default" {{ ($game->theme ?? 'festive') === 'default' ? 'checked' : '' }}>
                            <span>Classic</span>
                        </label>
                        <label class="menu-item menu-radio">
                            <input type="radio" name="theme" value="festive" {{ ($game->theme ?? 'festive') === 'festive' ? 'checked' : '' }}>
                            <span>🎉 Festive</span>
                        </label>
                    </div>
                    <div class="menu-section">
                        <label class="menu-item menu-checkbox">
                            <input type="checkbox" id="menuEffectsToggle" checked>
                            <span>Festive effects</span>
                        </label>
                    </div>
                    <div class="menu-divider"></div>
                    <button type="button" class="menu-item menu-action" id="menuReset">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                            <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/>
                            <path d="M21 3v5h-5"/>
                            <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/>
                        </svg>
                        Reset Game
                    </button>
                </div>
            </div>
        </div>
    </header>

    <!-- Play Body: 3-column grid (side panels + board) -->
    <div class="play-body">
        <!-- Side Panels Container -->
        <div class="side-panels-container" id="sidePanelsContainer">
            <!-- Left Panel: Game Info -->
            <aside class="side-panel side-panel-left glass" id="leftPanel">
        <div class="stage-floor-glow" aria-hidden="true"></div>
        <div id="board" class="game-board" role="grid" aria-label="Jeopardy game board"></div>
        <div class="stage-reflection" aria-hidden="true"></div>
    </main>

    <!-- Scoreboard -->
    <footer id="scoreboard" class="scoreboard" aria-label="Team scoreboard"></footer>
</div>

<!-- Intro Sequence Overlay (plays once per game per session, skippable) -->
<div class="intro-overlay" id="introOverlay" role="dialog" aria-label="Game intro" hidden>
    <div class="intro-inner">
        <div class="intro-badge">SBEAT JEOPARDY</div>
        <h2 class="intro-title">{{ $game->title }}</h2>
        <p class="intro-subtitle">Get ready!</p>
        <div class="intro-countdown" id="introCountdown">
            <div class="intro-ring" id="introRing"></div>
            <span class="intro-num" id="introNum">3</span>
        </div>
        <div class="intro-skip">Click or press any key to skip</div>
    </div>
</div>

<!-- Daily Double Fullscreen Flash -->
<div class="dd-flash" id="ddFlash" aria-hidden="true"></div>

<!-- Clue Modal -->
<div class="modal clue-modal" id="clueModal" role="dialog" aria-modal="true" aria-label="Clue dialog">
    <div class="modal-backdrop"></div>
    <div class="clue-card" id="clueCard">
        <div class="clue-header">
            <span class="clue-category"></span>
            <span class="clue-value"></span>
        </div>
        <div class="clue-body">
            <div class="clue-content"></div>
        </div>
        <div class="clue-footer"></div>
    </div>
</div>

<!-- End-of-Game Celebration Overlay -->
<div class="celebration-overlay" id="celebrationOverlay" role="dialog" aria-modal="true" aria-label="Game over celebration" hidden>
    <div class="celebration-inner glass">
        <div class="winner-crown-wrap">
            <div class="winner-crown" id="winnerCrown" aria-hidden="true">👑</div>
            <div class="celebration-label">CHAMPION</div>
            <h2 class="winner-name" id="winnerName">Team</h2>
            <div class="winner-score" id="winnerScore">₱0</div>
        </div>
        <div class="podium" id="celebrationPodium"></div>
        <div class="celebration-actions">
            <button type="button" class="btn btn-primary btn-lg" id="btnPlayAgain">Play Again</button>
            <button type="button" class="btn btn-accent btn-lg" id="btnCelebrateFinal">Final Jeopardy</button>
            <a href="{{ route('games.index') }}" class="btn btn-secondary btn-lg">Back to Games</a>
        </div>
    </div>
</div>

<!-- Game data -->
@php
    $playGameData = [
        'id' => $game->id,
        'title' => $game->title,
        'board' => $game->board_data,
        'state' => $gameState,
    ];
@endphp
<script>
    window.gameData = @json($playGameData);
</script>
@endsection

@push('scripts')
<script src="{{ asset('js/game-play.js') }}?v={{ filemtime(public_path('js/game-play.js')) }}"></script>
@endpush
