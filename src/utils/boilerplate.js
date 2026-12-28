/**
 * Generates idiomatic per-language starter boilerplate when a user switches languages
 * in the Code Editor, reusing hand-authored starterCode first and synthesizing matching
 * class/function signatures for JavaScript, TypeScript, Python, Java, C++, Go, SQL, and Pseudocode.
 */

function normalize(code = '') {
  return String(code).replace(/\r\n/g, '\n').trim();
}

function parseSignature(starterCode = {}) {
  const js = starterCode.javascript || '';
  const py = starterCode.python || '';

  // Match JS classes (skip helper Node/ListNode/TreeNode when a main class exists)
  const jsClassRe = /class\s+([A-Za-z_][A-Za-z0-9_]*)\s*\{/g;
  const jsClassMatches = [...js.matchAll(jsClassRe)];
  if (jsClassMatches.length > 0) {
    const pick =
      jsClassMatches.find((cm) => !/^(List|Tree)?Node$/i.test(cm[1])) ||
      jsClassMatches[jsClassMatches.length - 1];
    const className = pick[1];
    const nextClass = jsClassMatches.find((cm) => cm.index > pick.index);
    const slice = js.slice(pick.index, nextClass ? nextClass.index : js.length);
    const methods = [];
    const methodRe = /^\s{2}([A-Za-z_][A-Za-z0-9_]*)\s*\((.*)\)\s*\{$/gm;
    let m;
    while ((m = methodRe.exec(slice)) !== null) {
      if (['if', 'for', 'while', 'switch', 'catch'].includes(m[1])) continue;
      const params = m[2]
        .split(',')
        .map((p) => p.trim().split('=')[0].trim())
        .filter(Boolean);
      methods.push({ name: m[1], params });
    }
    return { kind: 'class', name: className, methods };
  }

  // Match JS function
  const jsFn = js.match(/(?:async\s+)?function\s+([A-Za-z_][A-Za-z0-9_]*)\s*\((.*)\)\s*\{/m);
  if (jsFn) {
    const params = jsFn[2]
      .split(',')
      .map((p) => p.trim().split('=')[0].trim())
      .filter(Boolean);
    return { kind: 'function', name: jsFn[1], params, isAsync: /^\s*async\s+function/m.test(js) };
  }

  // Match Python classes (skip helper Node/ListNode/TreeNode when a main class exists)
  const pyClassRe = /class\s+([A-Za-z_][A-Za-z0-9_]*)\s*[:(]/g;
  const pyClassMatches = [...py.matchAll(pyClassRe)];
  if (pyClassMatches.length > 0) {
    const pick =
      pyClassMatches.find((cm) => !/^(List|Tree)?Node$/i.test(cm[1])) ||
      pyClassMatches[pyClassMatches.length - 1];
    const nextClass = pyClassMatches.find((cm) => cm.index > pick.index);
    const slice = py.slice(pick.index, nextClass ? nextClass.index : py.length);
    const methods = [];
    const pyMethodRe = /^\s{4}def\s+([A-Za-z_][A-Za-z0-9_]*)\s*\((.*)\)\s*(?:->[^:]+)?:/gm;
    let m;
    while ((m = pyMethodRe.exec(slice)) !== null) {
      const params = m[2]
        .split(',')
        .map((p) => p.trim().split(':')[0].split('=')[0].trim())
        .filter((p) => p && p !== 'self');
      methods.push({ name: m[1] === '__init__' ? 'constructor' : m[1], params });
    }
    return { kind: 'class', name: pick[1], methods };
  }

  // Match Python function
  const pyFn = py.match(/def\s+([A-Za-z_][A-Za-z0-9_]*)\s*\((.*)\)\s*(?:->[^:]+)?:/m);
  if (pyFn) {
    const params = pyFn[2]
      .split(',')
      .map((p) => p.trim().split(':')[0].split('=')[0].trim())
      .filter(Boolean);
    return { kind: 'function', name: pyFn[1], params, isAsync: false };
  }

  return null;
}

function toSnakeCase(name) {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();
}

function toPascalCase(name) {
  return name ? name[0].toUpperCase() + name.slice(1) : 'Solution';
}

function synthesizeFromSig(sig, language, title = 'Solution') {
  if (!sig) {
    const fallback = {
      javascript: `// ${title}\nfunction solve(input) {\n  // TODO: implement solution\n}`,
      typescript: `// ${title}\nfunction solve(input: unknown): unknown {\n  // TODO: implement solution\n  return null;\n}`,
      python: `# ${title}\ndef solve(input_data):\n    # TODO: implement solution\n    pass`,
      java: `// ${title}\nclass Solution {\n    public Object solve(Object input) {\n        // TODO: implement solution\n        return null;\n    }\n}`,
      cpp: `// ${title}\n#include <bits/stdc++.h>\nusing namespace std;\n\nclass Solution {\npublic:\n    void solve() {\n        // TODO: implement solution\n    }\n};`,
      go: `// ${title}\npackage main\n\nfunc solve() {\n    // TODO: implement solution\n}`,
      sql: `-- ${title}\n-- Write your SQL schema & query below\nSELECT 1;`,
      pseudocode: `// ${title}\n// 1. Clarify requirements & constraints\n// 2. Outline approach, API/schema & data flow\n// 3. State time/space complexity & edge cases`,
    };
    return fallback[language] || fallback.javascript;
  }

  if (sig.kind === 'function') {
    const params = sig.params || [];
    const jsParams = params.join(', ');
    const pyParams = params.map(toSnakeCase).join(', ');
    const tsParams = params.map((p) => `${p}: any`).join(', ');
    const javaParams = params.map((p) => `Object ${p}`).join(', ');
    const cppParams = params.map((p) => `auto ${p}`).join(', ');
    const goParams = params.map((p) => `${p} any`).join(', ');
    const fnName = sig.name;
    const pyName = toSnakeCase(fnName);
    const goName = toPascalCase(fnName);
    const asyncKw = sig.isAsync ? 'async ' : '';

    const map = {
      javascript: `${asyncKw}function ${fnName}(${jsParams}) {\n  // TODO: implement ${fnName}\n}`,
      typescript: `${asyncKw}function ${fnName}(${tsParams}): any {\n  // TODO: implement ${fnName}\n  return null;\n}`,
      python: `def ${pyName}(${pyParams}):\n    # TODO: implement ${pyName}\n    pass`,
      java: `class Solution {\n    public Object ${fnName}(${javaParams}) {\n        // TODO: implement ${fnName}\n        return null;\n    }\n}`,
      cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nclass Solution {\npublic:\n    auto ${fnName}(${cppParams}) {\n        // TODO: implement ${fnName}\n    }\n};`,
      go: `package main\n\nfunc ${goName}(${goParams}) any {\n    // TODO: implement ${goName}\n    return nil\n}`,
      sql: `-- ${title}\n-- Describe tables & write your SQL query\nSELECT *;`,
      pseudocode: `// ${fnName}(${jsParams})\n// Step 1: Outline core data structures & invariants\n// Step 2: Walk through edge cases & complexity`,
    };
    return map[language] || map.javascript;
  }

  // Class signature
  const cls = sig.name;
  const methods = sig.methods?.length ? sig.methods : [{ name: 'constructor', params: [] }];

  if (language === 'javascript') {
    const body = methods
      .map((m) => `  ${m.name}(${m.params.join(', ')}) {\n    // TODO\n  }`)
      .join('\n\n');
    return `class ${cls} {\n${body}\n}`;
  }
  if (language === 'typescript') {
    const body = methods
      .map((m) => {
        const ps = m.params.map((p) => `${p}: any`).join(', ');
        return m.name === 'constructor'
          ? `  constructor(${ps}) {\n    // TODO\n  }`
          : `  ${m.name}(${ps}): any {\n    // TODO\n    return null;\n  }`;
      })
      .join('\n\n');
    return `class ${cls} {\n${body}\n}`;
  }
  if (language === 'python') {
    const body = methods
      .map((m) => {
        const name = m.name === 'constructor' ? '__init__' : toSnakeCase(m.name);
        const ps = ['self', ...m.params.map(toSnakeCase)].join(', ');
        return `    def ${name}(${ps}):\n        # TODO\n        pass`;
      })
      .join('\n\n');
    return `class ${cls}:\n${body}`;
  }
  if (language === 'java') {
    const body = methods
      .map((m) => {
        const ps = m.params.map((p) => `Object ${p}`).join(', ');
        return m.name === 'constructor'
          ? `    public ${cls}(${ps}) {\n        // TODO\n    }`
          : `    public Object ${m.name}(${ps}) {\n        // TODO\n        return null;\n    }`;
      })
      .join('\n\n');
    return `class ${cls} {\n${body}\n}`;
  }
  if (language === 'cpp') {
    const body = methods
      .map((m) => {
        const ps = m.params.map((p) => `auto ${p}`).join(', ');
        return m.name === 'constructor'
          ? `    ${cls}(${ps}) {\n        // TODO\n    }`
          : `    auto ${m.name}(${ps}) {\n        // TODO\n    }`;
      })
      .join('\n\n');
    return `#include <bits/stdc++.h>\nusing namespace std;\n\nclass ${cls} {\npublic:\n${body}\n};`;
  }
  if (language === 'go') {
    const recv = cls[0].toLowerCase();
    const methodBlocks = methods
      .filter((m) => m.name !== 'constructor')
      .map((m) => {
        const ps = m.params.map((p) => `${p} any`).join(', ');
        return `func (${recv} *${cls}) ${toPascalCase(m.name)}(${ps}) any {\n    // TODO\n    return nil\n}`;
      })
      .join('\n\n');
    const ctor = methods.find((m) => m.name === 'constructor');
    const ctorPs = (ctor?.params || []).map((p) => `${p} any`).join(', ');
    return `package main\n\ntype ${cls} struct {\n    // TODO: fields\n}\n\nfunc New${cls}(${ctorPs}) *${cls} {\n    return &${cls}{}\n}\n\n${methodBlocks}`.trim();
  }
  if (language === 'sql') {
    return `-- ${title}\n-- Write your SQL schema & queries here\nSELECT 1;`;
  }
  return `// ${cls} — ${title}\n// Outline entities, methods, invariants & concurrency notes:\n${methods
    .map((m) => `// - ${m.name}(${m.params.join(', ')})`)
    .join('\n')}`;
}

export function getBoilerplateForLanguage(question, language = 'javascript') {
  const starterMap = question?.starterCode || {};
  if (starterMap[language]) {
    return starterMap[language];
  }
  const sig = parseSignature(starterMap);
  return synthesizeFromSig(sig, language, question?.title || 'Solution');
}

const ALL_LANGS = ['javascript', 'typescript', 'python', 'java', 'cpp', 'go', 'sql', 'pseudocode'];

export function isBoilerplateCode(question, currentCode) {
  const normCurrent = normalize(currentCode);
  if (!normCurrent) return true;
  const starterMap = question?.starterCode || {};
  for (const val of Object.values(starterMap)) {
    if (normalize(val) === normCurrent) return true;
  }
  for (const lang of ALL_LANGS) {
    if (normalize(getBoilerplateForLanguage(question, lang)) === normCurrent) {
      return true;
    }
  }
  return false;
}
