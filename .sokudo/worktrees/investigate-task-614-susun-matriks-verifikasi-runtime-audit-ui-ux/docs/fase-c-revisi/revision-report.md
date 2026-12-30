# Fase C DOCX revision report

## Outcome

Created an editable revision at `docs/fase-c-revisi/Fragrance_de_la_Vie_Fase_C-revisi.docx` without overwriting the attached original. The final revision is byte-for-byte identical to the original because the only proposed changes were mobile captures of `image3.png` and `image4.png`, and the audit found no proven content mismatch. Those captures had the same heading, fields, and CTA as the original images but used a 382 x 877 mobile viewport that is not documented by the relevant DOCX sections, so they were rejected rather than inserted.

The package contains the original 77 media files. The full inventory, source mapping, and decision for every media file are in [`screenshot-manifest.md`](screenshot-manifest.md). No replacement screenshot remains under `docs/fase-c-revisi/screenshots/`.

## Evidence levels

### VERIFIED FROM SOURCE

- `src/app/register/page.tsx` renders `Daftar Akun Baru`, the four current fields, and `Daftar`; visual comparison found no mismatch requiring replacement of the original image.
- `src/app/lupa-password/page.tsx` renders `Lupa Password`, the email field, and `Kirim Link Reset`; visual comparison found no mismatch requiring replacement of the original image.
- `src/components/admin/DeleteButton.tsx` distinguishes parfum deletion copy from generic brand/note/article deletion copy.
- `src/app/(storefront)/orders/[id]/invoice/page.tsx` renders `Invoice Pesanan` and `PrintInvoiceButton` only for invoice-eligible statuses.
- `src/app/admin/kasir/receipt/[orderId]/page.tsx` renders `Struk Pembayaran` and `PrintReceiptButton`.

### INFERRED FROM SOURCE

The manifest marks a screen `KEEP` when its mapped route/component remains present and the old image does not contradict a current source contract. This is source mapping, not a claim that the exact pixels were rechecked. The main examples are profile, catalog administration, supplier, purchase order, article, review, cart, address, collection, invoice, and POS receipt routes.

### UNCHECKED

The following were intentionally not fabricated:

- login, logout confirmation, admin screens, order-specific states, and POS checkout states that require a clean authenticated fixture or a data mutation;
- Midtrans hosted payment screens and browser print dialogs;
- the old chatbot mock, because no current chatbot component was found in `src`;
- email notification history, because current source sends notifications but does not expose the old in-app history screen;
- report screens where owner data and current pagination/filter state could not be safely captured.

These old images remain in the revised DOCX and are explicitly recorded as `UNCHECKED`.

### Buyer order-status evidence rule

No buyer-accessible existing order record was successfully opened during the read-only follow-up check. The Sokudo flow first signed out the retained browser session, then attempted login with an existing test-account fixture; the login did not reach `Pesanan Saya`, so no order status screenshot was captured or inserted.

Consequently, `PENDING_PAYMENT`, `PAID`, `PROCESSING`, `SHIPPED`, and `COMPLETED` buyer order states remain `UNCHECKED` wherever the old DOCX image depends on a specific order record. No order was created, no status was forced, no webhook was called, and no Midtrans payment was made. A buyer-facing status UI, even if captured later, would document the application state only and would not prove a Midtrans transaction end-to-end.

## Capture and validation evidence

The temporary capture flow was validated and run, but its two mobile outputs were not accepted as replacement evidence because the DOCX does not document mobile and the original images already match the current interface. The flow was later removed.

| Check | Result |
|---|---|
| `e2e_list_flows` before capture | 6 existing flows found |
| `e2e_validate e2e/fase-c-auth-screens.yaml` | valid, 6 steps |
| `e2e_run e2e/fase-c-auth-screens.yaml` | PASS, run `e414c17f-76d4-4e1a-971a-14d3051f2172`; outputs rejected for replacement because the documented viewport is not mobile |
| Read-only buyer order-status flow | validated, then login did not reach `Pesanan Saya`; run `8e1951a7-c72b-4883-b670-839915b3b03b` failed before any order screenshot |
| Replacement screenshot viewport | 382 x 877 CSS pixels; available capture was mobile and therefore not used |
| `unzip -t docs/fase-c-revisi/Fragrance_de_la_Vie_Fase_C-revisi.docx` | PASS, no errors in compressed data |
| Revised media count | 77 files |
| Original/revision byte comparison | PASS, SHA-256 identical; no document geometry or media changes remain |
| DOCX reader/render/layout review | UNCHECKED; no LibreOffice, OnlyOffice, `soffice`, `unoconv`, or equivalent DOCX renderer is installed in this environment |
| Application source changes | none |
| Database, migration, seed, provider payment, email, upload, or delete actions | none |

The public catalog baseline flow also passed as run `0e42b2e1-bd8c-463a-a582-50193ef63a41`, but its mobile screenshot was not inserted because the DOCX catalog image is a desktop layout and the available capture viewport was not a matching desktop baseline.

## Original preservation

The original attachment remains at:

`/home/fhreiz/.sokudo/userdata/attachments/aeddb64c912119bada092701379a254a1320b0f1b3d66479eba4ccb7db32961b.docx`

Original SHA-256: `aeddb64c912119bada092701379a254a1320b0f1b3d66479eba4ccb7db32961b`  
Revision SHA-256: `aeddb64c912119bada092701379a254a1320b0f1b3d66479eba4ccb7db32961b`

The hashes are identical because no image or document XML was changed. The original attachment was read only and was not overwritten.

## DOCX opening and layout gate

ZIP/XML checks are not equivalent to opening the document in a reader. The previous rejected revision had six XML geometry changes; the measured width changes included registration `257,20 -> 132,82 pt` and reset password `265,80 -> 106,88 pt`, with their heights unchanged. The byte-identical revision removes those geometry changes and restores the original image dimensions. The available environment has no DOCX reader or renderer, so opening, page rendering, changed-page review, image placement, caption readability, numbering, table layout, and surrounding-page review are still `UNCHECKED` and require a human checkpoint in Word or another compatible reader.

## Antislop audit after revision

Audit file: [`anti-slop/audit-005-2026-10-30.md`](../../anti-slop/audit-005-2026-10-30.md)

The audit found no fabricated screenshots, fake data, or invented UI behavior. It records the remaining verification limitation as a HIGH evidence finding under R-35, not as a reason to invent desktop, admin, payment-provider, email, chatbot, or print-dialog states.

## Antislop delivery gate

- R-02 PASS: no agent-written em dash appears in the revision artifacts.
- R-23 and R-38 PASS: no new visual asset, person, statistic, provider screen, or business state was invented.
- R-35 PASS for evidence discipline: the running app was exercised through Sokudo e2e, but no mobile capture was inserted because it was not a documented viewport and did not prove an outdated image. DOCX reader/render/layout acceptance remains `UNCHECKED`.
- Buyer order-status evidence: UNCHECKED. No safe buyer record was reachable for `PENDING_PAYMENT`, `PAID`, `PROCESSING`, `SHIPPED`, or `COMPLETED`; no UI status is represented as Midtrans end-to-end proof.
- R-36 PASS: no security, compliance, performance, or customer claim was added.
- R-31 PASS: the major document decision was to preserve both auth images after comparison found no proven mismatch, while retaining all other media unless evidence was available.
- UI liveliness and visual dials: NOT APPLICABLE. No application UI, CSS, layout, copy, or interaction was created or modified.
