# Fase C DOCX synchronization report

Tanggal: 1 November 2026 (Asia/Jakarta)
Baseline worker: `d530c23d33eb1b815351ae53bd8c16a99dafb459`
Sumber diagram: `docs/fase-c-diagram/diagram-sistem.drawio`
Sumber pseudocode: `docs/fase-c-diagram/pseudocode.md`

## Outcome

Created a new editable candidate:

`docs/fase-c-revisi/Fragrance_de_la_Vie_Fase_C-sinkron.docx`

The original attachment and historical `Fragrance_de_la_Vie_Fase_C-revisi.docx` were not overwritten. The historical revision remains byte-identical to the original, as recorded by its existing report; this synchronization is a separate package with appended Fase C design content.

## Hashes and package preservation

| Artifact | SHA-256 |
|---|---|
| Original attachment `aeddb64c...61b.docx` | `aeddb64c912119bada092701379a254a1320b0f1b3d66479eba4ccb7db32961b` |
| Historical `Fragrance_de_la_Vie_Fase_C-revisi.docx` | `aeddb64c912119bada092701379a254a1320b0f1b3d66479eba4ccb7db32961b` |
| New `Fragrance_de_la_Vie_Fase_C-sinkron.docx` | `71701405686c47e728c1f57f7e216fea5afb84423b460a968cfa38eaedf391ca` |

The new package was made by preserving the original package entries, applying targeted textual and section corrections, and appending document XML, image relationships, and 15 new diagram PNGs. A byte comparison of every original media entry passed:

- original media: 77 files;
- synchronized package media: 92 files;
- original media byte changes: 0;
- original image relationships: 77;
- synchronized image relationships: 92, consisting of the original 77 plus 15 diagram exports.

`unzip -t` and `xmllint --noout` passed for the synchronized package. `python-docx` opened it successfully and reported 2,113 paragraphs, 52 tables, and 15 inline diagram shapes. All 15 shapes report `8549640 × 6044184` EMU; a namespace audit found zero DrawingML namespace-qualified attributes on the new drawing subtrees, while the relationship attribute remains correctly qualified.

## Before/after section locators

The original body formatting, numbering, tables, styles, screenshot order, and screenshot geometry are retained, with the targeted textual corrections listed below. The new content is located by these editable Word headings/bookmarks:

| New locator | Content |
|---|---|
| `fase-c-sinkronisasi` | editorial scope, naming, evidence, print/PDF, screenshot, and chatbot notes |
| `fase-c-diagram-visual` | 15 diagram design sections and embedded PNG exports |
| `fase-c-page-00` through `fase-c-page-c05` | stable page-level diagram anchors |
| `fase-c-traceability-44` | exact 44-use-case mapping table |
| `fase-c-pseudocode-36` | editable pseudocode appendix |
| `alg-a01-01-...` through `alg-a09-08-...` | stable algorithm-level anchors for all 36 algorithms |

The diagram section uses landscape A4 page properties, then returns to portrait before the traceability table and pseudocode appendix. The original document's existing section properties were preserved; the added section breaks do not rewrite earlier screenshot sections.

Section-property audit by `word/document.xml` body-child index: child `629` closes the preserved original content with the original portrait section (`12240 × 15840` twips); child `712` closes the 15-page diagram section with landscape (`16838 × 11906`); mapping/pseudocode follows in portrait and final body child `2165` is portrait. The diagram width `8549640` EMU fits the landscape text area and is not used in the portrait mapping section.

Canonical XML comparison of the original body children `0–628` against the candidate found only the three intended textual-table edits at children `38` (scope), `180` (S3-6-B), and `297` (S3-5-A invoice); none of those children contains a drawing. The original body has 630 children including its final section properties, while the candidate keeps that original prefix before appending the synchronization content.

## Coverage

| Contract | Coverage |
|---|---:|
| Draw.io pages embedded | 15 / 15 |
| Canonical use-case rows | 44 / 44 |
| Pseudocode algorithms with stable IDs and body text | 36 / 36 |
| Original screenshot/media bytes preserved | 77 / 77 |

The 44-use-case table keeps the canonical IDs and names from the native index, including the legacy wording `Mengunduh Invoice`; the editorial note qualifies this as browser print/save behavior rather than an unproven direct-PDF generator. `S3-7-A Menggunakan Chatbot` remains `UNCHECKED` and is not presented as implemented runtime behavior.

