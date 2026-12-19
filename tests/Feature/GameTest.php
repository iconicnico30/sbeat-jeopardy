<?php

namespace Tests\Feature;

use App\Models\Game;
use App\Services\BoardSpreadsheet;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Tests\TestCase;

class GameTest extends TestCase
{
    use RefreshDatabase;

    public $mockConsoleOutput = false;

    public function test_welcome_page_loads(): void
    {
        $this->get('/')->assertOk()->assertSee('SBEAT', false);
    }

    public function test_games_list_and_create_pages_load(): void
    {
        $this->get('/games')->assertOk();
        $this->get('/games/create')->assertOk();
    }

    public function test_can_create_edit_play_final_and_results_for_a_game(): void
    {
        $response = $this->post('/games', ['title' => 'Test Trivia']);
        $game = Game::firstOrFail();

        $response->assertRedirect(route('games.edit', $game));

        $this->get(route('games.edit', $game))->assertOk()->assertSee('Test Trivia');
        $this->get(route('games.play', $game))->assertOk()->assertSee('Test Trivia');
        $this->get(route('games.final', $game))->assertOk()->assertSee('Final Jeopardy');
        $this->get(route('games.results', $game))->assertOk()->assertSee('Final Standings');
    }

    public function test_sample_board_is_available_as_json(): void
    {
        $this->getJson('/sample.json')
            ->assertOk()
            ->assertJsonCount(5, 'categories');
    }

    public function test_template_and_sample_download_as_xlsx(): void
    {
        $game = Game::create([
            'title' => 'Sample Game',
            'host_identifier' => '127.0.0.1',
            'board_data' => BoardSpreadsheet::sampleBoard(),
            'settings' => [],
            'status' => 'setup',
        ]);

        $this->get(route('games.template', $game))->assertOk()->assertDownload('sample-game-template.xlsx');
        $this->get(route('games.export', $game))->assertOk()->assertDownload('sample-game.xlsx');
        $this->get('/sample.xlsx')->assertOk()->assertDownload('jeopardy-sample.xlsx');
    }

    public function test_sample_workbook_round_trips_through_import(): void
    {
        $game = Game::create([
            'title' => 'Import Test',
            'host_identifier' => '127.0.0.1',
            'board_data' => BoardSpreadsheet::templateBoard(),
            'settings' => [],
            'status' => 'setup',
        ]);

        $path = tempnam(sys_get_temp_dir(), 'jp') . '.xlsx';
        BoardSpreadsheet::write(BoardSpreadsheet::build(BoardSpreadsheet::sampleBoard()), $path);

        $response = $this->withHeaders(['Accept' => 'application/json'])->post(route('games.import', $game), [
            'file' => new UploadedFile($path, 'board.xlsx', null, null, true),
        ]);

        $response->assertOk()
            ->assertJsonPath('board.title', 'SBEAT Day Jeopardy')
            ->assertJsonCount(5, 'board.categories')
            ->assertJsonPath('board.categories.0.name', 'Science')
            ->assertJsonPath('board.categories.0.clues.0.question', 'This planet is known as the Red Planet.');

        @unlink($path);
    }

    public function test_blank_template_is_rejected_with_a_clear_message(): void
    {
        $game = Game::create([
            'title' => 'Blank Import Test',
            'host_identifier' => '127.0.0.1',
            'board_data' => BoardSpreadsheet::templateBoard(),
            'settings' => [],
            'status' => 'setup',
        ]);

        $path = tempnam(sys_get_temp_dir(), 'jp') . '.xlsx';
        BoardSpreadsheet::write(BoardSpreadsheet::build(BoardSpreadsheet::templateBoard()), $path);

        $this->withHeaders(['Accept' => 'application/json'])->post(route('games.import', $game), [
            'file' => new UploadedFile($path, 'blank.xlsx', null, null, true),
        ])->assertStatus(422)->assertJsonPath('message', 'No questions found. Fill in at least one Question cell on the Questions sheet.');

        @unlink($path);
    }
}
