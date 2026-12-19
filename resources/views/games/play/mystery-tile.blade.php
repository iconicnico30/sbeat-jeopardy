@extends('layouts.game')

@section('title', $game->title . ' - Mystery Tile')

@push('styles')
<link rel="stylesheet" href="{{ asset('css/game-play.css') }}?v={{ filemtime(public_path('css/game-play.css')) }}">
<link rel="stylesheet" href="{{ asset('css/game-mystery.css') }}?v={{ filemtime(public_path('css/game-mystery.css')) }}">
@endpush

@section('content')
<!-- Animated Stage Atmosphere (shared with Classic play mode) -->
<div class="stage-bg" aria-hidden="true">
    <div class="stage-blob stage-blob-blue"></div>
    <div class="stage-blob stage-blob-violet"></div>
    <div class="stage-blob stage-blob-gold"></div>
    <div class="stage-spotlight"></div>
    <div class="stage-particles" id="stageParticles"></div>
</div>

<!-- Urgent Timer Edge Vignette -->
<div class="edge-vignette" id="edgeVignette" aria-hidden="true"></div>

<!-- FX Layer -->
<div class="fx-layer" id="fxLayer" aria-hidden="true"></div>

<div class="play-container" id="playContainer">
    <!-- Header -->
    <header class="play-header glass" id="playHeader">
        <div class="header-left">
            <a href="{{ route('games.index') }}" class="btn btn-ghost btn-sm header-back">← Back</a>
            <div class="title-block">
                <div class="title-row">
                    <h1 class="game-title">{{ $game->title }}</h1>
                    <span class="chip mystery-chip">MYSTERY TILE</span>
                </div>
                <div class="progress-wrap" aria-label="Game progress">
                    <div class="progress-track">
                        <div class="progress-fill" id="progressFill"></div>
                    </div>
                    <span class="progress-text" id="progressText">0 / 30 tiles played</span>
                </div>
            </div>
        </div>

        <div class="header-actions" id="headerActions">
            @if($ready)
                <button type="button" class="btn btn-secondary btn-sm" id="btnReshuffle" title="Reshuffle tiles">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                        <polyline points="16 3 21 3 21 8"/>
                        <line x1="4" y1="20" x2="21" y2="3"/>
                        <polyline points="21 16 21 21 16 21"/>
                        <line x1="15" y1="15" x2="21" y2="21"/>
                        <line x1="4" y1="4" x2="9" y2="9"/>
                    </svg>
                    Reshuffle
                </button>
            @endif
            <button type="button" class="btn-icon btn-secondary" id="btnFinal" title="Final Jeopardy" aria-label="Final Jeopardy">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                </svg>
            </button>
            <button type="button" class="btn-icon btn-secondary" id="btnMute" title="Toggle sound" aria-label="Toggle sound" aria-pressed="false">
                <svg id="iconSoundOn" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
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
            <button type="button" class="btn btn-ghost btn-sm" id="btnMenu" title="Reset game" aria-label="Reset game">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/>
                </svg>
            </button>
        </div>
    </header>

    <!-- Main Board or Blocked Message -->
    <main class="board-container">
        <div class="stage-floor-glow" aria-hidden="true"></div>
        @if(!$ready)
            <div class="mystery-blocked glass">
                <div class="mystery-blocked-icon" aria-hidden="true">30</div>
                <h2>Mystery Tile needs exactly 30 clues</h2>
                <p>
                    This game currently has <strong>{{ $clueCount }}</strong> filled {{ Str::plural('clue', $clueCount) }}.
                    Add or remove clues in the editor until the total is exactly <strong>30</strong>.
                </p>
                <div class="flex gap-3 justify-center flex-wrap">
                    <a href="{{ route('games.edit', $game) }}" class="btn btn-primary">Open Editor</a>
                    <a href="{{ route('games.index') }}" class="btn btn-secondary">Back to Games</a>
                </div>
            </div>
        @else
            <div id="mysteryBoard" class="mystery-board" role="grid" aria-label="Mystery Tile 6 by 5 board"></div>
            <div class="stage-reflection" aria-hidden="true"></div>
        @endif
    </main>

    <!-- Scoreboard -->
    <footer id="scoreboard" class="scoreboard" aria-label="Team scoreboard"></footer>
</div>

<!-- Daily Double Fullscreen Flash -->
<div class="dd-flash" id="ddFlash" aria-hidden="true"></div>

<!-- Shared Clue Modal -->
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

@php
    $mysteryPayload = [
        'id' => $game->id,
        'title' => $game->title,
        'ready' => $ready,
        'clueCount' => $clueCount,
        'categoryDisplay' => $game->category_display ?: 'hidden',
        'pointsReveal' => $game->points_reveal ?: 'on_open',
        'timer' => (int) ($game->board_data['timer'] ?? 30),
        'teams' => $game->board_data['teams'] ?? ['Team 1', 'Team 2'],
        'scores' => $gameState->teams['scores'] ?? [],
        'turn' => (int) ($gameState->teams['turn'] ?? 0),
        'winners' => $gameState->teams['winners'] ?? [],
        'finalDone' => (bool) $gameState->final_jeopardy_started,
        'tiles' => $closedTiles,
        'urls' => [
            'tileBase' => url("/games/{$game->id}/tiles"),
            'reshuffle' => route('games.reshuffle', $game),
            'state' => route('games.play.state', $game),
            'score' => route('games.play.score', $game),
            'final' => route('games.final', $game),
        ],
    ];
@endphp
<script>
    window.mysteryData = @json($mysteryPayload);
</script>
@endsection

@push('scripts')
<script src="{{ asset('js/game-mystery.js') }}?v={{ filemtime(public_path('js/game-mystery.js')) }}"></script>
@endpush
