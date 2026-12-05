"""Read raw text of json / xml / csv files into plain python lists.

The sample files that came with the exercise are a bit broken: every line is
wrapped in quotes and inner quotes are doubled (looks like they were saved
through excel). So the loaders try the normal way first and fall back to
un-wrapping the lines.
"""
import csv
import io
import json
import xml.etree.ElementTree as ET


class IngestError(ValueError):
    pass


def _unwrap_lines(text, require_all=False):
    lines = text.splitlines()
    wrapped = [len(l.strip()) >= 2 and l.strip().startswith('"') and l.strip().endswith('"') for l in lines if l.strip()]
    if require_all and not all(wrapped):
        return text

    out = []
    for line in lines:
        s = line.strip()
        if len(s) >= 2 and s.startswith('"') and s.endswith('"'):
            s = s[1:-1].replace('""', '"')
        out.append(s)
    return "\n".join(out)


def parse_json(text):
    text = text.lstrip("﻿")
    try:
        data = json.loads(text)
    except json.JSONDecodeError:
        try:
            data = json.loads(_unwrap_lines(text))
        except json.JSONDecodeError as e:
            raise IngestError(f"invalid json: {e.msg} (line {e.lineno})")

    if isinstance(data, dict):
        data = data.get("orders")
    if not isinstance(data, list):
        raise IngestError("json must be a list of orders or an object with an 'orders' list")
    return data


def parse_xml(text):
    try:
        root = ET.fromstring(text.lstrip("﻿").strip())
    except ET.ParseError as e:
        raise IngestError(f"invalid xml: {e}")

    rows = []
    for node in root.iter("shipment"):
        row = {}
        for child in node:
            row[child.tag.strip()] = (child.text or "").strip()
        rows.append(row)
    return rows


def parse_csv(text):
    text = text.lstrip("﻿")
    # whole file wrapped line by line -> unwrap, otherwise leave alone
    text = _unwrap_lines(text, require_all=True)
    reader = csv.DictReader(io.StringIO(text))
    if not reader.fieldnames:
        raise IngestError("csv has no header row")

    rows = []
    for r in reader:
        clean = {(k or "").strip(): (v or "").strip() for k, v in r.items()}
        if any(clean.values()):
            rows.append(clean)
    return rows
