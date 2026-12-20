// One explicit local-file Save As download; Firefox owns the destination folder.
export function createLogSaver({ download, readMode = () => undefined, version, Blob, URL, prefix = version, extension = 'txt', mime = 'text/plain;charset=utf-8', label = 'Log' }) {
    const pending = new Set(); let active = false;
    function save(text) {
        return new Promise((resolve, reject) => {
            if (!active || typeof download !== 'function' || !Blob || !URL?.createObjectURL) {
                reject(new Error('Update the userscript and enable Tampermonkey downloads in Browser API mode.')); return;
            }
            const mode = readMode();
            if (mode && mode !== 'browser') {
                reject(new Error('Set Tampermonkey Download Mode to Browser API so ' + (extension === 'txt' ? 'CopyLogs' : label) + ' can show Save As.')); return;
            }
            for (const job of [...pending]) job.cancel();
            const file = prefix + '-' + new Date().toISOString().replace(/[:.]/g, '-') + '-' + Math.random().toString(16).slice(2, 10) + '.' + extension;
            const job = { url: null, handle: null, cancel: null }; pending.add(job);
            function finish(error) {
                if (!pending.delete(job)) return;
                if (job.url) URL.revokeObjectURL(job.url);
                error ? reject(error) : resolve(file);
            }
            job.cancel = () => { finish(new Error(label + ' save cancelled.')); try { job.handle?.abort?.(); } catch (_) {} };
            try {
                job.url = URL.createObjectURL(new Blob([text], { type: mime }));
                job.handle = download({ url: job.url, name: file, saveAs: true, conflictAction: 'uniquify',
                    onload: () => finish(),
                    onerror: error => finish(new Error(label + ' download failed or was cancelled (' + (error?.error || 'unknown') + '). Check Tampermonkey Browser API download mode and .' + extension + ' permission.')),
                    ontimeout: () => finish(new Error(label + ' download timed out.')) });
            } catch (error) { finish(new Error('Cannot start ' + label.toLowerCase() + ' download: ' + (error?.message || String(error)))); }
        });
    }
    return Object.freeze({ start() { active = true; }, save, diagnostics: () => ({ pending: pending.size }),
        dispose() { active = false; for (const job of [...pending]) job.cancel(); } });
}
