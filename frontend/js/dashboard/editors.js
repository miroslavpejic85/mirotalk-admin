/**
 * Editors Module
 * --------------
 * Initializes and manages CodeMirror editors for config and env files
 * in the admin dashboard. Exposes editor instances and helper functions
 * on the global Dashboard object.
 *
 * @module dashboard/editors
 */
(function () {
    'use strict';

    let configEditor, envEditor;

    /**
     * Initialize CodeMirror editors for config and env.
     */
    function initEditors() {
        const editorDefaults = {
            mode: { name: 'javascript', json: false },
            theme: 'mirotalk-dark',
            lineNumbers: true,
            tabSize: 4,
            indentWithTabs: true,
            matchBrackets: true,
            autoCloseBrackets: true,
            styleActiveLine: true,
            scrollbarStyle: 'overlay',
        };
        // Tab indents, so keyboard users need another way out of the editor
        const leaveEditor = (editor) => editor.getInputField().blur();

        configEditor = CodeMirror($('config-editor'), {
            ...editorDefaults,
            screenReaderLabel: 'Configuration file editor. Press Escape, then Tab, to leave it.',
            extraKeys: {
                Esc: leaveEditor,
                'Ctrl-S': window.Dashboard.saveConfig,
                'Cmd-S': window.Dashboard.saveConfig,
            },
        });
        envEditor = CodeMirror($('env-editor'), {
            ...editorDefaults,
            mode: 'shell',
            screenReaderLabel: 'Environment file editor. Press Escape, then Tab, to leave it.',
            extraKeys: {
                Esc: leaveEditor,
                'Ctrl-S': window.Dashboard.saveEnv,
                'Cmd-S': window.Dashboard.saveEnv,
            },
        });
        window.Dashboard.configEditor = configEditor;
        window.Dashboard.envEditor = envEditor;
        trackEditor('config', configEditor);
        trackEditor('env', envEditor);
    }

    function trackEditor(sectionId, editor) {
        window.Dashboard.trackUnsavedChanges(sectionId, () => !editor.isClean(editor.savedGeneration));
        markEditorSaved(editor);
        editor.on('changes', () => window.Dashboard.refreshUnsavedBadge(sectionId));
    }

    /**
     * Mark the content of an editor as saved.
     * @param {CodeMirror.Editor} editor
     * @param {number} [generation] - The change generation that was saved, the current one by default.
     */
    function markEditorSaved(editor, generation = editor.changeGeneration(true)) {
        editor.savedGeneration = generation;
        window.Dashboard.refreshUnsavedBadge(editor === envEditor ? 'env' : 'config');
    }

    /**
     * Show a file just read from the server: nothing to save, and undo can't go back to the previous file.
     * @param {CodeMirror.Editor} editor
     * @param {string} value
     */
    function loadEditorValue(editor, value) {
        setEditorValue(editor, value);
        editor.clearHistory();
        markEditorSaved(editor);
    }

    /**
     * Set the value of a CodeMirror editor and focus it.
     * @param {CodeMirror.Editor} editorInstance
     * @param {string} value
     */
    function setEditorValue(editorInstance, value) {
        editorInstance.setValue(value);
        editorInstance.focus();
    }

    window.Dashboard = window.Dashboard || {};
    window.Dashboard.initEditors = initEditors;
    window.Dashboard.setEditorValue = setEditorValue;
    window.Dashboard.loadEditorValue = loadEditorValue;
    window.Dashboard.markEditorSaved = markEditorSaved;
})();
