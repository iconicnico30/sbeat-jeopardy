# Loading Animations Documentation

## Overview

The SBEAT Jeopardy application now includes comprehensive loading animations for all async operations, providing better user feedback and improved user experience.

---

## Files Added

### CSS
- `public/css/loading.css` - Complete loading animation styles

### JavaScript
- `public/js/loading.js` - Loading state management utility

---

## Features Implemented

### 1. Full-Screen Loading Overlay
Displays a full-screen overlay with animated spinner during long operations.

**Usage:**
```javascript
// Show loading
Loading.show('Loading', 'Please wait...');

// Hide loading
Loading.hide();
```

**Used in:**
- Excel import operations
- Save and play operations
- Reshuffle board operations
- Page reloads

---

### 2. Button Loading States
Buttons show loading spinner and become disabled during operations.

**Usage:**
```javascript
const button = document.getElementById('myButton');

// Set loading
Loading.setButtonLoading(button, true);

// Remove loading
Loading.setButtonLoading(button, false);
```

**Applied to:**
- Delete game button
- Save buttons
- Import buttons
- Reshuffle button

---

### 3. Toast-Style Loading Messages
Small notification messages that appear in top-right corner.

**Usage:**
```javascript
// Info message (with spinner)
Loading.showMessage('Processing...', 'info');

// Success message (with checkmark)
Loading.showMessage('Operation completed!', 'success');

// Error message (with X icon)
Loading.showMessage('Operation failed', 'error');
```

**Used for:**
- Quick feedback on operations
- Non-blocking notifications
- Success/error confirmations

---

### 4. Tile Loading Animation
Shimmer effect on game tiles during loading.

**Usage:**
```javascript
// Add loading
Loading.addLoadingClass(tileElement);

// Remove loading
Loading.removeLoadingClass(tileElement);
```

**Applied to:**
- Mystery Tile opening
- Classic mode tile selection
- Board tile interactions

---

### 5. Async Function Wrapper
Utility to wrap async functions with automatic loading states.

**Usage:**
```javascript
await Loading.withLoading(
    async () => {
        // Your async operation
        await fetch('/api/endpoint');
    },
    {
        showOverlay: true,
        overlayText: 'Loading',
        overlaySubtext: 'Please wait...',
        button: myButton,
        successMessage: 'Success!',
        errorMessage: 'Failed',
        onSuccess: (result) => console.log('Done'),
        onError: (error) => console.error('Error')
    }
);
```

---

## Implementation Details

### Where Loading Animations Are Applied

#### 1. Games List Page (`games.js`)
- ✅ Delete game operation
- ✅ Page reload after last game deleted
- ✅ Button loading states

#### 2. Mystery Tile Mode (`game-mystery.js`)
- ✅ Opening mystery tiles
- ✅ Reshuffle board operation
- ✅ Save state operations
- ✅ Tile loading shimmer

#### 3. Game Editor (`edit.blade.php`)
- ✅ Excel import
- ✅ Save game operation
- ✅ Save and play operation
- ✅ Form submission

#### 4. Welcome Page (`welcome.js`)
- ✅ Navigation to games list (optional)

---

## CSS Classes Available

### Loading States
```css
.loading-overlay          /* Full-screen overlay */
.loading-overlay.active   /* Active state */
.loading-content          /* Content container */
.spinner                  /* Main spinner */
.spinner-ring             /* Spinner ring element */
.loading-text             /* Primary text */
.loading-subtext          /* Secondary text */
```

### Button States
```css
.btn.loading              /* Button loading state */
.btn.loading::after       /* Spinner on button */
```

### Tile States
```css
.mystery-tile.loading     /* Mystery tile loading */
.clue-tile.loading        /* Classic tile loading */
```

### Messages
```css
.loading-messages         /* Message container */
.loading-message          /* Individual message */
.loading-message.success  /* Success variant */
.loading-message.error    /* Error variant */
```

---

## JavaScript API Reference

### Loading Object
Global `Loading` object available on `window.Loading`

#### Methods

##### `Loading.show(text, subtext)`
Show full-screen loading overlay
- **text** (string): Main loading text
- **subtext** (string): Optional subtitle

##### `Loading.hide()`
Hide full-screen loading overlay

##### `Loading.showMessage(text, type, duration)`
Show toast-style message
- **text** (string): Message text
- **type** (string): 'info', 'success', or 'error'
- **duration** (number): Display duration in ms (default 3000)

##### `Loading.setButtonLoading(button, loading, originalText)`
Set button loading state
- **button** (HTMLElement): Button element
- **loading** (boolean): true to show loading, false to hide
- **originalText** (string): Optional text to restore

##### `Loading.withLoading(asyncFn, options)`
Wrap async function with loading states
- **asyncFn** (function): Async function to execute
- **options** (object): Configuration options

##### `Loading.addLoadingClass(element, className)`
Add loading class to element
- **element** (HTMLElement): Target element
- **className** (string): Class name (default 'loading')

##### `Loading.removeLoadingClass(element, className)`
Remove loading class from element
- **element** (HTMLElement): Target element
- **className** (string): Class name (default 'loading')

---

## Animation Specifications

