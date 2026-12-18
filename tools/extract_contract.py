#!/usr/bin/env python3
"""Extract the Inertia frontend contract + fake preview data from the
Laravel app in ~/workspace/skaleupbd-landing. Read-only on the app.

Sources: routes/web.php + routes/auth.php, app/Support/RouteRegistry.php,
Inertia::render() call sites (controllers/middleware/routes), the page JSX
(destructured props, member accesses, .map row variables, useForm/router/
fetch calls) plus page-local partial imports under resources/js/Pages/.
"""
import json, re, sys
from pathlib import Path
from collections import defaultdict, OrderedDict

APP = Path.home() / "workspace/skaleupbd-landing"
OUT = Path.home() / "workspace/frontend-only-build"
EXCLUDE = {"Landing", "Pricing", "PrivacyPolicy"}

# ---------------------------------------------------------------- scanner
def _step(s, i):
    """If s[i] starts a string/comment, return index just past it, else None."""
    c = s[i]
    if c in "'\"`":
        j = i + 1
        while j < len(s):
            if s[j] == "\\": j += 2; continue
            if s[j] == c: return j + 1
            if c != "`" and s[j] == "\n": return j
            j += 1
        return len(s)
    if s.startswith("//", i):
        j = s.find("\n", i); return len(s) if j < 0 else j
    if s.startswith("/*", i):
        j = s.find("*/", i + 2); return len(s) if j < 0 else j + 2
    return None

def match(s, i):
    """Index of the bracket closing s[i] (one of ([{), or len(s)-1."""
    pairs = {"(": ")", "[": "]", "{": "}"}
    close = pairs[s[i]]; depth = 0; j = i
    while j < len(s):
        k = _step(s, j)
        if k is not None: j = k; continue
        if s[j] in pairs: depth += 1
        elif s[j] in ")]}":
            depth -= 1
            if depth == 0: return j
        j += 1
    return len(s) - 1

def split_top(s, sep=","):
    parts, depth, cur, i = [], 0, "", 0
    while i < len(s):
        k = _step(s, i)
        if k is not None: cur += s[i:k]; i = k; continue
        c = s[i]
        if c in "([{": depth += 1
        elif c in ")]}": depth -= 1
        if depth == 0 and s.startswith(sep, i):
            parts.append(cur); cur = ""; i += len(sep); continue
        cur += c; i += 1
    if cur.strip(): parts.append(cur)
    return parts

def statement(s, i):
    """Text from i to the ';' at bracket depth 0 (inclusive)."""
    depth, j = 0, i
    while j < len(s):
        k = _step(s, j)
        if k is not None: j = k; continue
        c = s[j]
        if c in "([{": depth += 1
        elif c in ")]}": depth -= 1
        elif c == ";" and depth <= 0: return s[i:j + 1]
        j += 1
    return s[i:]

def line_of(s, i): return s.count("\n", 0, i) + 1
def squish(s, n=200):
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r"[\w.+-]+@[\w-]+\.[\w.]+", "<redacted-email>", s)
    s = re.sub(r"\b01\d{9}\b", "<redacted-phone>", s)
    s = re.sub(r"\b[A-Za-z0-9_\-]{32,}\b", "<redacted-long-token>", s)
    return s if len(s) <= n else s[:n - 1] + "…"

def read(p): return p.read_text(errors="replace")

# ---------------------------------------------------------------- routes
def parse_routes():
    routes = []
    for fname in ("routes/web.php", "routes/auth.php"):
        s = read(APP / fname)
        groups = []  # (start, end, middleware text)
        for m in re.finditer(r"Route::middleware\(([^)]*(?:\[[^\]]*\])?[^)]*)\)\s*->group\(function\s*\(\)\s*(?:use\s*\([^)]*\))?\s*\{", s):
            brace = m.end() - 1
            groups.append((m.start(), match(s, brace), m.group(1).strip()))
        for m in re.finditer(r"Route::(get|post|put|patch|delete|any|redirect)\s*\(", s):
            stmt = statement(s, m.start())
            paren = stmt.index("(", stmt.index(m.group(1)))
            args = stmt[paren + 1:match(stmt, paren)]
            a = split_top(args)
            uri = a[0].strip().strip("'\"") if a else "?"
            if not uri.startswith("/"): uri = "/" + uri
            action = a[1].strip() if len(a) > 1 else ""
            ctrl = meth = None
            mm = re.search(r"([A-Za-z_\\]+)::class\s*,\s*'(\w+)'", action)
            if mm: ctrl, meth = mm.group(1).split("\\")[-1], mm.group(2)
            else:
                mm = re.search(r"([A-Za-z_\\]+)::class", action)
                if mm: ctrl, meth = mm.group(1).split("\\")[-1], "__invoke"
            name = re.search(r"->name\('([^']+)'\)", stmt)
            mw_route = re.findall(r"->middleware\((\[[^\]]*\]|'[^']+')\)", stmt)
            where = re.findall(r"->(where\w*\([^)]*\))", stmt)
            mw = [g[2] for g in groups if g[0] < m.start() < g[1]] + mw_route
            routes.append(dict(method=m.group(1).upper(), uri=uri,
                name=name.group(1) if name else None, controller=ctrl, action=meth,
                closure=ctrl is None, middleware=mw, where=where,
                file=fname, line=line_of(s, m.start()), stmt=stmt))
    return routes

def parse_registry():
    s = read(APP / "app/Support/RouteRegistry.php")
    body = s[s.index("private const MAP"):s.index("private const MENU")]
    reg = {}
    for m in re.finditer(r"'([\w.\-]+)'\s*=>\s*\[([^\]]*(?:\[[^\]]*\])?[^\]]*)\]", body):
        parts = [p.strip() for p in split_top(m.group(2))]
        def unq(x): return None if x in ("null", "") else x.strip("'\"")
        reg[m.group(1)] = dict(context=unq(parts[0]) if parts else None,
            key=unq(parts[1]) if len(parts) > 1 else None,
            tick=unq(parts[2]) if len(parts) > 2 else None,
            flags=re.findall(r"'(\w+)'", parts[3]) if len(parts) > 3 else [])
    return reg

# ---------------------------------------------------------------- PHP
def php_methods(s):
    out = []
    for m in re.finditer(r"function\s+(\w+)\s*\(", s):
        brace = s.find("{", m.end())
        semi = s.find(";", m.end())
        if brace < 0 or (0 <= semi < brace): continue
        out.append((m.group(1), m.start(), brace, match(s, brace)))
    return out

def strip_comments(s):
    out, i = "", 0
    while i < len(s):
        if s.startswith("//", i):
            j = s.find("\n", i); i = len(s) if j < 0 else j; continue
        if s.startswith("/*", i):
            j = s.find("*/", i + 2); i = len(s) if j < 0 else j + 2; continue
        k = _step(s, i)
        if k is not None: out += s[i:k]; i = k; continue
        out += s[i]; i += 1
    return out

def php_array_entries(expr):
    """If expr (trimmed) is a [...] literal, return [(key|None, value_expr)]."""
    e = expr.strip()
    if not e.startswith("["): return None
    inner = e[1:match(e, 0)]
    entries = []
    for part in split_top(inner):
        p = strip_comments(part).strip()
        if not p: continue
        m = re.match(r"'([^']+)'\s*=>\s*(.*)$", p, re.S) or re.match(r'"([^"]+)"\s*=>\s*(.*)$', p, re.S)
        if m: entries.append((m.group(1), m.group(2).strip()))
        else: entries.append((None, p))
    return entries

PHP_FILES = {}
def php_index():
    if PHP_FILES: return PHP_FILES
    for p in (APP / "app").rglob("*.php"):
        PHP_FILES[p] = read(p)
    return PHP_FILES

def find_php_function(name, prefer=None):
    """(path, body) for function $name; prefer = path to try first."""
    cands = []
    items = list(php_index().items())
    if prefer: items.sort(key=lambda kv: kv[0] != prefer)
    for p, s in items:
        for fn, st, br, en in php_methods(s):
            if fn == name: cands.append((p, s[br:en + 1]))
    return cands

def return_array(body):
    """Last/top 'return [...]' literal in a PHP body, if any."""
    best = None
    for m in re.finditer(r"return\s+(\[)", body):
        i = m.start(1); lit = body[i:match(body, i) + 1]
        if best is None or len(lit) > len(best): best = lit
    return best

def resolve_props_expr(expr, method_body, src_path, depth=0):
    """Return (OrderedDict key->php expr, notes list) for a render 2nd arg."""
    props, notes = OrderedDict(), []
    if expr is None or not expr.strip(): return props, notes
    if depth > 3: return props, [f"unresolved (depth): `{squish(expr,120)}`"]
    for part in split_top(expr, "+"):
        p = part.strip()
        entries = php_array_entries(p)
        if entries is not None:
            for k, v in entries:
                if k: props[k] = (v, method_body, src_path)
                elif v.startswith("..."):
                    sub, n = resolve_props_expr(v[3:], method_body, src_path, depth + 1)
                    props.update(sub); notes += n
            continue
        m = re.fullmatch(r"\$(\w+)", p)
        if m:  # $props built in the method
            var = m.group(1); found = False
            for am in re.finditer(r"\$" + var + r"\s*=\s*(\[)", method_body):
                i = am.start(1); lit = method_body[i:match(method_body, i) + 1]
                for k, v in php_array_entries(lit) or []:
                    if k: props[k] = (v, method_body, src_path); found = True
            for am in re.finditer(r"\$" + var + r"\['([^']+)'\]\s*=\s*", method_body):
                props[am.group(1)] = (statement(method_body, am.end()).rstrip(";"), method_body, src_path); found = True
            for am in re.finditer(r"\$" + var + r"\s*=\s*([^;\[]+);", method_body):
                sub, n = resolve_props_expr(am.group(1), method_body, src_path, depth + 1)
                if sub: props.update(sub); found = True
                notes += n
            if not found: notes.append(f"props variable `${var}` not statically resolved")
            continue
        if _is_simple_call(p) and _resolve_call(p, src_path):
            _p, _fn, _b = _resolve_call(p, src_path)
            _ret = _best_return(_b)
            if _ret and _ret.strip().startswith("["):
                for k, v in php_array_entries(_ret) or []:
                    if k: props.setdefault(k, (v, _b, _p))
                notes.append(f"`{squish(p,90)}` resolved from {_p.relative_to(APP)}::{_fn}() return array")
                continue
            if _ret and re.fullmatch(r"\$\w+", _ret.strip()):
                sub, n = resolve_props_expr(_ret.strip(), _b, _p, depth + 1)
                if sub:
                    for k, v in sub.items(): props.setdefault(k, v)
                    notes.append(f"`{squish(p,90)}` resolved from {_p.relative_to(APP)}::{_fn}()")
                    continue
        m = re.search(r"->(\w+)\s*\(", p) or re.search(r"::(\w+)\s*\(", p)
        if m and ("$" in p or "::" in p or "app(" in p):
            fn = m.group(1)
            cands = find_php_function(fn, prefer=src_path)
            # prefer a same-file hit; else only trust a unique definition
            chosen = None
            if cands and cands[0][0] == src_path: chosen = cands[0]
            elif len(cands) == 1: chosen = cands[0]
            elif cands:
                cls = re.search(r"(\w+)::class", p)
                if cls: chosen = next((c for c in cands if c[0].stem == cls.group(1)), None)
            if chosen:
                lit = return_array(chosen[1])
                if lit:
                    for k, v in php_array_entries(lit) or []:
                        if k: props.setdefault(k, (v, chosen[1], chosen[0]))
                    notes.append(f"`{squish(p,90)}` resolved from {chosen[0].relative_to(APP)}::{fn}() return array")
                    continue
                # return $x / built-up array in that function
                rm = re.search(r"return\s+\$(\w+)\s*;", chosen[1])
                if rm:
                    sub, n = resolve_props_expr("$" + rm.group(1), chosen[1], chosen[0], depth + 1)
                    if sub:
                        for k, v in sub.items(): props.setdefault(k, v)
                        notes.append(f"`{squish(p,90)}` resolved from {chosen[0].relative_to(APP)}::{fn}()")
                        continue
            notes.append(f"props from `{squish(p,140)}` — not statically resolved; prop names below come from the JSX")
            continue
        notes.append(f"props expression not statically resolved: `{squish(p,140)}`")
    return props, notes

def render_sites():
    sites = defaultdict(list)
    files = list((APP / "app/Http").rglob("*.php")) + [APP / "routes/web.php", APP / "routes/auth.php"]
    for p in files:
        s = read(p); methods = php_methods(s)
        for m in re.finditer(r"Inertia::render\('([^']+)'", s):
            page = m.group(1)
            paren = s.index("(", m.start())
            args = split_top(s[paren + 1:match(s, paren)])
            expr = args[1] if len(args) > 1 else None
            owner = None
            for fn, st, br, en in methods:
                if br < m.start() < en and (owner is None or br > owner[2]): owner = (fn, st, br, en)
            body = s[owner[2]:owner[3] + 1] if owner else s[max(0, m.start() - 700):m.start() + 400]
            props, notes = resolve_props_expr(expr, body, p)
            guards = []
            for ln in body.splitlines():
                t = ln.strip()
                if re.search(r"abort\(403|abort_unless|abort_if|is_platform_admin|isPlatformAdmin|canAccessModule|ownerOnly|isShopOwner|finance_access|businessHas|->can\(|Gate::|authorize\(", t) and not t.startswith(("//", "*", "/*")):
                    guards.append(squish(t, 180))
            sites[page].append(dict(file=str(p.relative_to(APP)), line=line_of(s, m.start()),
                controller=p.stem if "Controllers" in str(p) else None,
                method=owner[0] if owner else None, expr=squish(expr or "", 160),
                props=props, notes=notes, guards=sorted(set(guards))[:8],
                in_middleware="Middleware" in str(p), in_routes=str(p).startswith(str(APP / "routes")),
                body=body, src_path=p))
    return sites

