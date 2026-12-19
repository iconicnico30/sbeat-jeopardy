<?php

namespace App\Http\Controllers;

use App\Models\Game;
use App\Models\GameState;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GameManagementController extends Controller
{
    /**
     * Create a new game and save it to the database
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['nullable', 'string', 'max:120'],
            'board_data' => ['required', 'array'],
            'settings' => ['nullable', 'array'],
            'host_identifier' => ['nullable', 'string', 'max:255'],
        ]);

        $game = Game::create([
            'title' => $validated['title'] ?? 'Untitled Game',
            'board_data' => $validated['board_data'],
            'settings' => $validated['settings'] ?? [],
            'host_identifier' => $validated['host_identifier'] ?? $request->ip(),
            'status' => 'setup',
        ]);

        // Create initial game state
        $teams = $validated['settings']['teams'] ?? [];
        GameState::create([
            'game_id' => $game->id,
            'teams' => $teams,
            'answered_squares' => [],
            'current_team' => null,
            'final_jeopardy_started' => false,
        ]);

        return response()->json([
            'message' => 'Game created successfully',
            'game' => $game->load('gameState'),
        ], 201);
    }

    /**
     * Get a specific game
     */
    public function show(int $id): JsonResponse
    {
        $game = Game::with('gameState')->findOrFail($id);

        return response()->json($game);
    }

    /**
     * Update game state
     */
    public function updateState(Request $request, int $id): JsonResponse
    {
        $game = Game::findOrFail($id);

        $validated = $request->validate([
            'teams' => ['nullable', 'array'],
            'answered_squares' => ['nullable', 'array'],
            'current_team' => ['nullable', 'string'],
            'final_jeopardy_started' => ['nullable', 'boolean'],
            'status' => ['nullable', 'string', 'in:setup,active,final_jeopardy,completed'],
        ]);

        if (isset($validated['status'])) {
            $game->update(['status' => $validated['status']]);
        }

        $game->gameState->update([
            'teams' => $validated['teams'] ?? $game->gameState->teams,
            'answered_squares' => $validated['answered_squares'] ?? $game->gameState->answered_squares,
            'current_team' => $validated['current_team'] ?? $game->gameState->current_team,
            'final_jeopardy_started' => $validated['final_jeopardy_started'] ?? $game->gameState->final_jeopardy_started,
        ]);

        return response()->json([
            'message' => 'Game state updated',
            'game' => $game->load('gameState'),
        ]);
    }

    /**
     * List all games for a host (JSON API)
     */
    public function index(Request $request): JsonResponse
    {
        $hostIdentifier = $request->input('host_identifier', $request->ip());

        $games = Game::with('gameState')
            ->where('host_identifier', $hostIdentifier)
            ->latest()
            ->get();

        return response()->json($games);
    }

    /**
     * Show games list page (HTML view)
     */
    public function indexView(Request $request)
    {
        $hostIdentifier = $request->ip();
        
        $query = Game::query()
            ->where('host_identifier', $hostIdentifier);
        
        // Search filter
        if ($request->has('q') && $request->q) {
            $query->where('title', 'like', '%' . $request->q . '%');
        }
        
        // Sorting
        $sort = $request->input('sort', 'newest');
        switch ($sort) {
            case 'oldest':
                $query->oldest();
                break;
            case 'az':
                $query->orderBy('title', 'asc');
                break;
            case 'newest':
            default:
                $query->latest();
                break;
        }
        
        // Add counts for categories and questions
        $games = $query->paginate(12)->withQueryString();
        
        // Calculate category and question counts from board_data
        $games->getCollection()->transform(function ($game) {
            $boardData = $game->board_data ?? [];
            $categoryCount = count($boardData);
            $questionCount = 0;
            foreach ($boardData as $category) {
                if (isset($category['clues']) && is_array($category['clues'])) {
                    $questionCount += count($category['clues']);
                }
            }
            $game->category_count = $categoryCount;
            $game->question_count = $questionCount;
            return $game;
        });
        
        return view('games.index', [
            'games' => $games,
            'search' => $request->q,
            'sort' => $sort,
        ]);
    }

    /**
     * Show game play page
     */
    public function play(int $id)
    {
        $game = Game::with('gameState')->findOrFail($id);
        
        // Load the game board with this game's data
        return view('game', [
            'game' => $game,
        ]);
    }

    /**
     * Delete a game
     */
    public function destroy(int $id): JsonResponse
    {
        $game = Game::findOrFail($id);
        
        // Simple ownership check by IP
        if ($game->host_identifier !== request()->ip()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }
        
        $game->delete();

        return response()->json(['message' => 'Game deleted successfully']);
    }
}
