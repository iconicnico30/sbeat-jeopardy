<!DOCTYPE html>
<html lang="en" data-theme="{{ $game->theme ?? 'festive' }}" data-festive-effects="true">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>@yield('title', 'SBEAT Jeopardy')</title>
    
    <link rel="stylesheet" href="{{ asset('css/game-base.css') }}?v={{ filemtime(public_path('css/game-base.css')) }}">
    <link rel="stylesheet" href="{{ asset('css/themes.css') }}?v={{ filemtime(public_path('css/themes.css')) }}">
    <link rel="stylesheet" href="{{ asset('css/loading.css') }}?v={{ filemtime(public_path('css/loading.css')) }}">
    @stack('styles')
</head>
<body>
    @yield('content')
    
    <!-- Toast notification -->
    <div id="toast" class="toast" role="status" aria-live="polite" aria-atomic="true"></div>
    
    <script src="{{ asset('js/loading.js') }}?v={{ filemtime(public_path('js/loading.js')) }}"></script>
    <script src="{{ asset('js/festive.js') }}?v={{ filemtime(public_path('js/festive.js')) }}"></script>
    <script src="{{ asset('js/game-ui.js') }}?v={{ filemtime(public_path('js/game-ui.js')) }}"></script>
    @stack('scripts')
</body>
</html>
