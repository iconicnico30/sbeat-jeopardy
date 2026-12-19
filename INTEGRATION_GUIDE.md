# Integration Guide for Activity Feed Events

## Overview
The side panels are fully implemented and styled. To populate the activity feed, add these event dispatches to existing game logic.

## Integration Points

### 1. Classic Jeopardy (game-play.js)

#### After Opening a Clue
```javascript
// In selectSquare() or openClue() function, after a clue is opened:
if (window.GameEnhancements) {
    const totalClues = categories.reduce((sum, cat) => sum + cat.clues.length, 0);
    const played = answeredSquares.length;
    
    window.GameEnhancements.dispatchGameEvent('clue', {
        category: currentCategory,
        points: currentPoints,
        played: played,
        total: totalClues
    });
}
```

#### After Scoring (Correct/Wrong)
```javascript
// In scoreTeam() or similar, after updating scores:
if (window.GameEnhancements) {
    window.GameEnhancements.dispatchGameEvent('score', {
        team: teamNames[currentTeam],
        points: pointsAwarded, // Positive or negative
        category: currentCategory,
        teams: teamNames,
        scores: scores
    });
    
    // Also update current team display
    window.GameEnhancements.updateCurrentTeamDisplay(
        teamNames[currentTeam],
        currentTeam,
        teamColors[currentTeam]
    );
}
```

#### After Reset
```javascript
// In resetGame() function, after clearing state:
if (window.GameEnhancements) {
    window.GameEnhancements.dispatchGameEvent('reset', {
        total: totalClues,
        teams: teamNames,
        scores: scores // All zeros
    });
}
```

### 2. Mystery Tile (game-mystery.js)

#### After Opening a Tile
```javascript
// After openTile() completes or in the tile click handler:
if (window.GameEnhancements) {
    const usedCount = tiles.filter(t => t.used).length;
    
    window.GameEnhancements.dispatchGameEvent('tile', {
        number: tileNumber,
        played: usedCount,
        total: 30
    });
}
```

#### After Scoring
```javascript
// In the scoring logic (when marking correct/wrong):
if (window.GameEnhancements) {
    window.GameEnhancements.dispatchGameEvent('score', {
        team: teamNames[currentTeam],
        points: pointsAwarded,
        category: clueCategory,
        teams: teamNames,
        scores: scores
    });
}
```

#### After Reset
```javascript
// In the reset button handler (already added):
if (window.GameEnhancements) {
    window.GameEnhancements.dispatchGameEvent('reset', {
        total: 30,
        teams: teamNames,
        scores: scores
    });
}
```

#### After Reshuffle
```javascript
// In doReshuffle() function:
if (window.GameEnhancements) {
    window.GameEnhancements.addActivityItem('🔀', 'Tiles reshuffled');
}
```

## Available Functions

### window.GameEnhancements.dispatchGameEvent(type, data)
Dispatches a custom event that updates the activity feed and leaderboard.

**Types:**
- `'score'` - Team scored points (positive or negative)
  - Required: `team`, `points`, `teams`, `scores`
  - Optional: `category`
  
- `'tile'` - Mystery Tile opened
  - Required: `number`, `played`, `total`
  
- `'clue'` - Classic clue opened
  - Required: `category`, `points`, `played`, `total`
  
- `'reset'` - Game reset
  - Required: `total`
  - Optional: `teams`, `scores`

### window.GameEnhancements.updateProgressRing(played, total)
Updates the circular progress indicator.

### window.GameEnhancements.updateCurrentTeamDisplay(teamName, teamIndex, teamColor)
Updates the "Current Turn" display with team info.

### window.GameEnhancements.addActivityItem(icon, text, time)
Manually adds an activity item (for custom events).

### window.GameEnhancements.updateMiniLeaderboard(teams, scores)
Manually updates the leaderboard (usually handled by score event).

### window.GameEnhancements.resetIdleTimer()
Resets the idle animation timer (automatically called on user interaction).

## Example Implementation

```javascript
// Example: In your scoring function
function awardPoints(teamIndex, points, category) {
    // Existing scoring logic
    scores[teamIndex] += points;
    updateScoreboard();
    
    // NEW: Dispatch event for activity feed
    if (window.GameEnhancements) {
        window.GameEnhancements.dispatchGameEvent('score', {
            team: teamNames[teamIndex],
            points: points,
            category: category,
            teams: teamNames,
            scores: scores
        });
    }
}
```

## Testing

After adding the event dispatches:

1. Open a clue/tile → Should appear in activity feed
2. Mark correct/wrong → Should show "+300" or "-100" with team name
3. Watch leaderboard → Should reorder when rankings change
4. Reset game → Should show "Game reset" in feed
5. Progress ring → Should fill as clues are played

## Notes

- All integrations use `if (window.GameEnhancements)` checks to fail gracefully
- Side panels automatically hide <1500px width and in fullscreen
- Activity feed keeps last 6 items only
- Leaderboard shows top 3 teams with medals
- All animations respect prefers-reduced-motion
- Panel collapse state persists in localStorage (with try/catch)
- Idle animation (8s) pauses on any user interaction

## No Changes Needed

These existing functions are LEFT UNTOUCHED:
- All scoring logic
- All tile/clue opening logic
- All database save functions
- All route handlers
- All controller methods
- All existing animations

Only add the event dispatch calls as shown above.
