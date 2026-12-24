/**
 * wmf-to-svg.js —— 把 MathType / 公式编辑器 3.0 的 WMF 预览图解码成 SVG。
 *
 * 为什么需要它：Word 里的公式多是 OLE 对象，docx 只带一份 WMF 预览图。
 * 浏览器不认 WMF，docx-preview 也完全不解析 <w:object>，所以公式一片空白。
 * 这里只实现 MathType 实际用到的那 15 条 GDI 记录，输出 SVG <text>/<line>，
 * 希腊字母与运算符按 Adobe Symbol 编码表映射成 Unicode。
 */
(function (global) {
  'use strict';

  /* ===== Adobe Symbol 编码 → Unicode =====
     小写字母是希腊字母，0xB0+ 是运算符。只列公式里用得到的。 */
  const SYMBOL_MAP = {
    0x20: ' ', 0x21: '!', 0x22: '∀', 0x23: '#', 0x24: '∃', 0x25: '%', 0x26: '&',
    0x27: '∋', 0x28: '(', 0x29: ')', 0x2A: '∗', 0x2B: '+', 0x2C: ',', 0x2D: '−',
    0x2E: '.', 0x2F: '/', 0x30: '0', 0x31: '1', 0x32: '2', 0x33: '3', 0x34: '4',
    0x35: '5', 0x36: '6', 0x37: '7', 0x38: '8', 0x39: '9', 0x3A: ':', 0x3B: ';',
    0x3C: '<', 0x3D: '=', 0x3E: '>', 0x3F: '?', 0x40: '≅',
    0x41: 'Α', 0x42: 'Β', 0x43: 'Χ', 0x44: 'Δ', 0x45: 'Ε', 0x46: 'Φ', 0x47: 'Γ',
    0x48: 'Η', 0x49: 'Ι', 0x4A: 'ϑ', 0x4B: 'Κ', 0x4C: 'Λ', 0x4D: 'Μ', 0x4E: 'Ν',
    0x4F: 'Ο', 0x50: 'Π', 0x51: 'Θ', 0x52: 'Ρ', 0x53: 'Σ', 0x54: 'Τ', 0x55: 'Υ',
    0x56: 'ς', 0x57: 'Ω', 0x58: 'Ξ', 0x59: 'Ψ', 0x5A: 'Ζ', 0x5B: '[', 0x5C: '∴',
    0x5D: ']', 0x5E: '⊥', 0x5F: '_', 0x60: '',
    0x61: 'α', 0x62: 'β', 0x63: 'χ', 0x64: 'δ', 0x65: 'ε', 0x66: 'φ', 0x67: 'γ',
    0x68: 'η', 0x69: 'ι', 0x6A: 'ϕ', 0x6B: 'κ', 0x6C: 'λ', 0x6D: 'μ', 0x6E: 'ν',
    0x6F: 'ο', 0x70: 'π', 0x71: 'θ', 0x72: 'ρ', 0x73: 'σ', 0x74: 'τ', 0x75: 'υ',
    0x76: 'ϖ', 0x77: 'ω', 0x78: 'ξ', 0x79: 'ψ', 0x7A: 'ζ', 0x7B: '{', 0x7C: '|',
    0x7D: '}', 0x7E: '∼', 0x7F: ' ',
    0xA0: '€', 0xA1: 'ϒ', 0xA2: '′', 0xA3: '≤', 0xA4: '⁄', 0xA5: '∞', 0xA6: 'ƒ',
    0xA7: '♣', 0xA8: '♦', 0xA9: '♥', 0xAA: '♠', 0xAB: '↔', 0xAC: '←', 0xAD: '↑',
    0xAE: '→', 0xAF: '↓', 0xB0: '°', 0xB1: '±', 0xB2: '″', 0xB3: '≥', 0xB4: '×',
    0xB5: '∝', 0xB6: '∂', 0xB7: '•', 0xB8: '÷', 0xB9: '≠', 0xBA: '≡', 0xBB: '≈',
    0xBC: '…', 0xBD: '⏐', 0xBE: '↔', 0xBF: '↵', 0xC0: 'ℵ', 0xC1: 'ℑ', 0xC2: 'ℜ',
    0xC3: '℘', 0xC4: '⊗', 0xC5: '⊕', 0xC6: '∅', 0xC7: '∩', 0xC8: '∪', 0xC9: '⊃',
    0xCA: '⊇', 0xCB: '⊄', 0xCC: '⊂', 0xCD: '⊆', 0xCE: '∈', 0xCF: '∉',
    0xD0: '∠', 0xD1: '∇', 0xD2: '®', 0xD3: '©', 0xD4: '™', 0xD5: '∏', 0xD6: '√',
    0xD7: '⋅', 0xD8: '¬', 0xD9: '∧', 0xDA: '∨', 0xDB: '⇔', 0xDC: '⇐', 0xDD: '⇑',
    0xDE: '⇒', 0xDF: '⇓', 0xE0: '◊', 0xE1: '⟨', 0xE2: '®', 0xE3: '©', 0xE4: '™',
    0xE5: '∑', 0xE6: '', 0xE7: '', 0xE8: '', 0xE9: '', 0xEA: '', 0xEB: '',
    0xEC: '', 0xED: '', 0xEE: '', 0xEF: '', 0xF0: '', 0xF1: '', 0xF2: '',
    0xF3: '', 0xF4: '', 0xF5: '', 0xF6: '', 0xF7: '', 0xF8: '⟨', 0xF9: '⟩',
    0xFA: '⌠', 0xFB: '⌡', 0xFC: '', 0xFD: '', 0xFE: '', 0xFF: ' ',
  };

  /* MT Extra：MathType 自带的可变括号/根号字模。未映射的码位回退为原字符，
     并靠旁边的画笔笔画补出分数线/根号，视觉上仍可读。 */
  const MTEXTRA_MAP = {
    0x28: '(', 0x29: ')', 0x2F: '/', 0x5B: '[', 0x5D: ']', 0x6C: '(', 0x72: ')',
    0x64: '(', 0x75: ')', 0x76: '√', 0x73: '√',
  };

  /* MathType 的字体名有时是替代品（Symbol 被换成 Times New Roman），
     此时字节仍是 Symbol 编码，去掉高 7 位后按 Symbol 表查即可。
     中文字体则是 GBK 双字节，要成对解码。 */
  // 字体名在 WMF 里是字节串：中文字体名是 GBK 双字节，latin-1 读出来是 0x80-0xFF 乱码。
  // 只要名字里出现高位字节，或出现 song/hei/simsun 等拉丁写法，就按 GBK 解码文本。
  const CJK_FACE = /[\u0080-\u00ff\u4e00-\u9fff]|songti|simsun|simhei|nsimsun|dengxian|source han|noto sans (sc|tc|jp|kr)|noto serif (sc|tc)|song|hei|kai|fang|ming|gothic|yuanti|lanting|youyuan/i;

  function isSymbolFace(face) { return /symbol/i.test(face); }
  function isMtExtraFace(face) { return /mt extra/i.test(face); }
  function isCjkFace(face) { return CJK_FACE.test(face); }

  function mapChar(face, code) {
    // C0 控制符不进 SVG 文本（可能让后续 XML 序列化非法）
    if (code < 0x20 && code !== 0x09 && code !== 0x0a && code !== 0x0d) return '';
    if (isMtExtraFace(face) && MTEXTRA_MAP[code] !== undefined) return MTEXTRA_MAP[code];
    if (isSymbolFace(face)) {
      return SYMBOL_MAP[code] !== undefined ? SYMBOL_MAP[code] : String.fromCharCode(code);
    }
    // 替代字体里的 Symbol 编码：0xC4 之类，去掉高位查表
    if (code >= 0x80) {
      const stripped = SYMBOL_MAP[code & 0x7f];
      if (stripped !== undefined && stripped !== String.fromCharCode(code & 0x7f)) return stripped;
    }
    return String.fromCharCode(code);
  }

  /** 返回 [{ch, adv, bytes}]，CJK 双字节合并成一个字形 */
  function mapRun(face, raw, adv) {
    const out = [];
    const n = raw.length;
    if (isCjkFace(face)) {
      for (let i = 0; i < n; i++) {
        const b = raw[i];
        if (b >= 0x81 && i + 1 < n) {
          // GBK 双字节
          const pair = [b, raw[i + 1]];
          let ch;
          try { ch = new TextDecoder('gbk').decode(new Uint8Array(pair)); }
          catch (e) { ch = String.fromCharCode(b); }
          if (ch === '\uFFFD') ch = String.fromCharCode(b);
          out.push({
            ch, bytes: 2,
            adv: (adv ? (adv[i] || 0) + (adv[i + 1] || 0) : 0),
          });
          i++;
        } else {
          out.push({ ch: String.fromCharCode(b), bytes: 1, adv: adv ? (adv[i] || 0) : 0 });
        }
      }
      return out;
    }
    for (let i = 0; i < n; i++) {
      out.push({ ch: mapChar(face, raw[i]), bytes: 1, adv: adv ? (adv[i] || 0) : 0 });
    }
    return out;
  }


  /* 公式字形来自用户自选的 docx，属不可信输入；写进 SVG 前必须转义。
     用运行时构造的数字字符引用（&#38; 之类），源码里不出现任何实体字面量，
     这样无论文件经过多少次复制/编辑，都不会被二次解码成裸字符。 */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return '&#' + c.charCodeAt(0) + ';';
    });
  }

  /* ===== 记录解析 ===== */
  const F = {
    EOF: 0x0000, DELETEOBJECT: 0x0100, SETBKMODE: 0x0102, SETTEXTCOLOR: 0x0109,
    SETBKCOLOR: 0x0201, SETTEXTJUSTIFICATION: 0x0209,
    SETWINDOWORG: 0x020B, SETWINDOWEXT: 0x020C, SETVIEWPORTORG: 0x020D, SETVIEWPORTEXT: 0x020E,
    MOVETO: 0x0214, LINETO: 0x0213, SETTEXTALIGN: 0x012E,
    CREATEFONTINDIRECT: 0x02FB, CREATEPENINDIRECT: 0x02FA, SELECTOBJECT: 0x012D,
    RECTANGLE: 0x041B, ELLIPSE: 0x0418, POLYLINE: 0x0325, POLYGON: 0x0324,
    TEXTOUT: 0x0521, EXTTEXTOUT: 0x0A32, ESCAPE: 0x0626, CHAR_EXTRA: 0x01F0,
  };

  /** 解码单个 WMF 字节流 → SVG 字符串 */
  function decode(input) {
    const buf = input instanceof Uint8Array ? input : new Uint8Array(input);
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);

    // 太短连 WMF 头都读不全：直接判为无法解码，不抛异常
    if (buf.length < 6) return null;

    let pos = 0, box = null;
    if (buf.length > 22 && dv.getUint32(0, true) === 0x9AC6CDD7) {
      if (buf.length < 22 + 4) return null;
      box = {
        left: dv.getInt16(6, true), top: dv.getInt16(8, true),
        right: dv.getInt16(10, true), bottom: dv.getInt16(12, true),
        inch: dv.getUint16(14, true) || 1440,
      };
      pos = 22;
    }
    if (pos + 4 > buf.length) return null;
    const hdrWords = dv.getUint16(pos + 2, true);
    pos += hdrWords * 2;
    if (!isFinite(pos) || pos < 0) return null;

    /* DC 状态 */
    const st = {
      winOrg: { x: 0, y: 0 }, winExt: { x: 1, y: 1 },
      font: { height: -12, width: 0, face: 'Times New Roman', weight: 400, italic: 0, charset: 0 },
      textColor: '#000000', pen: { color: '#000000', width: 1 },
      cur: { x: 0, y: 0 }, charExtra: 0,
    };
    const pens = [];
    // WMF 对象句柄表。实测发现 MathType 的 SELECTOBJECT 句柄并非共享创建序号
    // （同一文件里出现 0,1,0,1 却有 4 个字体对象），所以字体一律在创建时生效，
    // 这里只让 SELECTOBJECT 去选画笔 —— 两种模式在实测语料上都正确。
    const objects = [];
    const parts = [];   // SVG 元素
    const texts = [];   // 抽出的文本（用于校验）

    while (pos + 6 <= buf.length) {
      const size = dv.getUint32(pos, true);
      const func = dv.getUint16(pos + 4, true);
      if (size < 3 || pos + size * 2 > buf.length) break;
      const b = buf.subarray(pos + 6, pos + size * 2);
      const p8 = (o) => (o < b.length ? b[o] : 0);
      const p16 = (o) => (o + 2 <= b.length ? dv.getInt16(pos + 6 + o, true) : 0);

      switch (func) {
        case F.SETWINDOWORG:
          st.winOrg = { x: p16(2), y: p16(0) };
          break;
        case F.SETWINDOWEXT:
          st.winExt = { x: Math.abs(p16(2)) || 1, y: Math.abs(p16(0)) || 1 };
          break;
        case F.SETBKMODE:
        case F.SETTEXTJUSTIFICATION:
        case F.CHAR_EXTRA:
          break; // 透明背景为默认；其余暂不影响几何
        case F.SETTEXTCOLOR:
        case F.SETBKCOLOR:
          if (b.length >= 4) {
            const rgb = b[0] | (b[1] << 8) | (b[2] << 16);
            const hex = '#' + rgb.toString(16).padStart(6, '0');
            if (func === F.SETTEXTCOLOR) st.textColor = hex;
          }
          break;
        case F.CREATEFONTINDIRECT: {
          // 字体名是定长 32 字节的字节串，遇 \0 结束。中文名是 GBK 双字节，
          // 不能按 ASCII 过滤，否则高位字节被丢掉、字体判断失效。
          const faceBytes = b.subarray(18, Math.min(50, b.length));
          let faceEnd = 0;
          while (faceEnd < faceBytes.length && faceBytes[faceEnd] !== 0) faceEnd++;
          const face = Array.from(faceBytes.subarray(0, faceEnd))
            .map((c) => String.fromCharCode(c)).join('').trim() || st.font.face;
          // MathType 的用法是「先建字体紧接写字」，所以建立即生效，
          // 不必依赖 SELECTOBJECT 的句柄表（那里只在 0/1 之间交替，是画笔槽）。
          st.font = {
            height: p16(0), width: p16(2), face,
            weight: p16(8), italic: p8(10), charset: p8(13),
          };
          objects.push({ kind: 'font' });
          break;
        }
        case F.CREATEPENINDIRECT: {
          // MathType 发出的是 Win16 的 10 字节 LogPen：
          //   lopnStyle u16@0, lopnWidth.x i16@2, lopnWidth.y i16@4, lopnColor u32@6
          // MS-WMF 的 32 位 LogPen 是 16 字节：PenStyle u32@0, Width POINT(8B)@4, Color u32@12
          // 两种都支持，按长度区分。线宽必须取对，否则分数线会细到看不见。
          let penStyle, penWidth, colorRef;
          if (b.length >= 16) {
            penStyle = dv.getUint32(pos + 6, true);
            penWidth = Math.abs(dv.getInt32(pos + 6 + 4, true));
            colorRef = dv.getUint32(pos + 6 + 12, true);
          } else if (b.length >= 10) {
            penStyle = dv.getUint16(pos + 6, true);
            penWidth = Math.abs(dv.getInt16(pos + 6 + 2, true));
            colorRef = dv.getUint32(pos + 6 + 6, true);
          } else {
            penStyle = 0; penWidth = 0; colorRef = 0;
          }
          // COLORREF 是 0x00BBGGRR
          const pen = {
            style: penStyle,
            width: penWidth || 1,
            color: '#' +
              (colorRef & 0xff).toString(16).padStart(2, '0') +
              ((colorRef >> 8) & 0xff).toString(16).padStart(2, '0') +
              ((colorRef >> 16) & 0xff).toString(16).padStart(2, '0'),
          };
          pens.push(pen);
          objects.push({ kind: 'pen', pen: pen });
          st.pen = pen;
          break;
        }
        case F.SELECTOBJECT: {
          const o = objects[p16(0)];
          if (o && o.kind === 'pen') st.pen = o.pen;
          break;
        }
        case F.MOVETO:
          st.cur = { x: p16(2), y: p16(0) };
          break;
        case F.LINETO: {
          const x = p16(2), y = p16(0);
          parts.push(
            `<line x1="${st.cur.x}" y1="${st.cur.y}" x2="${x}" y2="${y}" ` +
            `stroke="${esc(st.pen.color)}" stroke-width="${Math.max(st.pen.width, 1)}" ` +
            `stroke-linecap="square"/>`
          );
          st.cur = { x, y };
          break;
        }
        case F.RECTANGLE: {
          const l = p16(2), t = p16(0), r = p16(6), bo = p16(4);
          parts.push(
            `<rect x="${Math.min(l, r)}" y="${Math.min(t, bo)}" ` +
            `width="${Math.abs(r - l)}" height="${Math.abs(bo - t)}" ` +
            `fill="none" stroke="${esc(st.pen.color)}" stroke-width="${Math.max(st.pen.width, 1)}"/>`
          );
          break;
        }
        case F.EXTTEXTOUT:
        case F.TEXTOUT: {
          let x, y, str, adv = null;
          if (func === F.EXTTEXTOUT) {
            y = p16(0); x = p16(2);
            const cnt = p16(4), flags = p16(6);
            let o = 8;
            if (flags & 0x0006) o += 8;
            str = b.subarray(o, o + cnt);
            // MathType 在字符串后面放了 cnt 个 int16 的逐字符推进量。
            // 上下标、上下限等独立绘制的片段就靠它对齐，必须逐字排版。
            let wo = o + cnt;
            if (wo % 2) wo += 1;
            if (wo + cnt * 2 <= b.length) {
              adv = [];
              for (let i = 0; i < cnt; i++) adv.push(dv.getInt16(pos + 6 + wo + i * 2, true));
            }
          } else {
            const cnt = p16(0);
            y = p16(2); x = p16(4);
            str = b.subarray(6, 6 + cnt);
          }
          // TA_UPDATECP：坐标为 0 时用当前点；MOVETO 就是基线原点
          if (x === 0 && y === 0) { x = st.cur.x; y = st.cur.y; }
          const face = st.font.face;
          const size = Math.abs(st.font.height) || 12;
          const common =
            `font-family="${esc(familyFor(face))}" ` +
            `font-size="${size}" fill="${esc(st.textColor)}" ` +
            `font-weight="${st.font.weight >= 600 ? 700 : 400}" ` +
            `font-style="${st.font.italic ? 'italic' : 'normal'}" ` +
            `xml:space="preserve"`;

          const hasAdv = adv && adv.length === str.length;
          const glyphs = mapRun(face, str, hasAdv ? adv : null);
          if (hasAdv) {
            // 逐字形放置，沿宽度数组推进（上下标/上下限就靠它对齐）
            let cx = x;
            let whole = '';
            for (const g of glyphs) {
              whole += g.ch;
              parts.push(`<text x="${cx}" y="${y}" ${common}>${esc(g.ch)}</text>`);
              cx += g.adv;
            }
            texts.push(whole);
            st.cur = { x: cx, y };
          } else {
            // 没有宽度数组时退回整串绘制
            const text = glyphs.map((g) => g.ch).join('');
            parts.push(`<text x="${x}" y="${y}" ${common}>${esc(text)}</text>`);
            texts.push(text);
            st.cur = { x, y };
          }
          break;
        }
        default:
          break; // ESCAPE / 其余：不影响可见几何
      }
      pos += size * 2;
      if (func === F.EOF) break;
    }

    if (!parts.length) return null;

    // 画布 = WMF 自己声明的窗口范围。Word 就是按它把图摆进 v:shape 的
    // style="width:…pt;height:…pt"，所以这里不需要估算字宽去撑包围盒。
    let vx, vy, w, h;
    if (box) {
      vx = box.left; vy = box.top;
      w = box.right - box.left; h = box.bottom - box.top;
    } else {
      vx = st.winOrg.x; vy = st.winOrg.y;
      w = st.winExt.x; h = st.winExt.y;
    }
    // 画布尺寸非法（截断/损坏的 placeable 头）时按内容兜底
    if (!(w > 0)) w = 100;
    if (!(h > 0)) h = 100;

    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${round(vx)} ${round(vy)} ${round(w)} ${round(h)}" ` +
      `preserveAspectRatio="xMinYMid meet">` +
      parts.join('') +
      `</svg>`;
    return { svg, texts, width: w, height: h };
  }

  function familyFor(face) {
    if (/symbol/i.test(face)) return "Symbol, 'Times New Roman', serif";
    if (/mt extra/i.test(face)) return "'MT Extra', Symbol, serif";
    if (/courier/i.test(face)) return "'Courier New', monospace";
    return "'Times New Roman', 'Nimbus Roman', Times, serif";
  }
  function round(n) { return Math.round(n * 100) / 100; }

  const api = { decode, SYMBOL_MAP, MTEXTRA_MAP };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.WmfToSvg = api;
})(typeof window !== 'undefined' ? window : globalThis);
