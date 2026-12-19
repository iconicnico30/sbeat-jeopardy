<?php

namespace App\Http\Controllers;

use App\Services\BoardSpreadsheet;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

class JeopardyController extends Controller
{
    public function index()
    {
        return view('game');
    }

    /** The example board, used the first time the game opens. */
    public function sampleJson(): JsonResponse
    {
        return response()->json(BoardSpreadsheet::normalize(BoardSpreadsheet::sampleBoard()));
    }

    /** Blank, formatted workbook people fill in. */
    public function template(): StreamedResponse
    {
        return $this->download(BoardSpreadsheet::templateBoard(), 'jeopardy-template.xlsx');
    }

    /** Filled-in example workbook. */
    public function sample(): StreamedResponse
    {
        return $this->download(BoardSpreadsheet::sampleBoard(), 'jeopardy-sample.xlsx');
    }

    /** Save the board currently in the browser as a workbook, so it can be edited in Excel. */
    public function export(Request $request): StreamedResponse
    {
        $data = $request->validate([
            'title' => ['nullable', 'string', 'max:120'],
            'categories' => ['required', 'array', 'max:' . BoardSpreadsheet::MAX_CATEGORIES],
        ]);
        $board = $request->all();
        $name = Str::slug($data['title'] ?? '') ?: 'jeopardy-board';

        return $this->download($board, $name . '.xlsx');
    }

    /** Read an uploaded workbook and return the board as JSON. */
    public function import(Request $request): JsonResponse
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
            return response()->json(['message' => $result['errors'][0], 'errors' => $result['errors'], 'warnings' => $result['warnings']], 422);
        }

        return response()->json(['board' => $result['board'], 'warnings' => $result['warnings']]);
    }

    private function download(array $board, string $filename): StreamedResponse
    {
        $spreadsheet = BoardSpreadsheet::build($board);

        return response()->streamDownload(
            fn () => BoardSpreadsheet::write($spreadsheet),
            $filename,
            ['Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
        );
    }
}
