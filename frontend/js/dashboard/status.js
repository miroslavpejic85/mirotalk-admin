/**
 * Status Module
 * -------------
 * Handles loading and displaying the current backend instance status
 * (uptime, status, start/finish times) in the admin dashboard.
 * Exposes loadStatus on the global Dashboard object.
 *
 * @module dashboard/status
 */
(function () {
    'use strict';

    const STATUS_VARIANTS = {
        running: 'is-success',
        online: 'is-success',
        restarting: 'is-warning',
        launching: 'is-warning',
        paused: 'is-warning',
        exited: 'is-danger',
        dead: 'is-danger',
        stopped: 'is-danger',
        errored: 'is-danger',
    };

    /**
     * Load the current backend instance status and update the UI.
     */
    async function loadStatus() {
        showLoader();
        try {
            const json = await apiGetStatus();
            $('uptime').innerText = json.uptime;
            $('status').innerText = json.status;
            const variant = STATUS_VARIANTS[String(json.status).toLowerCase()] || '';
            $('status-icon').className = `icon-chip ${variant}`.trim();
            $('started').innerText = json.startedAt;
            $('finished').innerText = json.finishedAt;
        } catch (error) {
            handleError(error, 'Failed to load status.');
        } finally {
            hideLoader();
        }
    }

    window.Dashboard = window.Dashboard || {};
    window.Dashboard.loadStatus = loadStatus;
})();
