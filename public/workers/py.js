import { loadPyodide } from '../pyodide/pyodide.mjs';
const HARNESS = `
import json, io, copy, contextlib, traceback
def __run(code, fn, tests):
    out = io.StringIO()
    def tidy():
        lines = traceback.format_exc().strip().split("\\n")
        at = [l.strip() for l in lines if 'solution.py' in l]
        return (at[-1].replace('File "solution.py", ', '') + ": " if at else "") + lines[-1]
    with contextlib.redirect_stdout(out):
        try:
            space = {"__name__": "solution"}
            exec(compile(code, "solution.py", "exec"), space)
            if not callable(space.get(fn)):
                raise NameError("Define a function called " + fn + ".")
        except Exception:
            return json.dumps({"fatal": tidy(), "log": [l for l in out.getvalue().split("\\n") if l][:100]})
        results = []
        for args, _ in json.loads(tests):
            try:
                results.append({"got": json.loads(json.dumps(space[fn](*args)))})
            except Exception:
                results.append({"error": tidy()})
    return json.dumps({"results": results, "log": [l for l in out.getvalue().split("\\n") if l][:100]})
`;
const ready = loadPyodide({ indexURL: new URL('../pyodide/', import.meta.url).href }).then((py) => { py.runPython(HARNESS); return py; });
ready.then(() => postMessage({ ready: true }), (e) => postMessage({ fatal: `Python could not load: ${e}` }));
onmessage = async ({ data: { code, fn, tests } }) => {
  const py = await ready;
  postMessage(JSON.parse(py.globals.get('__run')(code, fn, JSON.stringify(tests))));
};
