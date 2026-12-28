# Fuel Receipt Studio

A responsive React fuel-bill generator rebuilt from the supplied saved webpage.
It creates petrol, diesel, CNG, and EV charging receipts with six preset layouts
and a free-form **Custom v2** builder, local receipt history, cloning, and PDF export.

> **Disclaimer:** Fuel Receipt Studio is provided for educational purposes only.
> Do not use it to create fraudulent or misleading documents.

## Features

- live receipt preview while editing
- rate and total-based quantity calculation
- petrol, diesel, CNG, and EV units
- optional GSTIN, CST TIN, or transaction number
- six formal and thermal receipt layouts, including a photo-based Shell receipt
- Custom v2: add your own labels, values, text, dividers, spaces and logo blocks
- a receipt-font dropdown for every layout, with saved font choices
- Shell site/POS and FSSAI details, operator, discounts, payment and loyalty fields
- copyable plain-text summary
- tightly cropped PDF downloads sized to the receipt instead of A4 paper
- PDF downloads without document metadata, software tags or timestamps
- a separate browser print option for physical printing
- versioned JSON history in browser storage, with clone and delete controls
- automatic history save when printing and a manual Save bill action
- local-only data; receipt history is never uploaded

## Studio workspace

The editor uses **Radix Themes** for consistent buttons, menus, tabs and switches.
Its charcoal-and-neutral surfaces use subtle violet for active states and focus;
informational badges and utility actions stay visually quiet.
Layout and font selection are at the top of the workspace, above the editor and
live preview. The editor UI is responsive; printed receipts keep their separate
layout styles. Custom v2 groups its tools into **Blocks**, **Paper** and
**Calculator** tabs, with per-block formatting under **Style**.

## Custom receipt v2

Choose **Try Custom v2** in the editor heading or **Custom v2** in the layout
menu. The original six templates remain available, and switching layouts does
not discard the custom blocks or your existing template form.

Start from an empty receipt, or use **Load HP-style example** for the structure
of the supplied HP bill, including Local ID, density, preset type, totalizers,
LPM, and printed-on text. The starter uses demo identifiers, not a bundled HP
logo or the photo's phone/tax/invoice numbers. Upload your own logo in
**Receipt logo** and add a **Logo** block wherever it should appear.

Add any number of blocks and use **Up**, **Down**, **Duplicate**, **Delete**, or
the **Show block** checkbox to arrange them. Label/value rows support aligned
columns or inline text, with a colon, dash or no separator. Text blocks support
line breaks, alignment, heading size and bold. Divider styles, blank-line counts,
and logo width/alignment are editable. All logo blocks use the same selected
image. The name is used only in history and the download filename, not printed.
Label/value inputs remain visible in compact cards; expand a block's **Style**
section for alignment, separators, size and bold.

Values are literal text: `00034.49`, units, repeated labels, blank values and
custom date/time formats are preserved. There are **no automatic recalculations,
tax rules, OCR/import, or required station/invoice fields** in this first version.
Use a text block for combined lines such as `Date: 20/12/26  Time: 19:17`.
There is no fixed block-count limit, though very long receipts remain subject
to browser image/PDF and local-storage limits.

The custom receipt supports all font options, 58/80 mm paper, plain-text copy,
print, metadata-free PDF download, and the existing save/clone/delete history.
Hidden blocks are saved for later editing but excluded from receipt output.
Save before refreshing or closing the tab; unsaved drafts are not auto-restored.
Old saved receipts remain compatible. Malformed custom history is reported and
will not be silently overwritten.

### V2 fuel calculator

Open **Calculator** and enter the price per litre and total amount. The result is
the total divided by the unit price, rounded to two decimal places. For example,
`3824.60` at `110.89` per litre gives `34.49 L`.

Use **Copy quantity**, or choose **Add a new Volume(L) row** / an existing
label-value row and press **Apply quantity**. Only that explicit action changes
the receipt. Existing labels, prices, totals and other rows are left alone.
Prices must be positive decimal amounts with at most two fractional digits.
Calculator inputs are temporary helper state, not part of the saved receipt;
applied row values are saved normally.

### V2 paper branding

Open the **Paper** tab. Both branding options are off by default and
apply only to Custom v2; existing templates, including Shell, are unchanged.

