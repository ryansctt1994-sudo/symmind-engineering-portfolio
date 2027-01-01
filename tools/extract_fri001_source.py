#!/usr/bin/env python3
"""Recover fri001_benchmark.py from the FRI-001 causal benchmark page.

    python extract_fri001_source.py PAGE.html OUT.py

The benchmark was published as one HTML page with its source in a <pre> block.
"""
import html
import re
import sys
from pathlib import Path

page = Path(sys.argv[1]).read_text(encoding="utf-8")
block = max(re.findall(r"<pre[^>]*>(.*?)</pre>", page, re.S), key=len)
code = html.unescape(re.sub(r"<[^>]+>", "", block))
Path(sys.argv[2]).write_text(code[code.index("#!/usr/bin/env python3"):].rstrip() + "\n", encoding="utf-8")
