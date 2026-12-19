<?php

namespace App\Http\Controllers;

use App\Models\Game;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class GamesController extends Controller
{
    /**
     * Show games list
     */
    public function index(Request $request)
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
        
        $games = $query->paginate(12)->withQueryString();
        
        // Calculate category and question counts from board_data
        $games->getCollection()->transform(function ($game) {
            $boardData = $game->board_data ?? [];
            $categories = $boardData['categories'] ?? [];
            $categoryCount = count($categories);
            $questionCount = 0;
            foreach ($categories as $category) {
                if (isset($category['clues']) && is_array($category['clues'])) {
                    $questionCount += count(array_filter($category['clues'], fn($c) => !empty($c['question'])));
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
     * Show create game form
     */
    public function create()
    {
        return view('games.create');
    }

    /**
     * Store new game
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'board_data' => ['nullable', 'array'],
            'mode' => ['nullable', 'in:classic,mystery_tile'],
            'category_display' => ['nullable', 'in:hidden,color,name'],
            'points_reveal' => ['nullable', 'in:on_open,visible'],
        ]);

        $mode = $validated['mode'] ?? Game::MODE_CLASSIC;

        $game = Game::create([
            'title' => $validated['title'],
            'host_identifier' => $request->ip(),
            'board_data' => $validated['board_data'] ?? $this->getDefaultBoard($validated['title']),
            'settings' => [],
            'status' => 'setup',
            'mode' => $mode,
            'category_display' => $validated['category_display'] ?? 'hidden',
            'points_reveal' => $validated['points_reveal'] ?? ($mode === Game::MODE_MYSTERY_TILE ? 'on_open' : 'visible'),
        ]);

        return redirect()->route('games.edit', $game)->with('success', 'Game created successfully');
    }

    /**
     * Delete game
     */
    public function destroy(Game $game, Request $request)
    {
        // Check ownership
        if ($game->host_identifier !== $request->ip()) {
            abort(403, 'Unauthorized');
        }

        $game->delete();

        if ($request->expectsJson()) {
            return response()->json(['message' => 'Game deleted successfully']);
        }

        return redirect()->route('games.index')->with('success', 'Game deleted successfully');
    }

    /**
     * Default empty board structure
     */
    private function getDefaultBoard(string $title = 'New Jeopardy Game'): array
    {
        $clues = array_map(
            fn (int $points) => ['question' => '', 'answer' => '', 'points' => $points],
            [100, 200, 300, 400, 500]
        );

        return [
            'title' => $title,
            'categories' => array_map(
                fn (int $i) => [
                    'name' => 'Category ' . ($i + 1),
                    'clues' => $clues,
                ],
                range(0, 5)
            ),
            'teams' => ['Team 1', 'Team 2'],
            'timer' => 30,
            'dailyDoubles' => 2,
            'final' => [
                'category' => '',
                'clue' => '',
                'answer' => ''
            ]
        ];
    }
}
