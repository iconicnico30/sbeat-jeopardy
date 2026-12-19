<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Game extends Model
{
    public const MODE_CLASSIC = 'classic';
    public const MODE_MYSTERY_TILE = 'mystery_tile';
    public const MYSTERY_TILE_COUNT = 30;

    public const CATEGORY_PALETTE = [
        '#4f7cff', // Brand blue
        '#8b5cf6', // Violet
        '#14b8a6', // Teal
        '#ec4899', // Pink
        '#f59e0b', // Amber
        '#38bdf8', // Sky
    ];

    protected $fillable = [
        'title',
        'host_identifier',
        'board_data',
        'settings',
        'status',
        'mode',
        'category_display',
        'points_reveal',
        'theme',
    ];

    protected $casts = [
        'board_data' => 'array',
        'settings' => 'array',
    ];

    public function gameState(): HasOne
    {
        return $this->hasOne(GameState::class);
    }

    public function isMysteryTile(): bool
    {
        return $this->mode === self::MODE_MYSTERY_TILE;
    }

    /**
     * Flatten board_data categories/clues into a list of playable Mystery Tile clues
     * with stable IDs and category colors.
     */
    public function mysteryClues(): array
    {
        $board = $this->board_data ?? [];
        $categories = $board['categories'] ?? [];
        $clues = [];
        $seq = 1;

        foreach ($categories as $catIdx => $cat) {
            $catName = trim((string) ($cat['name'] ?? 'Category ' . ($catIdx + 1)));
            $catColor = $cat['color'] ?? self::CATEGORY_PALETTE[$catIdx % count(self::CATEGORY_PALETTE)];
            foreach (($cat['clues'] ?? []) as $clueIdx => $clue) {
                $question = trim((string) ($clue['question'] ?? ''));
                if ($question === '') {
                    continue;
                }
                $id = isset($clue['id']) && $clue['id'] !== ''
                    ? (string) $clue['id']
                    : "c{$catIdx}_{$clueIdx}_{$seq}";
                $clues[] = [
                    'id' => $id,
                    'category' => $catName,
                    'category_index' => $catIdx,
                    'category_color' => $catColor,
                    'points' => (int) ($clue['points'] ?? 100),
                    'question' => $question,
                    'answer' => (string) ($clue['answer'] ?? ''),
                    'daily_double' => !empty($clue['dd']) || !empty($clue['dailyDouble']) || !empty($clue['daily_double']),
                ];
                $seq++;
            }
        }

        return $clues;
    }

    /**
     * Server-side Fisher-Yates shuffle returning an array of clue IDs by board position.
     */
    public function shuffleTileOrder(array $clues): array
    {
        $ids = array_values(array_map(fn (array $c) => $c['id'], $clues));
        $count = count($ids);
        for ($i = $count - 1; $i > 0; $i--) {
            $j = random_int(0, $i);
            $tmp = $ids[$i];
            $ids[$i] = $ids[$j];
            $ids[$j] = $tmp;
        }
        return $ids;
    }
}