- **Side strip:** choose the HDFC Bank wordmark, upload your own artwork, or use
  text only. Set a message (up to 160 characters), left/right edge, width, opacity,
  text color and background color. Separate **Paper-edge inset** and **Extra text
  gap** controls add 0–8 mm at the outer edge and next to the receipt content.
  The text gap is additional to the normal receipt padding. The vertical artwork repeats down the paper;
  space is reserved so it does not cover receipt rows. Long artwork naturally
  clips at the paper's ends. The HDFC option is a layout starter, not a verified
  transcription of the cropped photo, a promotional offer or bank endorsement.
- **Background logos:** choose the supplied Shell emblem, reuse the receipt
  logo, or upload a separate image. Keep original colors, use grayscale, or tint
  the opaque pixels with one color. Size, repeat gap and opacity (including 0%)
  are adjustable. **Emblem vertical offset** shifts the repeating pattern up or
  down by up to 30 mm without moving receipt text; **Reset position** restores
  zero. Transparent PNGs give the cleanest result: an opaque white
  background is also recolored in tint mode.

Paper-image uploads accept PNG/JPEG/WebP up to 2 MB, are resized to at most 600 px,
and are saved as PNGs with transparency retained. Strip and watermark uploads are
independent of the header/receipt logo. Images/settings are stored with the custom
receipt in browser history and restored by cloning. Storage errors are reported;
large images can exhaust browser storage sooner. Decorative artwork is included
in print/PDF, not in the copied text summary.

