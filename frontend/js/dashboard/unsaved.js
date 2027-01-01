/**
 * Unsaved Changes Module
 * ----------------------
 * Tracks edits not saved yet (env, policy, config), shows a badge next to the section title,
 * and asks before they are discarded. Exposes its helpers on the global Dashboard object.
 *
 * @module dashboard/unsaved
 */
(function () {
    'use strict';

    const checks = {};
    let unloadAllowed = false;

    /**
     * Register how to know if a section has unsaved changes.
     * @param {string} sectionId - The section ID (e.g. 'env').
     * @param {() => boolean} isDirty - Returns true when the section has unsaved changes.
     */
    function trackUnsavedChanges(sectionId, isDirty) {
        checks[sectionId] = isDirty;
    }

    function refreshUnsavedBadge(sectionId) {
        const text = checks[sectionId]() ? 'Unsaved changes' : '';
        const badge = $(`${sectionId}-unsaved`);
        if (badge.textContent !== text) badge.textContent = text;
    }

    /**
     * Only the visible section counts: leaving a section already asks, and coming back reloads it.
     * @returns {boolean} True if the visible section has unsaved changes.
     */
    function hasUnsavedChanges() {
        const visibleSection = document.querySelector('#content > div:not(.hidden)');
        const isDirty = visibleSection && checks[visibleSection.id.replace('-section', '')];
        return Boolean(isDirty && isDirty());
    }

    /**
     * @returns {Promise<boolean>} True if there is nothing to lose or the user accepts to lose it.
     */
    async function confirmDiscardChanges() {
        if (!hasUnsavedChanges()) return true;
        return showConfirmModal('You have unsaved changes in this page. They will be lost if you continue.', {
            title: 'Discard changes?',
            confirmText: 'Discard',
            danger: true,
        });
    }

    window.addEventListener('beforeunload', (event) => {
        if (!unloadAllowed && hasUnsavedChanges()) event.preventDefault();
    });

    window.Dashboard = window.Dashboard || {};
    window.Dashboard.trackUnsavedChanges = trackUnsavedChanges;
    window.Dashboard.refreshUnsavedBadge = refreshUnsavedBadge;
    window.Dashboard.hasUnsavedChanges = hasUnsavedChanges;
    window.Dashboard.confirmDiscardChanges = confirmDiscardChanges;
    window.Dashboard.allowUnload = () => (unloadAllowed = true);
})();
