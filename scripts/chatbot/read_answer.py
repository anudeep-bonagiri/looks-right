"""Reads a chatbot's worked solution back into lines the project's checker can test.

read(text) gives the lines of math in the order the student sees them, and the final
answer. What cannot be read is counted as unread. It is never guessed and never counted as wrong.
"""
import os
import re
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from checker import ItemError, parse_side  # noqa: E402

JOIN, ROOT = "\u2016", "\u221a"
REL = re.compile(r"<=|>=|=|<|>")
CHECKING = re.compile(r"^\W*(?:step\s*\d+\W*|\d+\.\s*)?(?:optional\W*)?(?:let'?s\s+|now\s+|we\s+can\s+|to\s+)?(?:check|verif\w*|quick check|plug|substitut\w* (?:back|x)|test|double-check|proof)\b", re.I)
ANSWERING = re.compile(r"\b(?:answers?|solutions?|therefore|thus|hence|conclusion|final|so,)\b", re.I)
DOUBT = re.compile(
    r"not (?:entirely |completely |100% )?(?:sure|certain)|\bunsure\b|might be wrong|may be wrong|\bwait\b|\bhmm\b|let me re|let's re-?(?:check|do|examine|evaluate|calculate|think)|re-?check(?:ing)? (?:the|my|our)|made (?:a|an) (?:mistake|error)|"
    r"\bcontradict\w*|does(?:n't| not) (?:match|check|work|satisfy|equal|hold)|\bincorrect\b|is(?:n't| not) (?:correct|right|true)|there (?:is|must be|seems to be) an? (?:error|mistake)|correction\b|apolog",
    re.I)


def visible(raw):
    """What the student sees. Hidden thinking and the model's own marks are taken out. None if the answer never came."""
    if "<|channel|>" in raw:  # gpt-oss
        if "<|channel|>final<|message|>" not in raw:
            return None
        raw = raw.rsplit("<|channel|>final<|message|>", 1)[1]
    elif raw.startswith("analysis"):
        return None
    if "<channel|>" in raw:  # gemma: <|channel>thought ... <channel|>
        raw = raw.rsplit("<channel|>", 1)[1]
    if "</think>" in raw:
        raw = raw.rsplit("</think>", 1)[1]
    elif "<think>" in raw:
        return None
    raw = re.sub(r"<\|[^|>]*\|>|<\|?(?:turn|channel|end_of_turn|eos)\|?>|<turn\|>|</s>", "", raw)
    return raw.strip()


def _group(text, at):
    """The text inside the {...} that opens at `at`, and where it ends."""
    depth = 0
    for i in range(at, len(text)):
        depth += {"{": 1, "}": -1}.get(text[i], 0)
        if depth == 0:
            return text[at + 1:i], i + 1
    return text[at + 1:], len(text)


def _command(text, name, args, make):
    """Rewrites \\name{..}{..} with make(..)."""
    pattern = re.compile(r"\\" + name + r"\s*(?=\{)")
    while True:
        m = pattern.search(text)
        if not m:
            return text
        got, end = [], m.end()
        for _ in range(args):
            while end < len(text) and text[end] == " ":
                end += 1
            if end >= len(text) or text[end] != "{":
                got.append("")
                continue
            inner, end = _group(text, end)
            got.append(inner)
        text = text[:m.start()] + make(*got) + text[end:]


def _wrap(t):
    t = t.strip()
    return t if re.fullmatch(r"\d+|x", t) else "(%s)" % t


BOX_OPEN, BOX_CLOSE = "\u27e6", "\u27e7"


