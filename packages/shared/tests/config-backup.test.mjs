import assert from 'node:assert/strict';
import { test } from 'node:test';

function area() {
  const data = {};
  return {
    get: async keys =>
      Object.fromEntries(
        (keys == null ? Object.keys(data) : Array.isArray(keys) ? keys : [keys]).map(k => [k, data[k]]),
      ),
    set: async values => Object.assign(data, values),
    onChanged: { addListener: () => {} },
    setAccessLevel: async () => {},
  };
}
if (!globalThis.chrome) {
  globalThis.chrome = { storage: { local: area(), sync: area(), session: area() } };
}

const { serializeConfigBackup, parseConfigBackup } = await import('../lib/configBackup.ts');

test('serializeConfigBackup and parseConfigBackup round-trip rules, domainMap, and safe settings without secrets', () => {
  const json = serializeConfigBackup({
    appVersion: '2.7.0',
    rules: {
      'Example.COM': { enabled: true, updatedAt: 100, revision: 'r1' },
    },
    domainMap: {
      'example.com': {
        autoPush: true,
        autoPull: false,
        sourceUrl: 'https://example.com/home',
        favIconUrl: 'data:image/png;base64,huge',
        includeSessionStorage: true,
        ignoredCookies: ['theme', ' theme ', 'foo=bar'],
      },
    },
    settings: {
      language: 'en',
      protobufEncoding: true,
      encryptionEnabled: true,
      encryptionPassword: 'super-secret-password',
      configChannel: 'webdav',
      syncIntervalMinutes: 5,
    },
  });

  assert.ok(!json.includes('super-secret-password'), 'backup export must never leak encryptionPassword');
  assert.ok(!json.includes('data:image/png'), 'backup export should strip inline favIconUrl bloat');

  const parsed = parseConfigBackup(json);
  assert.equal(parsed.kind, 'cookiesync-config-backup');
  assert.equal(parsed.version, 1);
  assert.equal(parsed.rules['example.com'].enabled, true);
  assert.ok(parsed.rules['example.com'].updatedAt > 100, 'imported rules refresh timestamps to win LWW merges');
  assert.deepEqual(parsed.domainMap['example.com'].ignoredCookies, ['theme']);
  assert.equal(parsed.domainMap['example.com'].autoPull, false);
  assert.equal(parsed.settings.language, 'en');
  assert.equal(parsed.settings.encryptionPassword, undefined);
});

test('parseConfigBackup rejects malformed JSON or foreign backup schemas', () => {
  assert.throws(() => parseConfigBackup('{not-json'), /JSON/);
  assert.throws(() => parseConfigBackup(JSON.stringify({ kind: 'other', version: 1, rules: {} })), /Unsupported/);
  assert.throws(() => parseConfigBackup(JSON.stringify({ kind: 'cookiesync-config-backup', version: 2, rules: {} })), /Unsupported/);
});
