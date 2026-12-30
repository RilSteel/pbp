#!/usr/bin/env python3
"""Validate the editable Phase C master and its traceability documents."""

from __future__ import annotations

import argparse
from collections import Counter
from collections.abc import Callable, Iterator
from contextlib import contextmanager
from html import unescape
from pathlib import Path
import re
import sys
from tempfile import NamedTemporaryFile
from typing import TypedDict
from xml.etree import ElementTree as ET
from zipfile import ZipFile


ROOT = Path(__file__).resolve().parents[2]
DEFAULT_DRAWIO = ROOT / "docs/fase-c-diagram/diagram-sistem.drawio"
DEFAULT_PSEUDOCODE = ROOT / "docs/fase-c-diagram/pseudocode.md"
DEFAULT_README = ROOT / "docs/fase-c-diagram/README.md"
DEFAULT_DOCX = ROOT / "docs/analisis/use-case/Use_Case_Lengkap_44.docx"
DEFAULT_XLSX = ROOT / "docs/analisis/use-case/Matriks_Keterlacakan_UseCase_DFD.xlsx"

EXPECTED_PAGES = [
    ("page-01", "00 Indeks dan Keterlacakan"),
    ("page-02", "A01 Registrasi, Login, Logout, dan Profil"),
    ("page-03", "A02 Hak Akses dan Administrasi Akun"),
    ("page-04", "A03 Katalog, Koleksi, dan Detail Parfum"),
    ("page-05", "A04 Checkout Online dan Perhitungan Pengiriman"),
    ("page-06", "A05 Pembayaran dan Webhook Midtrans"),
    ("page-07", "A06 Pemrosesan dan Pelacakan Pesanan Online"),
    ("page-08", "A07 Transaksi Offline Kasir"),
    ("page-09", "A08 Stok, Pemasok, PO, dan Penerimaan Barang"),
    ("page-10", "A09 Artikel, Review, dan Pelaporan"),
    ("page-11", "C01 Kelas Auth dan User"),
    ("page-12", "C02 Kelas Katalog dan Review"),
    ("page-13", "C03 Kelas Cart, Order, Payment, dan Shipping"),
    ("page-14", "C04 Kelas Inventory, Supplier, dan Purchase Order"),
    ("page-15", "C05 Batas Layanan dan Sistem Eksternal"),
]
EXPECTED_ALGORITHM_COUNTS = {
    "A01": 6,
    "A02": 2,
    "A03": 4,
    "A04": 3,
    "A05": 2,
    "A06": 4,
    "A07": 2,
    "A08": 5,
    "A09": 8,
}
USE_CASE_RE = re.compile(r"\bS[123]-\d+-[A-Z]\b")


class ValidationError(RuntimeError):
    pass


class AlgorithmContract(TypedDict):
    anchor: str
    page: str
    use_case_ids: set[str]


def require(condition: bool, message: str) -> None:
    if not condition:
        raise ValidationError(message)


def resolve_path(value: str) -> Path:
    path = Path(value)
    return path if path.is_absolute() else ROOT / path


def github_slug(heading: str) -> str:
    value = heading.strip().lower()
    value = re.sub(r"[^\w\s-]", "", value, flags=re.UNICODE)
    return re.sub(r"\s+", "-", value)


def markdown_anchors(markdown: str) -> set[str]:
    return {
        github_slug(match.group(1))
        for match in re.finditer(r"^#{1,6}\s+(.+?)\s*$", markdown, re.MULTILINE)
    }


def validate_markdown_links(paths: list[Path]) -> int:
    documents = {path.resolve(): path.read_text(encoding="utf-8") for path in paths}
    anchors = {path: markdown_anchors(text) for path, text in documents.items()}
    checked = 0
    for document, markdown in tuple(documents.items()):
        for match in re.finditer(r"\]\(([^)]+)\)", markdown):
            href = match.group(1).strip()
            if re.match(r"^[a-z][a-z0-9+.-]*:", href, re.IGNORECASE):
                continue
            checked += 1
            target_part, separator, fragment = href.partition("#")
            if not target_part:
                target = document
            else:
                target = (document.parent / target_part).resolve()
                require(target.exists(), f"missing Markdown target: {document.relative_to(ROOT)} -> {href}")
            if separator:
                require(target.suffix.lower() == ".md", f"anchor points to non-Markdown file: {href}")
                target_text = documents.get(target)
                if target_text is None:
                    target_text = target.read_text(encoding="utf-8")
                    documents[target] = target_text
                    anchors[target] = markdown_anchors(target_text)
                require(fragment in anchors[target], f"missing Markdown anchor: {href}")
    return checked