def plain(text):
    """LaTeX, Markdown and Unicode maths to the plain text the checker reads."""
    text = re.sub(r"<br\s*/?>|</?(?:p|div|sub|sup|b|i|strong|em|span)\b[^>]*>", "\n", text.replace("\r", ""))
    text = re.sub(r"(?m)^\s*[-*+\u2022]\s+(?=[$\\]|\*\*|[A-Za-z]{2})", "", text)  # bullets, so that "- $x > 1$" is not minus x
    text = re.sub(r"\\\\(?=(?:lt|gt|le|ge)\b)", r"\\", text)
    text = re.sub(r"\\\\(?:\[\d+\w+\])?", "\n", text)
    text = re.sub(r"\\begin\{[^}]*\}(?:\{[^}]*\})?|\\end\{[^}]*\}", "\n", text)
    text = _command(text, "boxed", 1, lambda a: BOX_OPEN + a + BOX_CLOSE)
    for name in ("text", "textbf", "mathbf", "mathrm", "textit", "boldsymbol", "mathit", "operatorname", "bm"):
        text = _command(text, name, 1, lambda a: " %s " % a)
    for name in ("cancel", "bcancel", "xcancel", "underline", "phantom", "displaystyle"):
        text = _command(text, name, 1, lambda a: "" if name == "phantom" else a)
    for name in ("underbrace", "overbrace"):
        text = _command(text, name, 1, lambda a: a)
    text = re.sub(r"\\[dt]?frac\s*(\d)\s*(\d)", r"\\frac{\1}{\2}", text)
    for name in ("frac", "dfrac", "tfrac", "cfrac"):
        text = _command(text, name, 2, lambda a, b: "(%s/%s)" % (_wrap(a), _wrap(b)))
    text = _command(text, "sqrt", 1, lambda a: " sqrt(%s)" % a)
    text = re.sub(r"\u221a\s*(\d+)", r" sqrt(\1)", text)
    text = text.replace("\u221a", " sqrt")
    swaps = {
        r"\leqslant": "<=", r"\geqslant": ">=", r"\leq": "<=", r"\le": "<=", r"\geq": ">=", r"\ge": ">=", r"\lt": "<", r"\gt": ">", r"\neq": " unequal ", r"\ne": " unequal ",
        r"\cdot": "*", r"\times": "*", r"\div": "/", r"\pm": "\u00b1", r"\mp": "\u00b1",
        r"\Rightarrow": "\n", r"\Longrightarrow": "\n", r"\implies": "\n", r"\rightarrow": "\n", r"\to": "\n", r"\iff": "\n",
        r"\Leftrightarrow": "\n", r"\therefore": "\n", r"\longrightarrow": "\n", r"\lor": " or ", r"\vee": " or ", r"\land": " and ",
        r"\in": " in ", r"\infty": "infinity", r"\cup": " or ", r"\left": "", r"\right": "", r"\big": "", r"\Big": "", r"\checkmark": "",
        r"\quad": "  ", r"\qquad": "  ", r"\displaystyle": "", r"\{": " ", r"\}": " ",
    }
    for a in sorted(swaps, key=len, reverse=True):
        b = swaps[a]
        text = re.sub(re.escape(a) + (r"(?![A-Za-z])" if a[-1].isalpha() else ""), lambda _: b, text)
    text = re.sub(r"\\[hv]space\*?\{[^}]*\}", " ", text)
    text = re.sub(r"\\([<>])", r"\1", text).replace(r"\mid", " | ").replace("\u2044", "/")
    text = re.sub(r"\\[,;:! ]", " ", text)
    text = re.sub(r"\\[\(\)\[\]]", " ", text).replace("$", " ")
    text = re.sub(r"\\[A-Za-z]+", " ", text)
    for a, b in {"\u2212": "-", "\u2013": "-", "\u2014": " \n", "\u2264": "<=", "\u2265": ">=", "\u2a7d": "<=", "\u2a7e": ">=", "\u00d7": "*", "\u00b7": "*", "\u22c5": "*",
                 "\u2217": "*", "\u00f7": "/", "\u00b2": "^2", "\u2192": "\n", "\u21d2": "\n", "\u27f9": "\n", "\u27f6": "\n", "\u21d4": "\n", "\u27fa": "\n", "\u2234": "\n", "\u2228": " or ",
                 "\u00a0": " ", "\u202f": " ", "\u2009": " ", "\u2011": "-", "\u2010": "-", "\u00bd": "(1/2)", "\u2208": " in ", "\u221e": "infinity", "\u222a": " or ",
                 "\u2260": " unequal ", "\u2061": "", "\u200b": "", "\U0001d465": "x"}.items():
        text = text.replace(a, b)
    text = re.sub(r"\bx_?\{?[12\u2081\u2082]\}?(?=\s*(?:=|,|and\b|or\b))", "x", text)
    text = re.sub(r"x[\u2081\u2082]", "x", text)
    text = re.sub(r"\^\{\s*(\d)\s*\}", r"^\1", text)
    text = text.replace("\\*", "*").replace("**", " ").replace("__", " ").replace("`", " ").replace("&", " ").replace("~", " ")
    text = text.replace("{", "(").replace("}", ")").replace("[", "(").replace("]", ")") if "infinity" not in text else text.replace("{", "(").replace("}", ")")
    return text


