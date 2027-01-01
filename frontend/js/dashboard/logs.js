/**
 * Logs Module
 * -----------
 * Handles fetching, rendering, searching, and clearing logs
 * in the admin dashboard. Exposes related functions on the global Dashboard object.
 *
 * @module dashboard/logs
 */
(function () {
    'use strict';

    /**
     * Fetch logs from the backend and strip ANSI codes.
     * @returns {Promise<string>} Cleaned logs string.
     */
    async function fetchLogs() {
        showLoader();
        try {
            const json = await apiGetLogs();
            return stripAnsiCodes(json.logs);
        } finally {
            hideLoader();
        }
    }

    /**
     * Render logs to the logs element, highlighting search terms if provided.
     * @param {string} logs - The logs string.
     * @param {string} [searchTerm=''] - The term to highlight.
     */
    function renderLogs(logs, searchTerm = '') {
        const logsEl = $('logs');
        logsEl.innerHTML = highlightSearchTerm(logs, searchTerm);
        const matches = logsEl.querySelectorAll('.highlight').length;
        $('log-search-count').textContent = searchTerm
            ? matches
                ? `${matches} ${matches === 1 ? 'match' : 'matches'}`
                : 'No matches'
            : '';
        // Syntax highlighting rebuilds the content from its text, so it would drop the search highlights
        if (searchTerm) return;
        delete logsEl.dataset.highlighted;
        hljs.highlightElement(logsEl);
    }

    /**
     * Scroll to the first search match, or to the newest lines when not searching.
     */
    function scrollLogs() {
        const logsEl = $('logs');
        const match = logsEl.querySelector('.highlight');
        logsEl.scrollTop = match ? match.offsetTop - logsEl.clientHeight / 3 : logsEl.scrollHeight;
    }

    /**
     * Load logs from the backend and render them.
     */
    async function loadLogs() {
        showLoader();
        try {
            const logs = await fetchLogs();
            renderLogs(logs, $('log-search').value.trim());
            scrollLogs();
        } catch (error) {
            handleError(error, 'Failed to load logs. Please try again.');
        } finally {
            hideLoader();
        }
    }

    /**
     * Clear the logs display.
     */
    function clearLogs() {
        renderLogs('', $('log-search').value.trim());
        showToast('Logs cleared');
    }

    /**
     * Search and highlight terms in the logs.
     * @param {Object} [options]
     * @param {boolean} [options.scrollToMatch=true] - Scroll to the first match.
     */
    function searchLogs({ scrollToMatch = true } = {}) {
        const logsEl = $('logs');
        const { scrollTop } = logsEl;
        const searchTerm = $('log-search').value.trim();
        renderLogs(logsEl.textContent, searchTerm);
        if (scrollToMatch && searchTerm) scrollLogs();
        else logsEl.scrollTop = scrollTop;
    }

    /**
     * Toggle real-time logs streaming on or off.
     */
    function toggleAutoLogs() {
        const token = getToken();
        if (!token) {
            showToast('Authentication token missing. Please log in again.', 'danger');
            return;
        }
        if ($('auto-log-switch') && $('auto-log-switch').checked) {
            // Start from the newest lines, so the output is followed
            $('logs').scrollTop = $('logs').scrollHeight;
            socket.emit('performLogs', { token });
        } else {
            socket.emit('stopPerformLogs', { token });
        }
    }

    /**
     * Turn real-time logs on or off from code, doing nothing if already so.
     * @param {boolean} enabled
     * @returns {boolean} Whether they were on.
     */
    function setAutoLogs(enabled) {
        const autoLogSwitch = $('auto-log-switch');
        const wasEnabled = autoLogSwitch.checked;
        if (wasEnabled !== enabled) {
            autoLogSwitch.checked = enabled;
            toggleAutoLogs();
        }
        return wasEnabled;
    }

    window.Dashboard = window.Dashboard || {};
    window.Dashboard.loadLogs = loadLogs;
    window.Dashboard.clearLogs = clearLogs;
    window.Dashboard.searchLogs = searchLogs;
    window.Dashboard.toggleAutoLogs = toggleAutoLogs;
    window.Dashboard.setAutoLogs = setAutoLogs;
})();
