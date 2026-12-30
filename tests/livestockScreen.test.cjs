const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const loadTs = (mod, filename) => mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
}).outputText, filename);
require.extensions['.ts'] = loadTs;
require.extensions['.tsx'] = loadTs;
const originalLoad = Module._load;
const box = ({ children, label, title }) => React.createElement('div', null, label, title, children);
let language = 'en';
Module._load = function(request, parent, main) {
  if (request === 'react-native' || request === 'react-native-safe-area-context')
    return new Proxy({}, { get: () => box });
  if (request === 'expo-router') return { useRouter: () => ({ push() {} }) };
  if (request === '@/components/muhinzi/ToolKit') return {
    Button: box, Chip: box, ChipRow: box, Field: box, OfflineBanner: box, ScreenHeader: box, Sheet: box,
    useToolStyles: () => ({ safeArea: {}, scroll: {}, h3: {}, muted: {}, body: {} }),
  };
  if (request === '@/components/ui/primitives') return { Card: box };
  if (request === '@/context/AppContext') return { useApp: () => ({
    profile: { language, district: 'Musanze', sector: 'Muhoza',
      livestockProfiles: [{ id: 'g', species: 'cattle', purpose: 'dairy', housing: 'zero-grazing', headcount: 3 }] },
    weather: { forecast: [], temperature: 20 }, updateProfile() {}, addTasks() {},
  }) };
  if (request.startsWith('@/')) return originalLoad.call(this, path.resolve(__dirname, '../src', request.slice(2)), parent, main);
  return originalLoad.call(this, request, parent, main);
};
try {
  const Screen = require('../src/app/livestock.tsx').default;
  test('dashboard renders legacy totals and translated headings', () => {
    for (const [lang, heading] of [['en', 'Total animals'], ['rw', 'Amatungo yose'], ['fr', 'Total des animaux']]) {
      language = lang;
      const html = renderToStaticMarkup(React.createElement(Screen));
      assert.ok(html.includes(heading));
      assert.ok(html.includes('3'));
    }
  });
} finally {
  Module._load = originalLoad;
}