# ---------------------------------------------------------------- JSX shape
ARRAY_M = {"map","filter","find","findIndex","some","every","reduce","forEach","slice","sort","flat","flatMap","includes","indexOf","join","concat","reverse","at"}
NUM_M = {"toFixed","toLocaleString","toPrecision"}
STR_M = {"trim","split","toLowerCase","toUpperCase","replace","replaceAll","startsWith","endsWith","padStart","padEnd","substring","charAt","match"}
IGNORE_M = {"length","toString","valueOf","keys","values","entries","then","catch","finally"}

class Node:
    __slots__ = ("kind","children","row","hint","php")
    def __init__(self):
        self.kind = None; self.children = OrderedDict(); self.row = None
        self.hint = None; self.php = None
    def child(self, k):
        if self.kind is None: self.kind = "object"
        return self.children.setdefault(k, Node())
    def as_array(self):
        if self.kind not in ("paginator",): self.kind = "array"
        if self.row is None: self.row = Node()
        return self.row

def apply_path(node, path):
    """path: list of keys, may contain ('[]',) markers. Returns end node."""
    cur = node
    for k in path:
        if k == "[]": cur = cur.as_array()
        else:
            if cur.kind == "array": cur = cur.row
            cur = cur.child(k)
    return cur

ACCESS = r"(?:\s*(?:\?\.|\.)\s*[A-Za-z_$][\w$]*|\s*\?\.\[[^\]]{1,40}\]|\s*\[[^\]]{1,40}\])*"

def parse_access(tail):
    keys, i = [], 0
    for m in re.finditer(r"(?:\?\.|\.)\s*([A-Za-z_$][\w$]*)|\[([^\]]{1,40})\]", tail):
        if m.group(1): keys.append(m.group(1))
        else:
            inner = m.group(2).strip()
            q = re.fullmatch(r"'([^']+)'|\"([^\"]+)\"", inner)
            if q: keys.append(q.group(1) or q.group(2))
            elif re.fullmatch(r"\d+", inner): keys.append("[]")
            else: keys.append("*")  # dynamic key: status/source-keyed map, not an array
    return keys

def record_access(root, base_path, keys):
    """Record member keys under base_path, interpreting JS builtin terminals."""
    keys = list(keys)
    hint = None
    while keys and keys[-1] in IGNORE_M: keys.pop()
    if keys and keys[-1] in ARRAY_M:
        keys.pop(); end = apply_path(root, base_path + keys); end.as_array(); return end
    if keys and keys[-1] in NUM_M: keys.pop(); hint = "number"
    elif keys and keys[-1] in STR_M: keys.pop(); hint = "string"
    # builtin in the middle (e.g. x.map(...).length handled above; x.filter.y is not real)
    clean = []
    for k in keys:
        if k in ARRAY_M | IGNORE_M | NUM_M | STR_M: break
        clean.append(k)
    end = apply_path(root, base_path + clean)
    if hint and end.kind is None: end.hint = hint
    return end

def collect_usage(src, var, root, base_path, depth=0):
    """All member accesses of `var` in src, plus .map row fields (scoped)."""
    for m in re.finditer(r"(?<![\w$.])" + re.escape(var) + r"\b(" + ACCESS + r")", src):
        tail = m.group(1)
        if tail.strip(): record_access(root, base_path, parse_access(tail))
    if depth > 3: return
    # iteration callbacks: var.path.map((row) => ...) / .filter(r => ...)
    pat = re.compile(r"(?<![\w$.])" + re.escape(var) + r"\b(" + ACCESS + r"?)\s*(?:\?\.|\.)\s*(map|filter|forEach|find|some|every|flatMap)\s*\(")
    for m in pat.finditer(src):
        keys = [k for k in parse_access(m.group(1)) if k not in ARRAY_M | IGNORE_M]
        paren = src.index("(", m.end() - 1)
        call = src[paren:match(src, paren) + 1]
        cm = re.match(r"\(\s*(?:async\s+)?\(?\s*(\{[^}]*\}|[A-Za-z_$][\w$]*)", call)
        if not cm: continue
        row_path = base_path + keys + ["[]"]
        apply_path(root, row_path)
        param = cm.group(1)
        if param.startswith("{"):
            for piece in split_top(param[1:-1]):
                k = piece.split(":")[0].split("=")[0].strip().lstrip(".")
                if re.fullmatch(r"[A-Za-z_$][\w$]*", k): apply_path(root, row_path + [k])
        elif param not in ("e", "ev", "event"):
            collect_usage(call, param, root, row_path, depth + 1)
            # row destructuring / aliases inside the callback
            collect_aliases(call, {param: row_path}, root, depth + 1)

def collect_aliases(src, known, root, depth=0):
    """const x = known.path; const {a, b: c} = known.path; useState(known.path)"""
    if depth > 3: return known
    new = dict(known)
    for var, base in list(known.items()):
        v = re.escape(var)
        for m in re.finditer(r"(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:useState\(\s*)?(?<![\w$.])" + v + r"\b(" + ACCESS + r")", src):
            keys = [k for k in parse_access(m.group(2)) if k not in ARRAY_M | IGNORE_M | NUM_M | STR_M]
            if m.group(1) not in new: new[m.group(1)] = base + keys
        for m in re.finditer(r"(?:const|let|var)\s+\[\s*([A-Za-z_$][\w$]*)\s*,[^\]]*\]\s*=\s*useState\(\s*" + v + r"\b(" + ACCESS + r")", src):
            keys = [k for k in parse_access(m.group(2)) if k not in ARRAY_M | IGNORE_M]
            if m.group(1) not in new: new[m.group(1)] = base + keys
        for m in re.finditer(r"(?:const|let|var)\s+\{([^}]{1,400})\}\s*=\s*" + v + r"\b(" + ACCESS + r")", src):
            keys = [k for k in parse_access(m.group(2)) if k not in ARRAY_M | IGNORE_M]
            for piece in split_top(m.group(1)):
                piece = piece.strip()
                mm = re.match(r"([A-Za-z_$][\w$]*)(?:\s*:\s*([A-Za-z_$][\w$]*))?", piece)
                if mm:
                    apply_path(root, base + keys + [mm.group(1)])
                    alias = mm.group(2) or mm.group(1)
                    if alias not in new: new[alias] = base + keys + [mm.group(1)]
    return new

def page_props_jsx(src):
    """(OrderedDict prop->(local_name, default_text), export_name)"""
    m = re.search(r"export\s+default\s+function\s+(\w+)\s*\(", src)
    if not m:
        m2 = re.search(r"export\s+default\s+(?:function\s*)?\(", src)
        if not m2: return OrderedDict(), None, None
        paren = src.index("(", m2.start()); name = None
    else:
        paren = src.index("(", m.end() - 1); name = m.group(1)
    params = src[paren + 1:match(src, paren)].strip()
    props = OrderedDict()
    if params.startswith("{"):
        inner = params[1:match(params, 0)]
        for piece in split_top(inner):
            piece = piece.strip()
            if not piece or piece.startswith("..."): continue
            mm = re.match(r"([A-Za-z_$][\w$]*)(?:\s*:\s*([A-Za-z_$][\w$]*))?(?:\s*=\s*(.*))?$", piece, re.S)
            if mm: props[mm.group(1)] = (mm.group(2) or mm.group(1), (mm.group(3) or "").strip())
    elif params:
        return props, name, params.split(",")[0].strip()  # props object param
    return props, name, None

_METHOD_CACHE = {}
def _methods_of(path):
    if path not in _METHOD_CACHE:
        s = read(path); _METHOD_CACHE[path] = (s, php_methods(s))
    return _METHOD_CACHE[path]

def _class_file(stem):
    stem = stem.split("\\")[-1]
    return next((p for p in php_index() if p.stem == stem), None)

def _method_body(path, name):
    if path is None: return None
    s, ms = _methods_of(path)
    for fn, st, br, en in ms:
        if fn == name:
            sig = s[st:br]
            rt = re.search(r":\s*\??([\w\\|]+)\s*$", sig.strip())
            body = s[br:en + 1]
            return body + f"\n/*__return_type:{rt.group(1) if rt else ''}__*/"
    return None

def _best_return(body):
    cands = []
    for m in re.finditer(r"\breturn\s+", body):
        st = statement(body, m.end()).rstrip().rstrip(";")
        if st and st not in ("null", "[]", "false", "true", "0", "''"): cands.append(st)
    return max(cands, key=len) if cands else None

def _resolve_call(expr, src):
    """(path, method, body) for a simple $this->x(), $this->svc->x(),
    Class::x() or app(Class::class)->x() call, else None."""
    e = expr.strip()
    if re.search(r"->(get|set|find|value|first|all|query|where)\s*\(", e) and "::" not in e.split("->")[0][-20:]:
        pass
    m = re.match(r"app\(\\?([\w\\]+)::class\)\s*->\s*(\w+)\s*\(", e)
    if m and m.group(2) in ("get","set","find","value"): return None
    if m:
        p = _class_file(m.group(1)); b = _method_body(p, m.group(2))
        return (p, m.group(2), b) if b else None
    m = re.match(r"\$this->(\w+)\s*->\s*(\w+)\s*\(", e)
    if m and src is not None:
        s = read(src)
        t = re.search(r"([\w\\]+)\s+\$" + m.group(1) + r"\b", s)
        if t:
            p = _class_file(t.group(1)); b = _method_body(p, m.group(2))
            return (p, m.group(2), b) if b else None
        return None
    m = re.match(r"\$this->(\w+)\s*\(", e)
    if m and src is not None:
        b = _method_body(src, m.group(1))
        return (src, m.group(1), b) if b else None
    m = re.match(r"\\?([\w\\]+)::(\w+)\s*\(", e)
    if m:
        p = src if m.group(1) in ("self", "static") else _class_file(m.group(1))
        b = _method_body(p, m.group(2))
        return (p, m.group(2), b) if b else None
    return None

def _is_simple_call(e):
    e = e.strip()
    if e.startswith("app("):
        m = re.match(r"app\([^)]*\)\s*->\s*\w+\s*\(", e)
        return bool(m) and match(e, m.end() - 1) == len(e) - 1
    if "(" not in e: return False
    i = e.index("(")
    return match(e, i) == len(e) - 1 and ("::" in e[:i] or "$this" in e[:i])

def php_shape(node, expr, depth=0, body=None, src=None):
    if expr is None or depth > 7: return
    e = expr.strip().rstrip(";").strip()
    if depth == 0: node.php = node.php or squish(e, 220)
    if not e: return
    _cast = re.match(r"^\((bool|int|float|string)\)", e)
    if _cast:
        node.hint = {"bool":"bool","int":"number","float":"number","string":"string"}[_cast.group(1)]; return
    if re.search(r"->(implode|join|diffForHumans|toDateString|toIso8601String)\([^)]*\)\s*$", e) or re.match(r"^\\?[\w\\]+::fmt\(", e):
        node.hint = node.hint or "string"; return
    if re.search(r"->(count|sum|avg|total|lastPage|currentPage)\(\s*\)\s*$", e) or re.match(r"^(count|round|abs|intval|floatval)\(", e):
        node.hint = node.hint or "number"; return
    if re.search(r"(===|!==|>=|<=)\s*[^=]", e) and not e.startswith("[") and "?" not in e:
        node.hint = node.hint or "bool"; return
    # $variable built in the controller method
    m = re.fullmatch(r"\$(\w+)", e)
    if m and body:
        var = m.group(1)
        am = re.search(r"\$" + var + r"\s*=\s*(?!=)", body)
        if am:
            php_shape(node, statement(body, am.end()).rstrip().rstrip(";"), depth + 1, body, src)
        for am in re.finditer(r"\$" + var + r"\['([^']+)'\]\s*=\s*(?!=)", body):
            if node.kind is None: node.kind = "object"
            php_shape(node.child(am.group(1)), statement(body, am.end()).rstrip().rstrip(";"), depth + 1, body, src)
        if re.search(r"\$" + var + r"\[\$", body) and node.kind in (None, "object"):
            node.kind = "object"; node.child("*")
        return
    if re.search(r"->items\(\s*\)\s*$", e):
        node.as_array(); return
    m = re.match(r"\$(\w+)\s*->", e)
    if m and body and not re.search(r"->(count|sum|avg|first|exists)\(\s*\)\s*$", e):
        am = re.search(r"\$" + m.group(1) + r"\s*=\s*(?!=)", body)
        if am and depth < 6:
            php_shape(node, statement(body, am.end()).rstrip().rstrip(";"), depth + 1, body, src)
            if node.kind or node.children: return
    # ternary / null-coalesce: shape from the longest branch
    if "?" in e and not e.startswith("[") and "->" not in e.split("?")[0][-3:]:
        parts = [x for x in split_top(re.sub(r"\?\?|\?:", "?", e), "?") ]
        branches = []
        for x in parts: branches += split_top(x, ":") if not x.strip().startswith(("'", '"')) else [x]
        branches = [b.strip() for b in branches if b.strip() and b.strip() not in ("null", "[]")]
        if len(branches) > 1 and depth < 6:
            php_shape(node, max(branches[1:] or branches, key=len), depth + 1, body, src)
            if node.kind or node.hint: return
    # immediately-invoked closure / closure value
    if re.match(r"^\(?\s*(?:function|fn)\b", e) or e.startswith("(function"):
        lit = return_array(e)
        if lit: php_shape(node, lit, depth + 1, body, src); return
    # service / helper call: follow it into the real method
    if _is_simple_call(e):
        r = _resolve_call(e, src)
        if r:
            p, fn, b = r
            _rt = re.search(r"__return_type:([A-Za-z\\|]*)", b)
            _rt = _rt.group(1) if _rt else ""
            if _rt in ("bool", "int", "float", "string", "void"):
                node.hint = {"bool":"bool","int":"number","float":"number","string":"string"}.get(_rt, node.hint)
                return
            ret = _best_return(b)
            if ret:
                php_shape(node, ret, depth + 1, b, p)
                if node.kind or node.hint or node.children: return
            node.hint = node.hint or None
            return
    if re.search(r"->paginate\(|->simplePaginate\(|->cursorPaginate\(", e):
        node.kind = "paginator"
        if node.row is None: node.row = Node()
        _php_row_keys(node.row, e, depth, body, src); return
    entries = php_array_entries(e)
    if entries is not None:
        if entries and all(k is None for k, _ in entries):
            row = node.as_array()
            if all(re.match(r"^'[^']*'$", v.strip()) for _, v in entries): row.hint = "string"
            elif all(re.match(r"^-?\d", v.strip()) for _, v in entries): row.hint = "number"
            else:
                for _, v in entries: php_shape(row, v, depth + 1, body, src)
            return
        if not entries:
            if node.kind is None: node.kind = "array"; node.row = node.row or Node()
            return
        if node.kind is None: node.kind = "object"
        for k, v in entries:
            if k: php_shape(node.child(k), v, depth + 1, body, src)
            elif v.strip().startswith("..."): php_shape(node, v.strip()[3:], depth + 1, body, src)
        return
    if re.search(r"->(map|get|all|values|toArray|keys|items|filter|sortBy\w*|take|chunk|groupBy)\(|collect\(|array_values\(|array_map\(", e) \
            and not re.search(r"->(first|count|sum|avg|value|exists)\(\s*\)?\s*$", e) and not re.search(r"->get\(\s*[\"']", e):
        if re.search(r"->groupBy\(", e) and "->map(" not in e:
            node.kind = node.kind or "object"; _php_row_keys(node.child("*"), e, depth, body, src); return
        row = node.as_array(); _php_row_keys(row, e, depth, body, src); return
    if re.search(r"->pluck\(", e):
        node.kind = node.kind or "object"; node.child("*"); return
    if re.match(r"^\(bool\)|^!", e) or re.search(r"===|!==|->exists\(\)|->isNotEmpty\(\)|->isEmpty\(\)|\bisset\(|::has\(|::hasTable\(|::hasColumn\(", e) or e in ("true", "false"):
        node.hint = node.hint or "bool"
    elif re.match(r"^\(int\)|^\(float\)|^-?\d", e) or re.search(r"->(count|sum|avg|max|min|total|lastPage|currentPage|balance)\(", e) or re.match(r"^(count|round|abs|intval|floatval|number_format)\(", e):
        node.hint = node.hint or "number"
    elif re.match(r"^\(string\)|^'|^\"", e) or re.search(r"diffForHumans\(\)|::fmt\(|->format\(|->toDateString\(\)|->toIso8601String\(\)|ucwords\(|trim\(|session\(", e):
        node.hint = node.hint or "string"

