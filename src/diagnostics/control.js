// Application-lifetime download buttons, independent of the native grid layout.
export function createLogControl({ document, tLog, copyLogs, watchlistLabel, exportWatchlist,
    setTimeout = globalThis.setTimeout, clearTimeout = globalThis.clearTimeout, queueMicrotask = globalThis.queueMicrotask }) {
    let root = null, watchlist = null, feedback = null, style = null, revision = 0, feedbackTimer = null, exportSequence = 0, lastControl = null;
    const releases = [];
    function clearFeedback() {
        if (feedbackTimer !== null) clearTimeout(feedbackTimer);
        feedbackTimer = null;
        if (feedback) { feedback.hidden = true; feedback.textContent = ''; }
    }
    function addButton(id, label, action, owner) {
        const control = document.createElement('button');
        control.id = id; control.type = 'button'; control.textContent = label;
        const listener = async event => {
            event.preventDefault();
            if (owner !== revision || !control.isConnected || control.hidden || root.hidden || control.disabled) return;
            clearFeedback(); lastControl = control;
            const sequence = ++exportSequence;
            const current = () => owner === revision && sequence === exportSequence && control.isConnected;
            control.disabled = true;
            queueMicrotask(() => { if (owner === revision && control.isConnected) control.disabled = false; });
            try {
                const file = await action();
                if (!current()) return;
                feedback.textContent = tLog('copied') + ' ' + file; feedback.hidden = false;
                feedbackTimer = setTimeout(() => { if (current()) clearFeedback(); }, 3000);
            } catch (error) {
                if (!current()) return;
                feedback.textContent = tLog('copyFailed', { message: error?.message || String(error) }); feedback.hidden = false;
            }
        };
        control.addEventListener('click', listener);
        releases.push(() => control.removeEventListener('click', listener));
        root.appendChild(control);
        return control;
    }
    function start() {
        if (root) return;
        const owner = ++revision;
        root = document.createElement('aside'); root.id = 'tm-netflix-log-control';
        if (exportWatchlist) {
            watchlist = addButton('tm-netflix-export-my-list', watchlistLabel(), exportWatchlist, owner);
            watchlist.hidden = true;
        }
        const button = addButton('tm-netflix-copylogs', 'CopyLogs', copyLogs, owner);
        button.title = tLog('copyLogsTooltip');
        feedback = document.createElement('p'); feedback.setAttribute('role', 'status'); feedback.hidden = true;
        root.appendChild(feedback);
        style = document.createElement('style'); style.textContent = '#tm-netflix-log-control{position:fixed;right:16px;bottom:16px;display:flex;flex-direction:column;align-items:flex-end;gap:6px;z-index:2147483646;font:13px system-ui;color:#fff;max-width:min(360px,calc(100vw - 32px))}#tm-netflix-log-control button{background:#242424;color:#fff;border:1px solid #777;border-radius:5px;padding:8px;cursor:pointer}#tm-netflix-log-control button:focus-visible{outline:2px solid #fff;outline-offset:2px}#tm-netflix-log-control p{position:absolute;right:0;bottom:calc(100% + 8px);width:max-content;max-width:min(360px,calc(100vw - 32px));box-sizing:border-box;background:#181818;border:1px solid #555;padding:8px;overflow-wrap:anywhere;margin:0}#tm-netflix-log-control[hidden],#tm-netflix-log-control [hidden]{display:none!important}';
        document.head.appendChild(style); document.body.appendChild(root);
    }
    function dispose() {
        revision++; clearFeedback(); for (const release of releases.splice(0)) release();
        root?.remove(); style?.remove();
        root = watchlist = feedback = style = lastControl = null;
    }
    return Object.freeze({ start, dispose,
        setVisible(visible) { if (root) root.hidden = !visible; },
        setWatchlistVisible(visible) {
            if (!watchlist) return;
            if (visible) watchlist.textContent = watchlistLabel();
            if (!visible && lastControl === watchlist) { ++exportSequence; clearFeedback(); lastControl = null; }
            watchlist.hidden = !visible;
        }
    });
}
