// Runs the learner's JavaScript away from the page. The page stops this worker if it hangs.
onmessage = ({ data: { code, fn, tests } }) => {
  const log = [];
  const say = (...a) => log.length < 100 && log.push(a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' '));
  console.log = console.info = console.warn = console.error = say;
  try {
    const f = new Function(`${code}\n;return typeof ${fn} === "function" ? ${fn} : null;`)();
    if (!f) throw new Error(`Define a function called ${fn}.`);
    postMessage({ log, results: tests.map(([args]) => {
      try { const got = f(...structuredClone(args)); return { got: got === undefined ? null : JSON.parse(JSON.stringify(got)) }; } catch (e) { return { error: String(e) }; }
    }) });
  } catch (e) { postMessage({ log, fatal: String(e) }); }
};