def _php_row_keys(row, expr, depth, body=None, src=None):
    # ->get(['id', 'name']) column list
    m = re.search(r"->get\(\s*\[([^\]]+)\]\s*\)", expr)
    if m:
        cols = re.findall(r"'([\w]+)'", m.group(1))
        if cols:
            if row.kind is None: row.kind = "object"
            for c in cols: row.child(c)
            return
    # row built by a helper: $row = $this->row($o, ...) / fn ($o) => $this->row(...)
    _mi = max(expr.rfind("->map("), expr.rfind("->through("))
    _scope = expr[_mi:] if _mi >= 0 else expr
    for m in re.finditer(r"(\$this->(?:\w+->)?\w+\s*\()", _scope):
        expr = _scope
        i = expr.index("(", m.start())
        call = expr[m.start():match(expr, i) + 1]
        r = _resolve_call(call, src)
        if r:
            ret = _best_return(r[2])
            if ret:
                php_shape(row, ret, depth + 1, r[2], r[0])
                if row.children:
                    for am in re.finditer(r"\$\w+\['([^']+)'\]\s*=", expr): row.child(am.group(1))
                    return
    m = re.search(r"(?:fn\s*\([^)]*\)\s*=>|return)\s*(\[)", expr)
    if m:
        i = m.start(1); lit = expr[i:match(expr, i) + 1]
        entries = php_array_entries(lit)
        if entries and any(k for k, _ in entries):
            if row.kind is None: row.kind = "object"
            for k, v in entries:
                if k: php_shape(row.child(k), v, depth + 1, body, src)
            return
    if re.search(r"->through\(|->map\(", expr):
        for mm in re.finditer(r"\[\s*'[\w]+'\s*=>", expr):
            lit = expr[mm.start():match(expr, mm.start()) + 1]
            entries = php_array_entries(lit)
            if entries and sum(1 for k, _ in entries if k) >= 2:
                if row.kind is None: row.kind = "object"
                for k, v in entries:
                    if k: php_shape(row.child(k), v, depth + 1, body, src)
                return


# ---------------------------------------------------------------- calls
def obj_keys(text):
    t = text.strip()
    if not t.startswith("{"): return None
    inner = t[1:match(t, 0)]
    keys = []
    for piece in split_top(inner):
        p = piece.strip()
        if not p: continue
        if p.startswith("..."): keys.append(p[:40]); continue
        m = re.match(r"(?:'([^']+)'|\"([^\"]+)\"|([A-Za-z_$][\w$]*))\s*(:|$)", p)
        if m: keys.append(m.group(1) or m.group(2) or m.group(3))
    return keys

def first_arg(src, paren):
    args = split_top(src[paren + 1:match(src, paren)])
    return [a.strip() for a in args]

def extract_calls(src, rel):
    calls, forms = [], []
    for m in re.finditer(r"useForm\s*\(", src):
        args = first_arg(src, src.index("(", m.start()))
        if args:
            k = obj_keys(args[0])
            forms.append(dict(file=rel, line=line_of(src, m.start()),
                fields=k, raw=None if k is not None else squish(args[0], 140)))
    for m in re.finditer(r"\b(router|[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)?)\.(post|put|patch|delete|get|visit|reload)\s*\(", src):
        who, verb = m.group(1), m.group(2)
        if who.split(".")[0] in ("window","document","console","Math","Object","Array","JSON","localStorage","sessionStorage","e","event","res","response","headers","params","searchParams","url","formData","fd","data","props","this"): continue
        if verb == "get" and who != "router": continue
        args = first_arg(src, src.index("(", m.end() - 1))
        if not args: continue
        payload = None
        if len(args) > 1:
            payload = obj_keys(args[1])
            if payload is None and verb in ("post","put","patch") and not args[1].startswith("{"):
                payload = [f"<{squish(args[1],60)}>"]
        calls.append(dict(kind=f"{who}.{verb}", method=verb.upper() if verb != "visit" else "GET(visit)",
            target=squish(args[0], 160), fields=payload, file=rel, line=line_of(src, m.start())))
    for m in re.finditer(r"(?<![\w$.])(post|put|patch|delete|submit)\s*\(\s*(?=[`'\"]|route\()", src):
        args = first_arg(src, src.index("(", m.start()))
        if args:
            calls.append(dict(kind=f"useForm.{m.group(1)}", method=m.group(1).upper(),
                target=squish(args[0], 160), fields=None, file=rel, line=line_of(src, m.start())))
    for m in re.finditer(r"\bfetch\s*\(", src):
        args = first_arg(src, src.index("(", m.start()))
        if not args: continue
        opts = args[1] if len(args) > 1 else ""
        mm = re.search(r"method\s*:\s*'(\w+)'", opts)
        fields = None
        bm = re.search(r"JSON\.stringify\(\s*(\{)", opts)
        if bm: fields = obj_keys(opts[bm.start(1):])
        elif "FormData" in src or re.search(r"body\s*:\s*fd\b", opts):
            fields = ["<FormData: " + ", ".join(sorted(set(re.findall(r"\.append\('([^']+)'", src)))) + ">"] if re.findall(r"\.append\('([^']+)'", src) else ["<FormData>"]
        calls.append(dict(kind="fetch", method=(mm.group(1) if mm else "GET"),
            target=squish(args[0], 160), fields=fields, file=rel, line=line_of(src, m.start())))
    for m in re.finditer(r"\baxios\.(get|post|put|patch|delete)\s*\(", src):
        args = first_arg(src, src.index("(", m.end() - 1))
        calls.append(dict(kind="axios." + m.group(1), method=m.group(1).upper(),
            target=squish(args[0], 160) if args else "?", fields=obj_keys(args[1]) if len(args) > 1 else None,
            file=rel, line=line_of(src, m.start())))
    # Inertia <Link method="post" href=...> mutations
    for m in re.finditer(r"<Link\b[^>]{0,400}?method=[\"'](post|put|patch|delete)[\"'][^>]{0,200}?>", src, re.S):
        href = re.search(r"href=\{([^}]+)\}|href=\"([^\"]+)\"", m.group(0))
        calls.append(dict(kind="Link", method=m.group(1).upper(),
            target=squish((href.group(1) or href.group(2)) if href else "?", 160),
            fields=None, file=rel, line=line_of(src, m.start())))
    return forms, calls

def local_imports(path, seen=None):
    """Page file + recursively imported files that live under Pages/."""
    seen = seen or []
    if path in seen or not path.exists(): return seen
    seen.append(path)
    src = read(path)
    for m in re.finditer(r"from\s+'([^']+)'", src):
        spec = m.group(1)
        if spec.startswith("@/Pages/"): base = APP / "resources/js" / spec[2:]
        elif spec.startswith("."): base = (path.parent / spec).resolve()
        else: continue
        for cand in (base.with_suffix(".jsx"), base.with_suffix(".js"), base):
            if cand.is_file() and "resources/js/Pages" in str(cand) and cand.suffix in (".jsx", ".js"):
                local_imports(cand, seen); break
    return seen

# ---------------------------------------------------------------- samples
# Rich, realistic DUMMY data (owner order): Bangladeshi names/districts,
# taka amounts, real status words, courier names, populated cards and
# charts. Every person/shop/phone/email below is invented; phones are
# 017000000xx, emails @example.com. No real seller/customer data.
NAMES = ["Rahim Uddin","Fatema Begum","Karim Hossain","Nasrin Akter","Tanvir Hasan","Sharmin Sultana","Arif Chowdhury","Mim Akter","Sakib Rahman","Rupa Das","Imran Hossain","Jannat Ferdous","Mahmudul Hasan","Sumaiya Islam","Rakibul Islam"]
SHOPS = ["Ruposhi Fashion House","Dhaka Dress Point","Noor Collection","Shapla Garments","Maa Fashion Gallery","Anika Boutique","Green Fashion BD","Sultan Clothing","Rongdhonu Fashion","Hossain Traders","Jamdani House","Narsingdi Textile Point"]
PRODUCTS = ["Cotton Three Piece - Maroon","Men's Panjabi - White","Women's Kurti - Floral","Denim Pant - Slim Fit","Saree - Jamdani Style","Kids T-Shirt Pack of 3","Hoodie - Winter Edition","Leather Sandal","Premium Polo Shirt","Abaya - Black","Linen Shirt - Sky Blue","Georgette Hijab"]
DISTRICTS = ["Dhaka","Chattogram","Khulna","Rajshahi","Sylhet","Barishal","Rangpur","Cumilla","Narayanganj","Gazipur","Mymensingh","Bogura","Jashore","Cox's Bazar","Narsingdi"]
AREAS = ["Mirpur 10","Uttara Sector 7","Dhanmondi 27","Mohammadpur","Badda","Agrabad","Sonadanga","Shaheb Bazar","Zindabazar","Nathullabad","Dhap","Kandirpar","Chashara","Tongi","Baburhat"]
COURIERS = ["Pathao","Steadfast","Paperfly","Carrybee"]
STATUSES = ["Pending","Processing","Shipped","Delivered","Delivered","Processing","Shipped","Pending","Delivered","Returned","Cancelled","Delivered"]
SOURCES = ["Facebook","Website","WhatsApp","Manual","Facebook","Website","POS","Messenger"]
SIZES = ["M","L","XL","S","L","M"]
COLORS = ["Maroon","Black","Navy Blue","Olive","White","Mustard"]
DATES = [f"2026-12-{d:02d}" for d in range(17, 0, -1)] + [f"2026-11-{d:02d}" for d in range(30, 16, -1)]

def pick(lst, i): return lst[i % len(lst)]

