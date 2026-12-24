# MAXONA — static sales landing page

## Structure
- index.html: English page (canonical https://maxona.ai/).
- de/index.html: German page (canonical https://maxona.ai/de/).
- styles.css: responsive styles, including dialogs.
- script.js: navigation, language disclosure and native dialogs.
- translations.js: English/German content reference; both HTML files contain indexable static text. JavaScript reads this dictionary for mobile menu labels.
- background.js: optional Three.js animation; CSS fallback works without WebGL or CDN.
- logo.svg: original supplied vector logo; PNG favicon, Apple touch icon and Open Graph image are derived from it.
- robots.txt, sitemap.xml: Google crawler access and language-specific URLs.
- THIRD-PARTY-NOTICES.txt: dependency information, not an ownership certificate.

## Run locally
Use an ordinary static HTTP server from the directory (not a framework):
    python3 -m http.server 8000
Open http://localhost:8000/ and http://localhost:8000/de/.
No build or package installation is needed. The font and animation use external requests; content and core UI do not depend on these services.

## Update content or use after purchase
The English and German pages are intentionally separate for search visibility. Edit both HTML files and mirror the corresponding strings in translations.js. Keep the navigation links and metadata synchronized. Update contact address, mailto subject/body, canonical URLs, hreflang, JSON-LD, Open Graph image URLs, sitemap and robots sitemap link if the site address or purpose changes. Remove sales-related statements once sold. Do not publish a second version with inconsistent prices or assets. Localize any new dialogs and ARIA labels in both languages.

## Publishing checklist (owner)
1. Keep a backup of the existing placeholder and DNS configuration. Do not change nameservers or MX/email records for this upload.
2. Upload the contents (not the outer working folder) to the hosting web root for maxona.ai. The host must serve /de/index.html as /de/ and support HTTPS. If you publish on maxona.io as well, decide on its own appropriate behavior; a redirect to the main site is one option only if consistent with marketplace terms and existing services. No redirect configuration is bundled.
3. Verify both HTTPS pages, /robots.txt, /sitemap.xml and PNGs return HTTP 200; verify canonical/alternate URLs, no accidental noindex or blocked crawler. Set correct MIME types. Where appropriate, enable server-level HTTPS redirect, compression and caching. Do not apply HSTS or other policies blindly.
4. Verify the actual mailbox info@maxona.ai can receive and reply to a test message. The CTA uses mailto, not a server form. On devices without a configured mail app, users can copy the address from the footer. No mail has been sent by this project.
5. Test all anchor links, language navigation, Make an Offer/ask links, mobile menu, four dialogs, Escape, keyboard focus, landscape and narrow screens, reduced motion, and no WebGL. Test current Chromium, Firefox and Safari plus real mobile devices.
6. Verify the assets and ownership/transfer rights, domain availability, marketplace listing compatibility, registrar procedures, payment-service eligibility and exact transaction terms. The site does not guarantee a sale, trademark rights, a specific transfer time or any payout through a transaction service. No fixed price is advertised. Keep the site and listings current after an asset is reserved or sold.
7. Verify both URLs in Google Search Console, submit sitemap and request indexing. Google does not guarantee indexing or rich snippets.
8. Before handoff, replace seller contact details and confirm third-party licenses, attribution and any remaining services. Do not deliver credentials, private keys or registrar authorization codes in the ZIP.

## Test status
Validation completed: JavaScript syntax, both HTML pages' IDs and internal references, relative assets, 151 matching localization keys, static localized content, canonical/alternate tags, JSON-LD parsing, sitemap XML, PNG dimensions and byte-identical SVG. An HTTP smoke test returned 200 for all 12 site resource URLs. UI dialog and menu logic passed a mocked DOM test; that does not replace a real browser test. Full interactive browser checks, real hosting, mail delivery, performance metrics, DNS, payment eligibility and legal rights must be verified separately.
