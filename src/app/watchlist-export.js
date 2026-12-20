// An explicit personal data export, not part of the diagnostic report.
const typeOrder = ['Film', 'Series', 'Unknown'];
const statusOrder = ['Watched', 'Caught up', 'Complete', 'In progress', 'Not started', 'Unknown'];

function cell(value) {
    const text = String(value ?? '');
    // Preserve text, not executable spreadsheet formulas.
    const safe = /^(?:\s*[=+\-@]|\s*[\t\r\n])/.test(text) ? "'" + text : text;
    return '"' + safe.replaceAll('"', '""') + '"';
}

export function watchlistCsv(items) {
    if (!Array.isArray(items)) throw new Error('Wait for My List to finish loading. If you switched profiles, reload My List first.');
    const rows = items.map(({ id, title, type, status }) => {
        const category = type === 'movie' ? 'Film' : type === 'series' ? 'Series' : 'Unknown';
        const viewing = status === 'complete' ? (category === 'Series' ? 'Caught up' : category === 'Film' ? 'Watched' : 'Complete')
            : status === 'in-progress' ? 'In progress' : status === 'not-started' ? 'Not started' : 'Unknown';
        return { id, title: title?.trim() || 'Netflix ' + id, category, viewing };
    }).sort((a, b) => typeOrder.indexOf(a.category) - typeOrder.indexOf(b.category)
        || statusOrder.indexOf(a.viewing) - statusOrder.indexOf(b.viewing)
        || a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
    return '\uFEFF' + ['Title,Type,Watch status,Netflix ID,Netflix URL', ...rows.map(({ title, category, viewing, id }) =>
        [title, category, viewing, id, 'https://www.netflix.com/title/' + encodeURIComponent(id)].map(cell).join(','))].join('\r\n') + '\r\n';
}
