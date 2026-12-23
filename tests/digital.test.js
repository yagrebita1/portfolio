const test = require('node:test');
const assert = require('node:assert/strict');
const { services, ebooks, requestText } = require('../src/digital-content');
test('catalogue fourni et identifiants uniques', () => {
 const ids = [...services, ...ebooks].map(x => x.id);
 assert.equal(new Set(ids).size, ids.length);
 assert.equal(services.length, 9); assert.equal(ebooks.length, 4);
 assert.ok(ids.every(id => /^[a-z0-9-]+$/.test(id)));
});
test('demande de devis et demande de disponibilité', () => {
 assert.match(requestText('audit'), /Demande de devis/);
 assert.match(requestText('guide-tiktok'), /informé de la sortie/);
});
test('paramètres non autorisés ignorés', () => {
 for (const value of [undefined, [], {}, 'constructor', '<script>alert(1)</script>', 'inconnu']) assert.equal(requestText(value), '');
});
