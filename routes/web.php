<?php

use App\Http\Controllers\GamesController;
use App\Http\Controllers\GameEditorController;
use App\Http\Controllers\GamePlayController;
use App\Http\Controllers\GameManagementController;
use Illuminate\Support\Facades\Route;

// ===== PUBLIC PAGES =====

// Welcome page
Route::get('/', function () {
    return view('welcome');
})->name('welcome');

// Games list
Route::get('/games', [GamesController::class, 'index'])->name('games.index');

// Create new game
Route::get('/games/create', [GamesController::class, 'create'])->name('games.create');
Route::post('/games', [GamesController::class, 'store'])->name('games.store');

// ===== PLAY MODE (read-only gameplay) =====

Route::prefix('games/{game}')->group(function () {
    Route::get('/play', [GamePlayController::class, 'play'])->name('games.play');
    Route::get('/final', [GamePlayController::class, 'final'])->name('games.final');
    Route::get('/results', [GamePlayController::class, 'results'])->name('games.results');

    // Mystery Tile endpoints
    Route::post('/reshuffle', [GamePlayController::class, 'reshuffle'])->name('games.reshuffle');
    Route::get('/tiles/{position}', [GamePlayController::class, 'openTile'])->name('games.tiles.show');

    // AJAX endpoints for play
    Route::post('/play/score', [GamePlayController::class, 'updateScore'])->name('games.play.score');
    Route::post('/play/state', [GamePlayController::class, 'updateState'])->name('games.play.state');
    
    // Theme update
    Route::post('/theme', [GamePlayController::class, 'updateTheme'])->name('games.theme.update');
});

// ===== EDIT MODE (board editing) =====

Route::prefix('games/{game}')->group(function () {
    Route::get('/edit', [GameEditorController::class, 'edit'])->name('games.edit');
    Route::put('/', [GameEditorController::class, 'update'])->name('games.update');
    Route::delete('/', [GamesController::class, 'destroy'])->name('games.destroy');

    // Excel import/export
    Route::post('/import', [GameEditorController::class, 'import'])->name('games.import');
    Route::get('/template', [GameEditorController::class, 'template'])->name('games.template');
    Route::get('/export', [GameEditorController::class, 'export'])->name('games.export');
});

// ===== LEGACY REDIRECTS =====

// Old /game route redirects to games list
Route::get('/game', function () {
    return redirect()->route('games.index');
});

// Old standalone routes (keep for backward compatibility)
Route::get('/sample.json', [GameEditorController::class, 'sampleJson']);
Route::get('/sample.xlsx', [GameEditorController::class, 'sample']);

// ===== API ENDPOINTS (for existing integrations) =====

Route::prefix('api/games')->group(function () {
    Route::get('/', [GameManagementController::class, 'index']);
    Route::post('/', [GameManagementController::class, 'store']);
    Route::get('/{id}', [GameManagementController::class, 'show']);
    Route::put('/{id}/state', [GameManagementController::class, 'updateState']);
    Route::delete('/{id}', [GameManagementController::class, 'destroy']);
});