## Targeted textual synchronization decisions

- Payment gateway, external integration, integrated database, and password-reset behavior are represented in scope where the requirement/source record supports them; only unverified runtime/provider behavior and canonical chatbot evidence remain out of scope.
- The obsolete profile-website wording is not promoted into a new product claim. The synchronized note refers to the current profile/account flow and preserves the formal project title `Fragrance de la Vie`.
- The relation between `Fragrance de la Vie` and `Fhreiz Fragrance` is explained as project title versus repository/application naming; no global rename or asset replacement was performed.
- Browser print/save is distinguished from direct PDF generation for invoice, receipt, and report language.
- Existing application screenshots remain unchanged. This pass does not reverify old chatbot, provider, payment, order-status, admin, browser-chrome, or other stateful screenshots.

Targeted before/after edits: original scope table 4 rows 1–2; the S3-6-B profile narrative paragraphs; and the invoice basic-flow step. The profile wording now says website is a legacy optional endpoint field rather than a current form field. The invoice wording now describes browser print/save; direct PDF generation is not claimed.

## Reader/render gate

`python-docx` is a package/XML reader, not a layout renderer. A trusted temporary LibreOffice package was provisioned without system installation:

- package: LibreOffice `26.8.2.2`;
- official download path: Document Foundation stable `26.8.2` Linux x86-64 DEB archive;
- downloaded archive SHA-256: `8290c8f46cb33d6df8f681cb796e0697461ea070f86ec55b63c94d7eb9d9a476`;
- binary check: `soffice --version` returned `LibreOffice 26.8.2.2 9dea406ab7695df6325b11b0e19fdca8db4b7276`;
- installation scope: extracted under `/tmp/fhreiz-docx-renderer`, no system package/database/repository change.

Conversion was attempted for both the synchronized DOCX and the original attachment with headless `soffice --convert-to pdf`. Both processes remained alive without producing a PDF. Therefore the following remain `UNCHECKED`, not PASS:

The effective commands were:

```sh
soffice --headless -env:UserInstallation=file:///tmp/fhreiz-docx-renderer/profile-render \
  --convert-to pdf --outdir /tmp/fhreiz-docx-renderer/render \
  docs/fase-c-revisi/Fragrance_de_la_Vie_Fase_C-sinkron.docx
timeout 45s soffice --headless -env:UserInstallation=file:///tmp/fhreiz-docx-renderer/profile-original \
  --convert-to pdf --outdir /tmp/fhreiz-docx-renderer/original-render \
  /home/fhreiz/.sokudo/userdata/attachments/aeddb64c912119bada092701379a254a1320b0f1b3d66479eba4ccb7db32961b.docx
```

The synchronized conversion was stopped after approximately 77 seconds while still alive; the original conversion was bounded at 45 seconds. Neither produced a PDF.

A post-correction retry using the extracted LibreOffice binary and isolated profile also produced no PDF: `soffice --headless ... --convert-to pdf ...` exited `77` with `LibreOffice 26.8 - Fatal Error: The application cannot be started. The user interface language cannot be determined.` DOCX layout therefore remains **UNCHECKED**, not PASS.

The post-correction structural command/output was:

```text
python3 - <<'PY'
from zipfile import ZipFile
from lxml import etree
from docx import Document

candidate = "docs/fase-c-revisi/Fragrance_de_la_Vie_Fase_C-sinkron.docx"
ns = {
    "w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
    "wp": "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
}
with ZipFile(candidate) as package:
    root = etree.fromstring(package.read("word/document.xml"))
body = root.find("w:body", ns)
for index in (629, 712):
    sect = body[index].find(".//w:sectPr", ns)
    size = sect.find("w:pgSz", ns)
    print("section", index, size.get("{%s}w" % ns["w"]), size.get("{%s}h" % ns["w"]))
final = body[-1]
size = final.find("w:pgSz", ns)
print("section 2165", size.get("{%s}w" % ns["w"]), size.get("{%s}h" % ns["w"]))
new_shapes = []
for child in body[630:]:
    new_shapes.extend(child.xpath(".//wp:inline", namespaces=ns))
print("xml_inline_shapes", len(new_shapes))
bad = []
for shape in new_shapes:
    for element in shape.iter():
        for attribute in element.attrib:
            if attribute.startswith("{") and not attribute.startswith("{%s}" % ns["r"]):
                bad.append(attribute)
print("non_relationship_qualified_attributes", len(bad))
document = Document(candidate)
print("paragraphs", len(document.paragraphs), "tables", len(document.tables), "inline_shapes", len(document.inline_shapes))
print("shape_dims", sorted(set((shape.width, shape.height) for shape in document.inline_shapes)))
PY
section 629 12240 15840
section 712 16838 11906
section 2165 12240 15840
xml_inline_shapes 15
non_relationship_qualified_attributes 0
paragraphs 2113 tables 52 inline_shapes 15
shape_dims [(8549640, 6044184)] × 15
```