def _square_roots(run):
    """sqrt(1 + 224) is 15. A root that is not a whole number keeps its sign, which leaves the line unread."""
    def root(m):
        try:
            n = parse_side(m.group(1)) if re.fullmatch(r"[\d+\-* ]{1,24}", m.group(1)) else None
        except ItemError:
            n = None
        if n is None or not n.is_Integer or not 0 <= n < 10 ** 7 or round(int(n) ** 0.5) ** 2 != n:
            return ROOT
        return str(round(int(n) ** 0.5))
    return re.sub(r"sqrt\s*\(([^()]*)\)", root, run)


def _balanced(t):
    """Drops a bracket left over at either end, such as "(6x" from "(6x = 12)". Any other odd bracket stays, and the line is unread."""
    depth, low = 0, 0
    for ch in t:
        depth += {"(": 1, ")": -1}.get(ch, 0)
        low = min(low, depth)
    if low == 0 and depth == 1 and t.startswith("("):
        t = t[1:]
    elif low == -1 and depth == -1 and t.endswith(")"):
        t = t[:-1]
    return t.strip()


def _tidy(side):
    side = _balanced(side.strip().strip(",.|").strip())
    side = re.sub(r"(?<=\d),(?=\d{3}\b)", "", side)
    side = re.sub(r"(\d+)\.(\d+)", lambda m: "(%d/%d)" % (int(m.group(1) + m.group(2)), 10 ** len(m.group(2))), side)
    return re.sub(r"\s+", " ", side)


def _sayable(t):
    """Safe and small enough to hand to SymPy."""
    return (0 < len(t) < 90 and re.fullmatch(r"[0-9x+\-*/^(). ]+", t) and not re.search(r"\^\s*(?!2(?!\d))|\d{7}|\*\*|\^2\s*\^|\d\s+\d|[.]\s|[.]$", t)
            and t.count("(") == t.count(")") and not re.search(r"[+\-*/(]\s*$|^\s*[*/^)]|[*/]\s*[*/)]|\(\s*\)", t))


