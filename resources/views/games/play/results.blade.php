@extends('layouts.game')

@section('title', $game->title . ' - Results')

@section('content')
@php
    $teams = $game->board_data['teams'] ?? ['Team 1', 'Team 2'];
    $scores = $gameState->teams['scores'] ?? array_fill(0, count($teams), 0);
    $standings = [];
    foreach ($teams as $i => $name) {
        $standings[] = [
            'name' => $name ?: 'Team ' . ($i + 1),
            'score' => (int) ($scores[$i] ?? 0),
        ];
    }
    usort($standings, fn ($a, $b) => $b['score'] <=> $a['score']);
@endphp
<div style="min-height: 100vh; display: flex; flex-direction: column; position: relative; z-index: 1;">
    <header class="header">
        <div class="flex items-center gap-4">
            <a href="{{ route('games.index') }}" class="btn btn-ghost btn-sm">← My Games</a>
            <h1 class="header-title">{{ $game->title }} — Results</h1>
        </div>
        <a href="{{ route('games.play', $game) }}" class="btn btn-secondary btn-sm">Back to Board</a>
    </header>

    <main style="flex: 1; display: flex; align-items: center; justify-content: center; padding: 2rem;">
        <div style="width: 100%; max-width: 640px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 2rem;">
            <h2 style="text-align: center; margin-bottom: 1.5rem;">Final Standings</h2>

            <div style="display: grid; gap: 0.75rem; margin-bottom: 2rem;">
                @foreach($standings as $rank => $entry)
                    <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem 1.25rem; border-radius: var(--radius); background: {{ $rank === 0 ? 'rgba(255, 200, 61, 0.14)' : 'var(--surface-dark)' }}; border: 1px solid {{ $rank === 0 ? 'var(--accent)' : 'var(--border)' }};">
                        <div style="display: flex; align-items: center; gap: 0.75rem;">
                            <span style="font-weight: 800; color: {{ $rank === 0 ? 'var(--accent)' : 'var(--text-dim)' }};">#{{ $rank + 1 }}</span>
                            <span style="font-weight: 700; font-size: 18px;">{{ $entry['name'] }}</span>
                        </div>
                        <span style="font-weight: 800; font-size: 20px; color: {{ $entry['score'] >= 0 ? 'var(--good)' : 'var(--bad)' }};">
                            {{ $entry['score'] < 0 ? '-₱' : '₱' }}{{ number_format(abs($entry['score'])) }}
                        </span>
                    </div>
                @endforeach
            </div>

            <div class="flex gap-3 justify-center">
                <a href="{{ route('games.play', $game) }}" class="btn btn-primary">Play Again</a>
                <a href="{{ route('games.index') }}" class="btn btn-secondary">All Games</a>
            </div>
        </div>
    </main>
</div>
@endsection
