// Games List Page JavaScript
(function() {
    'use strict';

    const VIEW_STORAGE_KEY = 'jeopardy-games-view';

    function safeGet(key) {
        try {
            return localStorage.getItem(key);
        } catch (e) {
            return null;
        }
    }

    function safeSet(key, val) {
        try {
            localStorage.setItem(key, val);
        } catch (e) {
            // Storage unavailable
        }
    }

    // Toast notification
    let toastTimer = null;
    function showToast(message, isError = false) {
        const toast = document.getElementById('toast');
        if (!toast) return;
        if (toastTimer) clearTimeout(toastTimer);
        toast.textContent = message;
        toast.className = `toast show ${isError ? 'toast-error' : 'toast-success'}`;
        toastTimer = setTimeout(() => {
            toast.classList.remove('show');
        }, 3200);
    }

    // Update games count chip
    function updateCountChip(delta) {
        const chip = document.getElementById('gamesCountChip');
        if (!chip) return;
        const next = Math.max(0, (parseInt(chip.dataset.total, 10) || 0) + delta);
        chip.dataset.total = String(next);
        chip.textContent = `${next} ${next === 1 ? 'game' : 'games'}`;
    }

    // Instant client-side search filter
    const searchInput = document.getElementById('searchInput');
    const clearSearchBtn = document.getElementById('clearSearchBtn');
    const gamesGrid = document.getElementById('gamesGrid');
    const noResults = document.getElementById('noResults');
    const noResultsQuery = document.getElementById('noResultsQuery');
    const noResultsClear = document.getElementById('noResultsClear');
    const createCardTile = document.getElementById('createCardTile');

    function filterCards() {
        if (!searchInput) return;
        const raw = searchInput.value.trim();
        const query = raw.toLowerCase();

        if (clearSearchBtn) clearSearchBtn.hidden = raw.length === 0;

        if (!gamesGrid) return;
        const cards = gamesGrid.querySelectorAll('.game-card:not(.create-card)');
        let visibleCount = 0;

        cards.forEach(card => {
            const title = (card.dataset.title || card.querySelector('.game-title')?.textContent || '').toLowerCase();
            const match = !query || title.includes(query);
            card.hidden = !match;
            if (match) visibleCount++;
        });

        if (createCardTile) {
            createCardTile.hidden = Boolean(query && visibleCount === 0);
        }

        if (noResults && noResultsQuery) {
            const showEmpty = Boolean(query && visibleCount === 0);
            noResults.hidden = !showEmpty;
            noResultsQuery.textContent = raw;
        }
    }

    if (searchInput) {
        searchInput.addEventListener('input', filterCards);
    }

    function clearSearch() {
        if (!searchInput) return;
        searchInput.value = '';
        filterCards();
        // If page was loaded with a server query param, reset URL
        if (window.location.search.includes('q=')) {
            const url = new URL(window.location.href);
            url.searchParams.delete('q');
            window.location.href = url.toString();
            return;
        }
        searchInput.focus();
    }

    clearSearchBtn?.addEventListener('click', clearSearch);
    noResultsClear?.addEventListener('click', clearSearch);

    // Keyboard shortcuts: "/" or Ctrl+K / Cmd+K focuses search
    document.addEventListener('keydown', function(e) {
        const tag = document.activeElement?.tagName;
        const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            searchInput?.focus();
            searchInput?.select();
            return;
        }

        if (e.key === '/' && !typing && !deleteModal?.classList.contains('active')) {
            e.preventDefault();
            searchInput?.focus();
        }
    });

    // Grid / List view toggle
    const viewGridBtn = document.getElementById('viewGridBtn');
    const viewListBtn = document.getElementById('viewListBtn');

    function applyView(mode) {
        const isList = mode === 'list';
        gamesGrid?.classList.toggle('view-list', isList);
        if (viewGridBtn) {
            viewGridBtn.classList.toggle('active', !isList);
            viewGridBtn.setAttribute('aria-pressed', String(!isList));
        }
        if (viewListBtn) {
            viewListBtn.classList.toggle('active', isList);
            viewListBtn.setAttribute('aria-pressed', String(isList));
        }
        safeSet(VIEW_STORAGE_KEY, isList ? 'list' : 'grid');
    }

    viewGridBtn?.addEventListener('click', () => applyView('grid'));
    viewListBtn?.addEventListener('click', () => applyView('list'));

    // Kebab menus
    function closeAllKebabs(except = null) {
        document.querySelectorAll('.kebab-menu').forEach(menu => {
            if (menu === except) return;
            menu.hidden = true;
            const btn = menu.closest('.kebab-wrap')?.querySelector('.kebab-btn');
            if (btn) btn.setAttribute('aria-expanded', 'false');
        });
    }

    document.querySelectorAll('.kebab-btn').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.stopPropagation();
            const menu = this.closest('.kebab-wrap')?.querySelector('.kebab-menu');
            if (!menu) return;
            const willOpen = menu.hidden;
            closeAllKebabs(menu);
            menu.hidden = !willOpen;
            this.setAttribute('aria-expanded', String(willOpen));
        });
    });

    document.addEventListener('click', function(e) {
        if (!e.target.closest('.kebab-wrap')) {
            closeAllKebabs();
        }
    });

    // Delete Modal
    const deleteModal = document.getElementById('deleteModal');
    const modalBackdrop = deleteModal?.querySelector('.modal-backdrop');
    const cancelBtn = document.getElementById('cancelDelete');
    const confirmBtn = document.getElementById('confirmDelete');
    const gameTitleSpan = document.getElementById('gameTitle');
    let currentGameId = null;
    let lastTriggerEl = null;

    function openModal(gameId, gameTitle, triggerEl = null) {
        if (!deleteModal) return;
        currentGameId = gameId;
        lastTriggerEl = triggerEl;
        if (gameTitleSpan) gameTitleSpan.textContent = gameTitle || 'this game';
        deleteModal.hidden = false;
        deleteModal.classList.add('active');
        cancelBtn?.focus();
        document.body.style.overflow = 'hidden';
    }

    function closeModal() {
        if (!deleteModal) return;
        deleteModal.classList.remove('active');
        deleteModal.hidden = true;
        currentGameId = null;
        document.body.style.overflow = '';
        if (lastTriggerEl && document.body.contains(lastTriggerEl)) {
            lastTriggerEl.focus();
        }
        lastTriggerEl = null;
    }

    // Delete trigger handlers (both action bar button and kebab menu item)
    document.querySelectorAll('.delete-trigger').forEach(button => {
        button.addEventListener('click', function(e) {
            e.stopPropagation();
            closeAllKebabs();
            const gameId = this.getAttribute('data-game-id');
            const gameTitle = this.getAttribute('data-game-title');
            openModal(gameId, gameTitle, this);
        });
    });

    cancelBtn?.addEventListener('click', closeModal);
    modalBackdrop?.addEventListener('click', closeModal);

    // Escape key closes kebab menus and modal
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeAllKebabs();
            if (deleteModal?.classList.contains('active')) {
                closeModal();
            }
        }
    });

    // Focus trap in delete modal
    if (deleteModal) {
        deleteModal.addEventListener('keydown', function(e) {
            if (!this.classList.contains('active') || e.key !== 'Tab') return;
            const focusable = Array.from(this.querySelectorAll('button:not([disabled])'));
            if (!focusable.length) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (e.shiftKey) {
                if (document.activeElement === first) {
                    e.preventDefault();
                    last.focus();
                }
            } else if (document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        });
    }

    // Confirm delete
    if (confirmBtn) {
        confirmBtn.addEventListener('click', async function() {
            if (!currentGameId) return;
            const targetId = currentGameId;
            
            // Show loading state on button
            Loading.setButtonLoading(this, true);
            this.textContent = 'Deleting...';

            try {
                const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content || '';
                const response = await fetch(`/api/games/${targetId}`, {
                    method: 'DELETE',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRF-TOKEN': csrfToken,
                        'Accept': 'application/json',
                    },
                });

                if (response.ok) {
                    closeModal();
                    showToast('Game deleted successfully');
                    updateCountChip(-1);

                    const card = document.querySelector(`.game-card[data-game-id="${targetId}"]`);
                    if (card) {
                        card.style.opacity = '0';
                        card.style.transform = 'scale(0.9)';
                        setTimeout(() => {
                            card.remove();
                            const remaining = document.querySelectorAll('.game-card:not(.create-card)');
                            if (remaining.length === 0) {
                                setTimeout(() => {
                                    Loading.show('Refreshing', 'Reloading games list...');
                                    window.location.reload();
                                }, 400);
                            } else {
                                filterCards();
                            }
                        }, 260);
                    }
                } else {
                    const data = await response.json().catch(() => ({}));
                    showToast(data.message || 'Failed to delete game', true);
                    closeModal();
                }
            } catch (error) {
                console.error('Error deleting game:', error);
                showToast('Failed to delete game', true);
                closeModal();
            } finally {
                Loading.setButtonLoading(this, false);
                this.textContent = 'Delete';
            }
        });
    }

    // Initialize
    function init() {
        const savedView = safeGet(VIEW_STORAGE_KEY);
        if (savedView === 'list') {
            applyView('list');
        }
        const flash = document.body.getAttribute('data-flash-success');
        if (flash) {
            showToast(flash, false);
        }
        filterCards();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // ============================================
    // PAGE ENHANCEMENTS
    // ============================================

    // Stat counter animation
    function animateStats() {
        const stats = document.querySelectorAll('.stat-value[data-target]');
        stats.forEach(stat => {
            const target = parseInt(stat.dataset.target) || 0;
            const duration = 600;
            const start = 0;
            const startTime = performance.now();

            function update(currentTime) {
                const elapsed = currentTime - startTime;
                const progress = Math.min(elapsed / duration, 1);
                const eased = 1 - Math.pow(1 - progress, 3); // Ease out cubic
                const current = Math.floor(start + (target - start) * eased);
                stat.textContent = current;

                if (progress < 1) {
                    requestAnimationFrame(update);
                } else {
                    stat.textContent = target;
                }
            }

            requestAnimationFrame(update);
        });
    }

    // Quick start panel toggle
    function initQuickStartPanel() {
        const panel = document.getElementById('quickStartPanel');
        const toggle = document.getElementById('quickStartToggle');
        
        if (!panel || !toggle) return;

        try {
            const collapsed = safeGet('quickstart-collapsed') === 'true';
            if (collapsed) {
                panel.classList.add('collapsed');
                toggle.setAttribute('aria-expanded', 'false');
            }
        } catch (e) {
            console.warn('Quick start state not loaded');
        }

        toggle.addEventListener('click', () => {
            const isCollapsed = panel.classList.toggle('collapsed');
            toggle.setAttribute('aria-expanded', !isCollapsed);
            try {
                safeSet('quickstart-collapsed', isCollapsed);
            } catch (e) {
                // Storage not available
            }
        });
    }

    // Initialize festive decorations for games page
    function initGamesPageDecorations() {
        if (document.documentElement.dataset.festiveEffects === 'false') return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        try {
            // Bunting
            if (window.FestiveTheme && typeof window.FestiveTheme.initBunting === 'function') {
                window.FestiveTheme.initBunting();
            }

            // String lights
            if (window.FestiveTheme && typeof window.FestiveTheme.initStringLights === 'function') {
                window.FestiveTheme.initStringLights();
            }

            // Balloons
            initBalloons();

            // Floating tiles
            initFloatingTiles();

            // Confetti cannons
            initConfettiCannons();

            // Bottom wave
            initBottomWave();
        } catch (e) {
            console.warn('Festive decorations init error:', e);
        }
    }

    function initBalloons() {
        const leftContainer = document.querySelector('.festive-balloons-left');
        const rightContainer = document.querySelector('.festive-balloons-right');
        
        if (!leftContainer || !rightContainer) return;
        if (window.innerWidth < 1100) return;

        const colors = ['#ff4d8d', '#ff9f1c', '#ffc83d', '#1ed6c0', '#8b5cf6', '#4f9dff'];
        const positions = [
            { top: '15%', delay: 0 },
            { top: '35%', delay: 2 },
            { top: '55%', delay: 4 },
            { top: '75%', delay: 1 }
        ];

        [leftContainer, rightContainer].forEach((container, side) => {
            positions.forEach((pos, i) => {
                const balloon = document.createElement('div');
                balloon.className = 'balloon';
                balloon.style.top = pos.top;
                balloon.style.left = side === 0 ? '20px' : 'auto';
                balloon.style.right = side === 1 ? '20px' : 'auto';
                balloon.style.background = colors[i % colors.length];
                balloon.style.animation = `balloonBob ${6 + i}s ease-in-out ${pos.delay}s infinite`;
                balloon.style.boxShadow = `0 0 20px ${colors[i % colors.length]}`;
                container.appendChild(balloon);
            });
        });
    }

    function initFloatingTiles() {
        const container = document.querySelector('.festive-floating-tiles');
        if (!container) return;
        if (window.innerWidth < 1100) return;

        const labels = ['100', '200', '300', '400', '500', '?', '1', '5'];
        const count = 12;

        for (let i = 0; i < count; i++) {
            const tile = document.createElement('div');
            tile.className = 'floating-tile';
            tile.textContent = labels[i % labels.length];
            tile.style.left = `${10 + Math.random() * 80}%`;
            tile.style.animationDelay = `${Math.random() * 15}s`;
            tile.style.animationDuration = `${12 + Math.random() * 6}s`;
            container.appendChild(tile);
        }
    }

    function initConfettiCannons() {
        const container = document.querySelector('.festive-confetti-cannons');
        if (!container) return;

        // Add cannon icons at sides
        const leftCannon = document.createElement('div');
        leftCannon.style.cssText = 'position:absolute;left:40px;bottom:20px;font-size:32px;';
        leftCannon.textContent = '🎉';
        container.appendChild(leftCannon);

        const rightCannon = document.createElement('div');
        rightCannon.style.cssText = 'position:absolute;right:40px;bottom:20px;font-size:32px;';
        rightCannon.textContent = '🎊';
        container.appendChild(rightCannon);

        // Puff confetti periodically
        setInterval(() => {
            if (window.FestiveTheme && typeof window.FestiveTheme.confettiBurst === 'function') {
                window.FestiveTheme.confettiBurst({ count: 15, origin: { x: 10, y: 90 } });
                setTimeout(() => {
                    window.FestiveTheme.confettiBurst({ count: 15, origin: { x: 90, y: 90 } });
                }, 200);
            }
        }, 8000);
    }

    function initBottomWave() {
        const container = document.querySelector('.festive-bottom-wave');
        if (!container) return;

        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('width', '100%');
        svg.setAttribute('height', '60');
        svg.setAttribute('viewBox', '0 0 1200 60');
        svg.setAttribute('preserveAspectRatio', 'none');
        svg.style.position = 'absolute';
        svg.style.bottom = '0';

        const wave = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        wave.setAttribute('d', 'M0,30 Q300,10 600,30 T1200,30 L1200,60 L0,60 Z');
        wave.setAttribute('fill', 'rgba(79, 157, 255, 0.1)');
        wave.style.animation = 'waveMove 8s ease-in-out infinite';

        svg.appendChild(wave);
        container.appendChild(svg);
    }

    // Add CSS animations dynamically
    const style = document.createElement('style');
    style.textContent = `
        @keyframes balloonBob {
            0%, 100% { transform: translateY(0) rotate(-2deg); }
            50% { transform: translateY(-20px) rotate(2deg); }
        }
        @keyframes waveMove {
            0%, 100% { transform: translateX(0); }
            50% { transform: translateX(-50px); }
        }
    `;
    document.head.appendChild(style);

    // Initialize everything
    document.addEventListener('DOMContentLoaded', () => {
        animateStats();
        initQuickStartPanel();
        
        setTimeout(() => {
            initGamesPageDecorations();
        }, 100);
    });

})();