def normalized_cell_text(cell: ET.Element) -> str:
    value = unescape(cell.get("value", ""))
    without_markup = re.sub(r"<[^>]+>", " ", value)
    return " ".join(without_markup.split()).lower()


def diagram_cells(diagrams: list[ET.Element], page_id: str) -> dict[str, ET.Element]:
    page = next((diagram for diagram in diagrams if diagram.get("id") == page_id), None)
    if page is None:
        raise ValidationError(f"missing semantic page: {page_id}")
    return {
        cell_id: cell
        for cell in page.iter("mxCell")
        if (cell_id := cell.get("id")) is not None
    }


def require_cell_terms(
    cells: dict[str, ET.Element],
    cell_id: str,
    terms: tuple[str, ...],
    message: str,
) -> str:
    cell = cells.get(cell_id)
    if cell is None:
        raise ValidationError(f"{message}: missing cell {cell_id}")
    text = normalized_cell_text(cell)
    require(all(term in text for term in terms), message)
    return text


def require_edge_contract(
    cells: dict[str, ET.Element],
    edge_id: str,
    source: str,
    target: str,
    terms: tuple[str, ...],
    message: str,
) -> None:
    edge = cells.get(edge_id)
    if edge is None:
        raise ValidationError(f"{message}: missing edge {edge_id}")
    require(edge.get("edge") == "1", f"{message}: {edge_id} is not an edge")
    require(
        edge.get("source") == source and edge.get("target") == target,
        f"{message}: expected {source}->{target}",
    )
    text = normalized_cell_text(edge)
    require(all(term in text for term in terms), message)


def require_term_order(text: str, terms: tuple[str, ...], message: str) -> None:
    positions = [text.find(term) for term in terms]
    require(all(position >= 0 for position in positions), message)
    require(positions == sorted(positions), message)


