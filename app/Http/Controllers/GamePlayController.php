<?php

namespace App\Http\Controllers;

use App\Models\Game;
use App\Models\GameState;
use Illuminate\Http\Request;

class GamePlayController extends Controller
{
    /**
     * Show game board (play mode) — renders classic or Mystery Tile based on game->mode
     */
    public function play(Game $game)
    {
        $gameState = $this->getOrCreateState($game);

        if ($game->isMysteryTile()) {
            $clues = $game->mysteryClues();
            $clueCount = count($clues);
            $ready = $clueCount === Game::MYSTERY_TILE_COUNT;

            $tileOrder = [];
            $closedTiles = [];

            if ($ready) {
                $tileOrder = $this->ensureTileOrder($game, $gameState, $clues);
                $closedTiles = $this->buildClosedTiles($game, $gameState, $clues, $tileOrder);
            }

            return view('games.play.mystery-tile', compact(
                'game',
                'gameState',
                'ready',
                'clueCount',
                'closedTiles'
            ));
        }

        return view('games.play.board', compact('game', 'gameState'));
    }

    /**
     * Return clue payload when a Mystery Tile position (0-29) is opened.
     * Points and clue text are NOT embedded in the page source.
     */
    public function openTile(Game $game, int $position)
    {
        if (!$game->isMysteryTile()) {
            abort(404);
        }

        if ($position < 0 || $position >= Game::MYSTERY_TILE_COUNT) {
            abort(404, 'Tile position out of range.');
        }

        $gameState = $this->getOrCreateState($game);
        $clues = $game->mysteryClues();

        if (count($clues) !== Game::MYSTERY_TILE_COUNT) {
            abort(404, 'Mystery Tile requires exactly 30 clues.');
        }

        $tileOrder = $this->ensureTileOrder($game, $gameState, $clues);
        $clueId = $tileOrder[$position] ?? null;

        if (!$clueId) {
            abort(404, 'Tile not found.');
        }

        $answered = $gameState->answered_squares ?? [];
        if (!empty($answered[$clueId])) {
            abort(404, 'Tile has already been used.');
        }

        $cluesById = [];
        foreach ($clues as $clue) {
            $cluesById[$clue['id']] = $clue;
        }

        if (!isset($cluesById[$clueId])) {
            abort(404, 'Clue missing from board.');
        }

        $clue = $cluesById[$clueId];

        return response()->json([
            'id' => $clue['id'],
            'position' => $position,
            'number' => $position + 1,
            'category' => $clue['category'],
            'category_color' => $clue['category_color'],
            'points' => $clue['points'],
            'question' => $clue['question'],
            'answer' => $clue['answer'],
            'daily_double' => $clue['daily_double'],
        ]);
    }

    /**
     * Server-side Fisher-Yates shuffle rebuilding tile_order.
     * Clears answered_squares and winners when reshuffling.
     */
    public function reshuffle(Game $game)
    {
        if (!$game->isMysteryTile()) {
            abort(404);
        }

        $clues = $game->mysteryClues();
        if (count($clues) !== Game::MYSTERY_TILE_COUNT) {
            return response()->json([
                'message' => 'Mystery Tile requires exactly 30 clues before reshuffling.',
            ], 422);
        }

        $gameState = $this->getOrCreateState($game);
        $newOrder = $game->shuffleTileOrder($clues);

        $teams = $gameState->teams ?? [];
        $teams['tile_order'] = $newOrder;
        $teams['winners'] = [];

        $gameState->update([
            'teams' => $teams,
            'answered_squares' => [],
        ]);

        $closedTiles = $this->buildClosedTiles($game, $gameState, $clues, $newOrder);

        return response()->json([
            'success' => true,
            'tiles' => $closedTiles,
        ]);
    }

    /**
     * Update score (AJAX)
     */
    public function updateScore(Request $request, Game $game)
    {
        $gameState = $this->getOrCreateState($game);

        $validated = $request->validate([
            'scores' => ['required', 'array'],
            'turn' => ['required', 'integer'],
        ]);

        $teams = $gameState->teams ?? [];
        $teams['scores'] = array_map(fn ($s) => max(0, (int) $s), $validated['scores']);
        $teams['turn'] = $validated['turn'];

        $gameState->update(['teams' => $teams]);

        return response()->json(['success' => true]);
    }