### Spinner
- **Size:** 60px diameter
- **Colors:** Blue (#53a8ff), Yellow (#ffc83d), Green (#2ee6a6)
- **Duration:** 1.2s rotation
- **Timing:** cubic-bezier(0.5, 0, 0.5, 1)

### Tile Shimmer
- **Effect:** Diagonal gradient sweep
- **Duration:** 1.5s
- **Direction:** 45deg angle
- **Loop:** Infinite

### Button Spinner
- **Size:** 16px (12px for small, 20px for large)
- **Duration:** 0.8s rotation
- **Style:** Partial border circle

### Messages
- **Animation:** Slide in from right
- **Duration:** 0.3s entrance
- **Timing:** cubic-bezier(0.34, 1.56, 0.64, 1)
- **Auto-hide:** 3000ms

---

## Accessibility Features

### ARIA Support
- Loading overlay has `role="status"` and `aria-live="polite"`
- Button loading states disable pointer events
- Screen reader announcements for state changes

### Keyboard Support
- Loading states don't interfere with keyboard navigation
- Focus management preserved
- Escape key still works in modals

### Reduced Motion
- Respects `prefers-reduced-motion` media query
- Simplified animations for accessibility
- Instant state changes when motion reduced

---

## Performance Considerations

### Optimizations
- CSS animations use `transform` and `opacity` (GPU accelerated)
- Minimal DOM manipulation
- Reusable elements (no repeated creation/destruction)
- Debounced state changes
- Lazy initialization

### Best Practices
- Use overlay sparingly (only for operations >500ms)
- Prefer button loading for quick operations
- Use messages for non-critical feedback
- Always hide loading states in finally blocks

---

## Examples

### Example 1: Delete Operation
```javascript
confirmBtn.addEventListener('click', async function() {
    Loading.setButtonLoading(this, true);
    
    try {
        await fetch('/api/games/123', { method: 'DELETE' });
        Loading.showMessage('Game deleted successfully', 'success');
    } catch (error) {
        Loading.showMessage('Failed to delete game', 'error');
    } finally {
        Loading.setButtonLoading(this, false);
    }
});
```

### Example 2: Import Operation
```javascript
fileInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    Loading.show('Importing', 'Reading Excel file...');
    
    try {
        const formData = new FormData();
        formData.append('file', file);
        const response = await fetch('/import', { 
            method: 'POST', 
            body: formData 
        });
        
        if (response.ok) {
            Loading.showMessage('Import successful!', 'success');
        }
    } catch (error) {
        Loading.showMessage('Import failed', 'error');
    } finally {
        Loading.hide();
    }
});
```

### Example 3: Tile Loading
```javascript
async function openTile(tileElement, position) {
    Loading.addLoadingClass(tileElement);
    
    try {
        const response = await fetch(`/tiles/${position}`);
        const data = await response.json();
        showClue(data);
    } finally {
        Loading.removeLoadingClass(tileElement);
    }
}
```

---

## Troubleshooting

### Loading doesn't hide
**Problem:** Loading overlay stays visible
**Solution:** Ensure `Loading.hide()` is in finally block

### Button stays disabled
**Problem:** Button remains disabled after operation
**Solution:** Check `Loading.setButtonLoading(button, false)` is called

### Multiple overlays
**Problem:** Multiple loading overlays appear
**Solution:** Call `Loading.hide()` before `Loading.show()`

### Animations not smooth
**Problem:** Janky animations
**Solution:** Check for heavy operations blocking main thread

---

## Browser Compatibility

### Supported Browsers
- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+

### Features Used
- CSS3 Animations
- CSS3 Transforms
- ES6 async/await
- RequestAnimationFrame
- Backdrop-filter (with fallback)

---

## Future Enhancements

### Planned Features
- [ ] Progress bars for uploads
- [ ] Skeleton loaders for content
- [ ] Animated state transitions
- [ ] Custom loading icons per operation
- [ ] Loading state presets
- [ ] Analytics integration

---

## Maintenance

### Adding New Loading States

1. **For new async operations:**
   ```javascript
   await Loading.withLoading(
       () => yourAsyncFunction(),
       { showOverlay: true, overlayText: 'Processing...' }
   );
   ```

2. **For new buttons:**
   ```javascript
   const button = document.getElementById('newButton');
   Loading.setButtonLoading(button, true);
   // ... operation
   Loading.setButtonLoading(button, false);
   ```

3. **For new page elements:**
   ```css
   .your-element.loading {
       /* Add loading styles */
   }
   ```

### Testing Checklist
- [ ] Loading shows immediately
- [ ] Loading hides on success
- [ ] Loading hides on error
- [ ] Button disabled during loading
- [ ] No double-submissions possible
- [ ] Keyboard navigation works
- [ ] Screen reader announces states
- [ ] Works with reduced motion
- [ ] Mobile responsive

---

## Credits

**Implementation:** December 2026
**Version:** 1.0
**Status:** Production Ready ✅

**Files Modified:**
- `public/css/loading.css` (new)
- `public/js/loading.js` (new)
- `public/js/games.js` (updated)
- `public/js/game-mystery.js` (updated)
- `resources/views/games/editor/edit.blade.php` (updated)
- `resources/views/layouts/game.blade.php` (updated)
- `resources/views/games/index.blade.php` (updated)
- `resources/views/welcome.blade.php` (updated)

---

**Last Updated:** December 19, 2026
**Documentation Version:** 1.0
**Status:** Complete ✅