def validate_semantic_regressions(diagrams: list[ET.Element]) -> None:
    a05 = diagram_cells(diagrams, "page-06")
    route_text = require_cell_terms(
        a05,
        "a05-webhook",
        ("route", "parse payload", "verify signature"),
        "A05 route must verify signature separately from gross",
    )
    require("gross" not in route_text, "A05 route must verify signature separately from gross")
    require_cell_terms(
        a05,
        "a05-final",
        ("service transaction", "lock order", "for update"),
        "A05 transaction and Order lock must follow route signature verification",
    )
    guard_text = require_cell_terms(
        a05,
        "a05-gross",
        ("guard missing", "non-pending", "gross", "shipping"),
        "A05 missing/final guard and gross check must run after the lock",
    )
    require_term_order(
        guard_text,
        ("guard missing", "gross"),
        "A05 status guard must precede gross validation after the lock",
    )
    require_cell_terms(
        a05,
        "a05-tx",
        ("fraud", "paymentlog", "idempotency", "atomik"),
        "A05 mutation node must retain fraud, idempotency, and atomic writes",
    )
    require_edge_contract(
        a05,
        "a05-e7",
        "a05-webhook",
        "a05-final",
        ("signature valid",),
        "A05 signature-valid path must enter the transaction and lock",
    )
    require_edge_contract(
        a05,
        "a05-e8",
        "a05-final",
        "a05-gross",
        ("locked",),
        "A05 guard/gross path must follow the transaction lock",
    )
    require_edge_contract(
        a05,
        "a05-e9",
        "a05-gross",
        "a05-tx",
        ("eligible", "gross valid"),
        "A05 mutation path must follow guard and gross validation",
    )
    require_edge_contract(
        a05,
        "a05-e10",
        "a05-tx",
        "a05-webhook-result",
        ("recorded/applied", "200", "transient", "500"),
        "A05 transaction outcome must distinguish commit success from transient failure",
    )
    require_edge_contract(
        a05,
        "a05-e11",
        "a05-webhook",
        "a05-webhook-result",
        ("signature invalid", "200", "config", "500"),
        "A05 invalid signature/config branch must leave the route before transaction",
    )
    require_edge_contract(
        a05,
        "a05-e12",
        "a05-gross",
        "a05-webhook-result",
        ("missing", "404", "final", "gross mismatch", "200", "empty order", "500"),
        "A05 locked guard branch must distinguish missing, deterministic, and invariant outcomes",
    )
    require_cell_terms(
        a05,
        "alternate",
        ("tidak mengurangi stok", "transient", "500"),
        "A05 note must preserve checkout stock ownership and transient retry semantics",
    )

    a08 = diagram_cells(diagrams, "page-09")
    replay_lookup_text = require_cell_terms(
        a08,
        "a08-guard",
        ("transaction", "lock po", "lookup requestid"),
        "A08 must lock the PO and inspect requestId before any receipt mutation",
    )
    require_term_order(
        replay_lookup_text,
        ("lock po", "lookup requestid"),
        "A08 PO lock must precede requestId lookup",
    )
    require_cell_terms(
        a08,
        "a08-tx",
        ("requestid baru", "receipt", "stock", "ledger", "po", "atomik"),
        "A08 new receipt path must keep receipt, stock, ledger, and PO mutation atomic",
    )
    require_cell_terms(
        a08,
        "a08-result",
        ("replay po sama", "200", "po lain", "409", "receipt baru", "201"),
        "A08 result must distinguish same-PO replay, cross-PO conflict, and new receipt",
    )
    require_edge_contract(
        a08,
        "a08-e4",
        "a08-guard",
        "a08-tx",
        ("requestid baru", "valid"),
        "A08 mutation path must be limited to a new valid requestId",
    )
    require_edge_contract(
        a08,
        "a08-e6",
        "a08-guard",
        "a08-result",
        ("po sama", "200 replay", "po lain", "409"),
        "A08 replay branch must distinguish same-PO 200 and different-PO 409",
    )
    require_edge_contract(
        a08,
        "a08-e5",
        "a08-tx",
        "a08-result",
        ("commit",),
        "A08 new receipt mutation must commit before the 201 result",
    )
    require_cell_terms(
        a08,
        "alternate",
        ("sebelum mutasi", "tanpa menambah stok", "p2002", "atomik"),
        "A08 note must state replay no-mutation and P2002 recheck semantics",
    )


def validate_drawio(path: Path) -> tuple[list[dict[str, str]], int, int]:
    xml_text = path.read_text(encoding="utf-8")
    require("data:image/" not in xml_text.lower(), "embedded raster data found")
    require(not re.search(r"<(?:image|img)\b", xml_text, re.IGNORECASE), "raster image element found")

    root = ET.fromstring(xml_text)
    diagram_source_paths = set(
        re.findall(
            r"(?:src|prisma)/[A-Za-z0-9_@().\[\]/-]+\.(?:tsx|ts|prisma)",
            xml_text,
        )
    )
    for source_path in diagram_source_paths:
        require((ROOT / source_path).is_file(), f"missing Draw.io source path: {source_path}")

    diagrams = root.findall("diagram")
    actual_pages = [(diagram.get("id"), diagram.get("name")) for diagram in diagrams]
    require(actual_pages == EXPECTED_PAGES, f"unexpected page inventory/order: {actual_pages!r}")

    total_cells = 0
    total_edges = 0
    for diagram in diagrams:
        name = diagram.get("name", "<unnamed>")
        model = diagram.find("mxGraphModel")
        if model is None:
            raise ValidationError(f"{name}: missing native mxGraphModel")
        require(model.get("pageWidth") == "1169", f"{name}: pageWidth is not 1169")
        require(model.get("pageHeight") == "827", f"{name}: pageHeight is not 827")

        cells = list(model.iter("mxCell"))
        ids = [cell.get("id") for cell in cells if cell.get("id")]
        duplicates = [cell_id for cell_id, count in Counter(ids).items() if count > 1]
        require(not duplicates, f"{name}: duplicate cell IDs: {duplicates}")
        known_ids = set(ids)
        for cell in cells:
            cell_id = cell.get("id", "<missing-id>")
            for attribute in ("parent", "source", "target"):
                reference = cell.get(attribute)
                require(
                    not reference or reference in known_ids,
                    f"{name}: {cell_id} has missing {attribute}={reference}",
                )
            if cell.get("vertex") == "1" or cell.get("edge") == "1":
                require(cell.find("mxGeometry") is not None, f"{name}: {cell_id} missing mxGeometry")
            if cell.get("edge") == "1":
                total_edges += 1
                require(cell.get("source") in known_ids, f"{name}: {cell_id} missing source")
                require(cell.get("target") in known_ids, f"{name}: {cell_id} missing target")
        total_cells += len(cells)

    validate_semantic_regressions(diagrams)

    index = diagrams[0]
    index_rows: list[dict[str, str]] = []
    for cell in index.iter("mxCell"):
        if not (cell.get("id") or "").startswith("trace-"):
            continue
        match = re.search(
            r"<b>(S[123]-\d+-[A-Z])</b> (.*?)<br>Target: (A\d{2})",
            cell.get("value", ""),
        )
        if match is None:
            raise ValidationError(f"invalid index trace cell: {cell.get('id')}")
        use_case_id, name, page = match.groups()
        index_rows.append({"id": use_case_id, "name": name.strip(), "page": page})
    require(len(index_rows) == 44, f"Draw.io index row count is {len(index_rows)}, expected 44")
    require(len({row["id"] for row in index_rows}) == 44, "Draw.io index has duplicate IDs")
    return index_rows, total_cells, total_edges


