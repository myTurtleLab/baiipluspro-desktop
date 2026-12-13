"""Join the calculator's JavaScript ES modules into one classic script (FR-ARC-03).

The engine and LCD code (src/) are native ES modules, which a page given to pywebview as
inline HTML cannot load (no file:// module loading, and the app runs no local web server).
This module rewrites each module as a function that returns its exports, in dependency
order, under one registry object:

    import { a, b as c } from './x.js';   ->  const { a, b: c } = __m["x.js"];
    export function f() {}                 ->  function f() {}      (f added to the exports)
    export const K = 1;                    ->  const K = 1;         (K added to the exports)
    export { g, h as i };                  ->  (removed; g and h added as g and i)

Only these forms are accepted; anything else (default exports, namespace or dynamic
imports, imports from packages) raises AssembleError, so a change in src/ cannot slip
through silently. Each module keeps its own scope, so equal local names never clash.
Standard library only. (c) 2026 Law Sir.
"""

from __future__ import annotations

import posixpath
import re
from pathlib import Path

IMPORT_RE = re.compile(r"^[ \t]*import[ \t]*\{([^}]*)\}[ \t]*from[ \t]*(['\"])([^'\"]+)\2[ \t]*;?[ \t]*$", re.M)
ANY_IMPORT_RE = re.compile(r"^[ \t]*import\b", re.M)
EXPORT_DECL_RE = re.compile(r"^export[ \t]+((?:async[ \t]+)?function\*?|const|let|var|class)[ \t]+([A-Za-z_$][\w$]*)", re.M)
EXPORT_LIST_RE = re.compile(r"^export[ \t]*\{([^}]*)\}[ \t]*;?[ \t]*$", re.M)
ANY_EXPORT_RE = re.compile(r"^[ \t]*export\b", re.M)
NAME_RE = re.compile(r"^[A-Za-z_$][\w$]*$")


class AssembleError(ValueError):
    pass


def _names(spec: str, where: str):
    """'a, b as c' -> [('a', 'a'), ('b', 'c')] as (local/exported name, alias)."""
    out = []
    for part in spec.split(","):
        part = " ".join(part.split())
        if not part:
            continue
        bits = part.split(" as ")
        if len(bits) == 1:
            a = b = bits[0]
        elif len(bits) == 2:
            a, b = bits
        else:
            raise AssembleError(f"{where}: cannot read '{part}'")
        if not (NAME_RE.match(a) and NAME_RE.match(b)):
            raise AssembleError(f"{where}: cannot read '{part}'")
        out.append((a, b))
    return out


def _resolve(base: str, spec: str, where: str) -> str:
    if not spec.startswith("./") and not spec.startswith("../"):
        raise AssembleError(f"{where}: only relative imports are allowed ('{spec}')")
    path = posixpath.normpath(posixpath.join(posixpath.dirname(base), spec))
    if path.startswith("../"):
        raise AssembleError(f"{where}: import outside src/ ('{spec}')")
    return path


def transform(rel: str, text: str):
    """Return (deps, wrapped_code) for module `rel` (path relative to src/, '/' separators)."""
    deps = []

    def repl_import(m):
        dep = _resolve(rel, m.group(3), rel)
        deps.append(dep)
        pairs = _names(m.group(1), rel)
        inner = ", ".join(a if a == b else f"{a}: {b}" for a, b in pairs)
        return f"const {{ {inner} }} = __m[{dep!r}];"

    body = IMPORT_RE.sub(repl_import, text)
    if ANY_IMPORT_RE.search(body):
        line = body[ANY_IMPORT_RE.search(body).start():].splitlines()[0]
        raise AssembleError(f"{rel}: unsupported import form: {line.strip()}")

    exports = []

    def repl_decl(m):
        exports.append((m.group(2), m.group(2)))
        return f"{m.group(1)} {m.group(2)}"

    body = EXPORT_DECL_RE.sub(repl_decl, body)

    def repl_list(m):
        exports.extend(_names(m.group(1), rel))
        return ""

    body = EXPORT_LIST_RE.sub(repl_list, body)
    if ANY_EXPORT_RE.search(body):
        line = body[ANY_EXPORT_RE.search(body).start():].splitlines()[0]
        raise AssembleError(f"{rel}: unsupported export form: {line.strip()}")

    seen = set()
    for _, alias in exports:
        if alias in seen:
            raise AssembleError(f"{rel}: '{alias}' exported twice")
        seen.add(alias)
    ret = ", ".join(f"{alias}: {local}" for local, alias in exports)
    code = (f"__m[{rel!r}] = (function () {{\n'use strict';\n{body}\n"
            f"return Object.freeze({{ {ret} }});\n}})();\n")
    return deps, code


def bundle(src_dir: Path, entries) -> str:
    """One classic script defining window.__mods (a registry of every module's exports)."""
    src_dir = Path(src_dir)
    order, done, active = [], {}, set()

    def visit(rel: str, chain):
        if rel in done:
            return
        if rel in active:
            raise AssembleError("import cycle: " + " -> ".join(chain + [rel]))
        f = src_dir / rel
        if not f.is_file():
            raise AssembleError(f"missing module {rel} (from {chain[-1] if chain else 'entry'})")
        active.add(rel)
        deps, code = transform(rel, f.read_text(encoding="utf-8"))
        for d in deps:
            visit(d, chain + [rel])
        active.discard(rel)
        done[rel] = code
        order.append(rel)

    for e in entries:
        visit(e, [])
    parts = ["(function () {\n'use strict';\nvar __m = {};\n"]
    parts += [done[r] for r in order]
    parts.append("window.__mods = __m;\n})();\n")
    return "".join(parts)


def module_order(src_dir: Path, entries):
    """The dependency order bundle() uses (for tests and the build report)."""
    src_dir = Path(src_dir)
    order, seen = [], set()

    def visit(rel):
        if rel in seen:
            return
        seen.add(rel)
        deps, _ = transform(rel, (src_dir / rel).read_text(encoding="utf-8"))
        for d in deps:
            visit(d)
        order.append(rel)

    for e in entries:
        visit(e)
    return order