def scalar(key, i=0, hint=None, path=""):
    k = (key or "").lower()
    if "filters" in path or path.endswith(".filter"):
        if k == "status": return "All"
        if k in ("per_page","perpage"): return 20
        if k in ("page","current"): return 1
        if k in ("days","range","period"): return "30"
        if hint == "bool": return False
        return ""
    if k == "status" and ("auth" in path or "flash" in path):
        return None
    if re.match(r"(is|has|can|should|show|allow|use)[A-Z]", key or "") or k in ("configured","ending_soon","must_verify_email","mustverifyemail","totp_enabled","totpenabled","isplatform","hasshop","channelsplatform","verified_email","email_verified","setup_complete","has_store","hasstore","has_paid","haspaid"):
        return k not in ("ending_soon",)
    if k.endswith(("_pct","_percent","_percentage","_rate")) or k in ("pct","percent","percentage"):
        return round(58 + (i * 9) % 38 + 0.4, 1)
    if k.endswith("_count") or k in ("current","last","v","one","none","repeat","processed","breaching","live_rules","open_tasks","critical_open","confidence","web","inc","incomplete","processing","received","sent","shipped","delivered","cancelled","returned","pending_count","pendingcount","total_orders","attempt","tries","calls","missed","talked","answered","booked","stuck_count"):
        return 1 if k == "current" else 9 if k == "last" else 14 + (i * 13) % 240
    if k in ("day_short","dayshort","short_day"): return pick(["Thu 17 Dec","Wed 16 Dec","Tue 15 Dec"], i)
    if k in ("label","day") and any(w in path for w in ("series","days","chart","trend","daily","history")):
        return pick(["04 Dec","05 Dec","06 Dec","07 Dec","08 Dec","09 Dec","10 Dec","11 Dec","12 Dec","13 Dec","14 Dec","15 Dec","16 Dec","17 Dec"], i)
    if "balance" in k and any(w in path for w in ("billing","wallet","token","points")):
        return 1240 - i * 60
    if k in ("token_pack","pack","package_name"): return pick(["Growth","Startup Max","Enterprise","Startup Lite"], i)
    if k in ("token_until","expires_at","cycle_end"): return pick(["14 Jan 2027","28 Dec 2026","02 Feb 2027"], i)
    if k == "status" and ("seller" in path or "platform/dashboard" in path): return pick(["active","active","active","expired","active","none"], i)
    if k in ("qty","quantity") and "item" in path: return 1 + i % 3
    if k == "variant_name": return pick(["Maroon / L","White / XL","Floral / M","Navy / 32"], i)
    if k == "last_outcome": return pick(["answered","no_answer","busy"], i)
    if k == "previously_rejected": return False
    if k == "verdict" and "fraud" in path: return pick(["safe","safe","risky","low_sample"], i)
    if k == "stock" and hint == "bool": return 24 - i * 3
    if re.search(r"(^|_)(api_key|secret|token|password|access_key|private_key|otp|qr|otpauth)", k) and k not in ("token_balance",) or k in ("key_masked",):
        return "" if hint == "string" else None
    if hint != "number" and (hint == "bool" or re.match(r"(is|has|can|should|allow|show|enable|disable|use)_", k) or k in (
        "enabled","active","disabled","locked","blocked","low","pending","complete","completed","verified","connected",
        "published","read","selected","checked","required","available","online","approved","paid","default","is_default",
        "suspended","archived","deleted","hidden","visible","auto","automatic","success","ok","valid","exists","taken")):
        if k in ("blocked","suspended","locked","deleted","archived","disabled","hidden","low","taken"): return False
        return i % 5 != 4
    if k in ("created","updated","joined","ordered","delivered_on") : return pick(["17 Dec 2026","16 Dec 2026","15 Dec 2026","14 Dec 2026","13 Dec 2026","12 Dec 2026"], i)
    if k.endswith("_time") or k in ("created_time",): return pick(["10:24 AM","12:05 PM","3:42 PM","6:18 PM","8:30 PM","9:15 AM"], i)
    if "courier" in path and k in ("name","label","type","class","title","code","slug","driver","provider"):
        return pick(COURIERS, i) if k not in ("code","slug","driver","class") else pick(["pathao","steadfast","paperfly","carrybee"], i)
    if "source" in path and k in ("code",): return pick(["FB","WEB","WA","MANUAL","POS"], i)
    if "source" in path and k in ("label","name","title"): return pick(SOURCES, i)
    if k in ("zone",): return pick(["Inside Dhaka","Outside Dhaka"], i)
    if k in ("auto_call","auto_call_status"): return pick(["verified","queued","no_answer","verified","tagged"], i)
    if k in ("booking_status",): return pick(["booked","booked","pending","booked"], i)
    if k in ("processing_status",): return pick(["Processing","Processing","On Hold","Processing"], i)
    if k in ("woo_status",): return pick([None,"processing",None,"call-confirmed"], i)
    if k in ("woo_status_label",): return pick([None,"Processing",None,"Call Confirmed"], i)
    if k in ("delivery_method",): return pick(["Pathao - Inside Dhaka","Steadfast - Outside Dhaka","Paperfly - Outside Dhaka"], i)
    if k in ("site","site_label","source_label"): return pick(["Facebook Page","ruposhi-fashion.example.com","WhatsApp"], i)
    if k in ("items_text",): return pick(["Cotton Three Piece - Maroon (L)","Men's Panjabi - White (XL) x2","Saree - Jamdani Style","Kids T-Shirt Pack of 3, Linen Shirt - Sky Blue"], i)
    if k in ("pendingcount","pending_count"): return 86
    if k in ("verdict",): return "Sales are growing, delivery needs attention"
    if k in ("shopname","businessname","storename"): return pick(SHOPS, i)
    if k == "status" and "account" in path: return "pending"
    if k in ("preset",): return "month"
    if k in ("word","period_word","range_label","range_short","prev_label","day_label","prev_short","label_text"): return "This month" if "prev" not in k else "Last month"
    if k in ("best","best_courier"): return "Pathao"
    if k in ("best_slot","call_slot","slot"): return pick(["4 PM - 6 PM","12 PM - 2 PM","7 PM - 9 PM"], i)
    if k in ("avg","avg_text","average"): return "2 min 14 sec" if "call" in path else 1450
    if k in ("platform",): return pick(["meta","tiktok","google"], i) if "ads" in path else "Meta"
    if k in ("objective",): return pick(["Sales","Traffic","Messages","Engagement"], i)
    if k in ("direction",): return pick(["outgoing","incoming","outgoing","incoming"], i) if "call" in path or "message" in path else pick(["in","out"], i)
    if k in ("channel",): return pick(["facebook","instagram","whatsapp"], i)
    if k in ("sender","sender_name","author_name","actor_name","admin_name","who","by","added_by","processed_by","assignee","staff","owner","customer","contact","user","seller","sender_number","from_name"):
        return "01700000011" if k == "sender_number" else pick(NAMES, i)
    if k in ("q","search","query"): return ""
    if k in ("month",): return "2026-12"
    if k in ("from","to","prev_from","prev_to","reportfrom","reportto","cycle_start","cycle_end","closedthrough","publishedat","since","at","date_from","date_to"):
        return pick(["17 Dec 2026","01 Dec 2026","30 Nov 2026"], i) if k not in ("from","to") else ("2026-12-01" if k=="from" else "2026-12-17")
    if k in ("hour",): return pick(["9 AM","10 AM","11 AM","12 PM","1 PM","2 PM","3 PM","4 PM","5 PM","6 PM","7 PM","8 PM"], i)
    if k in ("file","file_name","filename"): return pick(["customers-december.csv","courier-invoice-pathao.xlsx","old-customer-list.csv"], i)
    if k in ("template",): return pick(["classic","modern","minimal"], i)
    if k in ("doc",): return "packing-slip"
    if k in ("tags",): return "VIP, repeat" if hint == "string" else ["VIP","repeat"]
    if k in ("ip",): return "203.0.113.24"
    if k in ("device",): return "Android - Chrome"
    if k in ("serverip",): return "203.0.113.10"
    if k in ("cnametarget",): return "shops.example.com"
    if k in ("businesspublicid","publicid"): return "SNB10005"
    if k in ("last4",): return "4821"
    if k in ("freshkey",): return None
    if k in ("shared_number","sharednumber"): return "09612000001"
    if k in ("telephony_mode","number_mode","booking_mode","mode"): return pick(["live","shared","api"], i) if k!="mode" else "hosted"
    if k in ("initial_tab","initial_filter","tab"): return "all"
    if k in ("announcement",): return "আসসালামু আলাইকুম, আপনার অর্ডারটি কনফার্ম করতে ১ চাপুন।"
    if k in ("key1_action",): return "confirm"
    if k in ("key2_action",): return "cancel"
    if k in ("weekly_off",): return "Friday"
    if k in ("priority","priority_label"): return pick(["High","Medium","Low","Urgent"], i) if "label" in k or hint!="number" else 1+i%4
    if k in ("rule_name","rule"): return pick(["Pending order follow-up","No answer retry","Return check","Low stock alert"], i)
    if k in ("action",): return pick(["approved","updated","called","sent"], i)
    if k in ("outcome","result","call_status","claim_status","status_label","send_status"): return pick(["Answered","Confirmed","No Answer","Delivered"], i)
    if k in ("snippet","detail","desc","headline","transcript","reply_template","return_policy"):
        return pick(["আপু, মেরুন কালারটা আছে? L সাইজ লাগবে।","Customer asked for delivery after 4 PM.","ঢাকার ভিতরে ডেলিভারি চার্জ ৬০ টাকা।","Repeat customer - 6 orders, 5 delivered."], i)
    if k in ("product","product_sku"): return pick(PRODUCTS, i) if k=="product" else f"SKU-{2400+i*11}"
    if k in ("company",): return pick(COURIERS, i)
    if k in ("bucket",): return pick(["0-3 days","4-7 days","8-15 days"], i)
    if k in ("basis",): return "delivered"
    if k in ("ext","extension"): return str(101 + i)
    if k in ("host",): return "pbx.example.com"
    if k in ("username",): return f"shop{1005+i}"
    if k in ("initials",): return pick(["RU","FB","KH","NA","TH"], i)
    if k in ("setup","setup_done","included","blacklisted","disputed","voided","quick","searched","ai_replied","window_open","thread_truncated","cross_sale","shared","late","peak","standard","low_data","estimate_enabled","pendingapproval","standard"):
        return k in ("setup","setup_done","included","window_open","shared","estimate_enabled")
    if re.fullmatch(r"(cogs|collected|settled|still|expected|unsettled|difference|estimate|spent|ltv|per_order|avg_value|running|opening|delivery_inside|delivery_outside|install|vat|minrech|bills|suggested|speed|wrote|estimated|data_check|new|imported|skipped|recipients|sendable|confirmed|no_answer|not_called|notcalled|with_owner|present|absent|leave|cartons|left|purchases|retry|sent_by_ai|pending_approvals|in|out|net|a|delivery)", k) and hint != "string":
        if k in ("delivery_inside",): return 60
        if k in ("delivery_outside",): return 120
        if k in ("a",): return 500
        if re.fullmatch(r"(cogs|collected|settled|still|expected|unsettled|estimate|spent|ltv|per_order|avg_value|running|opening|install|bills|in|out|net|difference)$", k): return 18450 + (i % 9) * 4750
        return 8 + (i * 17) % 320
    if "account" in path and k in ("name","label","title"): return pick(["Cash in Hand","bKash Merchant","Nagad","DBBL Bank - Mirpur","COD Receivable","Petty Cash"], i)
    if "categor" in path and k in ("name","label"): return pick(["Product Purchase","Delivery Charge","Ad Spend","Rent","Packaging","SMS","Salary","Other Income"], i)
    if k in ("setupdone","dailyclosingon","cansee"): return True
    if k in ("fee_overdue","low_balance","needs_human","previously_rejected","expiring_soon"): return False if hint!="number" else 7
    if k in ("block_reason",): return None
    if k in ("package_price","pack_price"): return pick([2999,1499,6000,500], i)
    if k in ("bkash","nagad","rocket"): return "01700000011"
    if k in ("approval_status",): return pick(["approved","approved","approved","pending","approved"], i)
    if k in ("sellers",) and "stats" in path: return 148
    if k in ("active","expired") and hint=="number": return 121 if k=="active" else 19
    if k in ("new_today",): return 6
    if k in ("points_sold",): return 186400
    if k in ("days",) and "ads" in path: return 30
    if k in ("ad_account_id",): return "act_100000000000001"
    if k in ("usd_rate",): return 122
    if k in ("billed_to",): return "Ruposhi Fashion House"
    if k in ("last_sync",): return "17 Dec 2026, 9:40 PM"
    if k in ("healthy","negative","sold","purchased","returns"): return pick([186,3,1240,960,58], i) if k!="healthy" else 186
    if k in ("verdict",) and "fraud" in path: return "Good customer"
    if k in ("callbacks_due","calls_today","confirmed_today","orders_today","new_customers"): return 26 + i * 7
    if "campaign" in path and k in ("name","title"): return pick(["Winter Three Piece - Sales","Eid Panjabi Collection","Jamdani Saree - Messages","Kids Combo Offer","Abaya New Arrival","Clearance Sale - 40% Off"], i)
    if "campaign" in path and k == "status": return pick(["ACTIVE","ACTIVE","PAUSED","ACTIVE"], i)
    if k == "insights": return {"spend": 96450, "impressions": 412600, "clicks": 18940, "reach": 286300}
    if k == "meta" and hint != "number": return {}
    if k == "status" and ("seller" in path or "platform" in path): return pick(["active","active","active","expired","active","none"], i)
    if k in ("token_pack","pack","package_name"): return pick(["Growth","Startup Max","Enterprise","Startup Lite"], i)
    if k in ("token_until","expires_at","cycle_end"): return pick(["14 Jan 2027","28 Dec 2026","02 Feb 2027"], i)
    if k in ("paid_total",): return 17994 - i * 1200
    if k in ("orders","customers") and "seller" in path: return 1284 - i * 96 if k=="orders" else 842 - i * 57
    if k in ("updated_ago","created_ago"): return pick(["12 minutes ago","1 hour ago","3 hours ago","Yesterday"], i)
    if k in ("name",) and "packages" in path: return pick(["Startup Lite","Startup Max","Growth","Enterprise"], i)
    if k in ("price",) and "packages" in path: return pick([500,1499,2999,6000], i)
    if k in ("id",) or k.endswith("_id") and "public" not in k and "tracking" not in k and "transaction" not in k:
        return 1000 + i * 7 + (3 if k != "id" else 0)
    if "public_id" in k: return f"SNB{10000 + i * 13}"
    if "invoice" in k or "order_no" in k or "order_number" in k or k in ("code","ref","reference","voucher_no","purchase_no","sku"):
        if k == "sku": return f"SKU-{2400 + i * 11}"
        return f"INV-{26000 + i * 17}"
    if "tracking" in k or "consignment" in k: return f"PTH{8841200 + i * 137}"
    if "trx" in k or "transaction_id" in k: return f"TXN{7000000 + i * 12345}"
    if "email" in k: return f"seller{i + 1}@example.com"
    if "phone" in k or "mobile" in k or "whatsapp" in k or "msisdn" in k or k in ("number","did","caller","callee","from_number","to_number"):
        return "09612000001" if k in ("did",) else f"017000000{i % 10}{(i * 3) % 10}"
    if "shop_name" in k or "business_name" in k or "store_name" in k or k in ("shop","business","store","seller_name"):
        return pick(SHOPS, i)
    if "product" in k and ("name" in k or "title" in k): return pick(PRODUCTS, i)
    if "customer" in k and "name" in k: return pick(NAMES, i)
    if k in ("name","title","label","full_name","owner_name","staff_name","employee_name","user_name","display_name","contact_name","receiver","sender_name"):
        if re.search(r"product|item|inventory|stock|\.prod\.|top|low_stock|sku", path): return pick(PRODUCTS, i)
        if re.search(r"shop|seller|business|store|platform|claim", path) and k == "name": return pick(SHOPS, i)
        if k in ("title","label"): return pick(["New order received","Delivery update","Low stock alert","Points top-up approved","Missed call","Courier payment received"], i)
        return pick(NAMES, i)
    if "district" in k or "city" in k or "zone" in k and "name" in k: return pick(DISTRICTS, i)
    if "area" in k or "thana" in k or "upazila" in k: return pick(AREAS, i)
    if "address" in k: return f"House {12 + i}, Road {3 + i % 9}, {pick(AREAS,i)}, {pick(DISTRICTS,i)}"
    if "courier" in k and hint != "number": return pick(COURIERS, i)
    if k in ("status","order_status","delivery_status","state","stage"):
        if re.search(r"call", path): return pick(["Answered","Missed","Answered","No Answer","Busy"], i)
        if re.search(r"payment|claim|billing|approval", path): return pick(["Approved","Pending","Approved","Approved","Pending"], i)
        if re.search(r"purchase", path): return pick(["Received","Partially Received","Ordered","Received"], i)
        return pick(STATUSES, i)
    if "source" in k: return pick(SOURCES, i)
    if k in ("size",): return pick(SIZES, i)
    if "color" in k or "colour" in k:
        return pick(["#411550","#0F766E","#B45309","#1D4ED8","#BE123C"], i) if ("hex" in k or "brand" in k or "theme" in k or "primary" in k or "accent" in k or "bg" in k) else pick(COLORS, i)
    if "category" in k: return pick(["Women's Fashion","Men's Fashion","Kids","Footwear","Accessories"], i)
    if "brand" in k: return pick(["Ruposhi","Noor","Shapla","Anika"], i)
    if "supplier" in k: return pick(["Baburhat Textile","Islampur Fabrics","Keraniganj Garments Supply","Narsingdi Weaving"], i)
    if "branch" in k or "warehouse" in k: return pick(["Main Warehouse - Mirpur","Baburhat Outlet","Uttara Branch"], i)
    if "department" in k: return pick(["Sales","Delivery","Accounts","Customer Support","Warehouse"], i)
    if "role" in k: return pick(["admin","manager","staff","accountant"], i)
    if "package" in k or "plan" in k or "pack" in k and "name" in k: return pick(["Growth","Startup Max","Enterprise","Startup Lite"], i)
    if "method" in k or "gateway" in k or "provider" in k: return pick(["bKash","Nagad","Cash on Delivery","Bank Transfer"], i)
    if "slug" in k or "subdomain" in k: return pick(["ruposhi-fashion","noor-collection","shapla-garments"], i)
    if "url" in k or "link" in k or "href" in k or "website" in k or "domain" in k:
        return "ruposhi-fashion.example.com" if "domain" in k else "https://example.com/sample"
    if "image" in k or "photo" in k or "logo" in k or "thumb" in k or "avatar" in k or "banner" in k:
        return None
    if k in ("locale","language","lang"): return "bn"
    if "currency" in k: return "BDT"
    if k in ("symbol",): return "৳"
    if "note" in k or "remark" in k or "comment" in k or "message" in k or "body" in k or "text" in k or "description" in k or "details" in k:
        return pick(["Customer confirmed on call, deliver after 4 PM.","আসসালামু আলাইকুম, এই থ্রি-পিসটার দাম কত?","Size L available ache, order confirm korbo?","Please call before delivery.","Repeat customer, handle with care.","ঢাকার ভিতরে ডেলিভারি চার্জ কত?"], i)
    if "reason" in k: return pick(["Customer did not answer","Wrong address","Customer changed mind","Price issue"], i)
    if "type" in k or "kind" in k:
        if re.search(r"finance|transaction|income|expense|cash", path): return pick(["income","expense","income","expense"], i)
        if re.search(r"call", path): return pick(["outgoing","incoming","outgoing"], i)
        return pick(["order","delivery","payment","stock"], i)
    if re.search(r"(_at$|_on$|^date|_date$|day$|^day$|created|updated|delivered_at|due|expiry|expires|started|ended|joined|last_)", k) and hint != "number":
        if "time" in k and "at" not in k: return pick(["10:24 AM","12:05 PM","3:42 PM","6:18 PM","8:30 PM"], i)
        d = pick(DATES, i)
        return d if (k in ("date","day") or k.endswith("_date")) else f"{d}T{10 + i % 10:02d}:{(i * 13) % 60:02d}:00+06:00"
    if k in ("time","ago","human","when") or "human" in k or k.endswith("_ago"):
        return pick(["12 minutes ago","1 hour ago","3 hours ago","Yesterday","2 days ago"], i)
    if "duration" in k or "seconds" in k or "talk" in k: return 45 + (i * 37) % 260
    if "minutes" in k: return 480 - i * 23
    if "percent" in k or "rate" in k or k in ("ratio","roas","ctr","cvr","share","growth","change","margin"):
        return round(2.4 + (i % 5) * 0.6, 2) if k == "roas" else round(62 + (i * 7) % 34 + 0.5, 1)
    if re.search(r"(price|amount|total|subtotal|cost|charge|fee|balance|revenue|sales|income|expense|profit|loss|salary|paid|due|advance|cod|value|spend|budget|credit|debit|cash|bank|bkash|nagad|earning|payable|receivable|discount|refund|settlement|collection|turnover|gmv|aov|cpc|cpm|cpa)", k):
        if "charge" in k or "fee" in k or "discount" in k: return pick([60,80,120,130,150], i)
        if any(w in path for w in ("series","days","chart","trend","daily")): return 14250 + (i % 7) * 2850 + i * 420
        if re.search(r"(revenue|sales|gmv|turnover|balance|profit|income|expense_total|orders_total)", k):
            return 1284 if k == "orders_total" else 486250 - i * 18750
        if any(w in path for w in (".kpis",".stats",".summary",".cards")): return 96400 + (i % 7) * 12750
        if "salary" in k: return 22000 + i * 2500
        return 850 + (i * 370) % 3200
    if "points" in k or "point" in k or "wallet" in k or "credits" in k: return 1240 - i * 85
    if re.search(r"(qty|quantity|stock|count|orders|items|units|total_orders|visits|views|clicks|impressions|leads|customers|sellers|products|calls|messages|unread|attempts|days|limit|used|remaining|threshold|weight|score|rank|position|sort|order_index|page|per_page|level|step|version|age|hours)", k) or hint == "number":
        if "stock" in k or "qty" in k or "quantity" in k: return 4 + (i * 9) % 140
        if "impressions" in k or "views" in k: return 18400 + i * 2300
        if "clicks" in k or "visits" in k: return 1260 + i * 140
        if k in ("page","current_page"): return 1
        if "per_page" in k: return 20
        if "score" in k: return 72 + i * 3 % 26
        if "weight" in k: return 0.5
        return 6 + (i * 11) % 180
    if k in ("group","tab","section","filter","view","mode","sort_by","range","period"):
        return {"group":"home","mode":"hosted","range":"30","period":"month"}.get(k, "all")
    if k in ("icon",): return pick(["box","truck","wallet","users","phone","chart"], i)
    if k in ("key",): return pick(["orders","delivery","finance","messages"], i)
    if hint == "number": return 12 + i * 7
    if hint == "bool": return True
    return pick(["Sample","Regular","Standard","General"], i) if k else "Sample"