def parse_mapping(pseudocode: str) -> list[dict[str, object]]:
    pattern = re.compile(
        r"^\|\s*(\d+)\s*\|\s*(S[123]-\d+-[A-Z])\s*\|\s*([^|]+?)\s*\|\s*"
        r"(A\d{2})\s*\|\s*([^|]+?)\s*\|\s*"
        r"(VERIFIED FROM SOURCE|INFERRED FROM SOURCE|UNCHECKED)\s*\|",
        re.MULTILINE,
    )
    rows = []
    for match in pattern.finditer(pseudocode):
        number, use_case_id, name, page, algorithms, status = match.groups()
        rows.append(
            {
                "number": int(number),
                "id": use_case_id,
                "name": name.strip(),
                "page": page,
                "algorithms": algorithms.strip(),
                "status": status,
            }
        )
    return rows


def parse_algorithm_contracts(pseudocode: str) -> dict[str, AlgorithmContract]:
    headings = list(
        re.finditer(r"^###\s+(ALG-(A\d{2})-\d{2})\s+(.+?)\s*$", pseudocode, re.MULTILINE)
    )
    contracts: dict[str, AlgorithmContract] = {}
    for position, heading in enumerate(headings):
        algorithm_id, page, title = heading.groups()
        section_end = headings[position + 1].start() if position + 1 < len(headings) else len(pseudocode)
        section = pseudocode[heading.end() : section_end]
        use_case_match = re.search(r"^- \*\*Use case\*\*: (.+?)\.\s*$", section, re.MULTILINE)
        page_match = re.search(r"^- \*\*Halaman aktivitas\*\*: (A\d{2})(?:[,.].*)?$", section, re.MULTILINE)
        if use_case_match is None:
            raise ValidationError(f"{algorithm_id}: missing use-case contract")
        if page_match is None:
            raise ValidationError(f"{algorithm_id}: missing activity-page contract")
        use_case_ids = set(USE_CASE_RE.findall(use_case_match.group(1)))
        require(bool(use_case_ids), f"{algorithm_id}: use-case contract has no canonical ID")
        require(page_match.group(1) == page, f"{algorithm_id}: heading/page contract mismatch")
        contracts[algorithm_id] = {
            "anchor": github_slug(f"{algorithm_id} {title}"),
            "page": page,
            "use_case_ids": use_case_ids,
        }
    return contracts