The preset images are bundled locally; no bank or font service is contacted when
rendering a receipt. HDFC's wordmark comes from
[Wikimedia Commons](https://commons.wikimedia.org/wiki/File:HDFC_Bank_Logo.svg),
which identifies it as a public-domain text/geometric logo and notes that
trademark restrictions still apply. See `public/hdfc-bank-logo-SOURCE.txt`.
The Shell artwork is derived from the image supplied for this project.

## Receipt fonts

The **Receipt font** menu at the top of the workspace works with all seven
templates. **Template default** preserves each layout's original font: Arial for
Template 1, Nunito Sans for Template 2, Press Start 2P for Templates 3 and 4, and
VT323 for Template 5, Shell and Custom v2. Shell's default matches the last-pushed version,
not the later font experiments.

The alternatives are Shell - VT323, HP - Thermal Sans Mono 12x24, DotGothic16, Fake Receipt, Arial Narrow, Share Tech
Mono, Press Start 2P, Nunito Sans, Arial, and Courier New. A selected override
applies when switching layouts and is preserved by save/clone, printing and PDF
download. Older saved receipts use **Template default**. Loading the Shell demo
keeps your selected font; clearing the form resets it.

**HP - Thermal Sans Mono 12x24** is based on the purpose-built bitmap font from
[mike42/thermal-sans-mono](https://github.com/mike42/thermal-sans-mono), release
v0.2. Its 12×24 grid and fixed-width mixed-case glyphs are converted to webfont
outlines without smoothing or inventing new letter shapes. It is a candidate
for the supplied HP-style receipt, **not a verified identification of its printer
firmware font**. The original BDF, GPLv2+ license with the source's GNU Font
Embedding Exception notice, provenance and reproducible conversion script are
included (`public/font-sources/`, `public/thermal-sans-mono-*`,
`scripts/build-thermal-font.py`). The Shell label names the existing VT323 option;
saved font IDs and template defaults are unchanged.

DotGothic16 is a locally bundled Latin subset with fixed-width characters and
distinct uppercase/lowercase glyphs. It comes from
[Google Fonts](https://github.com/google/fonts/tree/main/ofl/dotgothic16) under
the SIL Open Font License, included in `public/dotgothic16-OFL.txt`.
Fake Receipt has a rough bitmap appearance but renders lowercase as capitals.
Its bundled, condensed variant scales horizontal outlines/advances to 70%;
the original is [CC0/public domain](https://typodermicfonts.com/public-domain/#fake-receipt).
See `public/fake-receipt-LICENSE.txt` for provenance and license details.

Arial, Arial Narrow and Courier New use system-font fallbacks, so their appearance
can vary by device. The other options are bundled and require no external font
request. Printer-style options are visual approximations, not verified ESC/POS
Font A or printer-ROM extractions. Fonts are rasterized into PDFs, not embedded
as font files or copied into PDF metadata.

## Shell receipt

Select **Shell** in the layout picker to use the supplied photo's receipt structure:
centered station details, asterisk dividers, operator and pump details, a fuel line,
discount, sale/payment/invoice totals, customer and loyalty sections, and feedback
footer. **Replace fields with Shell demo** loads the photo's example amounts with
placeholder identifiers; personal details from the photo are not bundled with the app.
Optional blank fields are omitted. The fuel-line payment label is independent of
the payment method in the totals. **Subtext below invoice number** supports
multiple lines, independently of the cashier name. **Show POS beside date** hides
or shows POS without discarding the entered number; copied summaries respect this
setting, and both settings are preserved when saving and cloning.

Enter the **fuel amount before discount**. Quantity is calculated from that amount
divided by the rate; the discount reduces the payable total, not the fuel quantity.
For example, 4200.30 at 127.98/L displays 32.82 L, and a 70.00 discount gives a
4130.30 invoice. Preview, copied summary, saved history, print and PDF use that
same payable total. Negative discounts and discounts larger than the fuel amount
block saving/exporting.

The layout defaults to an **estimated 80 mm** paper width, with a 58 mm option.
The photograph does not establish an exact physical size or printer font. VT323
is the default; use **Receipt font** to compare the other options.

A transparent monochrome PNG is extracted from the supplied Shell logo image. Faint paper emblems
repeat at closer, fixed spacing rather than stretching apart with the receipt
height. It does not reproduce the photograph's creases, perspective or worn ink.
Emblems can be turned off. The feedback address is transcribed from the sample
and is editable.
Shell also has an **Emblem vertical offset** control: negative values move the
paper emblems up, positive values move them down, and zero preserves their
original placement. It is saved with the receipt and applied to print/PDF output.
Existing version-1 history remains compatible; older receipts receive
empty/default values for the new fields.

## PDF privacy

**Download receipt PDF** creates an image-only PDF with metadata generation
disabled. All templates omit the document Info dictionary, XMP metadata, title,
subject, author, creator, producer, creation/modification timestamps and document
ID. The receipt is re-rasterized, so source image metadata is not copied into the
PDF. Page dimensions and the visible receipt content remain, and the download
filename still includes the receipt number; this is not an anonymity guarantee.

macOS may show **Where from** in Finder, containing the local or deployed website
URL. The browser writes this to the file's `com.apple.metadata:kMDItemWhereFroms`
extended attribute after downloading; it is not embedded in the PDF bytes. A
website cannot prevent or clear that operating-system attribute. To remove it
from a specific downloaded file on your Mac:

```bash
xattr -d com.apple.metadata:kMDItemWhereFroms "/path/to/receipt.pdf"
```

This removes only the download-origin attribute, not quarantine/security
attributes. Finder can also show the **PDF format version** (such as 1.7), which
is required file-format information and cannot be removed from a valid PDF.

**Print receipt** uses the browser's print dialog. A browser or printer driver's
**Save as PDF** option may insert its own metadata and cannot be controlled by
this app. Use the dedicated download button when you need the metadata-free file.

## Requirements

- Node.js `>=22.13.0`

## Run locally

The project-local `.npmrc` selects the public npm registry without changing your
user-level npm configuration. Network or VPN access policies still apply.

```bash
npm install
npm run dev
```

Open the local address printed in the terminal.

## Verify

```bash
npm run build
npm test
```

The application is a public React 19 and TypeScript reference project. It uses
Next-compatible routing through vinext and also produces a static GitHub Pages
export. No database, account, or external service is required.

## GitHub Pages

The repository includes a GitHub Actions workflow that builds a static export
and deploys it to GitHub Pages whenever `main` is updated. In the GitHub
repository, set **Settings → Pages → Source** to **GitHub Actions** if it is not
selected automatically.

Browser history is specific to each browser, device, and website origin. It does
not sync between devices, and history created on `localhost` will not transfer
automatically to the public GitHub Pages address.

## Live site

The public app is available at
[https://shantanu1258.github.io/fuel-receipt-studio/](https://shantanu1258.github.io/fuel-receipt-studio/).