Here `section 2165` is the final direct `w:sectPr` body child (the preceding paragraph is body child `2164`); the diagram section therefore ends at child `712` and the mapping/pseudocode section is portrait afterward. The zero namespace-qualified-attribute count excludes the intentionally qualified `r:embed` relationship attribute; `wp:extent/@cx`, `wp:extent/@cy`, `wp:docPr/@id`, `wp:docPr/@name`, and `a:graphicData/@uri` are all unqualified as required by DrawingML.

The positive validator and all six negative self-tests were rerun:

```text
python3 docs/fase-c-diagram/validate.py --self-test
NEGATIVE PASS: page inventory -> FAIL: unexpected page inventory/order: [('page-01', '00 Indeks dan Keterlacakan'), ('page-02', 'A01 Registrasi, Login, Logout, dan Profil'), ('page-03', 'A02 Hak Akses dan Administrasi Akun'), ('page-04', 'A03 Katalog, Koleksi, dan Detail Parfum'), ('page-05', 'A04 Checkout Online dan Perhitungan Pengiriman'), ('page-06', 'A05 Pembayaran dan Webhook Midtrans'), ('page-07', 'A06 Pemrosesan dan Pelacakan Pesanan Online'), ('page-08', 'A07 Transaksi Offline Kasir'), ('page-09', 'A08 Stok, Pemasok, PO, dan Penerimaan Barang'), ('page-10', 'A09 Artikel, Review, dan Pelaporan'), ('page-11', 'C01 Kelas Auth dan User'), ('page-12', 'C02 Kelas Katalog dan Review'), ('page-13', 'C03 Kelas Cart, Order, Payment, dan Shipping'), ('page-14', 'C04 Kelas Inventory, Supplier, dan Purchase Order'), ('page-15-broken', 'C05 Batas Layanan dan Sistem Eksternal')]
NEGATIVE PASS: mapping page and algorithm -> FAIL: mapping S2-1-A page does not match ALG-A06-01
NEGATIVE PASS: source citation -> FAIL: missing source path: src/app/api/register/missing-route.ts
NEGATIVE PASS: connector reference -> FAIL: A01 Registrasi, Login, Logout, dan Profil: a01-e1 has missing target=missing-cell
NEGATIVE PASS: A05 connector transaction order -> FAIL: A05 signature-valid path must enter the transaction and lock: expected a05-webhook->a05-final
NEGATIVE PASS: A08 replay outcomes -> FAIL: A08 replay branch must distinguish same-PO 200 and different-PO 409
PASS: phase-c candidate validation
pages=15; algorithms=36; canonical_use_cases=44; index_rows=44; mapping_rows=44
evidence_status=43_verified,0_inferred,1_unchecked
visual_render=UNCHECKED
```

- actual page rendering;
- diagram readability inside Word/PDF;
- table/code wrapping;
- caption and heading pagination;
- landscape/portrait transition appearance;
- adjacent-page and original screenshot placement review.

The candidate is structurally valid and inspectable in Word-compatible software, but human opening/render review is still required before calling the DOCX layout final.

## Evidence boundary

This report proves package construction, source-text coverage, original media-byte preservation, XML validity, and the separate visual review of the Draw.io exports. It does not prove application runtime, database transactions, provider behavior, email delivery, chatbot behavior, or UI screenshot freshness. No application source, schema, migration, environment file, dependency, database, provider, or screenshot asset was changed.