def validate_pseudocode(path: Path) -> tuple[list[dict[str, object]], int, int]:
    pseudocode = path.read_text(encoding="utf-8")
    heading_matches = list(
        re.finditer(r"^###\s+(ALG-(A\d{2})-\d{2})\s+(.+?)\s*$", pseudocode, re.MULTILINE)
    )
    algorithm_ids = [match.group(1) for match in heading_matches]
    require(len(algorithm_ids) == 36, f"algorithm heading count is {len(algorithm_ids)}, expected 36")
    require(len(set(algorithm_ids)) == 36, "duplicate algorithm ID")
    counts = Counter(match.group(2) for match in heading_matches)
    require(dict(counts) == EXPECTED_ALGORITHM_COUNTS, f"unexpected algorithm distribution: {dict(counts)}")

    rows = parse_mapping(pseudocode)
    require(len(rows) == 44, f"mapping row count is {len(rows)}, expected 44")
    require([row["number"] for row in rows] == list(range(1, 45)), "mapping sequence is not 1..44")
    require(len({row["id"] for row in rows}) == 44, "mapping has duplicate use-case IDs")
    status_counts = Counter(str(row["status"]) for row in rows)
    require(
        status_counts == Counter({"VERIFIED FROM SOURCE": 43, "UNCHECKED": 1}),
        f"unexpected evidence totals: {dict(status_counts)}",
    )

    algorithm_contracts = parse_algorithm_contracts(pseudocode)
    actual_pairs: set[tuple[str, str]] = set()
    linked_algorithms: set[str] = set()
    for row in rows:
        algorithm_cell = str(row["algorithms"])
        links = re.findall(r"\[(ALG-A\d{2}-\d{2})\]\(#([^)]+)\)", algorithm_cell)
        require(bool(links), f"mapping {row['id']} has no algorithm link")
        remainder = re.sub(r"\[ALG-A\d{2}-\d{2}\]\(#[^)]+\)", "", algorithm_cell)
        require(not remainder.replace(",", "").strip(), f"mapping {row['id']} has invalid algorithm syntax")
        for algorithm_id, fragment in links:
            require(algorithm_id in algorithm_contracts, f"mapping {row['id']} links unknown {algorithm_id}")
            contract = algorithm_contracts[algorithm_id]
            require(fragment == contract["anchor"], f"mapping {row['id']} has wrong anchor for {algorithm_id}")
            require(row["page"] == contract["page"], f"mapping {row['id']} page does not match {algorithm_id}")
            use_case_id = str(row["id"])
            require(
                use_case_id in contract["use_case_ids"],
                f"mapping {row['id']} is not declared by {algorithm_id}",
            )
            linked_algorithms.add(algorithm_id)
            actual_pairs.add((use_case_id, algorithm_id))

    expected_pairs = {
        (use_case_id, algorithm_id)
        for algorithm_id, contract in algorithm_contracts.items()
        for use_case_id in contract["use_case_ids"]
    }
    require(actual_pairs == expected_pairs, "mapping relationships differ from algorithm use-case contracts")
    require(linked_algorithms == set(algorithm_ids), "mapping does not cover every algorithm exactly by identity")

    source_pattern = re.compile(
        r"^\s*- `([^`]+)`, (.+), baris ([0-9]+-[0-9]+(?: dan [0-9]+-[0-9]+)*)\.$",
        re.MULTILINE,
    )
    source_references = list(source_pattern.finditer(pseudocode))
    if not source_references:
        raise ValidationError("no source references parsed")
    source_lines = re.findall(r"^\s*- `(?:src|prisma)/[^`]+`, .+, baris .+\.$", pseudocode, re.MULTILINE)
    require(
        len(source_references) == len(source_lines),
        "one or more source citations do not match the required path/symbol/line format",
    )
    source_paths: set[str] = set()
    for reference in source_references:
        source_path, description, ranges_text = reference.groups()
        source_paths.add(source_path)
        full_path = ROOT / source_path
        require(full_path.is_file(), f"missing source path: {source_path}")
        lines = full_path.read_text(encoding="utf-8", errors="replace").splitlines()
        spans = [tuple(map(int, item.split("-"))) for item in ranges_text.split(" dan ")]
        selected_lines: list[str] = []
        for start, end in spans:
            require(1 <= start <= end <= len(lines), f"invalid line range {source_path}:{start}-{end}")
            selected_lines.extend(lines[start - 1 : end])
        selected = "\n".join(selected_lines)
        for symbol in re.findall(r"`([^`]+)`", description):
            require(symbol in selected, f"symbol {symbol!r} not found in cited span for {source_path}")
    return rows, len(source_references), len(source_paths)


