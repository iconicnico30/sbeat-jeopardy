@extends('layouts.game')

@section('title', 'Create New Game')

@section('content')
<div style="min-height: 100vh; display: flex; flex-direction: column; position: relative; z-index: 1;">
    <header class="header">
        <div class="flex items-center gap-4">
            <a href="{{ route('games.index') }}" class="btn btn-ghost btn-sm">← Back</a>
            <h1 class="header-title">Create New Game</h1>
        </div>
    </header>

    <div style="flex: 1; display: flex; align-items: center; justify-content: center; padding: 2rem;">
        <div style="width: 100%; max-width: 680px;">
            <form method="POST" action="{{ route('games.store') }}" class="glass" style="border-radius: var(--radius-lg); padding: 2rem;">
                @csrf

                <div style="margin-bottom: 1.5rem;">
                    <label class="label" for="title">Game Title *</label>
                    <input
                        type="text"
                        name="title"
                        id="title"
                        class="input"
                        required
                        maxlength="150"
                        placeholder="e.g., Science Trivia Night"
                        value="{{ old('title') }}"
                        autofocus
                    >
                    @error('title')
                        <p style="color: var(--bad); font-size: 14px; margin-top: 0.5rem;">{{ $message }}</p>
                    @enderror
                </div>

                <!-- Game Mode Selector -->
                <div style="margin-bottom: 1.5rem;">
                    <label class="label">Game Mode</label>
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.75rem;">
                        <label style="display: flex; flex-direction: column; gap: 0.35rem; padding: 1rem; border-radius: 14px; background: var(--surface); border: 1.5px solid var(--border); cursor: pointer;" id="modeCardClassic">
                            <div style="display: flex; align-items: center; gap: 0.5rem; font-weight: 800; color: var(--text);">
                                <input type="radio" name="mode" value="classic" {{ old('mode', 'classic') === 'classic' ? 'checked' : '' }}>
                                Classic Jeopardy
                            </div>
                            <span style="font-size: 13px; color: var(--text-dim);">Category columns with visible point values.</span>
                        </label>

                        <label style="display: flex; flex-direction: column; gap: 0.35rem; padding: 1rem; border-radius: 14px; background: var(--surface); border: 1.5px solid var(--border); cursor: pointer;" id="modeCardMystery">
                            <div style="display: flex; align-items: center; gap: 0.5rem; font-weight: 800; color: var(--accent);">
                                <input type="radio" name="mode" value="mystery_tile" {{ old('mode') === 'mystery_tile' ? 'checked' : '' }}>
                                Mystery Tile (30 Tiles)
                            </div>
                            <span style="font-size: 13px; color: var(--text-dim);">6×5 shuffled numbered tiles (1–30). Points reveal on open.</span>
                        </label>
                    </div>
                </div>

                <!-- Mystery Tile Options -->
                <div id="mysteryOptions" style="display: none; margin-bottom: 1.75rem; padding: 1rem; border-radius: 14px; background: rgba(79, 124, 255, 0.08); border: 1px solid rgba(79, 124, 255, 0.25);">
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
                        <div>
                            <label class="label" for="categoryDisplay">Category Display</label>
                            <select name="category_display" id="categoryDisplay" class="select">
                                <option value="hidden" {{ old('category_display', 'hidden') === 'hidden' ? 'selected' : '' }}>Hidden until opened</option>
                                <option value="color" {{ old('category_display') === 'color' ? 'selected' : '' }}>Number + colored dot/border</option>
                                <option value="name" {{ old('category_display') === 'name' ? 'selected' : '' }}>Number + small category name</option>
                            </select>
                        </div>
                        <div>
                            <label class="label" for="pointsReveal">Points Reveal</label>
                            <select name="points_reveal" id="pointsReveal" class="select">
                                <option value="on_open" {{ old('points_reveal', 'on_open') === 'on_open' ? 'selected' : '' }}>After choosing a tile</option>
                                <option value="visible" {{ old('points_reveal') === 'visible' ? 'selected' : '' }}>Visible on tiles</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div style="margin-bottom: 1.75rem;">
                    <p style="color: var(--text-dim); font-size: 14px;">
                        You'll be able to add categories, questions, and configure teams after creating the game. You can switch modes anytime without losing questions.
                    </p>
                </div>

                <div class="flex gap-3">
                    <button type="submit" class="btn btn-primary" style="flex: 1;">
                        Create Game →
                    </button>
                    <a href="{{ route('games.index') }}" class="btn btn-secondary">Cancel</a>
                </div>
            </form>
        </div>
    </div>
</div>

<script>
(() => {
    const radios = document.querySelectorAll('input[name="mode"]');
    const mysteryOpts = document.getElementById('mysteryOptions');
    const cardClassic = document.getElementById('modeCardClassic');
    const cardMystery = document.getElementById('modeCardMystery');

    function sync() {
        const selected = document.querySelector('input[name="mode"]:checked')?.value || 'classic';
        const isMystery = selected === 'mystery_tile';
        mysteryOpts.style.display = isMystery ? 'block' : 'none';
        cardClassic.style.borderColor = !isMystery ? 'var(--brand)' : 'var(--border)';
        cardMystery.style.borderColor = isMystery ? 'var(--accent)' : 'var(--border)';
    }

    radios.forEach(r => r.addEventListener('change', sync));
    sync();
})();
</script>
@endsection
