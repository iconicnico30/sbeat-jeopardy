<!DOCTYPE html>
<html lang="en" data-theme="festive" data-festive-effects="true">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>SBEAT Jeopardy Game</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@800;900&family=Poppins:wght@700;800;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="{{ asset('css/game-base.css') }}">
    <link rel="stylesheet" href="{{ asset('css/themes.css') }}">
    <link rel="stylesheet" href="{{ asset('css/loading.css') }}">
    <link rel="stylesheet" href="{{ asset('css/welcome.css') }}">
</head>
<body>
    <!-- Light Rays -->
    <div class="light-rays">
        <div class="ray"></div>
        <div class="ray"></div>
        <div class="ray"></div>
        <div class="ray"></div>
        <div class="ray"></div>
        <div class="ray"></div>
    </div>

    <!-- Blurred Jeopardy Board -->
    <div class="jeopardy-board" id="board"></div>

    <!-- Dark Overlay Behind Title -->
    <div class="title-overlay"></div>

    <!-- Floating Question Marks -->
    <div class="floating-questions">
        <div class="question-mark">?</div>
        <div class="question-mark">?</div>
        <div class="question-mark">?</div>
        <div class="question-mark">?</div>
        <div class="question-mark">?</div>
        <div class="question-mark">?</div>
    </div>

    <!-- Sparkles -->
    <div class="sparkles" id="sparkles"></div>

    <!-- Confetti -->
    <div class="confetti" id="confetti"></div>

    <!-- Main Content -->
    <div class="content">
        <div class="title-wrapper">
            <h1 class="title">
                <span class="letter" data-letter="S">S</span><span class="letter" data-letter="B">B</span><span class="letter" data-letter="E">E</span><span class="letter" data-letter="A">A</span><span class="letter" data-letter="T">T</span>
            </h1>
            <div class="title-glow"></div>
        </div>
        
        <div class="ribbon">
            <span class="ribbon-text">JEOPARDY GAME</span>
        </div>

        <div class="play-section">
            <div class="play-button-wrapper">
                <!-- Button Glow -->
                <div class="button-glow"></div>

                <!-- Pulsing Rings -->
                <div class="pulse-ring pulse-ring-1"></div>
                <div class="pulse-ring pulse-ring-2"></div>

                <!-- Static Rings -->
                <div class="ring ring-1"></div>
                <div class="ring ring-2"></div>
                <div class="ring ring-3"></div>
                <div class="ring ring-dotted"></div>

                <!-- Play Button -->
                <button class="play-button" id="playButton" aria-label="Play SBEAT Jeopardy Game" data-route="{{ route('games.index') }}">
                    <div class="button-glint"></div>
                    <div class="play-triangle"></div>
                </button>
            </div>

            <!-- Play Now Label -->
            <div class="play-label">
                <span class="play-label-text">PLAY NOW</span>
            </div>
        </div>
    </div>

    <!-- Burst Confetti Container -->
    <div class="burst-confetti" id="burstConfetti"></div>

    <script src="{{ asset('js/loading.js') }}"></script>
    <script src="{{ asset('js/festive.js') }}"></script>
    <script src="{{ asset('js/welcome.js') }}"></script>
</body>
</html>
