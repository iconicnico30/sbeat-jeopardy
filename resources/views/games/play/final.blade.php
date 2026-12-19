@extends('layouts.game')

@section('title', $game->title . ' - Final Jeopardy')

@section('content')
@php
    $board = $game->board_data ?? [];
    $final = $board['final'] ?? [];
@endphp
<div style="min-height: 100vh; display: flex; flex-direction: column; position: relative; z-index: 1;">
    <header class="header">
        <div class="flex items-center gap-4">
            <a href="{{ route('games.play', $game) }}" class="btn btn-ghost btn-sm">← Back to Board</a>
            <h1 class="header-title">{{ $game->title }} — Final Jeopardy</h1>
        </div>
        <a href="{{ route('games.results', $game) }}" class="btn btn-primary btn-sm">View Results →</a>
    </header>

    <main style="flex: 1; display: flex; align-items: center; justify-content: center; padding: 2rem;">
        <div style="width: 100%; max-width: 760px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 2.5rem; text-align: center;">
            <p style="color: var(--accent); font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 0.75rem;">
                {{ $final['category'] ?? 'Final Jeopardy' }}
            </p>

            <h2 style="margin-bottom: 1.5rem; font-size: clamp(22px, 3vw, 32px);">
                {{ !empty($final['clue']) ? $final['clue'] : 'No Final Jeopardy clue configured.' }}
            </h2>

            <div id="finalAnswerBox" style="display: none; margin: 1.5rem 0; padding: 1.25rem; border-radius: var(--radius); background: rgba(46, 230, 166, 0.12); border: 1px solid var(--good);">
                <div style="font-size: 13px; color: var(--good); text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 0.25rem;">Answer</div>
                <div style="font-size: 22px; font-weight: 700;">{{ $final['answer'] ?? 'No answer configured.' }}</div>
            </div>

            <div class="flex items-center justify-center gap-3" style="margin-top: 1.5rem;">
                <button type="button" id="btnRevealAnswer" class="btn btn-primary">Reveal Answer</button>
                <a href="{{ route('games.results', $game) }}" class="btn btn-secondary">Finish &amp; See Results</a>
            </div>
        </div>
    </main>
</div>
@endsection

@push('scripts')
<script>
document.getElementById('btnRevealAnswer')?.addEventListener('click', function () {
    const box = document.getElementById('finalAnswerBox');
    if (box) {
        box.style.display = 'block';
        this.style.display = 'none';
    }
});
</script>
@endpush