    /**
     * Update game state (AJAX)
     */
    public function updateState(Request $request, Game $game)
    {
        $gameState = $this->getOrCreateState($game);

        $validated = $request->validate([
            'answered_squares' => ['sometimes', 'array'],
            'current_team' => ['sometimes', 'integer'],
            'final_jeopardy_started' => ['sometimes', 'boolean'],
            'clear_tile_order' => ['sometimes', 'boolean'],
            'winners' => ['sometimes', 'array'],
        ]);

        $update = [];
        if (array_key_exists('answered_squares', $validated)) {
            $update['answered_squares'] = $validated['answered_squares'];
        }
        if (array_key_exists('current_team', $validated)) {
            $update['current_team'] = $validated['current_team'];
        }
        if (array_key_exists('final_jeopardy_started', $validated)) {
            $update['final_jeopardy_started'] = $validated['final_jeopardy_started'];
        }

        if (!empty($validated['clear_tile_order']) || array_key_exists('winners', $validated)) {
            $teams = $gameState->teams ?? [];
            if (!empty($validated['clear_tile_order'])) {
                unset($teams['tile_order']);
            }
            if (array_key_exists('winners', $validated)) {
                $teams['winners'] = $validated['winners'];
            }
            $update['teams'] = $teams;
        }

        if (!empty($update)) {
            $gameState->update($update);
        }

        return response()->json(['success' => true]);
    }

    /**
     * Update game theme (AJAX)
     */
    public function updateTheme(Request $request, Game $game)
    {
        $validated = $request->validate([
            'theme' => ['required', 'string', 'in:default,festive'],
        ]);

        $game->update(['theme' => $validated['theme']]);

        return response()->json(['success' => true]);
    }

    /**
     * Final Jeopardy view
     */
    public function final(Game $game)
    {
        return view('games.play.final', compact('game'));
    }

    /**
     * Results view
     */
    public function results(Game $game)
    {
        $gameState = $this->getOrCreateState($game);
        return view('games.play.results', compact('game', 'gameState'));
    }

    private function getOrCreateState(Game $game): GameState
    {
        return GameState::firstOrCreate(
            ['game_id' => $game->id],
            [
                'teams' => [],
                'answered_squares' => [],
                'current_team' => 0,
                'final_jeopardy_started' => false,
            ]
        );
    }

    /**
     * Ensure tile_order exists and matches current clue IDs; create it on first play.
     */
    private function ensureTileOrder(Game $game, GameState $gameState, array $clues): array
    {
        $teams = $gameState->teams ?? [];
        $existing = $teams['tile_order'] ?? null;
        $validIds = array_map(fn (array $c) => $c['id'], $clues);
        $validMap = array_flip($validIds);

        $isValid = is_array($existing)
            && count($existing) === count($validIds)
            && count(array_filter($existing, fn ($id) => isset($validMap[$id]))) === count($validIds);

        if ($isValid) {
            return array_values($existing);
        }

        $order = $game->shuffleTileOrder($clues);
        $teams['tile_order'] = $order;
        $gameState->update(['teams' => $teams]);

        return $order;
    }

    /**
     * Build safe closed-tile metadata (no question, answer, or points in page source).
     */
    private function buildClosedTiles(Game $game, GameState $gameState, array $clues, array $tileOrder): array
    {
        $cluesById = [];
        foreach ($clues as $clue) {
            $cluesById[$clue['id']] = $clue;
        }

        $answered = $gameState->answered_squares ?? [];
        $winners = $gameState->teams['winners'] ?? [];
        $catDisplay = $game->category_display ?: 'hidden';
        $tiles = [];

        foreach ($tileOrder as $pos => $clueId) {
            $clue = $cluesById[$clueId] ?? null;
            if (!$clue) {
                continue;
            }
            $tile = [
                'position' => $pos,
                'number' => $pos + 1,
                'id' => $clueId,
                'used' => !empty($answered[$clueId]),
                'winner' => $winners[$clueId] ?? null,
            ];
            if ($catDisplay === 'color' || $catDisplay === 'name') {
                $tile['category_color'] = $clue['category_color'];
            }
            if ($catDisplay === 'name') {
                $tile['category'] = $clue['category'];
            }
            $tiles[] = $tile;
        }

        return $tiles;
    }
}
