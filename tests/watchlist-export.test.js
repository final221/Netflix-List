import test from 'node:test';
import assert from 'node:assert/strict';
import { watchlistCsv } from '../src/app/watchlist-export.js';

test('watchlist CSV exports all 500 titles with independent type and status, safe escaping and UTF-8', () => {
    const items = Array.from({ length: 496 }, (_, i) => ({ id: String(i + 100), title: 'Title ' + i }));
    items.unshift({ id: '12', title: 'Z Film', type: 'movie', status: 'not-started' },
        { id: '13', title: 'Caf\u00e9, "night"', type: 'movie', status: 'complete' },
        { id: '14', title: '=1+2', type: 'series', status: 'complete' },
        { id: '15', title: 'Next episode', type: 'series', status: 'in-progress' });
    const result = watchlistCsv(items);
    assert.equal(result.charCodeAt(0), 0xFEFF);
    const lines = result.trimEnd().split('\r\n');
    assert.equal(lines.length, 501);
    assert.match(lines[1], /^"Caf\u00e9, ""night""","Film","Watched","13"/);
    assert.match(lines[2], /^"Z Film","Film","Not started","12"/);
    assert.match(lines[3], /^"'=1\+2","Series","Caught up","14"/);
    assert.match(lines[4], /^"Next episode","Series","In progress","15"/);
    assert.match(lines[5], /,"Unknown","Unknown",/);
    assert.equal(items[0].id, '12');
    assert.match(watchlistCsv([]), /^\uFEFFTitle,Type,Watch status,Netflix ID,Netflix URL\r\n$/);
    assert.throws(() => watchlistCsv(null), /finish loading/);
});
