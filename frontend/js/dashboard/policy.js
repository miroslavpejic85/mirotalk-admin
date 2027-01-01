/**
 * Feature Policy Module
 * ---------------------
 * Shows the POLICY_* settings of the selected project (what hosts can choose for their guests) as a form,
 * and writes only those keys to its .env file. The list comes from the .env.template of the installed version,
 * so new policies show up without changes here.
 *
 * @module dashboard/policy
 */
(function () {
    'use strict';

    const VALUE_LABELS = {
        host: 'Host decides',
        on: 'Always on for guests',
        presenters: 'Presenters only',
        off: 'Off for everyone',
    };
    // Accepted by the apps besides the documented values
    const VALUE_ALIASES = { '': 'host', true: 'on', false: 'off' };
    const FALLBACK_VALUE = 'presenters'; // how the apps read an unknown value
    const ENV_LINE =
        /^(\s*(?:export\s+)?)([A-Za-z_][A-Za-z0-9_]*)(\s*=[^\S\r\n]*)("[^"]*"|'[^']*'|[^\s#]*)([^\S\r\n]*)(#.*)?$/;

    let policies = []; // see getPolicies

    /**
     * @param {string} key - e.g. POLICY_SCREEN_SHARING.
     * @returns {string} e.g. Screen sharing.
     */
    function getPolicyLabel(key) {
        const text = key
            .replace(/^POLICY_/, '')
            .replace(/_SAVE$/, '_SAVING')
            .replace(/_/g, ' ')
            .toLowerCase();
        return (text.charAt(0).toUpperCase() + text.slice(1)).replace(/\bai\b/i, 'AI');
    }

    /**
     * @param {string} content - A .env content.
     * @returns {Map<string, string>} Values by key, the last one wins as in dotenv.
     */
    function parseEnvValues(content) {
        const values = new Map();
        for (const line of content.split(/\r?\n/)) {
            const match = line.match(ENV_LINE);
            if (match) values.set(match[2], match[4].replace(/^(["'])(.*)\1$/, '$2'));
        }
        return values;
    }

    /**
     * @param {string} template - The .env.template content of the project.
     * @param {string} env - Its .env content.
     * @returns {{key: string, label: string, description: string, options: string[], value: string, unknown: string}[]}
     */
    function getPolicies(template, env) {
        const current = parseEnvValues(env);
        const list = [];
        for (const line of template.split(/\r?\n/)) {
            const match = line.match(ENV_LINE);
            if (!match || !match[2].startsWith('POLICY_')) continue;
            const comment = (match[6] || '').replace(/^#\s*/, '');
            const [, description, choices] = comment.match(/^(.*?)\s*\(([\w-]+(?:\|[\w-]+)+)\)\s*$/) || [];
            if (!choices) continue;
            const options = choices.split('|');
            const raw = (current.get(match[2]) || '').trim().toLowerCase();
            const value = Object.hasOwn(VALUE_ALIASES, raw) ? VALUE_ALIASES[raw] : raw;
            const isKnown = options.includes(value);
            list.push({
                key: match[2],
                label: getPolicyLabel(match[2]),
                description,
                options,
                value: isKnown ? value : FALLBACK_VALUE,
                unknown: isKnown ? '' : raw,
            });
        }
        return list;
    }

    /**
     * Set some keys and leave everything else, comments included, as it is.
     * @param {string} content - The .env content.
     * @param {Object<string, string>} changes - Values by key.
     * @returns {string} The new content.
     */
    function setEnvValues(content, changes) {
        const eol = content.includes('\r\n') ? '\r\n' : '\n';
        const missing = new Set(Object.keys(changes));
        const lines = content.split(/\r?\n/).map((line) => {
            const match = line.match(ENV_LINE);
            if (!match || !Object.hasOwn(changes, match[2])) return line;
            const [, prefix, key, equals, oldValue, space, comment = ''] = match;
            missing.delete(key);
            const value = changes[key];
            if (!comment) return `${prefix}${key}${equals}${value}`;
            // Keeps the comments aligned
            const width = Math.max(1, oldValue.length + space.length - value.length);
            return `${prefix}${key}${equals}${value}${' '.repeat(width)}${comment}`;
        });
        if (!missing.size) return lines.join(eol);
        while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
        const isFirst = !lines.some((line) => ENV_LINE.exec(line)?.[2].startsWith('POLICY_'));
        if (isFirst)
            lines.push(...(lines.length ? [''] : []), '# Feature policy: what hosts can choose for their guests');
        for (const key of missing) lines.push(`${key}=${changes[key]}`);
        return lines.join(eol) + eol;
    }

    function getChanges() {
        const changes = {};
        for (const { key, value, unknown } of policies) {
            const selected = $(`policy-${key}`).value;
            if (selected !== value || unknown) changes[key] = selected;
        }
        return changes;
    }

    // Unlike getChanges, ignores the unknown values to fix: the user didn't touch them
    function hasUserChanges() {
        return policies.some(({ key, value }) => $(`policy-${key}`).value !== value);
    }

    function updatePolicySummary() {
        const locked = policies.filter(({ key }) => $(`policy-${key}`).value !== 'host').length;
        $('policy-summary').textContent = locked
            ? `${locked} of ${policies.length} features locked for the hosts`
            : 'Hosts decide everything in their rooms';
        $('policy-save-btn').disabled = Object.keys(getChanges()).length === 0;
        window.Dashboard.refreshUnsavedBadge('policy');
        $('policy-reset-btn').disabled = locked === 0;
    }

    function renderPolicyRow({ key, label, description, options, value, unknown }) {
        const row = document.createElement('div');
        row.className = 'policy-row';

        const text = document.createElement('div');
        const title = document.createElement('label');
        title.className = 'form-label';
        title.htmlFor = `policy-${key}`;
        title.textContent = label;
        const hint = document.createElement('div');
        hint.className = 'form-text';
        hint.textContent = description;
        const envKey = document.createElement('code');
        envKey.className = 'policy-key';
        envKey.textContent = key;
        text.append(title, envKey, hint);
        if (unknown) {
            const warning = document.createElement('div');
            warning.className = 'form-text text-warning';
            warning.textContent = `Unknown value "${unknown}" in the .env: the app reads it as presenters only`;
            text.append(warning);
        }

        const select = document.createElement('select');
        select.id = `policy-${key}`;
        select.className = 'form-select';
        for (const option of options) {
            const el = document.createElement('option');
            el.value = option;
            el.textContent = VALUE_LABELS[option] || option;
            select.append(el);
        }
        select.value = value;
        select.onchange = updatePolicySummary;

        row.append(text, select);
        return row;
    }

    /**
     * Load the policies of the selected project.
     */
    async function loadPolicy() {
        showLoader();
        policies = [];
        try {
            // Older versions may have no template next to the .env
            const [template, env] = await Promise.all([
                apiGetEnvTemplate().catch(() => ({ content: '' })),
                apiGetEnv(),
            ]);
            policies = getPolicies(template.content || '', env.content || '');
        } catch (error) {
            handleError(error, 'Failed to load the feature policy. Please try again.');
        } finally {
            hideLoader();
        }
        $('policy-list').replaceChildren(...policies.map(renderPolicyRow));
        $('policy-content').classList.toggle('d-none', policies.length === 0);
        $('policy-empty').classList.toggle('d-none', policies.length > 0);
        updatePolicySummary();
    }

    /**
     * Save the changed policies to the .env and offer to restart.
     */
    async function savePolicy() {
        const changes = getChanges();
        if (!Object.keys(changes).length) return;
        showLoader();
        try {
            // Read again: the file may have been edited since this page was opened
            const { content } = await apiGetEnv();
            await apiSaveEnv(setEnvValues(content || '', changes));
            showToast('Feature policy saved successfully');
            await loadPolicy();
            window.Dashboard.restartInstance();
        } catch (error) {
            handleError(error, 'Failed to save the feature policy. Please try again.');
        } finally {
            hideLoader();
        }
    }

    function resetPolicy() {
        policies.forEach(({ key }) => ($(`policy-${key}`).value = 'host'));
        updatePolicySummary();
    }

    window.Dashboard = window.Dashboard || {};
    window.Dashboard.trackUnsavedChanges('policy', hasUserChanges);
    window.Dashboard.loadPolicy = loadPolicy;
    window.Dashboard.savePolicy = savePolicy;
    window.Dashboard.resetPolicy = resetPolicy;
    window.Dashboard.policyUtils = { getPolicies, setEnvValues };
})();