CHART_KEYS = re.compile(r"(series|chart|trend|daily|by_day|per_day|history|timeline|last_\d+|days$|points_data|graph)", re.I)

def sample(node, key="", i=0, depth=0, path=""):
    p = f"{path}.{key}".lower() if key else path
    k_ = (key or "").lower()
    if node is None: return scalar(key, i, path=p)
    if node.kind == "paginator":
        row = node.row or Node()
        if "data" in node.children and node.children["data"].row is not None:
            row = node.children["data"].row
        rows = [sample(row, key, j, depth + 1, p) for j in range(12)]
        out = {"current_page":1,"data":rows,"first_page_url":"https://example.com/?page=1","from":1,
               "last_page":9,"last_page_url":"https://example.com/?page=9",
               "links":[{"url":None,"label":"&laquo; Previous","active":False},
                        {"url":"https://example.com/?page=1","label":"1","active":True},
                        {"url":"https://example.com/?page=2","label":"2","active":False},
                        {"url":"https://example.com/?page=3","label":"3","active":False},
                        {"url":"https://example.com/?page=2","label":"Next &raquo;","active":False}],
               "next_page_url":"https://example.com/?page=2","path":"https://example.com","per_page":20,
               "prev_page_url":None,"to":12,"total":174}
        for k, c in node.children.items():
            if k not in out: out[k] = sample(c, k, i, depth + 1, p)
        return out
    if node.kind == "array":
        row = node.row or Node()
        if row.kind is None and not row.children:
            if re.search(r"status", key): return STATUSES[:8]
            if re.search(r"permission", key): return ["dashboard","orders","delivery","inventory","messages","finance","reports","settings"]
            if re.search(r"color|colour", key): return ["#411550","#0F766E","#B45309","#1D4ED8","#BE123C","#111827"]
            if re.search(r"courier", key): return COURIERS
            if re.search(r"district", key): return DISTRICTS[:10]
            if re.search(r"(label|day|date|month|name)", key): return DATES[:14][::-1]
            if row.hint == "number" or re.search(r"^(values|data|series|points|amounts|totals)$", key.lower()) or (CHART_KEYS.search(key) and not re.search(r"(orders|rows|items)", key.lower())):
                return [round(8200 + j * 1450 + (j % 4) * 2100 - (j % 3) * 900) for j in range(14)]
            if row.hint == "string": return [pick(["Facebook","Website","WhatsApp","Manual","POS"], j) for j in range(5)]
            return [{"id": 1000 + j * 7, "name": pick(NAMES, j)} for j in range(6)]
        row_keys = set(row.children)
        is_chart = bool(CHART_KEYS.search(key)) or bool(row_keys & {"date","day","label"}) and depth <= 2 and bool(row_keys & {"value","total","amount","orders","revenue","sales","count","delivered","pending","spend","y"})
        n = 14 if is_chart else (12 if depth <= 1 else 3)
        return [sample(row, key, j, depth + 1, p) for j in range(n)]
    if node.kind == "object" or node.children:
        if not node.children:
            if "count" in k_ or "status" in k_:
                return {"All": 1284, "Pending": 86, "Processing": 142, "Shipped": 118, "Delivered": 764,
                        "Returned": 58, "Cancelled": 71, "Incomplete": 24, "Pending Return": 9,
                        "Pending Cancel": 6, "Lost": 3, "Archived": 210}
            return {}
        out = {}
        if "*" in node.children:
            star = node.children["*"]
            if any(w in p for w in ("count","status","order","delivery","pipeline","tab")):
                keys = ["Pending","Processing","Shipped","Delivered","Returned","Cancelled","Incomplete","Pending Return","Pending Cancel","Lost"]
            elif any(w in p for w in ("courier",)):
                keys = COURIERS
            elif any(w in p for w in ("source","channel")):
                keys = ["Facebook","Website","WhatsApp","Manual","POS"]
            elif any(w in p for w in ("district","area","zone")):
                keys = DISTRICTS[:8]
            elif any(w in p for w in ("day","date","month")):
                keys = DATES[:10]
            else:
                keys = ["Pending","Processing","Shipped","Delivered","Returned"]
            base = {"Pending":86,"Processing":142,"Shipped":118,"Delivered":764,"Returned":58,"Cancelled":71,
                    "Incomplete":24,"Pending Return":9,"Pending Cancel":6,"Lost":3}
            for j, kk in enumerate(keys):
                out[kk] = base[kk] if (kk in base and star.kind is None and not star.children) else sample(star, kk, j, depth + 1, p)
        for kk, c in node.children.items():
            if kk == "*": continue
            out[kk] = 1284 if kk == "All" else 210 if kk == "Archived" else sample(c, kk, i, depth + 1, p)
        return out
    return scalar(key, i, node.hint, p)

def shape_lines(node, key, indent=0, seen=0):
    pad = "  " * indent
    if seen > 5: return [f"{pad}{key}: …"]
    if node.kind == "paginator":
        lines = [f"{pad}{key}: Laravel paginator {{current_page, data[], links[], per_page, total, last_page, from, to, next_page_url, prev_page_url, …}}"]
        row = node.row
        if "data" in node.children and node.children["data"].row is not None: row = node.children["data"].row
        if row is not None: lines += shape_lines(row, "data[] row", indent + 1, seen + 1)
        for k, c in node.children.items():
            if k not in ("data","links","current_page","per_page","total","last_page","from","to","next_page_url","prev_page_url"):
                lines += shape_lines(c, k, indent + 1, seen + 1)
        return lines
    if node.kind == "array":
        row = node.row or Node()
        if row.children:
            return [f"{pad}{key}: array of {{"] + \
                   [l for k, c in row.children.items() for l in shape_lines(c, k, indent + 1, seen + 1)] + \
                   [f"{pad}}}"]
        return [f"{pad}{key}: array of {row.hint or 'scalar/object (row fields not read by name in JSX)'}"]
    if node.children:
        return [f"{pad}{key}: {{"] + \
               [l for k, c in node.children.items() for l in shape_lines(c, k, indent + 1, seen + 1)] + \
               [f"{pad}}}"]
    return [f"{pad}{key}: {node.hint or 'scalar (string/number/bool/null — see PHP expression)'}"]

