/**
 * असली Word (.docx) बनाना, बिना किसी library और बिना internet। © Kshiteesh Singh
 * .docx = एक zip जिसमें XML files होती हैं। यहाँ zip बिना compression (store) के बनता है, CV के लिए 10-20 KB।
 * DocxCV.build(blocks, {font, accent, title, author}) → Uint8Array
 * blocks: name | contact | head | para | row (बाएँ शीर्षक, दाएँ तारीख़) | sub | li
 */
(function (root) {
  const enc = new TextEncoder();
  // XML 1.0 में मना control characters हटाना ज़रूरी है, नहीं तो Word file खोलने से मना करता है
  const x = (s) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '$1').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const hex = (c) => (/^#?[0-9a-f]{6}$/i.test(c || '') ? c.replace('#', '').toUpperCase() : '1F3A5F');
  const indic = /[\u0900-\u0D7F]/;
  /** हिन्दी वाला हिस्सा अलग run में: Word उसे देवनागरी font से दिखाता है */
  function runs(text, props = '') {
    return String(text == null ? '' : text).split(/([\u0900-\u0D7F\u200C\u200D]+(?:[\s,.;:()-]+[\u0900-\u0D7F\u200C\u200D]+)*)/).filter(Boolean).map((t) =>
      `<w:r><w:rPr>${props}${indic.test(t) ? '<w:cs/><w:lang w:bidi="hi-IN"/>' : ''}</w:rPr>${t.split('\n').map((l) => `<w:t xml:space="preserve">${x(l)}</w:t>`).join('<w:br/>')}</w:r>`).join('');
  }
  const B = '<w:b/><w:bCs/>';
  const P = { name: (b) => p('Title', runs(b.text)), contact: (b) => p('Contact', runs(b.text)), head: (b) => p('Heading1', runs(b.text)), sub: (b) => p('Sub', runs(b.text)), li: (b) => p('ListBullet', runs(b.text), '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>'),
    para: (b) => p('Normal', (b.bold ? runs(b.bold, B) : '') + runs(b.text)), row: (b) => p('Row', runs(b.left, B) + (b.right ? '<w:r><w:tab/></w:r>' + runs(b.right) : '')) };
  const p = (style, inner, extra = '') => `<w:p><w:pPr><w:pStyle w:val="${style}"/>${extra}</w:pPr>${inner}</w:p>`;
  const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', T = 'application/vnd.openxmlformats-officedocument.wordprocessingml.';
  const RIGHT = 9638;                                       // A4 में 2 cm margin के बाद दाएँ किनारा (twips)

  function styles(font, accent) {
    const s = (id, name, ppr, rpr, extra = '') => `<w:style w:type="paragraph" w:styleId="${id}"${id === 'Normal' ? ' w:default="1"' : ''}><w:name w:val="${name}"/>${id === 'Normal' ? '' : '<w:basedOn w:val="Normal"/>'}${extra}<w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
    const z = (n) => `<w:sz w:val="${n}"/><w:szCs w:val="${n}"/>`;
    return `${H}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${x(font)}" w:hAnsi="${x(font)}" w:eastAsia="${x(font)}" w:cs="Nirmala UI"/>${z(21)}<w:lang w:val="en-IN" w:bidi="hi-IN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="60" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>`
      + s('Normal', 'Normal', '', '') + s('Title', 'Title', '<w:spacing w:after="20"/>', B + z(40)) + s('Contact', 'Contact', '<w:spacing w:after="40"/>', `<w:color w:val="555555"/>${z(19)}`)
      + s('Heading1', 'heading 1', `<w:keepNext/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="${accent}"/></w:pBdr><w:spacing w:before="220" w:after="80"/><w:outlineLvl w:val="0"/>`, `${B}<w:caps/><w:color w:val="${accent}"/>${z(23)}`, '<w:next w:val="Normal"/>')
      + s('Row', 'Entry', `<w:keepNext/><w:tabs><w:tab w:val="right" w:pos="${RIGHT}"/></w:tabs><w:spacing w:before="100" w:after="0"/>`, '') + s('Sub', 'Entry detail', '<w:keepNext/><w:spacing w:after="40"/>', '<w:color w:val="555555"/>') + s('ListBullet', 'List Bullet', '<w:spacing w:after="30"/>', '') + '</w:styles>';
  }

  function build(blocks, o = {}) {
    const font = o.font || 'Calibri', accent = hex(o.accent), now = (o.now || new Date()).toISOString().replace(/\.\d+/, '');
    const body = blocks.map((b) => P[b.t](b)).join('');
    return zip({
      '[Content_Types].xml': `${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${T}document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${T}styles+xml"/><Override PartName="/word/numbering.xml" ContentType="${T}numbering+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
      '_rels/.rels': `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
      'word/_rels/document.xml.rels': `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/></Relationships>`,
      'word/document.xml': `${H}<w:document ${W}><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1000" w:right="1134" w:bottom="1000" w:left="1134" w:header="600" w:footer="600" w:gutter="0"/></w:sectPr></w:body></w:document>`,
      'word/styles.xml': styles(font, accent),
      'word/numbering.xml': `${H}<w:numbering ${W}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="340" w:hanging="227"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`,
      'docProps/core.xml': `${H}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${x(o.title)}</dc:title><dc:creator>${x(o.author)}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created></cp:coreProperties>`,
    });
  }

  let table;
  function crc(b) {
    if (!table) { table = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; } }
    let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = table[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function zip(files) {
    const parts = [], dir = []; let at = 0;
    const put = (a, sig, f) => { const v = new DataView(new ArrayBuffer(a)); v.setUint32(0, sig, true); f(v); return new Uint8Array(v.buffer); };
    for (const [name, text] of Object.entries(files)) {
      const n = enc.encode(name), d = enc.encode(text), c = crc(d);
      const common = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x0800, true); v.setUint16(o + 4, 0, true); v.setUint16(o + 6, 0, true); v.setUint16(o + 8, 0x5C21, true); v.setUint32(o + 10, c, true); v.setUint32(o + 14, d.length, true); v.setUint32(o + 18, d.length, true); v.setUint16(o + 22, n.length, true); };
      const local = put(30, 0x04034B50, (v) => common(v, 4)), start = at;
      dir.push(put(46, 0x02014B50, (v) => { v.setUint16(4, 20, true); common(v, 6); v.setUint32(42, start, true); }), n);
      parts.push(local, n, d); at += local.length + n.length + d.length;
    }
    const size = dir.reduce((s, b) => s + b.length, 0), count = Object.keys(files).length;
    const all = [...parts, ...dir, put(22, 0x06054B50, (v) => { v.setUint16(8, count, true); v.setUint16(10, count, true); v.setUint32(12, size, true); v.setUint32(16, at, true); })];
    const out = new Uint8Array(all.reduce((s, b) => s + b.length, 0)); let o = 0; for (const b of all) { out.set(b, o); o += b.length; } return out;
  }
  const api = { build }; if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DocxCV = api;
})(typeof self !== 'undefined' ? self : globalThis);