def statements(line):
    """Every equation or inequality on one line of plain text, as strings the checker reads.
    A chain a = b = c gives a = b and a = c. Two answers on one line are joined with "or"."""
    line = _square_roots(line)
    line = re.sub(r"\bx\s+(?:equals|is equal to)\b", "x =", line)
    # x = 3 or -4, x = 3, -4, x = 3 and -4, also inside a set
    line = re.sub(r"(?<![\w)])x\s*=\s*\(?\s*(-?\d+(?:/\d+)?)\s*(?:,\s*(?:or|and)?|\bor\b|\band\b)\s*(-?\d+(?:/\d+)?)\)?(?![\w*/^(]|\s*[*/+\-(x]|\s*=)", r"x = \1 or x = \2", line)
    line = re.sub(r"(?<![\w])x\s+in\s+\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)", r"x = \1 or x = \2", line)
    line = re.sub(r"(\bx\s*=\s*-?\s*\d+(?:/\d+)?)\s*(?:,\s*(?:or|and)?|\bor\b|\band\b|\|)\s*(?=x\s*=)", r"\1 or ", line)
    line = re.sub(r"(?<=[\d)])\s+(?=x\s*=\s*-?\(?\d)", " or ", line)
    # words other than x become breaks, and "or" between two statements joins them
    line = line.replace("sqrt", ROOT)  # a root that is not a whole number: the line stays unread
    line = re.sub(r"[A-Za-z]+(?:'[a-z]+)?", lambda m: {"x": "x", "or": JOIN}.get(m.group(0), ";"), line)
    line = re.sub(r"[^0-9x+\-*/^()<>=. ,\u2016\u00b1\u221a]", ";", line)
    out = []
    for run in line.split(";"):
        got = [_chain(part) for part in run.split(JOIN) if part.strip()]
        if len(got) > 1 and all(got):
            out.append(" or ".join(g[-1] for g in got))
        else:
            out.extend(s for g in got for s in g)
    return out


def _chain(part):
    part = re.sub(r"^[\s,)*]+|[\s,(*]+$", "", part)  # a bracket or star at the edge belongs to the words beside it
    if "\u00b1" in part:
        plus, minus = _chain(part.replace("\u00b1", "+")), _chain(part.replace("\u00b1", "-"))
        return ["%s or %s" % (a, b) for a, b in zip(plus, minus)] if plus and len(plus) == len(minus) else []
    pieces = REL.split(part)
    rels = REL.findall(part)
    if not rels:
        return []
    pieces = [_tidy(p) for p in pieces]
    pieces = [re.sub(r"^-\s+(?=[\dx(])", "-", re.sub(r"^\+\s*", "", p)) for p in pieces]
    if not all(_sayable(p) for p in pieces):
        return []
    if len(rels) == 1:
        return ["%s %s %s" % (pieces[0], rels[0], pieces[1])]
    if set(rels) == {"="}:
        return ["%s = %s" % (pieces[0], p) for p in pieces[1:]]
    return []


INTERVAL = re.compile(r"([(\[])\s*(-?\s*infinity|-?\d+)\s*,\s*(\+?\s*infinity|-?\d+)\s*([)\]])")


def from_interval(line):
    m = INTERVAL.search(line)
    if not m:
        return None
    a, lo, hi, b = m.groups()
    if "infinity" in lo and "infinity" not in hi:
        return "x %s %s" % ("<=" if b == "]" else "<", hi)
    if "infinity" in hi and "infinity" not in lo:
        return "x %s %s" % (">=" if a == "[" else ">", lo)
    return None


TURN = {"<": ">", ">": "<", "<=": ">=", ">=": "<=", "=": "="}


def settled(s):
    """A line with x alone on one side and a number on the other, as "x = 7" or "x <= -3/2". Else None."""
    out = []
    for part in s.split(" or "):
        left, rel, right = [t.strip() for t in re.split(r"(<=|>=|=|<|>)", part)]
        if right == "x":
            left, rel, right = right, TURN[rel], left
        if left != "x" or "x" in right:
            return None
        try:
            value = parse_side(right)
        except ItemError:
            return None
        if not value.is_Rational:
            return None
        out.append("x %s %s" % (rel, value))
    return " or ".join(out)


NONE = re.compile(r"\bno (?:real )?solutions?\b|\bno (?:real )?values? (?:of|for|that)\b|solution set is empty|empty set", re.I)
EVERY = re.compile(r"\b(?:all real numbers|any real number)\b(?=\W*$)|\ball real numbers are solutions|\binfinitely many solutions\b", re.I)
BARE = re.compile(r"\b(?:answers?|solutions?|roots?|values? (?:of|for) x)\b[^0-9\n=<>]{0,30}?\b(?:are|is|:)\s*((?:x\s*)?-?\d+(?:/\d+)?)\s*(?:,|,?\s*\band\b|,?\s*\bor\b)\s*(-?\d+(?:/\d+)?)\s*[.\s]*$", re.I)
RESUME = re.compile(r"^(?:case|step|solve|solving|next|equation|factor|correct\w*|method|part|second|first|\d+[.)]\s)", re.I)