PERM_ALL = ['dashboard','orders','delivery','inventory','messages','purchase','callcenter','tasks','workinbox','ads','marketing','customers','hrm','finance','reports','settings','billing','storefront']

def nav_sections(platform=False):
    def item(label, icon, href, key=None, children=None, **kw):
        d = {"label":label,"icon":icon,"href":href}
        if key: d["key"] = key
        if children is not None: d["children"] = children
        d.update(kw); return d
    def ch(*pairs): return [{"label":a,"href":b} | ({"badgeKey":c} if len(p) > 2 else {}) for p in pairs for a,b,*c in [p] for c in [c[0] if c else None]]
    shop = [
      {"sec":None,"items":[item("Dashboard","grid","/dashboard","dashboard")]},
      {"sec":"Operations","items":[
        item("Orders","box","/orders","orders",ch(("New Order","/orders/create"),("Order List","/orders","orders_list"),("POS Orders","/orders/pos"),("Auto Pick Orders","/orders/autopick"),("Auto Call Center","/orders/autocall"),("Order Block List","/orders/block-list"),("Preorders","/orders/preorders"),("Orders Dashboard","/orders/dashboard"))),
        item("POS","cart","/pos","orders"),
        item("Delivery","truck","/delivery/ready","delivery",ch(("Ready to Ship","/delivery/ready","delivery_ready"),("Courier Management","/delivery/parcels"),("Scan To Update","/delivery/scan"),("Courier Invoice Upload","/delivery/invoice"),("Courier Ledger","/delivery/ledger"))),
        item("Inventory","layers","/inventory/dashboard","inventory",ch(("Inventory Dashboard","/inventory/dashboard"),("Products","/inventory/products"),("Stock Ledger","/inventory/ledger"),("Branches","/inventory/branches"),("Warranty","/inventory/warranty"))),
        item("Messages","chat","/messages/inbox","messages",[{"label":"Inbox","href":"/messages/inbox","badgeKey":"messages_inbox","badgeTitle":"AI drafts waiting for your approval"}]+ch(("Comments","/messages/comments"),("AI Activity","/messages/activity"),("AI Auto Reply","/settings?group=ai"))),
        item("Purchase","cart","/purchase","purchase",ch(("Purchase Dashboard","/purchase"),("Purchases","/purchases","purchases_toreceive"),("Suppliers","/suppliers"))),
        item("Task & Follow-up","check","/module/task","tasks",["Task Board","Agent Cockpit","Follow-up Management","My Follow-ups","Follow-up Performance"]),
        item("Call Center","phone","/call-center/dashboard","callcenter",ch(("Call Dashboard","/call-center/dashboard"),("Order Calls","/call-center/orders"),("Missed Calls","/call-center/missed","callcenter_missed"),("Call History","/call-center/history"),("Reports","/call-center/report"),("Call Setup","/call-center/setup"))),
        item("Work Inbox","inbox","/work-inbox/control","workinbox",ch(("Work Control","/work-inbox/control","work_control"),("Settings","/work-inbox/settings")))]},
      {"sec":"Growth","items":[
        item("Ads","chart","/ads","ads",ch(("Dashboard","/ads"),("Meta Ads","/ads/meta"),("Record Ad Spend","/ads/record-spend"),("Ad Profit","/ads/ad-profit"),("TikTok","/ads/tiktok"),("Google","/ads/google"))),
        item("Marketing","megaphone","/marketing","marketing",ch(("Automation","/marketing"),("SMS Marketing","/marketing/sms"),("SMS Report","/marketing/report"),("Sales Growth","/marketing/growth"))),
        item("Customers","users","/customers","customers",ch(("Customer List","/customers"),("Bulk Upload","/customers/upload"))),
        item("Storefront","store","/storefront","storefront",ch(("Overview","/storefront"),("My Pages","/storefront/pages"),("Store Settings","/storefront/settings")))]},
      {"sec":"Business Control","items":[
        item("HRM","briefcase","/hrm","hrm",ch(("HR Dashboard","/hrm"),("Attendance","/hrm/attendance"),("Departments & SOP","/hrm/departments"),("HR Settings","/hrm/settings"))),
        item("Finance","wallet","/finance","finance",ch(("Finance Dashboard","/finance"),("Accounts & Bank","/finance/accounts"),("Income & Expense","/finance/income-expense"),("Cash Flow","/finance/cash-flow"))),
        item("Reports","report","/reports","reports",ch(("Profit & Loss","/reports"),("Order Report","/reports/order"),("Courier Report","/reports/courier"),("Product Report","/reports/product"),("Employee Report","/reports/employee"),("Call Center Report","/reports/call"),("Customer Report","/reports/customer"))),
        item("Points & Billing","wallet","/billing","billing"),
        item("Settings","gear","/settings","settings",[],settings=True),
        item("Support","help","/module/support",None,["Help Center","Updates"])]}]
    if not platform: return shop
    plat = [
      {"sec":None,"items":[item("Platform Home","grid","/dashboard")]},
      {"sec":"Platform","items":[
        item("Sellers","users","/admin",None,ch(("Seller Dashboard","/admin"),("All Sellers","/admin/sellers"),("Seller Verification","/admin/claims","sellers_pending"))),
        item("All Storefronts","store","/admin/storefronts"),
        item("Call Center","phone","/admin/call-center",None,ch(("Overview","/admin/call-center"),("Approvals","/admin/call-center/approvals","callcenter_pending_payments"),("Seller Accounts","/admin/call-center/sellers"),("Number Stock","/admin/call-center/number-stock"),("Packages & Pricing","/admin/call-center/packages-pricing"),("Usage Reports","/admin/call-center/usage-reports"),("Contact Leads","/admin/call-center/contact-leads","callcenter_new_leads"),("Activity Log","/admin/call-center/activity-log"))),
        item("Settings","gear","/settings",None,[],settings=True)]}]
    return plat + shop

def shared_props(platform=False):
    return {
      "errors": {},
      "auth": {
        "user": {"id": 7 if platform else 21, "name": "Platform Admin" if platform else "Rahim Uddin",
                 "email": "admin@example.com" if platform else "seller@example.com",
                 "email_verified_at": "2026-11-02T10:15:00+06:00", "locale": "bn",
                 "totp_confirmed_at": None, "business_id": None if platform else 5,
                 "is_platform_admin": platform, "is_owner": not platform, "finance_access": True,
                 "role": "admin", "role_id": None, "permissions": None, "monthly_salary": None,
                 "staff_active": True, "created_at": "2026-11-02T10:15:00+06:00",
                 "updated_at": "2026-12-16T21:40:00+06:00"},
        "context": "platform" if platform else "shop",
        "business": None if platform else {"id": 5, "name": "Ruposhi Fashion House", "public_id": "SNB10005"},
        "permissions": PERM_ALL,
        "permission_ticks": {m: {"view": True, "edit": True, "delete": True, "export": True} for m in PERM_ALL},
        "payroll_enabled": True},
      "nav": {"sections": nav_sections(platform),
              "topbar": {"new_order": not platform, "order_list": not platform, "send_message": not platform}},
      "storeSetup": None if platform else {"complete": True},
      "pointsBalance": None if platform else 1240,
      "sfMenu": None if platform else {"hasStore": True, "mode": "hosted", "suspended": False,
                 "hasPaid": True, "menu": ["overview","pages","settings"], "subdomain": "ruposhi-fashion"},
      "viewAs": None,
      "locale": "bn",
      "translations": {},
      "translations_version": "sample-translations-version",
      "notifications": {"items": [
          {"id": 501, "kind": "order", "title": "New order received", "body": "INV-26017 — Fatema Begum, ৳1,850, Dhaka", "link": "/orders", "read": False, "time": "12 minutes ago"},
          {"id": 500, "kind": "delivery", "title": "Courier delivered", "body": "Pathao delivered INV-25983, COD ৳2,240", "link": "/delivery/parcels", "read": False, "time": "1 hour ago"},
          {"id": 499, "kind": "stock", "title": "Low stock alert", "body": "Cotton Three Piece - Maroon has 4 pieces left", "link": "/inventory/products", "read": False, "time": "3 hours ago"},
          {"id": 498, "kind": "billing", "title": "Points top-up approved", "body": "1,000 points added. Balance 1,240 points", "link": "/billing", "read": True, "time": "Yesterday"},
          {"id": 497, "kind": "call", "title": "Missed call", "body": "A customer from Chattogram called twice", "link": "/call-center/missed", "read": True, "time": "Yesterday"}],
        "unread": 3},
      "sidebarCounts": {"orders_list": 18, "delivery_ready": 26, "notifications_unread": 3,
        "messages_inbox": 7, "purchases_toreceive": 4, "work_control": 9,
        "callcenter_pending_payments": 5 if platform else 0, "callcenter_new_leads": 8 if platform else 0,
        "sellers_pending": 6 if platform else 0, "callcenter_missed": 11},
      "tokenGate": None if platform else {"balance": 1240, "blocked": False, "low": False, "pending": False},
      "flash": {"success": None, "error": None, "booking_done": None}}

def resolve_route_name(target, method, routes):
    m = re.search(r"route\('([^']+)'\)", target)
    if m: return m.group(1)
    t = target.strip()
    m = re.match(r"^[`'\"]([^`'\"]*)", t)
    if not m: return None
    url = m.group(1)
    if t.startswith("`"):
        inner = t[1:t.rfind("`")] if t.count("`") >= 2 else t[1:]
        url = re.sub(r"\$\{[^}]*\}", "{}", inner)
    elif "+" in t: url = url.rstrip("/") + "/{}"
    url = url.split("?")[0].rstrip("/") or "/"
    if not url.startswith("/"): return None
    segs = url.strip("/").split("/") if url != "/" else []
    verb = method.split("(")[0]
    for r in routes:
        if verb not in (r["method"], "GET") and r["method"] != verb: continue
        if verb != r["method"]: continue
        rs = r["uri"].strip("/").split("/") if r["uri"] != "/" else []
        if len(rs) != len(segs): continue
        if all(a == b or a.startswith("{") or b == "{}" for a, b in zip(rs, segs)):
            return r["name"]
    return None

def build_page(page, sites, routes):
    jsx = APP / "resources/js/Pages" / (page + ".jsx")
    src = read(jsx) if jsx.exists() else ""
    jsx_props, export, props_param = page_props_jsx(src) if src else (OrderedDict(), None, None)
    if props_param:
        for m in re.finditer(r"(?:const|let)\s+\{([^}]{1,600})\}\s*=\s*" + re.escape(props_param) + r"\b", src):
            for piece in split_top(m.group(1)):
                mm = re.match(r"\s*([A-Za-z_$][\w$]*)(?:\s*:\s*([A-Za-z_$][\w$]*))?(?:\s*=\s*(.*))?$", piece, re.S)
                if mm: jsx_props[mm.group(1)] = (mm.group(2) or mm.group(1), (mm.group(3) or "").strip())
        for m in re.finditer(r"(?<![\w$.])" + re.escape(props_param) + r"\.([A-Za-z_$][\w$]*)", src):
            jsx_props.setdefault(m.group(1), (None, ""))
    php_props, notes, guards, php_ctx = OrderedDict(), [], [], {}
    for s in sites:
        for k, v in s["props"].items():
            if k not in php_props:
                if isinstance(v, tuple): php_props[k], php_ctx[k] = v[0], (v[1], v[2])
                else: php_props[k] = v; php_ctx[k] = (s.get("body"), s.get("src_path"))
        notes += s["notes"]; guards += s["guards"]
    nodes = OrderedDict()
    order = list(php_props) + [k for k in jsx_props if k not in php_props]
    for k in order:
        node = Node(); nodes[k] = node
        if k in php_props: php_shape(node, php_props[k], 0, *php_ctx.get(k, (None, None)))
        local, default = jsx_props.get(k, (None, ""))
        if default == "[]": node.as_array()
        elif default == "{}" and node.kind is None: node.kind = "object"
        elif default in ("false","true"): node.hint = "bool"
        elif re.fullmatch(r"-?\d+(\.\d+)?", default or ""): node.hint = "number"
        elif re.match(r"^'.*'$|^\"", default or ""): node.hint = "string"
        if local and src:
            known = {local: []}
            for _ in range(3):
                grown = collect_aliases(src, known, node)
                if grown == known: break
                known = grown
            for var, base in known.items():
                collect_usage(src, var, node, base)
        if props_param and src:
            # props.<k>.x accesses
            for m in re.finditer(r"(?<![\w$.])" + re.escape(props_param) + r"\." + re.escape(k) + r"\b(" + ACCESS + r")", src):
                if m.group(1).strip(): record_access(node, [], parse_access(m.group(1)))
    files = local_imports(jsx) if jsx.exists() else []
    forms, calls = [], []
    for f in files:
        fo, ca = extract_calls(read(f), str(f.relative_to(APP)))
        forms += fo; calls += ca
    for c in calls: c["route_name"] = resolve_route_name(c["target"], c["method"], routes)
    page_routes = []
    for s in sites:
        if s["in_routes"]:
            page_routes += [r for r in routes if f"Inertia::render('{page}'" in r["stmt"]]
        elif s["in_middleware"]:
            page_routes += [dict(r, note="rendered by CallCenterSetupGate with HTTP 403 instead of the page, for staff while Call Center setup is incomplete")
                            for r in routes if r["method"] == "GET" and any("callcenter.gate" in m for m in r["middleware"])]
        elif s["controller"]:
            page_routes += [r for r in routes if r["controller"] == s["controller"] and r["action"] == s["method"]]
            page_routes += [dict(r, note=f"route closure calls {s['controller']}@{s['method']}() directly")
                            for r in routes if s["controller"] in r["stmt"]
                            and re.search(r"->" + str(s["method"]) + r"\s*\(", r["stmt"])]
    seen, uniq = set(), []
    for r in page_routes:
        key = (r["method"], r["uri"], r["name"])
        if key not in seen: seen.add(key); uniq.append(r)
    shared_used = sorted(set(re.findall(r"usePage\(\)\.props\.(\w+)", src)) |
                         {x for m in re.finditer(r"\{([^}]{1,300})\}\s*=\s*usePage\(\)\.props", src)
                          for x in re.findall(r"([A-Za-z_$][\w$]*)\s*(?:[:,=]|$)", m.group(1))})
    return dict(page=page, jsx=str(jsx.relative_to(APP)) if jsx.exists() else None, export=export,
                jsx_props=jsx_props, php_props=php_props, nodes=nodes, notes=sorted(set(notes)),
                guards=sorted(set(guards)), forms=forms, calls=calls, routes=uniq, sites=sites,
                files=[str(f.relative_to(APP)) for f in files], shared_used=shared_used, props_param=props_param)