def read_docx_ids(path: Path) -> set[str]:
    with ZipFile(path) as archive:
        root = ET.fromstring(archive.read("word/document.xml"))
    text = " ".join(node.text or "" for node in root.iter() if node.tag.endswith("}t"))
    return set(USE_CASE_RE.findall(text))


def spreadsheet_shared_strings(archive: ZipFile) -> list[str]:
    member = "xl/sharedStrings.xml"
    if member not in archive.namelist():
        return []
    namespace = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
    root = ET.fromstring(archive.read(member))
    return [
        "".join(node.text or "" for node in item.iter(f"{{{namespace}}}t"))
        for item in root.findall(f"{{{namespace}}}si")
    ]


def read_xlsx_rows(path: Path) -> list[dict[str, str]]:
    main_ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
    rel_ns = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
    package_rel_ns = "http://schemas.openxmlformats.org/package/2006/relationships"
    with ZipFile(path) as archive:
        shared = spreadsheet_shared_strings(archive)
        workbook = ET.fromstring(archive.read("xl/workbook.xml"))
        relationships = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))
        targets: dict[str, str] = {}
        for relation in relationships.findall(f"{{{package_rel_ns}}}Relationship"):
            relationship_id = relation.get("Id")
            target = relation.get("Target")
            if relationship_id and target:
                targets[relationship_id] = target
        sheet_path: str | None = None
        for sheet in workbook.findall(f".//{{{main_ns}}}sheet"):
            if sheet.get("name") == "Matriks Use Case":
                relationship_id = sheet.get(f"{{{rel_ns}}}id")
                if relationship_id:
                    sheet_path = targets.get(relationship_id)
                break
        if sheet_path is None:
            raise ValidationError("XLSX sheet 'Matriks Use Case' not found")
        member = sheet_path.lstrip("/")
        if not member.startswith("xl/"):
            member = f"xl/{member}"
        sheet_root = ET.fromstring(archive.read(member))

    rows: list[dict[str, str]] = []
    for row in sheet_root.findall(f".//{{{main_ns}}}row"):
        values: dict[str, str] = {}
        for cell in row.findall(f"{{{main_ns}}}c"):
            reference = cell.get("r", "")
            column_match = re.match(r"([A-Z]+)", reference)
            if not column_match:
                continue
            column = column_match.group(1)
            value_node = cell.find(f"{{{main_ns}}}v")
            value = "" if value_node is None else value_node.text or ""
            if cell.get("t") == "s" and value:
                value = shared[int(value)]
            elif cell.get("t") == "inlineStr":
                value = "".join(node.text or "" for node in cell.iter(f"{{{main_ns}}}t"))
            values[column] = value
        if USE_CASE_RE.fullmatch(values.get("B", "")):
            rows.append({"number": values.get("A", ""), "id": values["B"], "name": values.get("C", "")})
    return rows


def validate_canonical_sources(
    docx: Path,
    xlsx: Path,
    mapping_rows: list[dict[str, object]],
    index_rows: list[dict[str, str]],
) -> None:
    docx_ids = read_docx_ids(docx)
    require(len(docx_ids) == 44, f"DOCX unique ID count is {len(docx_ids)}, expected 44")

    xlsx_rows = read_xlsx_rows(xlsx)
    require(len(xlsx_rows) == 44, f"XLSX canonical row count is {len(xlsx_rows)}, expected 44")
    require([row["number"] for row in xlsx_rows] == [str(number) for number in range(1, 45)], "XLSX sequence is not 1..44")
    xlsx_ids = {row["id"] for row in xlsx_rows}
    require(len(xlsx_ids) == 44, "XLSX canonical ID column has duplicates")
    require(docx_ids == xlsx_ids, "DOCX and XLSX canonical ID sets differ")

    mapping_by_id = {str(row["id"]): row for row in mapping_rows}
    index_by_id = {row["id"]: row for row in index_rows}
    require(set(mapping_by_id) == docx_ids, "pseudocode mapping differs from canonical IDs")
    require(set(index_by_id) == docx_ids, "Draw.io index differs from canonical IDs")
    for canonical in xlsx_rows:
        use_case_id = canonical["id"]
        mapping = mapping_by_id[use_case_id]
        index = index_by_id[use_case_id]
        require(mapping["name"] == canonical["name"], f"mapping name mismatch for {use_case_id}")
        require(index["name"] == canonical["name"], f"index name mismatch for {use_case_id}")
        require(index["page"] == mapping["page"], f"page mismatch for {use_case_id}")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--drawio", default=str(DEFAULT_DRAWIO))
    parser.add_argument("--pseudocode", default=str(DEFAULT_PSEUDOCODE))
    parser.add_argument("--readme", default=str(DEFAULT_README))
    parser.add_argument("--docx", default=str(DEFAULT_DOCX))
    parser.add_argument("--xlsx", default=str(DEFAULT_XLSX))
    parser.add_argument(
        "--self-test",
        action="store_true",
        help="run deterministic negative checks after validating the candidate",
    )
    return parser.parse_args()


