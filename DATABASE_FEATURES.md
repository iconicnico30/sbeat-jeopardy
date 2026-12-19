# Database Features

## Overview

The Jeopardy application now supports **two modes**:

1. **Browser-only mode** (original): Games are stored only in the browser's localStorage
2. **Database mode** (new): Games are persisted to Supabase PostgreSQL database

Both modes work simultaneously - the original browser-based game continues to work exactly as before, with new API endpoints available for database persistence.

## Why Use Database Mode?

- **Persistence**: Games survive browser clears and device changes
- **Multi-device**: Access the same game from different devices
- **History**: Keep a record of all past games
- **Sharing**: Share game links with other hosts
- **Analytics**: Track game usage and statistics
- **Backup**: Automatic backup of all game data

## Architecture

### Database Schema

#### `games` table
Stores the game board and configuration:
- `id` - Unique game identifier
- `title` - Game title
- `host_identifier` - IP or user ID of the host
- `board_data` - Complete board structure (JSON)
- `settings` - Game settings (JSON)
- `status` - Current game status (setup, active, final_jeopardy, completed)
- `created_at`, `updated_at` - Timestamps

#### `game_states` table
Stores the live game state:
- `id` - Unique identifier
- `game_id` - Reference to games table
- `teams` - Team names and scores (JSON)
- `answered_squares` - Which squares have been answered (JSON)
- `current_team` - Team with current control
- `final_jeopardy_started` - Boolean flag
- `created_at`, `updated_at` - Timestamps

### Models

- `App\Models\Game` - Eloquent model for games
- `App\Models\GameState` - Eloquent model for game states

## Usage Examples

### Creating a Game

```javascript
// JavaScript fetch example
const createGame = async (boardData) => {
  const response = await fetch('/api/games', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title: 'My Trivia Night',
      board_data: boardData,
      settings: {
        timer: 30,
        teams: ['Team A', 'Team B', 'Team C']
      }
    })
  });
  
  const data = await response.json();
  console.log('Game created with ID:', data.game.id);
  return data.game;
};
```

### Loading a Game

```javascript
const loadGame = async (gameId) => {
  const response = await fetch(`/api/games/${gameId}`);
  const game = await response.json();
  
  // Apply game data to your UI
  applyBoardData(game.board_data);
  applyGameState(game.game_state);
};
```

### Updating Game State

```javascript
const updateGameState = async (gameId, stateChanges) => {
  const response = await fetch(`/api/games/${gameId}/state`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(stateChanges)
  });
  
  return await response.json();
};

// Example: Update scores after a correct answer
await updateGameState(gameId, {
  teams: updatedTeamScores,
  answered_squares: [...answeredSquares, newSquareId],
  current_team: 'Team A'
});
```

### Listing All Games

```javascript
const listMyGames = async () => {
  const response = await fetch('/api/games');
  const games = await response.json();
  
  games.forEach(game => {
    console.log(`${game.title} - ${game.status} - ${game.created_at}`);
  });
};
```

## Integration with Frontend

### Option 1: Automatic Sync (Recommended)

Add a "Save to Cloud" button that periodically syncs the browser state to the database:

```javascript
// Auto-save every 30 seconds
setInterval(() => {
  if (currentGameId) {
    const state = getBrowserGameState();
    updateGameState(currentGameId, state);
  }
}, 30000);
```

### Option 2: Manual Sync

Let users explicitly save and load games:

```javascript
// Save button
document.getElementById('saveGame').addEventListener('click', async () => {
  const state = getBrowserGameState();
  const game = await createGame(state);
  alert(`Game saved! ID: ${game.id}`);
});

// Load button
document.getElementById('loadGame').addEventListener('click', async () => {
  const gameId = prompt('Enter game ID:');
  await loadGame(gameId);
});
```

### Option 3: URL-based Game Loading

Share games via URL:

```javascript
// Check URL for game ID on page load
const urlParams = new URLSearchParams(window.location.search);
const gameId = urlParams.get('game');

if (gameId) {
  loadGame(gameId);
} else {
  // Load default or last browser game
  loadFromLocalStorage();
}
```

## Migration Path

You don't need to migrate existing games immediately. The application supports:

1. **Browser-only games** continue working as before
2. **New database games** can be created through API
3. **Hybrid approach**: Start in browser, save to database when ready

## Performance Considerations

- Database calls are async - show loading states
- Consider debouncing frequent updates
- Use optimistic UI updates
- Cache game list for better performance

## Security Considerations

- Host identifier prevents unauthorized access to other hosts' games
- Consider adding authentication for production use
- Validate all input data server-side
- Use HTTPS in production
- Configure CORS properly if frontend is on different domain

## Future Enhancements

Potential additions:
- User authentication via Supabase Auth
- Real-time multiplayer via Supabase Realtime
- Game templates library
- Statistics and leaderboards
- Game replay functionality
- Export game history
- Share games with specific users
- Public vs private games

## Testing

Test both modes:

```bash
# Test database connection
php artisan migrate:status

# Run application tests
php artisan test

# Manual API testing with curl
curl -X POST http://localhost:8000/api/games \
  -H "Content-Type: application/json" \
  -d '{"title":"Test Game","board_data":{},"settings":{}}'
```

## Rollback

If you need to disable database features:

1. Keep using the browser-only mode (no changes needed)
2. Comment out the new routes in `routes/web.php`
3. Keep original behavior intact

The original functionality remains completely unchanged!
