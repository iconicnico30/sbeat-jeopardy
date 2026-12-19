<!DOCTYPE html>
<html lang="en" data-theme="festive" data-festive-effects="true">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>My Games - SBEAT Jeopardy</title>
    <link rel="stylesheet" href="{{ asset('css/game-base.css') }}?v={{ filemtime(public_path('css/game-base.css')) }}">
    <link rel="stylesheet" href="{{ asset('css/themes.css') }}?v={{ filemtime(public_path('css/themes.css')) }}">
    <link rel="stylesheet" href="{{ asset('css/loading.css') }}?v={{ filemtime(public_path('css/loading.css')) }}">
    <link rel="stylesheet" href="{{ asset('css/games.css') }}?v={{ filemtime(public_path('css/games.css')) }}">
</head>
<body @if(session('success')) data-flash-success="{{ session('success') }}" @endif>
    <!-- Festive Decorations Layer -->
    <div class="festive-layer" aria-hidden="true">
        <div class="festive-bunting"></div>
        <div class="festive-lights"></div>
        <div class="festive-balloons-left"></div>
        <div class="festive-balloons-right"></div>
        <div class="festive-streamers"></div>
        <div class="festive-floating-tiles"></div>
        <div class="festive-confetti-cannons"></div>
        <div class="festive-bottom-wave"></div>
        <div class="festive-card-glow"></div>
    </div>

    <!-- Modern Ambient Background -->
    <div class="ambient-bg" aria-hidden="true">
        <div class="ambient-blob blob-blue"></div>
        <div class="ambient-blob blob-violet"></div>
        <div class="ambient-sparkles">
            <span class="sparkle s1"></span>
            <span class="sparkle s2"></span>
            <span class="sparkle s3"></span>
            <span class="sparkle s4"></span>
            <span class="sparkle s5"></span>
            <span class="sparkle s6"></span>
            <span class="sparkle s7"></span>
            <span class="sparkle s8"></span>
        </div>
    </div>

    <div class="games-shell">
        <!-- Top Row: Back Button -->
        <div class="top-nav">
            <a href="{{ route('welcome') }}" class="btn-back-pill" aria-label="Back to home">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                    <path d="M19 12H5M12 19l-7-7 7-7"/>
                </svg>
                Back
            </a>
        </div>

        <!-- Centered Modern Header -->
        <header class="page-header">
            <p class="eyebrow">SBEAT JEOPARDY</p>
            <div class="title-row">
                <h1 class="page-title">My Games</h1>
                <span class="count-chip" id="gamesCountChip" data-total="{{ $games->total() }}">
                    {{ $games->total() }} {{ Str::plural('game', $games->total()) }}
                </span>
            </div>
            <p class="page-subtitle">Pick a game to play, or create a new one.</p>
        </header>

        <!-- Glass Toolbar -->
        <div class="toolbar glass">
            <form method="GET" action="{{ route('games.index') }}" class="search-form" id="searchForm">
                <input type="hidden" name="sort" value="{{ $sort }}">
                <div class="search-box">
                    <svg class="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                        <circle cx="11" cy="11" r="8"/>
                        <path d="m21 21-4.35-4.35"/>
                    </svg>
                    <input
                        type="text"
                        name="q"
                        id="searchInput"
                        placeholder="Search games... (/)"
                        value="{{ $search }}"
                        class="search-input"
                        autocomplete="off"
                        aria-label="Search games"
                    >
                    <button
                        type="button"
                        class="clear-search"
                        id="clearSearchBtn"
                        aria-label="Clear search"
                        @if(!$search) hidden @endif
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                            <path d="M18 6L6 18M6 6l12 12"/>
                        </svg>
                    </button>
                </div>
            </form>

            <div class="toolbar-right">
                <form method="GET" action="{{ route('games.index') }}" class="sort-form">
                    <input type="hidden" name="q" value="{{ $search }}">
                    <div class="select-wrap">
                        <select name="sort" class="sort-select" aria-label="Sort games" onchange="this.form.submit()">
                            <option value="newest" {{ $sort === 'newest' ? 'selected' : '' }}>Newest First</option>
                            <option value="oldest" {{ $sort === 'oldest' ? 'selected' : '' }}>Oldest First</option>
                            <option value="az" {{ $sort === 'az' ? 'selected' : '' }}>A–Z</option>
                        </select>
                        <svg class="select-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                            <path d="m6 9 6 6 6-6"/>
                        </svg>
                    </div>
                </form>

                <div class="view-toggle" role="group" aria-label="View layout">
                    <button type="button" class="toggle-btn active" id="viewGridBtn" data-view="grid" aria-label="Grid view" aria-pressed="true" title="Grid view">
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                            <rect x="3" y="3" width="7" height="7" rx="1.5"/>
                            <rect x="14" y="3" width="7" height="7" rx="1.5"/>
                            <rect x="3" y="14" width="7" height="7" rx="1.5"/>
                            <rect x="14" y="14" width="7" height="7" rx="1.5"/>
                        </svg>
                    </button>
                    <button type="button" class="toggle-btn" id="viewListBtn" data-view="list" aria-label="List view" aria-pressed="false" title="List view">
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                            <line x1="8" y1="6" x2="21" y2="6"/>
                            <line x1="8" y1="12" x2="21" y2="12"/>
                            <line x1="8" y1="18" x2="21" y2="18"/>
                            <circle cx="4" cy="6" r="1"/>
                            <circle cx="4" cy="12" r="1"/>
                            <circle cx="4" cy="18" r="1"/>
                        </svg>
                    </button>
                </div>

                <a href="{{ route('games.create') }}" class="btn-create-gold">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
                        <path d="M12 5v14M5 12h14"/>
                    </svg>
                    Create New Game
                </a>
            </div>
        </div>

        <!-- Games Grid / List -->
        @if($games->count() > 0)
            <div class="games-grid" id="gamesGrid">
                @foreach($games as $index => $game)
                    @php
                        $teamCount = is_array($game->board_data['teams'] ?? null) ? count($game->board_data['teams']) : 0;
                        $coverVariant = abs(crc32(($game->id ?? 0) . '-' . ($game->title ?? ''))) % 6;
                        $isReady = ($game->question_count ?? 0) > 0;
                    @endphp
                    <article
                        class="game-card"
                        style="--delay: {{ $index * 70 }}ms"
                        data-game-id="{{ $game->id }}"
                        data-title="{{ strtolower($game->title ?? '') }}"
                    >
                        <!-- Decorative Cover -->
                        <div class="card-cover cover-{{ $coverVariant }}">
                            <div class="cover-pattern" aria-hidden="true">
                                @for($dot = 0; $dot < 25; $dot++)
                                    <span></span>
                                @endfor
                            </div>
                            <span class="cover-watermark" aria-hidden="true">?</span>

                            <div class="cover-top">
                                <span class="status-chip {{ $isReady ? 'status-ready' : 'status-setup' }}">
                                    <span class="status-dot" aria-hidden="true"></span>
                                    {{ $isReady ? 'Ready' : 'Needs setup' }}
                                </span>

                                <div class="kebab-wrap">
                                    <button
                                        type="button"
                                        class="kebab-btn"
                                        aria-label="More actions for {{ $game->title }}"
                                        aria-haspopup="menu"
                                        aria-expanded="false"
                                    >
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                            <circle cx="12" cy="5" r="1.8"/>
                                            <circle cx="12" cy="12" r="1.8"/>
                                            <circle cx="12" cy="19" r="1.8"/>
                                        </svg>
                                    </button>
                                    <div class="kebab-menu" role="menu" hidden>
                                        <a href="{{ route('games.edit', $game->id) }}" class="kebab-item" role="menuitem">
                                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                                            </svg>
                                            Edit game
                                        </a>
                                        <button
                                            type="button"
                                            class="kebab-item kebab-danger delete-trigger"
                                            role="menuitem"
                                            data-game-id="{{ $game->id }}"
                                            data-game-title="{{ $game->title }}"
                                        >
                                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                                                <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                                            </svg>
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Card Body -->
                        <div class="card-body">
                            <h2 class="game-title" title="{{ $game->title }}">
                                {{ $game->title ?? 'Untitled Game' }}
                            </h2>

                            <div class="game-meta">
                                <span class="meta-item">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                                        <rect x="3" y="3" width="18" height="18" rx="2"/>
                                        <path d="M3 9h18M9 3v18"/>
                                    </svg>
                                    {{ $game->category_count }} {{ Str::plural('category', $game->category_count) }}
                                </span>
                                <span class="meta-item">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                                        <circle cx="12" cy="12" r="9"/>
                                        <path d="M9.5 9a2.5 2.5 0 0 1 4.9.8c0 1.6-2.4 2.1-2.4 3.7"/>
                                        <circle cx="12" cy="17" r="0.6" fill="currentColor"/>
                                    </svg>
                                    {{ $game->question_count }} {{ Str::plural('clue', $game->question_count) }}
                                </span>
                                <span class="meta-item">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                                        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                                        <circle cx="9" cy="7" r="4"/>
                                        <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
                                        <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                                    </svg>
                                    {{ $teamCount }} {{ Str::plural('team', $teamCount) }}
                                </span>
                            </div>

                            <div class="game-date">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                                    <circle cx="12" cy="12" r="10"/>
                                    <path d="M12 6v6l4 2"/>
                                </svg>
                                Created {{ $game->created_at->format('M j, Y') }}
                            </div>
                        </div>

                        <!-- Card Actions -->
                        <div class="card-actions">
                            <a href="{{ route('games.play', $game->id) }}" class="play-btn" aria-label="Play {{ $game->title }}">
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                    <path d="M8 5v14l11-7z"/>
                                </svg>
                                Play
                            </a>

                            <a href="{{ route('games.edit', $game->id) }}" class="edit-btn" aria-label="Edit {{ $game->title }}">
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                                </svg>
                                Edit
                            </a>

                            <button
                                type="button"
                                class="delete-btn delete-trigger"
                                data-game-id="{{ $game->id }}"
                                data-game-title="{{ $game->title }}"
                                aria-label="Delete {{ $game->title }}"
                                title="Delete"
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                                    <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                                    <path d="M10 11v6M14 11v6"/>
                                </svg>
                            </button>
                        </div>
                    </article>
                @endforeach

                <!-- Dashed "+ Create new game" Card -->
                <a href="{{ route('games.create') }}" class="game-card create-card" aria-label="Create new game" id="createCardTile">
                    <div class="create-card-inner">
                        <span class="create-card-plus" aria-hidden="true">
                            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                                <path d="M12 5v14M5 12h14"/>
                            </svg>
                        </span>
                        <span class="create-card-title">Create new game</span>
                        <span class="create-card-sub">Build a custom board in minutes</span>
                    </div>
                </a>
            </div>

            <!-- Instant Search No-Results State -->
            <div class="no-results glass" id="noResults" hidden>
                <p class="no-results-text">No results for "<span id="noResultsQuery"></span>"</p>
                <button type="button" class="btn-ghost-pill" id="noResultsClear">Clear search</button>
            </div>

            <!-- Pagination -->
            @if($games->hasPages())
                <div class="pagination-wrapper">
                    {{ $games->links('pagination::default') }}
                </div>
            @endif
        @else
            <!-- Empty State -->
            <div class="empty-state glass">
                <div class="empty-illustration" aria-hidden="true">
                    <svg width="160" height="118" viewBox="0 0 160 118" fill="none">
                        <rect x="4" y="4" width="152" height="110" rx="14" fill="rgba(79,124,255,0.08)" stroke="rgba(255,255,255,0.16)" stroke-width="2"/>
                        <rect x="16" y="16" width="38" height="18" rx="5" fill="rgba(79,124,255,0.35)"/>
                        <rect x="61" y="16" width="38" height="18" rx="5" fill="rgba(124,92,255,0.35)"/>
                        <rect x="106" y="16" width="38" height="18" rx="5" fill="rgba(255,200,61,0.35)"/>
                        <rect x="16" y="42" width="38" height="26" rx="6" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.1)"/>
                        <rect x="61" y="42" width="38" height="26" rx="6" fill="rgba(255,200,61,0.16)" stroke="rgba(255,200,61,0.4)"/>
                        <rect x="106" y="42" width="38" height="26" rx="6" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.1)"/>
                        <rect x="16" y="76" width="38" height="26" rx="6" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.1)"/>
                        <rect x="61" y="76" width="38" height="26" rx="6" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.1)"/>
                        <rect x="106" y="76" width="38" height="26" rx="6" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.1)"/>
                        <text x="80" y="61" text-anchor="middle" fill="#ffc83d" font-size="18" font-weight="800" font-family="Inter, sans-serif">?</text>
                    </svg>
                </div>
                <h2 class="empty-title">{{ $search ? 'No matching games' : 'No games yet' }}</h2>
                <p class="empty-text">
                    @if($search)
                        No results for "{{ $search }}". Try a different keyword or clear the filter.
                    @else
                        Create your first Jeopardy game to start hosting quiz night.
                    @endif
                </p>
                <div class="empty-actions">
                    @if($search)
                        <a href="{{ route('games.index') }}" class="btn-ghost-pill">Clear search</a>
                    @endif
                    <a href="{{ route('games.create') }}" class="btn-create-gold btn-create-lg">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
                            <path d="M12 5v14M5 12h14"/>
                        </svg>
                        Create your first game
                    </a>
                </div>
            </div>
        @endif

        @php
            // Calculate stats
            $totalGames = $games->total();
            $totalClues = $games->getCollection()->sum('question_count');
            $allTeams = collect();
            foreach($games->getCollection() as $game) {
                $teams = $game->board_data['teams'] ?? [];
                foreach($teams as $team) {
                    if (!empty($team['name'])) {
                        $allTeams->push($team['name']);
                    }
                }
            }
            $uniqueTeams = $allTeams->unique()->count();
            $lastGame = $games->getCollection()->sortByDesc('updated_at')->first();
            $lastPlayed = $lastGame ? $lastGame->updated_at->diffForHumans() : 'Never';
        @endphp

        <!-- Stats Strip -->
        <div class="stats-strip">
            <div class="stat-card glass">
                <svg class="stat-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
                </svg>
                <div class="stat-content">
                    <div class="stat-value" data-target="{{ $totalGames }}">0</div>
                    <div class="stat-label">Total Games</div>
                </div>
            </div>

            <div class="stat-card glass">
                <svg class="stat-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="9"/>
                    <path d="M9.5 9a2.5 2.5 0 0 1 4.9.8c0 1.6-2.4 2.1-2.4 3.7"/>
                    <circle cx="12" cy="17" r="0.6" fill="currentColor"/>
                </svg>
                <div class="stat-content">
                    <div class="stat-value" data-target="{{ $totalClues }}">0</div>
                    <div class="stat-label">Total Clues</div>
                </div>
            </div>

            <div class="stat-card glass">
                <svg class="stat-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                    <circle cx="9" cy="7" r="4"/>
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                    <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                </svg>
                <div class="stat-content">
                    <div class="stat-value" data-target="{{ $uniqueTeams }}">0</div>
                    <div class="stat-label">Unique Teams</div>
                </div>
            </div>

            <div class="stat-card glass">
                <svg class="stat-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M12 6v6l4 2"/>
                </svg>
                <div class="stat-content">
                    <div class="stat-value stat-value-text">{{ $lastPlayed }}</div>
                    <div class="stat-label">Last Activity</div>
                </div>
            </div>
        </div>

        <!-- Quick Start Panel -->
        <div class="quick-start-panel glass" id="quickStartPanel">
            <div class="quick-start-header">
                <h3 class="quick-start-title">How it works</h3>
                <button type="button" class="quick-start-toggle" id="quickStartToggle" aria-label="Toggle quick start panel" aria-expanded="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="m18 15-6-6-6 6"/>
                    </svg>
                </button>
            </div>
            <div class="quick-start-content" id="quickStartContent">
                <div class="quick-start-steps">
                    <div class="quick-step">
                        <div class="step-icon">
                            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                                <path d="M14 2v6h6"/>
                                <line x1="16" y1="13" x2="8" y2="13"/>
                                <line x1="16" y1="17" x2="8" y2="17"/>
                                <line x1="10" y1="9" x2="8" y2="9"/>
                            </svg>
                        </div>
                        <div class="step-number">1</div>
                        <div class="step-text">Create or import questions</div>
                    </div>

                    <svg class="step-connector" viewBox="0 0 100 2" preserveAspectRatio="none">
                        <line x1="0" y1="1" x2="100" y2="1" stroke="currentColor" stroke-width="2" stroke-dasharray="4 4"/>
                    </svg>

                    <div class="quick-step">
                        <div class="step-icon">
                            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                                <circle cx="9" cy="7" r="4"/>
                                <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                            </svg>
                        </div>
                        <div class="step-number">2</div>
                        <div class="step-text">Add your teams</div>
                    </div>

                    <svg class="step-connector" viewBox="0 0 100 2" preserveAspectRatio="none">
                        <line x1="0" y1="1" x2="100" y2="1" stroke="currentColor" stroke-width="2" stroke-dasharray="4 4"/>
                    </svg>

                    <div class="quick-step">
                        <div class="step-icon">
                            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polygon points="5 3 19 12 5 21 5 3" fill="currentColor"/>
                            </svg>
                        </div>
                        <div class="step-number">3</div>
                        <div class="step-text">Press Play</div>
                    </div>
                </div>

                <div class="quick-start-actions">
                    <a href="/sample.xlsx" class="quick-start-link">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                            <polyline points="7 10 12 15 17 10"/>
                            <line x1="12" y1="15" x2="12" y2="3"/>
                        </svg>
                        Download Excel template
                    </a>
                    <a href="{{ route('games.create') }}" class="btn-create-gold btn-sm">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path d="M12 5v14M5 12h14"/>
                        </svg>
                        Create new game
                    </a>
                </div>
            </div>
        </div>
    </div>

    <!-- Delete Confirmation Modal -->
    <div class="modal" id="deleteModal" role="dialog" aria-labelledby="modalTitle" aria-modal="true" hidden>
        <div class="modal-backdrop"></div>
        <div class="modal-content glass">
            <h2 id="modalTitle" class="modal-title">Delete '<span id="gameTitle"></span>'?</h2>
            <p class="modal-text">This removes its questions and scores. This action cannot be undone.</p>
            <div class="modal-actions">
                <button type="button" class="modal-btn cancel-btn" id="cancelDelete">Cancel</button>
                <button type="button" class="modal-btn delete-confirm-btn" id="confirmDelete">Delete</button>
            </div>
        </div>
    </div>

    <!-- Toast Notification -->
    <div class="toast" id="toast" role="status" aria-live="polite" aria-atomic="true"></div>

    <script src="{{ asset('js/loading.js') }}?v={{ filemtime(public_path('js/loading.js')) }}"></script>
    <script src="{{ asset('js/festive.js') }}?v={{ filemtime(public_path('js/festive.js')) }}"></script>
    <script src="{{ asset('js/games.js') }}?v={{ filemtime(public_path('js/games.js')) }}"></script>
</body>
</html>
