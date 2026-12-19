<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GameState extends Model
{
    protected $fillable = [
        'game_id',
        'teams',
        'answered_squares',
        'current_team',
        'final_jeopardy_started',
    ];

    protected $casts = [
        'teams' => 'array',
        'answered_squares' => 'array',
        'final_jeopardy_started' => 'boolean',
    ];

    public function game(): BelongsTo
    {
        return $this->belongsTo(Game::class);
    }
}