HEADER = """# Scalenow Bd — Dashboard Frontend Contract

Every admin (Platform) and seller dashboard page, plus Auth: the exact
Inertia component name, file, route(s), permission checks, props and their
shapes, and every form field / submit call in the page. **Nothing here may
be renamed.** The Laravel backend is finished; a redesign keeps these names
and shapes exactly. Public Landing / Pricing / PrivacyPolicy are excluded
on purpose (finished, do not touch).

## How this was extracted (read this before trusting a shape)

Script-assisted, then spot-verified by hand against the code
(`tools/extract_contract.py`, re-runnable). Sources, all from the actual app:

1. `routes/web.php` + `routes/auth.php` — URI, HTTP method, route name,
   group + per-route middleware, `where*` constraints.
2. `app/Support/RouteRegistry.php` — the permission declaration for every
   named route (context / module key / tick / flags), enforced by
   `PermissionGate`.
3. Every `Inertia::render(...)` call site in `app/Http/**` and the route
   files — that list is what defines "a page" here. Literal prop arrays are
   read key by key with their PHP expression; `$props` variables built in the
   method, `$this->common() + [...]` merges, and uniquely-defined service
   methods returning an array are resolved too (the page section says so).
4. The page JSX itself — destructured props and defaults, every member
   access (`order.customer.phone`), `.map`/`.filter` row variables scoped to
   their callback, simple aliases (`const x = props.y`, `useState(props.y)`,
   destructuring), plus `useForm`, `router.*`, form `.post/.put/.patch/
   .delete`, `fetch`, `axios` and mutating `<Link method=...>` calls in the
   page file **and its page-local partial imports** under
   `resources/js/Pages/` (each call names its file and line).
5. `app/Http/Middleware/HandleInertiaRequests.php` for shared props,
   `bootstrap/app.php` for the global middleware stack.

Spot-verified by hand after generation: Auth/Login, Dashboard, Orders/Index,
Settings/Index, Platform/CallCenter/Overview, Finance/Dashboard,
Module/Placeholder, CallCenter/Inactive (see the verification note at the
end of this file).

### Known gaps — honest list

- **Shapes are a union of what the server sends by name and what the JSX
  reads by name.** A field the server sends but no code reads by name (e.g.
  spread into a child component, printed with `Object.entries`, or an
  Eloquent model column never touched in JSX) can be missing. Eloquent model
  props serialize the whole row plus loaded relations; only the fields read
  in JSX (or named in the controller expression) are listed. Never delete a
  field from the UI just because it is absent here — check the page code.
- **Types marked `scalar` are not proven.** `string/number/bool` is only
  written when PHP casts, JSX defaults, or JS methods (`.toFixed()`,
  `.trim()`) prove it. Money from Laravel may arrive as a number or a numeric
  string depending on the column cast; the existing page code already copes —
  keep its formatting calls.
- Props built deep inside a service that could not be resolved statically are
  named as such in the page section; their prop names then come from the JSX
  destructuring only.
- Dynamic keys (`row[key]`, `counts[status]`) are recorded as a collection
  row, not as the real key names. Status-keyed maps are the common case:
  order statuses are Pending, Processing, Shipped, Delivered, Returned,
  Cancelled, Incomplete, Pending Return, Pending Cancel, Lost, Archived.
- Shared components under `resources/js/Components/` and
  `resources/js/Layouts/` (app shell, call panel, courier modal, dial pad…)
  make their own `fetch`/`router` calls; those are **not** repeated per page
  here. They are part of the frontend copy and must keep their endpoints too.
- Server-side validation rules are not extracted. Form field names are the
  contract; required/nullable rules live in the controllers.
- Query-string filters are visible in the `router.get` / `visit` calls and in
  `filters` props, but a filter the controller reads and the JSX never sends
  by name will not appear.
- Conditional props: some controllers send a key only in one state (platform
  vs shop, setup complete vs not). Defaults in the JSX destructuring
  (`= null`, `= []`, `= false`) are shown — keep them.

### Source revision note

Generated from the working tree at `~/workspace/skaleupbd-landing`. At
generation time that checkout's HEAD was `8cd2113` ("Woo badge, order
delete, delivered auto-archive") with uncommitted landing-page changes
(`routes/web.php` differed only in the landing route, which is excluded
here); commit `923e2a6` was not present in that repository. If `923e2a6`
changed dashboard code after `8cd2113`, re-run `tools/extract_contract.py`
against it and diff.

## Redesign scope

- **OUT of redesign scope: the seller `Dashboard` page**
  (`resources/js/Pages/Dashboard.jsx`, `GET /dashboard` for a shop user). It
  was already refactored in AI Studio. Do not redesign it, do not restyle
  its cards, do not move its sections. Its props are documented in its page
  section only so the shared shell (sidebar, topbar, notifications, points
  chip, view-as banner) can be built to fit it — the shell itself IS in
  scope and must work around that page unchanged.
- **IN scope, and important: the admin Platform dashboard**
  (`Platform/Dashboard`, `GET /dashboard` and `GET /admin` for a platform
  admin) and every other Platform page. The same `/dashboard` route renders
  `Platform/Dashboard` for a platform admin and `Dashboard` for a shop
  user — that branch is server-side, so redesigning the platform one cannot
  break the seller one as long as component names stay exact.
- **IN scope: every other page in this contract** — all seller modules,
  all Platform admin pages, Call Center both sides, Settings, Storefront,
  Profile, Account status, and Auth.
- OUT: public Landing, Pricing, PrivacyPolicy (finished, not in this copy).

## Global contract

### Entry and page resolution

`resources/js/app.jsx`: `createInertiaApp`, page name resolves to
`./Pages/${name}.jsx` via `import.meta.glob('./Pages/**/*.jsx')`, every page
wrapped in `withI18n` (`resources/js/lib/withI18n`), title
`` `${title} - Scalenow Bd` ``, progress colour `#411550`. So the Inertia
component name IS the file path under `Pages/` without `.jsx` — renaming a
file breaks the server render.

### Global middleware (every web request, `bootstrap/app.php`)

In order, appended to the `web` group: `ForceHttps`,
`ResolveStorefrontHost`, `SetLocale`, `HandleInertiaRequests`,
`PermissionGate`, `ViewAsReadOnly`, `CheckInGate`, `TokenGate`,
`SellerApprovalGate`, `StoreSetupGate`,
`AddLinkHeadersForPreloadedAssets`. Sessions are password-hash validated
(`authenticateSessions`). CSRF is on except `api/external/*`,
`api/webhooks/*`, `api/pbx/*`. Aliases: `totp` = EnsureTotpVerified,
`api.key`, `pbx.secret`, `callcenter.gate` = CallCenterSetupGate.

What that means for the UI, in plain words:

- **PermissionGate** — default-deny by route name from RouteRegistry. A
  denied page is a real 403, not a redirect. Deactivated staff get 403 on
  every shop page.
- **TokenGate** — zero points balance is a hard view-only block on our
  surfaces until top-up. Points are deducted when a unique order enters the
  database and are never given back. An order on the seller's own
  WooCommerce site is never blocked.
- **SellerApprovalGate** — a pending/rejected shop lands on its account
  status page. Seller approval is the platform owner's job only.
- **StoreSetupGate** — until store setup is complete the sidebar shows every
  menu locked and every other route redirects to `/storefront/setup`.
- **CheckInGate / ViewAsReadOnly** — staff check-in, and admin
  view-as-seller session hygiene (the banner comes from the `viewAs` prop).

### Permission system (RouteRegistry)

Each named route declares `[context, module key|null, tick|null, flags?]`:

- context `public` (no sign-in), `account` (any signed-in user),
  `platform` (platform admins only), `shop` (a business user; module key +
  tick checked against their role ticks; business-less non-platform users
  are denied).
- ticks: `view`, `edit`, `delete`, `export` — four independent ticks per
  module (`app/Support/RolePermissions.php`).
- flags: `ownerOnly` (shop owner-level users only — Staff & Roles, Super
  Edit, integration keys…), `selfService` (any staff member, whatever their
  ticks — own attendance/leave).
- Owner-only module keys `billing` and `settings` are satisfied only by
  owner-level users and platform admins, never by a staff role.
- Module keys (`app/Support/Permissions.php` `ALL`): dashboard, orders,
  delivery, inventory, messages, purchase, callcenter, tasks, workinbox,
  ads, marketing, customers, hrm, finance, reports, settings, billing,
  storefront.

The sidebar, Quick Search and topbar actions are built server-side from the
same registry and already filtered — the shell renders the `nav` prop
exactly and never invents menu entries.

### Shared props (every Inertia response — `HandleInertiaRequests::share`)

Exact keys. `preview-data/shared.json` carries a populated seller version
and `preview-data/shared-platform.json` the platform-admin version.

```
errors: {}                       // Inertia parent share: validation errors by field
auth: {
  user: <full Eloquent User row, or null for guests>
        // id, name, email, email_verified_at, locale, totp_confirmed_at,
        // business_id, is_platform_admin (bool), is_owner (bool),
        // finance_access, role, role_id, permissions (array|null),
        // monthly_salary (decimal:2), staff_active (bool),
        // created_at, updated_at
        // HIDDEN, never sent: password, remember_token, totp_secret
  context: 'platform' | 'shop'   // platform = admin NOT viewing a shop
  business: {id, name, public_id} | null   // viewed shop in view-as, else own shop
  permissions: [module keys]     // effectivePermissions(); owner/admin = all 18
  permission_ticks: { <module>: {view: bool, edit: bool, delete: bool, export: bool} }
  payroll_enabled: bool
}
nav: {                           // null when signed out
  sections: [ { sec: string|null, items: [
      { label, icon, href, key?, settings?: true, locked?: true,
        children?: [ {label, href, badgeKey?, badgeTitle?} | "plain string" | {note} ] } ] } ],
  topbar: { new_order: bool, order_list: bool, send_message: bool }
}                                // locked variant: every item locked:true, children:[],
                                 // a 'Store Setup' section unshifted on top, topbar all false
storeSetup: { complete: bool } | null
pointsBalance: number | null     // sellers only; null for platform admins (incl. view-as)
sfMenu: { hasStore: bool, mode: 'hosted'|'connect', suspended: bool, hasPaid: bool,
          menu: ['overview'|'pages'|'settings'|'connect'], subdomain: string|null } | null
viewAs: { business_id, shop_name, owner_name, started_at, expires_at, seconds_left } | null
locale: 'en' | 'bn'
translations: { <english key>: <translated string> }   // whole lang/{locale}.json
translations_version: md5 string | null
notifications: { items: [ {id, kind, title, body, link, read: bool, time: "2 hours ago"} ],  // latest 8
                 unread: number }
sidebarCounts: { orders_list, delivery_ready, notifications_unread, messages_inbox,
                 purchases_toreceive, work_control, callcenter_pending_payments,
                 callcenter_new_leads, sellers_pending, callcenter_missed } | null  // all ints
tokenGate: { balance: number, blocked: bool, low: bool, pending: bool } | null
flash: { success: string|null, error: string|null,
         booking_done: <courier booking confirmation payload> | null }
```

`booking_done` is set after a successful courier booking so the layout can
show a confirmation that stays until closed, with the tracking number and
print buttons — do not turn it into a 4-second toast.

### Conventions the redesign must keep

- Brand is exactly "Scalenow Bd". Accent `#411550`. No emojis; proper SVG
  icons. Bangla + English through the existing `t(...)` i18n — translation
  keys are the English strings, so changing a label's wording orphans its
  Bangla translation.
- Money, points, stock, success rate and permissions come from the server.
  The UI only shows them; it never recomputes a balance. Revenue is
  Delivered only. Courier success rate is per seller, per connected courier
  only. Points are never refunded.
- Named routes are also available in JS as `route('name')` (Ziggy,
  `@routes` in `app.blade.php`) — some pages use it, most use literal URLs. Both are shown exactly
  as written in the call tables below.

"""

def md_escape(s): return str(s).replace("|", "\\|").replace("\n", " ")

