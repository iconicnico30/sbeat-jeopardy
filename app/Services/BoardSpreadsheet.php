<?php

namespace App\Services;

use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Cell\DataValidation;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

/**
 * Converts a Jeopardy board between its array form (what the browser game
 * uses) and the Excel workbook people fill in.
 *
 * Board shape:
 * [
 *   'title' => string, 'seconds' => int, 'dailyDoubles' => int,
 *   'teams' => string[],
 *   'categories' => [ ['name' => string, 'clues' => [ ['points' => int, 'question' => string, 'answer' => string, 'dd' => bool] ]] ],
 *   'final' => ['category' => string, 'clue' => string, 'answer' => string, 'seconds' => int],
 * ]
 */
class BoardSpreadsheet
{
    public const MAX_CATEGORIES = 8;
    public const MAX_CLUES_PER_CATEGORY = 10;
    public const MAX_TEAMS = 8;
    private const LAST_DATA_ROW = 500;

    // ---------------------------------------------------------------- build

    public static function build(array $board): Spreadsheet
    {
        $board = self::normalize($board);

        $ss = new Spreadsheet();
        $how = $ss->getActiveSheet();
        $how->setTitle('How to use');
        $settings = $ss->createSheet();
        $settings->setTitle('Settings');
        $questions = $ss->createSheet();
        $questions->setTitle('Questions');

        self::buildHowTo($how);
        self::buildSettings($settings, $board);
        self::buildQuestions($questions, $board);

        $ss->setActiveSheetIndex(0);

        return $ss;
    }

    public static function write(Spreadsheet $ss, string $target = 'php://output'): void
    {
        (new Xlsx($ss))->save($target);
    }

    private static function buildHowTo($ws): void
    {
        $lines = [
            ['Jeopardy question sheet', 'title'],
            ['Fill in the Questions sheet, optionally change the Settings sheet, save the file, then use Import in the game.', 'text'],
            ['', 'text'],
            ['Questions sheet', 'head'],
            ['Each row is one square on the board. The columns are Category, Points, Question, Answer and Daily Double.', 'text'],
            ['Rows that share a Category name become one column on the board. Up to ' . self::MAX_CATEGORIES . ' categories and ' . self::MAX_CLUES_PER_CATEGORY . ' point values per category.', 'text'],
            ['Points must be a whole number, for example 100, 200, 300. Categories do not need the same point values.', 'text'],
            ['A row with no Question is left as an empty square.', 'text'],
            ['Type Yes in the Daily Double column to make a square a Daily Double. If no row says Yes, the game picks random squares (see Settings).', 'text'],
            ['', 'text'],
            ['Settings sheet', 'head'],
            ['Change the value in column B. Do not rename the labels in column A.', 'text'],
            ['Team names: leave unused teams blank. The game needs at least one team.', 'text'],
            ['', 'text'],
            ['Tips', 'head'],
            ['Keep questions short enough to read from the back of the room.', 'text'],
            ['Keep the Answer column for the host. Players never see it until you click Reveal answer.', 'text'],
        ];

        foreach ($lines as $i => [$text, $kind]) {
            $cell = 'A' . ($i + 1);
            $ws->setCellValue($cell, $text);
            $style = $ws->getStyle($cell);
            $style->getAlignment()->setWrapText(true)->setVertical(Alignment::VERTICAL_TOP);
            if ($kind === 'title') {
                $style->getFont()->setBold(true)->setSize(18)->getColor()->setRGB('1B2D9A');
            } elseif ($kind === 'head') {
                $style->getFont()->setBold(true)->setSize(13)->getColor()->setRGB('1B2D9A');
            }
        }
        $ws->getColumnDimension('A')->setWidth(110);
    }

