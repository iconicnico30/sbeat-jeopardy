<!doctype html>
<html lang="en" data-bs-theme="dark">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>Jeopardy</title>
    {{-- Bootstrap is served from /public/vendor so the game works without internet at the venue. --}}
    <link rel="stylesheet" href="{{ asset('vendor/bootstrap/bootstrap.min.css') }}">
    <link rel="stylesheet" href="{{ asset('css/game.css') }}?v={{ filemtime(public_path('css/game.css')) }}">
</head>
<body class="d-flex flex-column vh-100">
    <nav class="navbar top px-3" aria-label="Game controls">
        <h1 id="gameTitle" class="navbar-brand m-0">Jeopardy</h1>
        <div class="d-flex flex-wrap gap-2">
            <button id="btnFinal" class="btn btn-outline-warning fw-bold" type="button">Final Jeopardy</button>
            <button id="btnSetup" class="btn btn-outline-warning fw-bold" type="button">Setup</button>
            <button id="btnFull" class="btn btn-outline-light" type="button">Fullscreen</button>
        </div>
    </nav>

    <main class="flex-grow-1 px-3 pb-2">
        <div id="board" class="board h-100" aria-live="polite"></div>
    </main>

    <footer id="scores" class="scores" aria-label="Scoreboard"></footer>

    <dialog id="clueDlg" class="dlg clue" aria-label="Clue"></dialog>
    <dialog id="finalDlg" class="dlg clue" aria-label="Final Jeopardy"></dialog>
    <dialog id="setupDlg" class="dlg panel shadow" data-bs-theme="light" aria-label="Setup"></dialog>
    <dialog id="editDlg" class="dlg panel wide shadow" data-bs-theme="light" aria-label="Edit questions"></dialog>

    {{-- A popover sits in the browser's top layer, so messages show above open dialogs too. --}}
    <div id="toast" class="toast show text-bg-warning border-0" popover="manual" role="status" aria-live="polite" aria-atomic="true">
        <div id="toastBody" class="toast-body fw-bold"></div>
    </div>

    <script src="{{ asset('vendor/bootstrap/bootstrap.bundle.min.js') }}" defer></script>
    <script src="{{ asset('js/game.js') }}?v={{ filemtime(public_path('js/game.js')) }}" defer></script>
</body>
</html>