def main():
    routes = parse_routes(); registry = parse_registry(); sites = render_sites()
    pages = sorted(p for p in sites if p not in EXCLUDE)
    built = [build_page(p, sites[p], routes) for p in pages]
    out = [HEADER]
    out.append(f"## Page index ({len(built)} pages)\n")
    out.append("| Inertia component | Route(s) | Context / permission |")
    out.append("|---|---|---|")
    for b in built:
        rs = "<br>".join(f"`{r['method']} {r['uri']}`" + (f" ({r['name']})" if r["name"] else "") for r in b["routes"][:4]) or "— see page section —"
        if len(b["routes"]) > 4: rs += f"<br>… +{len(b['routes']) - 4} more"
        ctx = []
        for r in b["routes"]:
            d = registry.get(r["name"] or "")
            if d:
                t = d["context"] + (f" · {d['key']}" if d["key"] else "") + (f" · {d['tick']}" if d["tick"] else "") + (f" · {','.join(d['flags'])}" if d["flags"] else "")
                if t not in ctx: ctx.append(t)
        out.append(f"| `{b['page']}` | {md_escape(rs)} | {md_escape('; '.join(ctx) or '—')} |")
    out.append("")
    module = None
    for b in built:
        top = b["page"].split("/")[0]
        if top != module:
            module = top; out.append(f"\n## {module}\n")
        out.append(f"### `{b['page']}`\n")
        if b["page"] == "Dashboard":
            out.append("> **OUT OF REDESIGN SCOPE.** The seller dashboard was already refactored in AI Studio. "
                       "Do not redesign or restyle this page. Props are listed briefly below only so the shared "
                       "shell (sidebar / topbar / notifications / points chip) can be built around it unchanged. "
                       "The admin `Platform/Dashboard` IS in scope.\n")
        if b["page"] == "Platform/Dashboard":
            out.append("> **IN SCOPE — the admin home.** Rich dummy data in `preview-data/platform.json`. "
                       "Only the seller `Dashboard` is out of scope.\n")
        out.append(f"- File: `{b['jsx']}`" + (f" · default export `{b['export']}`" if b["export"] else ""))
        for s in b["sites"]:
            who = f"{s['controller']}@{s['method']}" if s["controller"] else ("middleware" if s["in_middleware"] else "route closure")
            out.append(f"- Rendered by: `{who}` — `{s['file']}:{s['line']}`" + (f" · props expression: `{s['expr']}`" if s["expr"] else " · no props argument"))
        if len(b["files"]) > 1:
            out.append("- Page-local partials included in the call tables: " + ", ".join(f"`{f}`" for f in b["files"][1:]))
        if b["shared_used"]:
            out.append("- Shared props read directly in this file: " + ", ".join(f"`{x}`" for x in b["shared_used"]))
        for n in b["notes"]: out.append(f"- Note: {n}")
        out.append("\n**Route(s)**\n")
        if b["routes"]:
            out.append("| Method | URI | Name | Middleware | Registry (context · key · tick · flags) |")
            out.append("|---|---|---|---|---|")
            for r in b["routes"]:
                d = registry.get(r["name"] or "")
                reg = " · ".join(str(x) for x in [d["context"], d["key"], d["tick"], ",".join(d["flags"]) or None] if x) if d else "(no registry entry)"
                mw = "; ".join(r["middleware"]) or "web only"
                if r["where"]: mw += "; " + "; ".join(r["where"])
                out.append(f"| {r['method']} | `{r['uri']}` | `{r['name']}` | {md_escape(mw)} | {md_escape(reg)} |")
            for _note in sorted({r["note"] for r in b["routes"] if r.get("note")}):
                out.append(f"\n_{_note}._")
        else:
            out.append("No route maps directly to the render call site — see the render note above.")
        if b["guards"]:
            out.append("\n**Extra checks inside the controller method** (on top of the registry + global gates):\n")
            for g in b["guards"]: out.append(f"- `{g}`")
        out.append("\n**Props**\n")
        if not b["nodes"]:
            out.append("No page props. Shared props only (see Global contract).")
        for k, node in b["nodes"].items():
            srcs = []
            if k in b["php_props"]: srcs.append("server")
            if k in b["jsx_props"]:
                local, default = b["jsx_props"][k]
                srcs.append("JSX" + (f" as `{local}`" if local and local != k else "") + (f", default `{default}`" if default else ""))
            out.append(f"- `{k}` ({'; '.join(srcs)})" + (f" — PHP: `{squish(b['php_props'][k], 240)}`" if k in b["php_props"] else ""))
            lines = shape_lines(node, k)
            if len(lines) > 1 or node.kind:
                out.append("\n```\n" + "\n".join(lines) + "\n```")
        out.append("\n**Forms (`useForm` field names, exact)**\n")
        if b["forms"]:
            for f in b["forms"]:
                out.append(f"- `{f['file']}:{f['line']}` — " + (", ".join(f"`{x}`" for x in f["fields"]) if f["fields"] else f"initial value not an object literal: `{f['raw']}`"))
        else:
            out.append("None in the page or its page-local partials.")
        out.append("\n**Submit / data calls (exact targets as written)**\n")
        if b["calls"]:
            out.append("| Call | Method | Target | Route name | Payload fields | Where |")
            out.append("|---|---|---|---|---|---|")
            for c in b["calls"]:
                out.append("| `{}` | {} | `{}` | {} | {} | `{}:{}` |".format(
                    c["kind"], c["method"], md_escape(c["target"]),
                    f"`{c['route_name']}`" if c["route_name"] else "—",
                    md_escape(", ".join(f"`{x}`" for x in c["fields"])) if c["fields"] else "—",
                    c["file"].split("Pages/")[-1], c["line"]))
        else:
            out.append("None in the page or its page-local partials (navigation links only).")
        out.append("")
    # appendix: unrendered page files
    rendered = {b["jsx"] for b in built}
    all_jsx = sorted(str(p.relative_to(APP)) for p in (APP / "resources/js/Pages").rglob("*.jsx"))
    out.append("\n## Appendix — files under `Pages/` that no controller renders directly\n")
    out.append("Partials, shared page pieces and screens reached from another page. "
               "They are part of the frontend copy and must not be dropped; their "
               "`useForm`/submit calls are included in the section of every page that imports them.\n")
    for f in all_jsx:
        if f not in rendered and not any(f.endswith(f"Pages/{e}.jsx") for e in EXCLUDE):
            importers = [b["page"] for b in built if f in b["files"][1:]]
            out.append(f"- `{f}`" + (f" — imported by: {', '.join('`'+i+'`' for i in importers)}" if importers else " — not imported by any rendered page (check before touching)"))
    out.append("""
## Verification note (hand spot-checks, 2026-12-17)

Checked by reading the controller, the JSX and the generated section side
by side, and fixed in the extractor where they disagreed:

- `Auth/Login` — props `canResetPassword`, `status`; `GET /admin/login`
  (`login`, guest, public); useForm `email/password/remember`;
  `post(route('login'))`. Correct after adding bare destructured
  `post(...)` calls to the extractor.
- `Orders/Index` — all 10 controller props; `rows[]` now carries the full
  `OrderController@row()` shape (items, fraud, call_state, woo_status,
  courier_name, suggested_method_id…); `counts` is a status-keyed map with
  `All`/`Archived`, not an array; `orders` is `$page->items()` (a plain
  list the JSX does not destructure), `pagination` is the custom
  `{current, last, total}`. Comments before a PHP array key were dropping
  fields — fixed.
- `Dashboard` (seller, out of scope) — billing/my/history/ov/dc/ops/prod/
  mkt/team/act, resolved through `DashboardStatsService`.
- `Platform/Dashboard` — `PlatformHomeService::dashboardData()` followed
  into `sellerRow()`, so sellers/topSellers/expiring carry the full shop
  row; stats, recentPayments, packages present. Both `/dashboard` and
  `/admin` listed.
- `Settings/Index` — 22 props, page-local partials (CourierSettings,
  PixelSettings, ConnectHelp, PaymentGatewayForm, StaffRoles) and their
  submit calls included.
- `Platform/CallCenter/Overview` — `$this->common() + $this->admin->
  overview()` both resolved (CallAdminService), platform registry context.
- `Finance/Dashboard` — `$props` variable resolved from both render sites
  in `FinanceController@dashboard`; `props` object parameter in JSX read.
- `Module/Placeholder` — route closure, slug whitelist
  (task/call-center/ads/support), `title` only.
- `CallCenter/Inactive` — no route of its own: `CallCenterSetupGate`
  renders it with HTTP 403 for staff while setup is incomplete; the gated
  GET routes are listed.
- `Ads/Platform` — reached only through the `/ads/tiktok` and `/ads/google`
  route closures; both listed.
- `Reports/*` — `['preset' => ...] + $this->xData(...)` merges resolved;
  P&L and Call dummy rows hand-checked against `ReportsController`
  (label/amount rows, `total: true` on Net profit). `Reports/Limits`
  genuinely has no props (parked page).

Not verified by rendering: no page was run in a browser against the dummy
data in this pass. If a page crashes in preview, add the missing dummy
field to `preview-data/` — never change page code to fit the mock.
""")
    (OUT / "docs").mkdir(parents=True, exist_ok=True)
    (OUT / "docs/frontend-contract.md").write_text("\n".join(out) + "\n")

    # ---- preview data
    pd = OUT / "preview-data"; pd.mkdir(parents=True, exist_ok=True)
    (pd / "shared.json").write_text(json.dumps(shared_props(False), ensure_ascii=False, indent=2) + "\n")
    (pd / "shared-platform.json").write_text(json.dumps(shared_props(True), ensure_ascii=False, indent=2) + "\n")
    groups = defaultdict(dict); index = {}
    for b in built:
        top = b["page"].split("/")[0]
        fname = re.sub(r"(?<!^)(?=[A-Z])", "-", top).lower() + ".json"
        props = {k: sample(n, k, 0, 0, b["page"]) for k, n in b["nodes"].items()}
        groups[fname][b["page"]] = props
        index[b["page"]] = {"file": fname, "component": b["page"],
            "routes": [f"{r['method']} {r['uri']}" for r in b["routes"]],
            "shared": "shared-platform.json" if b["page"].startswith("Platform/") else "shared.json"}
    OVERRIDES = {
      "Reports/Pl": {"preset": "month",
        "kpis": {"sales": 1286450, "profit": 312480, "margin": 24, "per_order": 409},
        "rows": [{"label": "Total sales", "amount": 1286450}, {"label": "Other income", "amount": 18400},
                 {"label": "Product cost", "amount": -742300}, {"label": "Delivery cost", "amount": -58620},
                 {"label": "Ad cost", "amount": -96450}, {"label": "Other expenses (rent, packaging, SMS)", "amount": -78200},
                 {"label": "Return loss", "amount": -16800}, {"label": "Net profit", "amount": 312480, "total": True}]},
      "Reports/Call": {"preset": "month",
        "kpis": {"total": 1842, "answered_pct": 71, "orders": 1126, "avg": "2 min 14 sec"},
        "best_slot": "4 PM - 6 PM"},
      "Account/Status": {"status": "pending", "note": None, "shopName": "Ruposhi Fashion House"},
      "Module/Placeholder": {"title": "Task"},
      "Reports/Limits": {},
      "Auth/Register": {"pack": None, "onboardingFee": 1000, "verifyEnabled": True, "verifyChannel": "sms",
        "packs": [{"id": 1, "name": "Startup Lite", "price_bdt": 500, "credits": 500, "validity_type": "monthly"},
                  {"id": 2, "name": "Startup Max", "price_bdt": 1499, "credits": 1800, "validity_type": "monthly"},
                  {"id": 3, "name": "Growth", "price_bdt": 2999, "credits": 4200, "validity_type": "yearly"},
                  {"id": 4, "name": "Enterprise", "price_bdt": 6000, "credits": 10000, "validity_type": "yearly"}]},
      "Auth/VerifyRegistration": {"shopName": "Ruposhi Fashion House", "channels": "both",
        "maskedEmail": "se***@example.com", "maskedPhone": "01700*****00", "cooldown": 0},
      "Auth/TotpSetup": {"secret": "SAMPLEDUMMYSECRET", "qrSvg": ""},
      "Auth/ResetPassword": {"email": "seller@example.com", "token": "sample-dummy-token"},
      "Profile/Edit": {"mustVerifyEmail": False, "status": None, "shopName": "Ruposhi Fashion House", "roleLabel": "Owner"},
    }
    for data in groups.values():
        for pg, ov in OVERRIDES.items():
            if pg in data: data[pg].update(ov)
    for fname, data in sorted(groups.items()):
        (pd / fname).write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    (pd / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=2) + "\n")
    (pd / "README.md").write_text(PREVIEW_README)
    print(f"pages={len(built)} routes={len(routes)} registry={len(registry)}")
    print("groups:", {k: len(v) for k, v in sorted(groups.items())})
    for b in built:
        if not b["routes"] or b["notes"]:
            print("CHECK", b["page"], "routes=", len(b["routes"]), "notes=", b["notes"])
    return built

PREVIEW_README = """# Preview data — rich dummy data, exact shapes

Fake sample props for every dashboard page, so the pages render in plain
Vite / Google AI Studio without the Laravel backend and look like a real,
busy Bangladeshi F-commerce shop: Bangladeshi names and districts, taka
amounts, real order statuses (Pending / Processing / Shipped / Delivered /
Returned…), Pathao / Steadfast / Paperfly / Carrybee, points balances,
14-day chart series, 12-row tables, populated cards. Nothing is empty or
zero unless the state itself requires it (a booking flash, an unconnected
token field).

**No real data.** Every person, shop and product is invented. Phones are
`017000000xx`, emails `@example.com`, images `null`, API keys / tokens /
secrets empty. This folder is safe for a public repo.

## Files

- `shared.json` — the exact shared Inertia props for a seller owner
  (`auth`, `nav`, `pointsBalance`, `sfMenu`, `notifications`,
  `sidebarCounts`, `tokenGate`, `flash`, …). See
  `../docs/frontend-contract.md` → Shared props.
- `shared-platform.json` — the same keys for a platform admin
  (`auth.context: "platform"`, platform sidebar, no wallet).
- One JSON per module (`orders.json`, `platform.json`, `finance.json`, …),
  keyed by exact Inertia component name:
  `{ "Orders/Index": { ...that page's props... }, ... }`
- `index.json` — component name → which module file holds it, its route(s),
  and which shared file to merge under it.

## How to use

Page props = `{ ...shared, ...module[component] }`. Auth pages also render
fine with the shared file merged in; in the real app a guest gets
`auth.user: null`, `nav: null` and the rest null/empty — set those to null
if you want the exact guest shell.

## Honest limits

Shapes come from the same extraction as the contract (controller prop names
+ every field the JSX reads by name). Values are plausible dummy values
chosen by field name, so a field whose real meaning is unusual can hold a
plausible-but-wrong kind of value, and a server field no JSX reads by name
may be absent. If a page crashes in preview, the fix is to add the missing
dummy field here — never to change page code to fit the mock.
"""

if __name__ == "__main__":
    main()