def validate_candidate(
    drawio: Path,
    pseudocode: Path,
    readme: Path,
    docx: Path,
    xlsx: Path,
) -> dict[str, int]:
    for path in (drawio, pseudocode, readme, docx, xlsx):
        require(path.is_file(), f"missing input: {path}")
    index_rows, cell_count, edge_count = validate_drawio(drawio)
    mapping_rows, source_reference_count, source_path_count = validate_pseudocode(pseudocode)
    validate_canonical_sources(docx, xlsx, mapping_rows, index_rows)
    markdown_link_count = validate_markdown_links([pseudocode, readme])
    return {
        "cell_count": cell_count,
        "edge_count": edge_count,
        "source_reference_count": source_reference_count,
        "source_path_count": source_path_count,
        "markdown_link_count": markdown_link_count,
    }


@contextmanager
def temporary_variant(source: Path, content: str) -> Iterator[Path]:
    with NamedTemporaryFile(
        mode="w",
        encoding="utf-8",
        dir=source.parent,
        prefix=f".{source.stem}-negative-",
        suffix=source.suffix,
        delete=False,
    ) as handle:
        handle.write(content)
        temporary_path = Path(handle.name)
    try:
        yield temporary_path
    finally:
        temporary_path.unlink(missing_ok=True)


def expect_negative_failure(label: str, expected: str, validate: Callable[[], object]) -> None:
    try:
        validate()
    except (ET.ParseError, ValidationError, ValueError, KeyError, IndexError) as error:
        message = str(error)
        require(expected in message, f"negative test {label} failed for unexpected reason: {message}")
        print(f"NEGATIVE PASS: {label} -> FAIL: {message}")
        return
    raise ValidationError(f"negative test {label} unexpectedly passed")


