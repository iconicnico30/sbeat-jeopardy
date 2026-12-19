<?php

namespace App\Http\Controllers;

use App\Models\Game;
use App\Services\BoardSpreadsheet;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class GameEditorController extends Controller
{
    /**
     * Show game editor
     */
    public function edit(Game $game, Request $request)
    {
        // Simple ownership check by IP
        if ($game->host_identifier !== $request->ip()) {
            abort(403, 'You do not have permission to edit this game.');
        }

        return view('games.editor.edit', compact('game'));
    }

    /**
     * Update game
     */
    public function update(Request $request, Game $game)
    {
        if ($game->host_identifier !== $request->ip()) {
            abort(403);
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'board_data' => ['required', 'json'],
            'mode' => ['nullable', 'in:classic,mystery_tile'],
            'category_display' => ['nullable', 'in:hidden,color,name'],
            'points_reveal' => ['nullable', 'in:on_open,visible'],
            'theme' => ['nullable', 'string', 'in:default,festive'],
        ]);

        $boardData = json_decode($validated['board_data'], true);

        $updatePayload = [
            'title' => $validated['title'],
            'board_data' => $boardData,
        ];
        if (isset($validated['mode'])) {
            $updatePayload['mode'] = $validated['mode'];
        }
        if (isset($validated['category_display'])) {
            $updatePayload['category_display'] = $validated['category_display'];
        }
        if (isset($validated['points_reveal'])) {
            $updatePayload['points_reveal'] = $validated['points_reveal'];
        }
        if (isset($validated['theme'])) {
            $updatePayload['theme'] = $validated['theme'];
        }

        $game->update($updatePayload);

        if ($request->has('save_and_play') && $request->input('save_and_play') == '1') {
            return redirect()->route('games.play', $game)
                ->with('success', 'Game saved successfully');
        }

        return redirect()->back()->with('success', 'Game updated successfully');
    }

    /**
     * Import from Excel
     */
    public function import(Request $request, Game $game)
    {
        $request->validate([
            'file' => ['required', 'file', 'extensions:xlsx,xls', 'max:5120'],
        ], [
            'file.required' => 'Choose an Excel file to import.',
            'file.extensions' => 'Use an Excel file (.xlsx).',
            'file.max' => 'That file is larger than 5 MB.',
        ]);

        $result = BoardSpreadsheet::parse($request->file('file')->getRealPath());

        if ($result['errors']) {
            return response()->json([
                'message' => $result['errors'][0],
                'errors' => $result['errors'],
                'warnings' => $result['warnings']
            ], 422);
        }

        return response()->json([
            'board' => $result['board'],
            'warnings' => $result['warnings']
        ]);
    }

    /**
     * Download Excel template for this game
     */
    public function template(Game $game)
    {
        $board = $game->board_data ?: BoardSpreadsheet::templateBoard();
        $spreadsheet = BoardSpreadsheet::build($board);
        
        return response()->streamDownload(
            fn () => BoardSpreadsheet::write($spreadsheet),
            Str::slug($game->title ?: 'jeopardy') . '-template.xlsx',
            ['Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
        );
    }

    /**
     * Export game as Excel
     */
    public function export(Game $game)
    {
        $board = $game->board_data ?: BoardSpreadsheet::templateBoard();
        $spreadsheet = BoardSpreadsheet::build($board);
        
        return response()->streamDownload(
            fn () => BoardSpreadsheet::write($spreadsheet),
            Str::slug($game->title ?: 'jeopardy') . '.xlsx',
            ['Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
        );
    }

    /**
     * Sample board JSON (for new games)
     */
    public function sampleJson()
    {
        return response()->json(BoardSpreadsheet::normalize(BoardSpreadsheet::sampleBoard()));
    }

    /**
     * Sample filled Excel file
     */
    public function sample()
    {
        $spreadsheet = BoardSpreadsheet::build(BoardSpreadsheet::sampleBoard());
        
        return response()->streamDownload(
            fn () => BoardSpreadsheet::write($spreadsheet),
            'jeopardy-sample.xlsx',
            ['Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
        );
    }
}