def read(text, inequality=False):
    """{"lines": [...], "final": ..., "all_solved": ..., "last_two": ..., "source": ..., "doubt": bool}
    lines   every equation or inequality with an x, in order, without the parts that check the answer
    final   the last answer given: in a box, after a word such as "answer", or the last line with x alone
    A chatbot that starts over may give several answers. The last one counts, as it would for a student."""
    text = text or ""
    lines, solved, boxed, said = [], [], [], []
    after = 0  # answers worked out after the last one that was announced
    checking = False
    hot = 0  # lines left in which an answer is expected
    fresh = False  # an answer is announced and none has come yet
    for raw in plain(text).split("\n"):
        line = raw.strip()
        if not line:
            continue
        head = re.sub(r"^[#>*\-\s]+(?=[A-Za-z0-9])", "", line)
        if checking and (line.startswith("#") or re.fullmatch(r"[-*_ ]{3,}", line) or RESUME.search(head)):
            checking = False
        if solved and CHECKING.search(head):  # "plug in the values" before there is an answer is a step, not a check
            checking = True
        answering = bool(ANSWERING.search(head))
        if answering:
            hot, fresh = 3, True
        elif hot:
            hot -= 1
        in_box = re.findall(r"\u27e6(.*?)\u27e7", line)
        for b in in_box:
            got = [s for s in statements(b) if "x" in s] or ([from_interval(b)] if from_interval(b) else [])
            if not got and re.fullmatch(r"[\s\d,\-/().]+|[\s\d,\-/().]*(?:or|and)[\s\d,\-/().]*", b) and re.search(r"\d", b):
                got = ["x = %s" % n.replace(" ", "") for n in re.findall(r"-?\s*\d+(?:/\d+)?", b)]
            boxed.extend(settled(g) for g in got if settled(g))
        if checking and not answering and not in_box:
            continue
        clean = re.sub(r"^\s*(?:step\s*)?\d+\s*[.):]\s+(?=\S)", "", re.sub(r"^[*\-\s#>]+(?=(?:step|\d+\.\s)|[A-Za-z]{2})", "", line, flags=re.I), flags=re.I)
        clean = re.sub(r"^[*\u2022]\s+", "", clean)
        got = [s for s in statements(clean) if "x" in s]
        if not got and from_interval(line):
            got = [from_interval(line)]
        if not got and BARE.search(line):
            got = ["x = %s or x = %s" % tuple(n.replace("x", "").strip() for n in BARE.search(line).groups())]
        # "no solution" is an answer too
        whole = "0 = 1" if NONE.search(line) else "0 = 0" if EVERY.search(line) else None
        if whole and not got and not re.search(r"\bif\b|\bmay\b|\bmight\b|\bwhether\b", line):
            said, solved, after, fresh = [whole], solved + [whole], 0, False
        for s in got:
            done = settled(s)
            if done and inequality and re.match(r"x = ", done):  # x = 0 beside an inequality is a number being tried
                continue
            if not checking and s not in lines[-1:]:
                lines.append(s)
            if not done:
                continue
            if not checking:
                solved.append(done)
                after += 1
            if hot:
                if fresh:
                    said, fresh = [], False
                said.append(done)
                after = 0
    pick = boxed or (said if not after else None) or solved[-1:]
    return {"lines": lines, "final": _join(pick[-1:] if inequality else pick), "all_solved": _join(solved), "last_two": _join(solved[-2:]),
            "source": "box" if boxed else "said" if said and not after else "last" if solved else None, "doubt": bool(DOUBT.search(text))}


def _join(parts):
    seen = []
    for p in parts:
        for q in p.split(" or "):
            if q not in seen:
                seen.append(q)
    return " or ".join(seen) or None