def run_negative_self_tests(
    drawio: Path,
    pseudocode: Path,
    readme: Path,
    docx: Path,
    xlsx: Path,
) -> None:
    drawio_text = drawio.read_text(encoding="utf-8")
    pseudocode_text = pseudocode.read_text(encoding="utf-8")

    broken_page = drawio_text.replace('id="page-15"', 'id="page-15-broken"', 1)
    with temporary_variant(drawio, broken_page) as variant:
        expect_negative_failure(
            "page inventory",
            "unexpected page inventory/order",
            lambda: validate_candidate(variant, pseudocode, readme, docx, xlsx),
        )

    broken_mapping = pseudocode_text.replace(
        "[ALG-A07-01](#alg-a07-01-membuat-transaksi-pos-dan-memproses-pembayaran)",
        "[ALG-A06-01](#alg-a06-01-melihat-daftar-dan-detail-status-pesanan)",
        1,
    )
    require(broken_mapping != pseudocode_text, "mapping negative fixture could not be created")
    with temporary_variant(pseudocode, broken_mapping) as variant:
        expect_negative_failure(
            "mapping page and algorithm",
            "page does not match ALG-A06-01",
            lambda: validate_candidate(drawio, variant, readme, docx, xlsx),
        )

    broken_citation = pseudocode_text.replace(
        "`src/app/api/register/route.ts`",
        "`src/app/api/register/missing-route.ts`",
        1,
    )
    require(broken_citation != pseudocode_text, "citation negative fixture could not be created")
    with temporary_variant(pseudocode, broken_citation) as variant:
        expect_negative_failure(
            "source citation",
            "missing source path: src/app/api/register/missing-route.ts",
            lambda: validate_candidate(drawio, variant, readme, docx, xlsx),
        )

    connector_match = re.search(r'<mxCell\b(?=[^>]*\bedge="1")[^>]*>', drawio_text)
    require(connector_match is not None, "connector negative fixture could not be created")
    connector_tag = connector_match.group(0) if connector_match is not None else ""
    broken_tag, replacement_count = re.subn(
        r'target="[^"]+"',
        'target="missing-cell"',
        connector_tag,
        count=1,
    )
    require(replacement_count == 1, "connector target negative fixture could not be created")
    broken_connector = (
        drawio_text[: connector_match.start()]
        + broken_tag
        + drawio_text[connector_match.end() :]
        if connector_match is not None
        else drawio_text
    )
    with temporary_variant(drawio, broken_connector) as variant:
        expect_negative_failure(
            "connector reference",
            "missing target=missing-cell",
            lambda: validate_candidate(variant, pseudocode, readme, docx, xlsx),
        )

    broken_a05 = drawio_text.replace(
        'parent="1" source="a05-webhook" target="a05-final" edge="1"',
        'parent="1" source="a05-webhook" target="a05-gross" edge="1"',
        1,
    ).replace(
        'parent="1" source="a05-final" target="a05-gross" edge="1"',
        'parent="1" source="a05-gross" target="a05-final" edge="1"',
        1,
    ).replace(
        'parent="1" source="a05-gross" target="a05-tx" edge="1"',
        'parent="1" source="a05-final" target="a05-tx" edge="1"',
        1,
    )
    require(broken_a05 != drawio_text, "A05 connector negative fixture could not be created")
    with temporary_variant(drawio, broken_a05) as variant:
        expect_negative_failure(
            "A05 connector transaction order",
            "A05 signature-valid path must enter the transaction and lock",
            lambda: validate_candidate(variant, pseudocode, readme, docx, xlsx),
        )

    a08_replay_edge = (
        '<mxCell id="a08-e6" value="PO sama: 200 replay; PO lain: 409"'
    )
    broken_a08 = drawio_text.replace(
        a08_replay_edge,
        '<mxCell id="a08-e6" value="invalid: 400/403/409"',
        1,
    )
    require(broken_a08 != drawio_text, "A08 semantic negative fixture could not be created")
    with temporary_variant(drawio, broken_a08) as variant:
        expect_negative_failure(
            "A08 replay outcomes",
            "A08 replay branch must distinguish same-PO 200 and different-PO 409",
            lambda: validate_candidate(variant, pseudocode, readme, docx, xlsx),
        )


def main() -> int:
    args = parse_args()
    drawio = resolve_path(args.drawio)
    pseudocode = resolve_path(args.pseudocode)
    readme = resolve_path(args.readme)
    docx = resolve_path(args.docx)
    xlsx = resolve_path(args.xlsx)
    try:
        metrics = validate_candidate(drawio, pseudocode, readme, docx, xlsx)
        if args.self_test:
            run_negative_self_tests(drawio, pseudocode, readme, docx, xlsx)
    except (ET.ParseError, ValidationError, ValueError, KeyError, IndexError) as error:
        print(f"FAIL: {error}", file=sys.stderr)
        return 1

    print("PASS: phase-c candidate validation")
    print(f"pages={len(EXPECTED_PAGES)}")
    print(f"native_cells={metrics['cell_count']}")
    print(f"native_connectors={metrics['edge_count']}")
    print("a4_landscape=15/15")
    print("raster_dependencies=0")
    print("algorithms=36")
    print("canonical_use_cases=44")
    print("index_rows=44")
    print("mapping_rows=44")
    print("evidence_status=43_verified,0_inferred,1_unchecked")
    print(f"source_references={metrics['source_reference_count']}")
    print(f"source_paths={metrics['source_path_count']}")
    print(f"markdown_links={metrics['markdown_link_count']}")
    print("visual_render=UNCHECKED")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