    private static function buildSettings($ws, array $b): void
    {
        $headers = ['Setting', 'Value', 'Notes'];
        foreach ($headers as $i => $h) {
            $ws->setCellValue([$i + 1, 1], $h);
        }
        self::styleHeader($ws, 'A1:C1');

        $rows = [
            ['Game title', $b['title'], 'Shown at the top of the board.'],
            ['Seconds per question', $b['seconds'], 'Countdown for each clue. Use 0 to turn the timer off.'],
            ['Daily doubles', $b['dailyDoubles'], 'Random Daily Doubles to place. Only used when no row in Questions says Yes.'],
            ['Final category', $b['final']['category'], 'Optional. Leave the three Final rows blank to skip Final Jeopardy.'],
            ['Final clue', $b['final']['clue'], ''],
            ['Final answer', $b['final']['answer'], ''],
            ['Final seconds', $b['final']['seconds'], 'Thinking time for Final Jeopardy.'],
        ];
        for ($t = 0; $t < self::MAX_TEAMS; $t++) {
            $rows[] = ['Team ' . ($t + 1), $b['teams'][$t] ?? '', $t === 0 ? 'Team names. Leave unused teams blank.' : ''];
        }

        foreach ($rows as $r => $row) {
            foreach ($row as $c => $value) {
                self::put($ws, $c + 1, $r + 2, $value);
            }
        }

        $last = count($rows) + 1;
        $ws->getStyle("A2:A{$last}")->getFont()->setBold(true);
        $ws->getStyle("B2:B{$last}")->applyFromArray([
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => 'FFF8DC']],
            'borders' => ['allBorders' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => 'C9B458']]],
        ]);
        $ws->getStyle("A2:C{$last}")->getAlignment()->setWrapText(true)->setVertical(Alignment::VERTICAL_TOP);
        $ws->getStyle("C2:C{$last}")->getFont()->getColor()->setRGB('666666');
        $ws->getStyle("B2:B{$last}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_LEFT);
        $ws->getColumnDimension('A')->setWidth(24);
        $ws->getColumnDimension('B')->setWidth(44);
        $ws->getColumnDimension('C')->setWidth(64);
        $ws->freezePane('A2');
    }

    private static function buildQuestions($ws, array $b): void
    {
        foreach (['Category', 'Points', 'Question', 'Answer', 'Daily Double'] as $i => $h) {
            $ws->setCellValue([$i + 1, 1], $h);
        }
        self::styleHeader($ws, 'A1:E1');

        $row = 2;
        foreach ($b['categories'] as $cat) {
            foreach ($cat['clues'] as $clue) {
                self::put($ws, 1, $row, $cat['name']);
                self::put($ws, 2, $row, $clue['points']);
                self::put($ws, 3, $row, $clue['question']);
                self::put($ws, 4, $row, $clue['answer']);
                self::put($ws, 5, $row, $clue['dd'] ? 'Yes' : '');
                $row++;
            }
        }

        $last = self::LAST_DATA_ROW;
        $ws->getStyle("A2:E{$last}")->getAlignment()->setWrapText(true)->setVertical(Alignment::VERTICAL_TOP);
        $ws->getStyle("A2:E{$last}")->getBorders()->getAllBorders()
            ->setBorderStyle(Border::BORDER_HAIR)->getColor()->setRGB('9AA3D4');
        $ws->getStyle("B2:B{$last}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
        $ws->getStyle("E2:E{$last}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
        $ws->getColumnDimension('A')->setWidth(24);
        $ws->getColumnDimension('B')->setWidth(10);
        $ws->getColumnDimension('C')->setWidth(60);
        $ws->getColumnDimension('D')->setWidth(34);
        $ws->getColumnDimension('E')->setWidth(14);
        $ws->freezePane('A2');

        // Points: whole numbers only.
        $points = new DataValidation();
        $points->setType(DataValidation::TYPE_WHOLE)
            ->setOperator(DataValidation::OPERATOR_GREATERTHAN)
            ->setFormula1('0')
            ->setAllowBlank(true)
            ->setShowErrorMessage(true)
            ->setErrorStyle(DataValidation::STYLE_STOP)
            ->setErrorTitle('Points')
            ->setError('Enter a whole number such as 100, 200 or 300.');
        $ws->setDataValidation("B2:B{$last}", $points);

        // Daily Double: Yes or blank.
        $dd = new DataValidation();
        $dd->setType(DataValidation::TYPE_LIST)
            ->setAllowBlank(true)
            ->setShowInputMessage(false)
            ->setShowErrorMessage(true)
            ->setErrorStyle(DataValidation::STYLE_STOP)
            ->setErrorTitle('Daily Double')
            ->setError('Choose Yes or leave the cell blank.')
            ->setFormula1('"Yes"');
        $ws->setDataValidation("E2:E{$last}", $dd);
    }

    /** Write a value. Text is stored as text so a question like "=1+1" is never run as a formula. */
    private static function put($ws, int $col, int $row, mixed $value): void
    {
        if (is_int($value) || is_float($value)) {
            $ws->setCellValue([$col, $row], $value);

            return;
        }
        $ws->setCellValueExplicit([$col, $row], (string) $value, DataType::TYPE_STRING);
    }

    private static function styleHeader($ws, string $range): void
    {
        $ws->getStyle($range)->applyFromArray([
            'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '1B2D9A']],
            'alignment' => ['vertical' => Alignment::VERTICAL_CENTER],
        ]);
        $ws->getRowDimension(1)->setRowHeight(22);
    }

    // ---------------------------------------------------------------- parse

    /**
     * @return array{board: array|null, warnings: string[], errors: string[]}
     */
    public static function parse(string $path): array
    {
        $warnings = [];
        $errors = [];

        try {
            $reader = IOFactory::createReaderForFile($path, [IOFactory::READER_XLSX, IOFactory::READER_XLS]);
            $reader->setReadDataOnly(true);
            $ss = $reader->load($path);
        } catch (\Throwable $e) {
            return ['board' => null, 'warnings' => [], 'errors' => ['That file could not be read. Use the template from the game and save it as .xlsx.']];
        }

        $qs = $ss->getSheetByName('Questions');
        if (!$qs) {
            return ['board' => null, 'warnings' => [], 'errors' => ['The workbook has no sheet named "Questions". Download a fresh template and copy your rows into it.']];
        }

        // ---- settings
        $set = [];
        if ($ws = $ss->getSheetByName('Settings')) {
            foreach ($ws->toArray(null, true, false, false) as $i => $row) {
                if ($i === 0) {
                    continue;
                }
                $key = strtolower(self::str($row[0] ?? ''));
                if ($key !== '') {
                    $set[$key] = self::str($row[1] ?? '');
                }
            }
        } else {
            $warnings[] = 'No Settings sheet found, so default settings were used.';
        }

        $teams = [];
        for ($t = 1; $t <= self::MAX_TEAMS; $t++) {
            $name = $set['team ' . $t] ?? '';
            if ($name !== '') {
                $teams[] = $name;
            }
        }

        // ---- questions
        $cats = [];
        $seen = [];
        foreach ($qs->toArray(null, true, false, false) as $i => $row) {
            if ($i === 0) {
                continue;
            }
            $line = $i + 1;
            $name = self::str($row[0] ?? '');
            $pointsRaw = self::str($row[1] ?? '');
            $question = self::str($row[2] ?? '');
            $answer = self::str($row[3] ?? '');
            $ddRaw = strtolower(self::str($row[4] ?? ''));

            if ($name === '' && $pointsRaw === '' && $question === '' && $answer === '') {
                continue;
            }
            if ($name === '') {
                $warnings[] = "Row {$line} skipped: no category.";
                continue;
            }
            $points = (int) round((float) preg_replace('/[^0-9.]/', '', $pointsRaw));
            if ($points <= 0) {
                $warnings[] = "Row {$line} skipped: Points must be a number above 0.";
                continue;
            }
            $key = mb_strtolower($name) . '|' . $points;
            if (isset($seen[$key])) {
                $warnings[] = "Row {$line} skipped: {$name} already has a {$points} point square.";
                continue;
            }
            $seen[$key] = true;

            if (!isset($cats[$name])) {
                if (count($cats) >= self::MAX_CATEGORIES) {
                    $warnings[] = "Row {$line} skipped: the board holds up to " . self::MAX_CATEGORIES . " categories, so \"{$name}\" was left out.";
                    continue;
                }
                $cats[$name] = ['name' => $name, 'clues' => []];
            }
            if (count($cats[$name]['clues']) >= self::MAX_CLUES_PER_CATEGORY) {
                $warnings[] = "Row {$line} skipped: {$name} already has " . self::MAX_CLUES_PER_CATEGORY . ' squares.';
                continue;
            }
            $cats[$name]['clues'][] = [
                'points' => $points,
                'question' => $question,
                'answer' => $answer,
                'dd' => in_array($ddRaw, ['yes', 'y', 'true', '1', 'x'], true),
            ];
        }

        $filled = 0;
        foreach ($cats as &$cat) {
            usort($cat['clues'], fn ($a, $b) => $a['points'] <=> $b['points']);
            foreach ($cat['clues'] as $c) {
                if ($c['question'] !== '') {
                    $filled++;
                } else {
                    $warnings[] = "{$cat['name']} for {$c['points']} has no question and will be an empty square.";
                }
            }
        }
        unset($cat);

        if ($filled === 0) {
            return ['board' => null, 'warnings' => $warnings, 'errors' => ['No questions found. Fill in at least one Question cell on the Questions sheet.']];
        }
        if (count($teams) === 0) {
            $warnings[] = 'No team names found, so default teams were used.';
        }

        $board = self::normalize([
            'title' => $set['game title'] ?? '',
            'seconds' => $set['seconds per question'] ?? 30,
            'dailyDoubles' => $set['daily doubles'] ?? 1,
            'teams' => $teams,
            'categories' => array_values($cats),
            'final' => [
                'category' => $set['final category'] ?? '',
                'clue' => $set['final clue'] ?? '',
                'answer' => $set['final answer'] ?? '',
                'seconds' => $set['final seconds'] ?? 45,
            ],
        ]);

        return ['board' => $board, 'warnings' => $warnings, 'errors' => []];
    }

    // ------------------------------------------------------------ normalize

    /** Coerce any input into a safe, complete board array. */
    public static function normalize(array $b): array
    {
        $teams = [];
        foreach (array_slice((array) ($b['teams'] ?? []), 0, self::MAX_TEAMS) as $t) {
            $name = self::str($t);
            if ($name !== '') {
                $teams[] = mb_substr($name, 0, 40);
            }
        }
        if (!$teams) {
            $teams = ['Team 1', 'Team 2', 'Team 3', 'Team 4'];
        }

        $categories = [];
        foreach (array_slice((array) ($b['categories'] ?? []), 0, self::MAX_CATEGORIES) as $c) {
            $clues = [];
            foreach (array_slice((array) ($c['clues'] ?? []), 0, self::MAX_CLUES_PER_CATEGORY) as $q) {
                $points = (int) ($q['points'] ?? 0);
                if ($points <= 0) {
                    continue;
                }
                $clues[] = [
                    'points' => $points,
                    'question' => mb_substr(self::str($q['question'] ?? ''), 0, 600),
                    'answer' => mb_substr(self::str($q['answer'] ?? ''), 0, 300),
                    'dd' => (bool) ($q['dd'] ?? false),
                ];
            }
            usort($clues, fn ($a, $b) => $a['points'] <=> $b['points']);
            $categories[] = ['name' => mb_substr(self::str($c['name'] ?? ''), 0, 60) ?: 'Category', 'clues' => $clues];
        }

        $final = (array) ($b['final'] ?? []);

        return [
            'title' => mb_substr(self::str($b['title'] ?? ''), 0, 120) ?: 'Jeopardy',
            'seconds' => max(0, min(600, (int) ($b['seconds'] ?? 30))),
            'dailyDoubles' => max(0, min(5, (int) ($b['dailyDoubles'] ?? 1))),
            'teams' => $teams,
            'categories' => $categories,
            'final' => [
                'category' => mb_substr(self::str($final['category'] ?? ''), 0, 80),
                'clue' => mb_substr(self::str($final['clue'] ?? ''), 0, 600),
                'answer' => mb_substr(self::str($final['answer'] ?? ''), 0, 300),
                'seconds' => max(10, min(300, (int) ($final['seconds'] ?? 45))),
            ],
        ];
    }

    private static function str(mixed $v): string
    {
        if ($v === null) {
            return '';
        }
        if (is_float($v) && floor($v) === $v) {
            $v = (int) $v;
        }

        return trim((string) $v);
    }

    // ------------------------------------------------------- template/sample

    /** Blank board: 5 categories x 5 squares (100 to 500) with empty questions. */
    public static function templateBoard(): array
    {
        $cats = [];
        for ($c = 1; $c <= 5; $c++) {
            $clues = [];
            foreach ([100, 200, 300, 400, 500] as $p) {
                $clues[] = ['points' => $p, 'question' => '', 'answer' => '', 'dd' => false];
            }
            $cats[] = ['name' => "Category {$c}", 'clues' => $clues];
        }

        return [
            'title' => 'My Jeopardy Game',
            'seconds' => 30,
            'dailyDoubles' => 1,
            'teams' => ['Team 1', 'Team 2', 'Team 3', 'Team 4'],
            'categories' => $cats,
            'final' => ['category' => '', 'clue' => '', 'answer' => '', 'seconds' => 45],
        ];
    }

    /** Ready-to-play example so the game works the moment it opens. */
    public static function sampleBoard(): array
    {
        $rows = [
            'Science' => [
                [100, 'This planet is known as the Red Planet.', 'Mars'],
                [200, 'Plants take in this gas from the air for photosynthesis.', 'Carbon dioxide'],
                [300, 'The center of an atom is called this.', 'The nucleus'],
                [400, 'H2O is the chemical formula for this liquid.', 'Water'],
                [500, 'This is the hardest natural substance on Earth.', 'Diamond'],
            ],
            'Geography' => [
                [100, 'This is the longest river in the Philippines.', 'The Cagayan River'],
                [200, 'This is the largest ocean on Earth.', 'The Pacific Ocean'],
                [300, 'Mount Apo is found on this Philippine island.', 'Mindanao'],
                [400, 'Tokyo is the capital city of this country.', 'Japan'],
                [500, 'This is the coldest continent on Earth.', 'Antarctica'],
            ],
            'Math' => [
                [100, 'What is 7 times 8?', '56'],
                [200, 'A hexagon has this many sides.', '6'],
                [300, 'This is the square root of 144.', '12'],
                [400, 'The angles inside any triangle add up to this many degrees.', '180'],
                [500, 'Pi rounded to two decimal places.', '3.14'],
            ],
            'Filipino Heritage' => [
                [100, 'He is the national hero of the Philippines.', 'Jose Rizal'],
                [200, 'This is the national flower of the Philippines.', 'Sampaguita'],
                [300, 'Philippine Independence Day is celebrated on this date.', 'June 12'],
                [400, 'The Philippine flag has this many stars.', 'Three'],
                [500, 'Andres Bonifacio led this revolutionary society.', 'The Katipunan'],
            ],
            'Technology' => [
                [100, 'The "www" in a web address stands for this.', 'World Wide Web'],
                [200, 'This company makes the iPhone.', 'Apple'],
                [300, 'CPU stands for this.', 'Central Processing Unit'],
                [400, 'Computers store data in binary, which uses only these two digits.', '0 and 1'],
                [500, 'He co-founded Microsoft with Paul Allen.', 'Bill Gates'],
            ],
        ];

        $cats = [];
        foreach ($rows as $name => $clues) {
            $cats[] = [
                'name' => $name,
                'clues' => array_map(fn ($c) => ['points' => $c[0], 'question' => $c[1], 'answer' => $c[2], 'dd' => false], $clues),
            ];
        }

        return [
            'title' => 'SBEAT Day Jeopardy',
            'seconds' => 30,
            'dailyDoubles' => 1,
            'teams' => ['Team 1', 'Team 2', 'Team 3', 'Team 4'],
            'categories' => $cats,
            'final' => [
                'category' => 'World Records',
                'clue' => 'This is the highest mountain above sea level in the world.',
                'answer' => 'Mount Everest',
                'seconds' => 45,
            ],
        ];
    }
}
