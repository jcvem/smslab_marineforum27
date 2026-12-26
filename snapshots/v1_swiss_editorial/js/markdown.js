/**
 * NTU SMSL Keynote — Swiss Architectural Markdown-to-Infographic Compiler
 * Compiles clean Markdown directives in slides.md into 15 bespoke engineering
 * data visualizations and SVG cross-sections with zero innerHTML usage.
 */

(function (global) {
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const KNOWN_META_KEYS = new Set([
    'layout',
    'scene',
    'bg',
    'mood',
    'tag',
    'kicker',
    'image',
    'speaker',
    'affiliation',
    'email',
    'web',
    'qr',
    'qrlabel'
  ]);

  // Precomputed ISO/IEC 18004 Version 3-L (29x29) QR matrix for https://smslab.esoe.ntu.edu.tw
  const SMSL_QR_MATRIX = [
    '11111110010011001001001111111',
    '10000010001110111111001000001',
    '10111010111011101000001011101',
    '10111010011101110001101011101',
    '10111010001000100111001011101',
    '10000010010001000011001000001',
    '11111110101010101010101111111',
    '00000000111011101100100000000',
    '11101111101100110101111000100',
    '10100000101100110100111001001',
    '00000110110001000000101010111',
    '10000000000100010110100010010',
    '10001011000010001101111001011',
    '00100100010111011100011001001',
    '00101111110110111000001101011',
    '00100000001011101101111101010',
    '01011110001100110100101101011',
    '00001000011100110110111001101',
    '10000110001001000000010110011',
    '01010001101100010110111011010',
    '10001111011010001111111110000',
    '00000000111111011001100010111',
    '11111110100110111101101011011',
    '10000010101011101100100011011',
    '10111010111100111100111110010',
    '10111010010100110110100110100',
    '10111010100001000000100111001',
    '10000010101100001100100010010',
    '11111110101010000101111011011'
  ];

  const ICON_PATHS = {
    radar: ['M12 20a8 8 0 1 0-8-8', 'M12 16a4 4 0 1 0-4-4', 'M12 12l5.6-5.6', 'M12 12h.01'],
    vessel: ['M3 17l2 3h14l2-3-9-3-9 3z', 'M7 14V8h10v6', 'M12 5v3'],
    compass: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M15.5 8.5L13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5z'],
    wave: ['M2 9.5c2.2-2.5 4.5-2.5 6.7 0s4.5 2.5 6.7 0 4.4-2.5 6.6 0', 'M2 15c2.2-2.5 4.5-2.5 6.7 0s4.5 2.5 6.7 0 4.4-2.5 6.6 0']
  };

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    return el;
  }

  function htmlEl(tag, className = '', text = '') {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  function createQrSvg() {
    const svg = svgEl('svg', { viewBox: '0 0 29 29', 'aria-label': 'SMSL Website QR Code' });
    for (let r = 0; r < 29; r++) {
      for (let c = 0; c < 29; c++) {
        if (SMSL_QR_MATRIX[r][c] === '1') {
          svg.appendChild(svgEl('rect', { x: c, y: r, width: 1.03, height: 1.03, fill: '#0e1116' }));
        }
      }
    }
    return svg;
  }

  function createLineIcon(name = 'radar') {
    const svg = svgEl('svg', {
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '1.5',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    });
    for (const d of ICON_PATHS[name] || ICON_PATHS.radar) {
      svg.appendChild(svgEl('path', { d }));
    }
    return svg;
  }

  /* ==========================================================================
     Markdown Deck Parser
     ========================================================================== */

  function parseDeckMarkdown(markdownText) {
    const normalized = (markdownText || '').replace(/\r\n/g, '\n').trim();
    if (!normalized) return [];

    return normalized
      .split(/\n---\s*\n/)
      .map((c) => c.trim())
      .filter(Boolean)
      .map((chunk, idx) => parseSingleSlide(chunk, idx));
  }

  function parseSingleSlide(rawSlide, index) {
    let bodyPart = rawSlide;
    let notes = '';
    const notesMatch = rawSlide.match(/\nNotes:\s*\n([\s\S]*)$/i);
    if (notesMatch) {
      notes = notesMatch[1].trim();
      bodyPart = rawSlide.slice(0, notesMatch.index).trim();
    }

    const lines = bodyPart.split('\n');
    const meta = {
      layout: 'bento-ocean',
      scene: 'obsidian',
      tag: `SLIDE ${String(index + 1).padStart(2, '0')}`,
      image: '',
      speaker: '',
      affiliation: '',
      email: '',
      web: '',
      qr: '',
      qrlabel: 'SMSL 官網'
    };

    let i = 0;
    while (i < lines.length) {
      const t = lines[i].trim();
      if (!t) {
        i++;
        continue;
      }
      const m = t.match(/^([a-zA-Z0-9_-]+):\s*(.+)$/);
      if (m && KNOWN_META_KEYS.has(m[1].toLowerCase())) {
        const k = m[1].toLowerCase();
        const v = m[2].trim();
        if (k === 'bg' || k === 'mood') meta.scene = v;
        else if (k === 'kicker') meta.tag = v;
        else meta[k] = v;
        i++;
      } else {
        break;
      }
    }

    const rest = lines.slice(i);
    let title = '';
    let subtitle = '';
    const bodyLines = [];

    for (const line of rest) {
      const t = line.trim();
      if (!title && /^#\s+/.test(t)) {
        title = t.replace(/^#\s+/, '').trim();
        continue;
      }
      if (title && !subtitle && bodyLines.filter((x) => x.trim()).length === 0 && /^##\s+/.test(t)) {
        subtitle = t.replace(/^##\s+/, '').trim();
        continue;
      }
      bodyLines.push(line);
    }

    return {
      index,
      meta,
      title: title || `Slide ${index + 1}`,
      subtitle,
      bodyMarkdown: bodyLines.join('\n').trim(),
      notes
    };
  }

  function buildStandardHeader(slide) {
    const head = htmlEl('header', 'slide-head');
    if (slide.meta.tag) {
      head.appendChild(htmlEl('div', 'slide-eyebrow', slide.meta.tag));
    }
    const h1 = htmlEl('h1', 'slide-main-title');
    appendInlineMarkdown(h1, slide.title);
    head.appendChild(h1);

    if (slide.subtitle) {
      const sub = htmlEl('p', 'slide-main-sub');
      appendInlineMarkdown(sub, slide.subtitle);
      head.appendChild(sub);
    }
    return head;
  }

  function renderSlideToDOM(slide, container) {
    container.replaceChildren();
    const layout = (slide.meta.layout || 'bento-ocean').toLowerCase().trim();
    document.body.dataset.layout = layout;

    switch (layout) {
      case 'cover-tw':
      case 'cover':
        renderCoverTw(slide, container);
        break;
      case 'gw-growth':
        renderGwGrowth(slide, container);
        break;
      case 'bento-ocean':
        renderBentoOcean(slide, container);
        break;
      case 'risk-asymmetry':
        renderRiskAsymmetry(slide, container);
        break;
      case 'impact-trio':
        renderImpactTrio(slide, container);
        break;
      case 'lifecycle-dnv':
        renderLifecycleDnv(slide, container);
        break;
      case 'lazy-wave':
        renderLazyWaveSlide(slide, container);
        break;
      case 'blindspot-7030':
        renderBlindspot7030(slide, container);
        break;
      case 'env-matrix':
        renderEnvMatrix(slide, container);
        break;
      case 'weather-window':
        renderWeatherWindow(slide, container);
        break;
      case 'seabed-threats':
        renderSeabedThreats(slide, container);
        break;
      case 'readiness-chain':
        renderReadinessChain(slide, container);
        break;
      case 'capability-gaps':
        renderCapabilityGaps(slide, container);
        break;
      case 'blue-ocean-trio':
        renderBlueOceanTrio(slide, container);
        break;
      case 'take-home':
        renderTakeHome(slide, container);
        break;
      default:
        renderBentoOcean(slide, container);
        break;
    }
  }

  /* ==========================================================================
     Slide 1: Cover with Lazy-Wave Subsea Curve + Bathymetry + NTU SMSL + QR
     ========================================================================== */
  function renderCoverTw(slide, container) {
    const shell = htmlEl('article', 'cover-tw-shell');

    const topband = htmlEl('header', 'cover-tw-topband');
    topband.appendChild(htmlEl('span', '', slide.meta.tag || '2027 第二屆臺灣海事工程影響力論壇'));
    topband.appendChild(htmlEl('span', '', 'NTU ESOE · SHIP & MARINE STRUCTURE LAB'));

    const art = htmlEl('div', 'cover-tw-art');
    if (slide.meta.image) {
      const img = document.createElement('img');
      img.src = slide.meta.image;
      img.alt = '';
      art.appendChild(img);
    }
    art.appendChild(buildCoverLazyWaveArtwork());

    const body = htmlEl('div', 'cover-tw-body');
    const h1 = htmlEl('h1', 'cover-tw-h1');
    const [t1, t2] = slide.title.split('|').map((s) => s.trim());
    h1.appendChild(document.createTextNode(t1));
    if (t2) {
      h1.appendChild(htmlEl('span', '', t2));
    }
    body.appendChild(h1);

    if (slide.subtitle) {
      body.appendChild(htmlEl('p', 'cover-tw-eng', slide.subtitle));
    }

    const bullets = extractBullets(slide.bodyMarkdown);
    if (bullets.length > 0) {
      const row = htmlEl('div', 'cover-tw-pillars');
      bullets.forEach((b, idx) => {
        row.appendChild(htmlEl('div', 'cover-tw-pillar', `0${idx + 1} · ${b}`));
      });
      body.appendChild(row);
    }

    const footer = htmlEl('footer', 'cover-tw-footer');
    const spk = htmlEl('div', 'speaker-block');
    const crest = htmlEl('div', 'smsl-crest');
    crest.append(htmlEl('span', '', 'NTU'), htmlEl('span', '', 'SMSL'));
    const spkInfo = htmlEl('div', '');
    spkInfo.append(
      htmlEl('div', 'speaker-name', slide.meta.speaker || '楊順涵（Hedy Shun-Han Yang）'),
      htmlEl('div', 'speaker-affil', slide.meta.affiliation || '國立臺灣大學 工程科學及海洋工程學系 船舶與海洋結構實驗室')
    );
    spk.append(crest, spkInfo);

    const qrWrap = htmlEl('div', 'qr-lockup');
    const qrCap = htmlEl('div', 'qr-caption');
    qrCap.append(
      htmlEl('div', '', slide.meta.qrlabel || 'SMSL 實驗室官網'),
      htmlEl('div', '', 'smslab.esoe.ntu.edu.tw')
    );
    const qrBox = htmlEl('div', 'qr-box');
    qrBox.appendChild(createQrSvg());
    qrWrap.append(qrCap, qrBox);

    footer.append(spk, qrWrap);
    shell.append(topband, art, body, footer);
    container.appendChild(shell);
  }

  function buildCoverLazyWaveArtwork() {
    const svg = svgEl('svg', { viewBox: '0 0 700 540', class: 'cover-lazywave-svg' });
    // Bathymetric contour lines
    const contours = [
      'M 80,490 C 230,450 400,510 690,460',
      'M 120,440 C 280,400 440,465 690,415',
      'M 170,390 C 330,355 480,420 690,370'
    ];
    contours.forEach((d, i) => {
      svg.appendChild(
        svgEl('path', {
          d,
          fill: 'none',
          stroke: 'rgba(124, 137, 242, 0.22)',
          'stroke-width': String(1.2 - i * 0.2),
          'stroke-dasharray': i === 1 ? '6 6' : 'none'
        })
      );
    });

    // Glowing Lazy-Wave dynamic subsea cable curve
    const cableD = 'M 250,55 C 258,185 280,315 355,315 C 425,315 435,225 495,225 C 555,225 570,435 675,445';
    svg.appendChild(
      svgEl('path', {
        d: cableD,
        fill: 'none',
        stroke: 'rgba(124, 137, 242, 0.28)',
        'stroke-width': '10',
        'stroke-linecap': 'round'
      })
    );
    svg.appendChild(
      svgEl('path', {
        d: cableD,
        fill: 'none',
        stroke: '#9aa7ff',
        'stroke-width': '3',
        'stroke-linecap': 'round'
      })
    );

    // Buoyancy arch modules along lazy-wave hog bend
    [
      [446, 252],
      [472, 232],
      [500, 226],
      [526, 242]
    ].forEach(([cx, cy]) => {
      svg.appendChild(svgEl('circle', { cx, cy, r: 6.5, fill: '#e2a04a', stroke: '#0e1116', 'stroke-width': '1.5' }));
    });

    // Minimalist floating platform datum at top
    svg.appendChild(svgEl('line', { x1: 150, y1: 55, x2: 680, y2: 55, stroke: 'rgba(234,232,225,0.22)', 'stroke-dasharray': '4 6' }));
    svg.appendChild(svgEl('rect', { x: 222, y: 38, width: 56, height: 22, fill: '#eae8e1' }));
    return svg;
  }

  /* ==========================================================================
     Slide 2: GW-GROWTH (13.1% vs >30% + 5x Callout + 3-Step Bar Chart)
     ========================================================================== */
  function renderGwGrowth(slide, container) {
    const wrap = htmlEl('article', 'editorial-slide');
    wrap.appendChild(buildStandardHeader(slide));

    const kpis = [];
    let badge = null;
    const bars = [];

    for (const b of extractBullets(slide.bodyMarkdown)) {
      const tag = parseBracketDirective(b);
      if (!tag) continue;
      if (tag.type === 'kpi') {
        const [num, title, sub] = tag.parts;
        kpis.push({ num, title, sub });
      } else if (tag.type === 'badge') {
        const [num, text] = tag.parts;
        badge = { num, text };
      } else if (tag.type === 'bar') {
        const [low, high, axisTitle, valLabel, note] = tag.parts;
        bars.push({ low: parseFloat(low) || 0, high: parseFloat(high) || 0, axisTitle, valLabel, note });
      }
    }

    const grid = htmlEl('div', 'gw-growth-grid');

    // Left stack
    const left = htmlEl('div', 'gw-left-stack');
    const pair = htmlEl('div', 'gw-kpi-pair');
    for (const k of kpis) {
      const cell = htmlEl('div', 'gw-kpi-cell');
      cell.append(
        htmlEl('div', 'gw-kpi-num', k.num),
        htmlEl('div', 'gw-kpi-title', k.title),
        htmlEl('div', 'gw-kpi-sub', k.sub || '')
      );
      pair.appendChild(cell);
    }
    left.appendChild(pair);

    if (badge) {
      const bBox = htmlEl('div', 'gw-5x-banner');
      bBox.append(htmlEl('div', 'gw-5x-num', badge.num), htmlEl('div', 'gw-5x-text', badge.text));
      left.appendChild(bBox);
    }

    // Right Step Bar Chart
    const chart = htmlEl('div', 'gw-chart-panel');
    const stage = htmlEl('div', 'gw-bars-stage');
    const axisRow = htmlEl('div', 'gw-axis-labels');
    const maxGw = 30;

    for (const bar of bars) {
      const col = htmlEl('div', 'gw-bar-col');
      col.appendChild(htmlEl('div', 'gw-bar-val', bar.valLabel));

      const stack = htmlEl('div', 'gw-bar-stack');
      const rangeDiff = Math.max(0, bar.high - bar.low);
      if (rangeDiff > 0.1) {
        const hatch = htmlEl('div', 'gw-bar-hatch');
        hatch.style.height = `${Math.round((rangeDiff / maxGw) * 230)}px`;
        stack.appendChild(hatch);
      }
      const solid = htmlEl('div', 'gw-bar-solid');
      solid.style.height = `${Math.max(24, Math.round((bar.low / maxGw) * 230))}px`;
      stack.appendChild(solid);
      col.appendChild(stack);
      stage.appendChild(col);

      const ax = htmlEl('div', '');
      ax.append(htmlEl('div', 'gw-axis-title', bar.axisTitle), htmlEl('div', 'gw-axis-note', bar.note || ''));
      axisRow.appendChild(ax);
    }

    chart.append(stage, axisRow);
    grid.append(left, chart);
    wrap.appendChild(grid);
    container.appendChild(wrap);
  }

  /* ==========================================================================
     Slide 3: BENTO-OCEAN (2x2 Bento Grid with Giant GW + TRL Maturity Bar)
     ========================================================================== */
  function renderBentoOcean(slide, container) {
    const wrap = htmlEl('article', 'editorial-slide');
    wrap.appendChild(buildStandardHeader(slide));

    const grid = htmlEl('div', 'bento-4-grid');
    const cards = extractH3Sections(slide.bodyMarkdown);

    for (const c of cards) {
      const cell = htmlEl('section', 'bento-cell');
      const [gw, sysTitle] = c.heading.includes('|')
        ? c.heading.split('|').map((s) => s.trim())
        : ['', c.heading];

      const top = htmlEl('div', 'bento-top-row');
      if (gw) top.appendChild(htmlEl('span', 'bento-gw', gw));
      top.appendChild(htmlEl('h3', 'bento-title', sysTitle));

      const desc = htmlEl('p', 'bento-desc');
      appendInlineMarkdown(desc, c.body);

      cell.append(top, desc);

      if (c.codeFooter) {
        const foot = htmlEl('div', 'bento-trl-footer');
        const trlMatch = c.codeFooter.match(/TRL\s*(\d+)(?:[–-](\d+))?/i);
        const level = trlMatch ? Number(trlMatch[2] || trlMatch[1]) : 6;
        const segs = htmlEl('span', 'trl-segments');
        for (let s = 1; s <= 9; s++) {
          segs.appendChild(htmlEl('span', `trl-seg${s <= level ? ' is-on' : ''}`));
        }
        foot.append(htmlEl('span', '', c.codeFooter), segs);
        cell.appendChild(foot);
      }

      grid.appendChild(cell);
    }

    wrap.appendChild(grid);
    container.appendChild(wrap);
  }

  /* ==========================================================================
     Slide 4: RISK-ASYMMETRY (9% CAPEX vs 75-80% Insurance Claims + 3 KPIs)
     ========================================================================== */
  function renderRiskAsymmetry(slide, container) {
    const wrap = htmlEl('article', 'editorial-slide');
    wrap.appendChild(buildStandardHeader(slide));

    let barLeft = null;
    let barRight = null;
    const pills = [];

    for (const b of extractBullets(slide.bodyMarkdown)) {
      const tag = parseBracketDirective(b);
      if (!tag) continue;
      if (tag.type === 'bar-left') {
        const [pct, colTitle, valText, foot] = tag.parts;
        barLeft = { pct: Number(pct) || 9, colTitle, valText, foot };
      } else if (tag.type === 'bar-right') {
        const [pct, colTitle, valText, foot] = tag.parts;
        barRight = { pct: Number(pct) || 78, colTitle, valText, foot };
      } else if (tag.type === 'pill') {
        const [num, title, desc] = tag.parts;
        pills.push({ num, title, desc });
      }
    }

    const stage = htmlEl('div', 'asymmetry-stage');
    const pairPanel = htmlEl('div', 'stacked-pair-panel');

    if (barLeft) {
      const c1 = htmlEl('div', 'stacked-col-wrap');
      c1.appendChild(htmlEl('div', 'stacked-col-label', barLeft.colTitle));
      const b1 = htmlEl('div', 'stacked-100-bar');
      const other1 = htmlEl('div', 'stack-other', `其他建置成本 ${100 - barLeft.pct}%`);
      other1.style.flex = String(100 - barLeft.pct);
      const cable1 = htmlEl('div', 'stack-cable-cost', barLeft.valText);
      cable1.style.flex = String(barLeft.pct);
      b1.append(other1, cable1);
      c1.append(b1, htmlEl('div', 'stacked-col-foot', barLeft.foot));
      pairPanel.appendChild(c1);
    }

    const bridge = htmlEl('div', 'asymmetry-bridge');
    bridge.append(htmlEl('span', '', '極端不對稱'), htmlEl('span', '', '━━▶'));
    pairPanel.appendChild(bridge);

    if (barRight) {
      const c2 = htmlEl('div', 'stacked-col-wrap');
      c2.appendChild(htmlEl('div', 'stacked-col-label', barRight.colTitle));
      const b2 = htmlEl('div', 'stacked-100-bar');
      const other2 = htmlEl('div', 'stack-other', `其他事故 ${100 - barRight.pct}%`);
      other2.style.flex = String(100 - barRight.pct);
      const claims2 = htmlEl('div', 'stack-cable-claims');
      claims2.style.flex = String(barRight.pct);
      claims2.append(
        htmlEl('span', 'claims-giant-num', barRight.valText),
        htmlEl('span', 'claims-sub-tag', '海纜理賠黑洞')
      );
      b2.append(other2, claims2);
      c2.append(b2, htmlEl('div', 'stacked-col-foot', barRight.foot));
      pairPanel.appendChild(c2);
    }

    const rightStack = htmlEl('div', 'asymmetry-pills-stack');
    for (const p of pills) {
      const card = htmlEl('div', 'asymmetry-pill-card');
      const top = htmlEl('div', 'pill-card-top');
      top.append(htmlEl('span', 'pill-card-num', p.num), htmlEl('span', 'pill-card-title', p.title));
      const desc = htmlEl('p', 'pill-card-desc');
      appendInlineMarkdown(desc, p.desc);
      card.append(top, desc);
      rightStack.appendChild(card);
    }

    stage.append(pairPanel, rightStack);
    wrap.appendChild(stage);
    container.appendChild(wrap);
  }

  /* ==========================================================================
     Slide 5: IMPACT-TRIO (2025 Taiwan Real-World Incidents + 7-Dot Matrix)
     ========================================================================== */
  function renderImpactTrio(slide, container) {
    const wrap = htmlEl('article', 'editorial-slide');
    wrap.appendChild(buildStandardHeader(slide));

    const grid = htmlEl('div', 'trio-grid');
    const sections = extractH3Sections(slide.bodyMarkdown);

    for (const sec of sections) {
      const card = htmlEl('section', 'impact-card impact-card-alert');
      let widgetType = 'alert';
      let headingRest = sec.heading;
      const wMatch = sec.heading.match(/^\[([^\]]+)\]\s*(.+)$/);
      if (wMatch) {
        widgetType = wMatch[1];
        headingRest = wMatch[2];
      }

      const [bigKpi, cardTitle] = headingRest.includes('|')
        ? headingRest.split('|').map((s) => s.trim())
        : [headingRest, ''];

      const topGroup = htmlEl('div', '');
      const header = htmlEl('div', 'impact-giant-header');

      if (widgetType === 'contrast') {
        const badges = htmlEl('div', 'contrast-badges');
        badges.append(
          htmlEl('span', 'tag-emerald', '離岸風電：0 災損 (229萬瓩)'),
          htmlEl('span', 'tag-vermilion', '浮式光電：結構解體')
        );
        header.appendChild(badges);
      } else {
        header.appendChild(htmlEl('div', 'impact-kpi', bigKpi));
        if (widgetType.startsWith('dots:')) {
          const [hit, tot] = widgetType.replace('dots:', '').split('/').map(Number);
          const matrix = htmlEl('div', 'dots-7-matrix');
          for (let d = 0; d < (tot || 7); d++) {
            matrix.appendChild(htmlEl('span', `fault-dot${d < (hit || 6) ? ' is-human' : ''}`));
          }
          header.appendChild(matrix);
        }
      }

      const h3 = htmlEl('h3', 'impact-title', cardTitle);
      h3.style.marginTop = '0.9rem';
      h3.style.marginBottom = '0.65rem';

      const bodyP = htmlEl('p', 'impact-body');
      appendInlineMarkdown(bodyP, sec.body);

      topGroup.append(header, h3, bodyP);
      card.appendChild(topGroup);

      if (sec.codeFooter) {
        card.appendChild(htmlEl('div', 'impact-foot', sec.codeFooter));
      }

      grid.appendChild(card);
    }

    wrap.appendChild(grid);
    container.appendChild(wrap);
  }

  /* ==========================================================================
     Slide 6: LIFECYCLE-DNV (5-Stage Stepper + 04 -> 01 Feedback Loop SVG)
     ========================================================================== */
  function renderLifecycleDnv(slide, container) {
    const wrap = htmlEl('article', 'editorial-slide');
    wrap.appendChild(buildStandardHeader(slide));

    const grid = htmlEl('div', 'dnv-stepper-grid');
    const items = extractBullets(slide.bodyMarkdown);

    items.forEach((item, idx) => {
      const [left, right] = item.split('|').map((s) => (s || '').trim());
      const cleanLeft = left.replace(/\*\*/g, '');
      const [numPart, titlePart] = cleanLeft.includes('·')
        ? cleanLeft.split('·').map((s) => s.trim())
        : [`0${idx + 1}`, cleanLeft];

      const card = htmlEl('section', `dnv-step-card${idx === 0 || idx === 3 ? ' is-loop-node' : ''}`);
      const numRow = htmlEl('div', 'dnv-step-num');
      numRow.append(htmlEl('span', '', numPart), htmlEl('span', '', idx < items.length - 1 ? '→' : '●'));

      const h3 = htmlEl('h3', 'dnv-step-title', titlePart);
      const p = htmlEl('p', 'dnv-step-desc');
      appendInlineMarkdown(p, right);

      card.append(numRow, h3, p);
      grid.appendChild(card);
    });

    wrap.appendChild(grid);

    // Dashed Feedback Loop SVG from Stage 04 (x=70%) back to Stage 01 (x=10%)
    const quote = extractBlockquote(slide.bodyMarkdown);
    const loopBox = htmlEl('div', 'dnv-feedback-loop');
    const svg = svgEl('svg', { viewBox: '0 0 1200 72', class: 'dnv-loop-svg' });

    svg.appendChild(
      svgEl('path', {
        d: 'M 840,6 L 840,48 L 120,48 L 120,12',
        fill: 'none',
        stroke: '#7c89f2',
        'stroke-width': '2.5',
        'stroke-dasharray': '8 6'
      })
    );
    // Arrowhead pointing up into 01 Design
    svg.appendChild(svgEl('polygon', { points: '120,4 112,18 128,18', fill: '#7c89f2' }));
    // Label pill centered on loop line
    svg.appendChild(svgEl('rect', { x: 260, y: 26, width: 440, height: 36, fill: '#131924', stroke: '#7c89f2', 'stroke-width': '1.5' }));
    const txt = svgEl('text', {
      x: 480,
      y: 49,
      fill: '#f7f6f2',
      'font-size': '16',
      'font-weight': '700',
      'text-anchor': 'middle'
    });
    txt.textContent = '04 O&M ──▶ 01 Design 監測與失效數據回饋迴圈';
    svg.appendChild(txt);
    loopBox.appendChild(svg);

    if (quote) {
      const fn = htmlEl('div', 'solution-banner');
      appendInlineMarkdown(fn, quote);
      wrap.append(loopBox, fn);
    } else {
      wrap.appendChild(loopBox);
    }

    container.appendChild(wrap);
  }

  /* ==========================================================================
     Slide 7: LAZY-WAVE (Engineering Cross-Section SVG + 4 Pulsing Hotspots)
     ========================================================================== */
  function renderLazyWaveSlide(slide, container) {
    const wrap = htmlEl('article', 'editorial-slide');
    wrap.appendChild(buildStandardHeader(slide));

    const layout = htmlEl('div', 'lazywave-layout');

    // Left SVG Diagram
    const diagBox = htmlEl('div', 'lazywave-diagram-box');
    diagBox.appendChild(buildLazyWaveHotspotSvg());

    // Right 4 Hotspots + ~50m Excursion Warning
    const rightCol = htmlEl('div', 'lazywave-right-col');
    const list = htmlEl('div', 'hotspot-list');

    extractBullets(slide.bodyMarkdown).forEach((item, idx) => {
      const [left, right] = item.split('|').map((s) => (s || '').trim());
      const cleanLeft = left.replace(/\*\*/g, '').replace(/^0\d\s*·\s*/, '');

      const row = htmlEl('div', 'hotspot-item');
      row.appendChild(htmlEl('div', 'hotspot-badge', `0${idx + 1}`));
      const textWrap = htmlEl('div', '');
      textWrap.appendChild(htmlEl('div', 'hotspot-item-title', cleanLeft));
      const p = htmlEl('p', 'hotspot-item-desc');
      appendInlineMarkdown(p, right);
      textWrap.appendChild(p);
      row.appendChild(textWrap);
      list.appendChild(row);
    });

    rightCol.appendChild(list);

    const quote = extractBlockquote(slide.bodyMarkdown);
    if (quote) {
      const alertBox = htmlEl('div', 'excursion-alert-box');
      appendInlineMarkdown(alertBox, quote);
      rightCol.appendChild(alertBox);
    }

    layout.append(diagBox, rightCol);
    wrap.appendChild(layout);
    container.appendChild(wrap);
  }

  function buildLazyWaveHotspotSvg() {
    const svg = svgEl('svg', { viewBox: '0 0 600 420', 'aria-label': 'Lazy-Wave Dynamic Subsea Cable Profile' });

    // Sea surface wave
    svg.appendChild(
      svgEl('path', {
        d: 'M 20,72 Q 80,58 140,72 T 260,72 T 380,72 T 500,72 T 580,72',
        fill: 'none',
        stroke: '#5da9e9',
        'stroke-width': '2'
      })
    );
    // Seabed
    svg.appendChild(svgEl('rect', { x: 20, y: 365, width: 560, height: 35, fill: 'rgba(234,232,225,0.08)' }));
    svg.appendChild(svgEl('line', { x1: 20, y1: 365, x2: 580, y2: 365, stroke: '#9aa3b0', 'stroke-width': '2' }));

    // Mooring lines + ~50m drift vector
    svg.appendChild(svgEl('line', { x1: 105, y1: 92, x2: 35, y2: 365, stroke: 'rgba(234,232,225,0.3)', 'stroke-dasharray': '5 5', 'stroke-width': '1.5' }));
    svg.appendChild(svgEl('line', { x1: 185, y1: 62, x2: 270, y2: 62, stroke: '#e05342', 'stroke-width': '2', 'stroke-dasharray': '4 4' }));
    svg.appendChild(svgEl('polygon', { points: '275,62 263,56 263,68', fill: '#e05342' }));
    const driftTxt = svgEl('text', { x: 190, y: 48, fill: '#ff9c90', 'font-size': '14', 'font-weight': '700' });
    driftTxt.textContent = '斷纜瞬時漂移 ~50 m';
    svg.appendChild(driftTxt);

    // Floating Platform hull + tower
    svg.appendChild(svgEl('rect', { x: 95, y: 50, width: 82, height: 42, fill: '#eae8e1' }));
    svg.appendChild(svgEl('line', { x1: 136, y1: 15, x2: 136, y2: 50, stroke: '#eae8e1', 'stroke-width': '5' }));
    const platTxt = svgEl('text', { x: 136, y: 76, fill: '#0e1116', 'font-size': '13', 'font-weight': '800', 'text-anchor': 'middle' });
    platTxt.textContent = '浮式平台';
    svg.appendChild(platTxt);

    // Lazy-Wave Dynamic Cable Curve
    const cablePath = 'M 148,92 C 155,215 180,305 235,305 C 292,305 300,210 352,210 C 405,210 422,365 468,365 L 548,365';
    svg.appendChild(svgEl('path', { d: cablePath, fill: 'none', stroke: '#7c89f2', 'stroke-width': '5', 'stroke-linecap': 'round' }));

    // Buoyancy modules on arch
    [
      [310, 240],
      [332, 217],
      [355, 211],
      [378, 224]
    ].forEach(([bx, by]) => {
      svg.appendChild(svgEl('rect', { x: bx - 7, y: by - 7, width: 14, height: 14, rx: 3, fill: '#e2a04a' }));
    });

    // Subsea Termination Joint box
    svg.appendChild(svgEl('rect', { x: 525, y: 353, width: 34, height: 20, fill: '#9aa3b0' }));

    // 4 Pulsing Vermilion Hotspots
    const hotspots = [
      { x: 150, y: 105, num: '01', label: '頂部懸掛 Hang-off', lx: 168, ly: 112 },
      { x: 352, y: 210, num: '02', label: '浮力模組接合處', lx: 310, ly: 184 },
      { x: 458, y: 365, num: '03', label: '觸底點 TDP', lx: 410, ly: 394 },
      { x: 542, y: 363, num: '04', label: '終端接頭', lx: 508, ly: 336 }
    ];

    for (const hs of hotspots) {
      svg.appendChild(svgEl('circle', { cx: hs.x, cy: hs.y, r: 16, fill: 'rgba(224, 83, 66, 0.45)', class: 'hotspot-pulse' }));
      svg.appendChild(svgEl('circle', { cx: hs.x, cy: hs.y, r: 12, fill: '#e05342', stroke: '#ffffff', 'stroke-width': '2' }));
      const numT = svgEl('text', { x: hs.x, y: hs.y + 4, fill: '#ffffff', 'font-size': '11', 'font-weight': '800', 'text-anchor': 'middle' });
      numT.textContent = hs.num;
      const lblT = svgEl('text', { x: hs.lx, y: hs.ly, fill: '#f7f6f2', 'font-size': '14', 'font-weight': '700' });
      lblT.textContent = hs.label;
      svg.append(numT, lblT);
    }

    return svg;
  }

  /* ==========================================================================
     Slide 8: BLINDSPOT-7030 (30% Internal vs 70% External Split Bar)
     ========================================================================== */
  function renderBlindspot7030(slide, container) {
    const wrap = htmlEl('article', 'editorial-slide');
    wrap.appendChild(buildStandardHeader(slide));

    for (const b of extractBullets(slide.bodyMarkdown)) {
      const tag = parseBracketDirective(b);
      if (tag && tag.type === 'split') {
        const [p1, l1, p2, l2] = tag.parts;
        const bar = htmlEl('div', 'split-7030-bar');
        bar.style.gridTemplateColumns = `${Number(p1) || 30}fr ${Number(p2) || 70}fr`;

        const s1 = htmlEl('div', 'split-seg-30');
        s1.append(htmlEl('span', 'split-big-pct', `${p1}%`), htmlEl('span', 'split-seg-label', l1));

        const s2 = htmlEl('div', 'split-seg-70');
        s2.append(htmlEl('span', 'split-big-pct', `${p2}%`), htmlEl('span', 'split-seg-label', l2));

        bar.append(s1, s2);
        wrap.appendChild(bar);
      }
    }

    const cardsWrap = htmlEl('div', 'blindspot-cards');
    const sections = extractH3BulletSections(slide.bodyMarkdown);
    sections.forEach((sec, idx) => {
      const card = htmlEl('section', `blindspot-card${idx === 1 ? ' is-gap' : ''}`);
      card.appendChild(htmlEl('h3', '', sec.heading));
      const ul = htmlEl('ul', 'blindspot-list');
      for (const item of sec.bullets) {
        const li = document.createElement('li');
        appendInlineMarkdown(li, item);
        ul.appendChild(li);
      }
      card.appendChild(ul);
      cardsWrap.appendChild(card);
    });
    wrap.appendChild(cardsWrap);

    const quote = extractBlockquote(slide.bodyMarkdown);
    if (quote) {
      const sol = htmlEl('div', 'solution-banner');
      appendInlineMarkdown(sol, quote);
      wrap.appendChild(sol);
    }

    container.appendChild(wrap);
  }

  /* ==========================================================================
     Slide 9: ENV-MATRIX (Taiwan Strait vs North Sea Extreme Risk Highlights)
     ========================================================================== */
  function renderEnvMatrix(slide, container) {
    const wrap = htmlEl('article', 'editorial-slide');
    wrap.appendChild(buildStandardHeader(slide));

    const tbl = extractMarkdownTable(slide.bodyMarkdown);
    if (tbl) {
      const table = htmlEl('table', 'env-swiss-table');
      const thead = document.createElement('thead');
      const trH = document.createElement('tr');
      for (const h of tbl.headers) {
        trH.appendChild(htmlEl('th', '', h));
      }
      thead.appendChild(trH);

      const tbody = document.createElement('tbody');
      for (const row of tbl.rows) {
        const tr = document.createElement('tr');
        row.forEach((cell) => {
          const td = document.createElement('td');
          if (cell.startsWith('[alert]')) {
            const pill = htmlEl('span', 'env-alert-pill', `▲ ${cell.replace('[alert]', '').trim()}`);
            td.appendChild(pill);
          } else if (cell === '量級相近') {
            td.appendChild(htmlEl('span', 'env-neutral-pill', cell));
          } else {
            appendInlineMarkdown(td, cell);
          }
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      }
      table.append(thead, tbody);
      wrap.appendChild(table);
    }

    const quote = extractBlockquote(slide.bodyMarkdown);
    if (quote) {
      const sol = htmlEl('div', 'solution-banner');
      appendInlineMarkdown(sol, quote);
      wrap.appendChild(sol);
    }

    container.appendChild(wrap);
  }

  /* ==========================================================================
     Slide 10: WEATHER-WINDOW (12-Month Gantt + Hs Wave Overlap Range Chart)
     ========================================================================== */
  function renderWeatherWindow(slide, container) {
    const wrap = htmlEl('article', 'editorial-slide');
    wrap.appendChild(buildStandardHeader(slide));

    const ranges = [];
    let monthLabels = ['主要可作業季節（4–10 月）', '東北季風受限期（11–3 月）'];

    for (const b of extractBullets(slide.bodyMarkdown)) {
      const tag = parseBracketDirective(b);
      if (!tag) continue;
      if (tag.type === 'months') {
        monthLabels = [tag.parts[1] || monthLabels[0], tag.parts[2] || monthLabels[1]];
      } else if (tag.type === 'range') {
        const [minV, maxV, label, valText, mode] = tag.parts;
        ranges.push({ min: parseFloat(minV), max: parseFloat(maxV), label, valText, mode });
      }
    }

    // 12-Month Gantt Strip
    const gantt = htmlEl('div', 'months-gantt-wrap');
    const legend = htmlEl('div', 'months-legend-row');
    legend.append(
      htmlEl('span', '', `■ ${monthLabels[0]}`),
      htmlEl('span', '', `▨ ${monthLabels[1]}`)
    );
    const mGrid = htmlEl('div', 'months-12-grid');
    const mNames = ['JAN 1月', 'FEB 2月', 'MAR 3月', 'APR 4月', 'MAY 5月', 'JUN 6月', 'JUL 7月', 'AUG 8月', 'SEP 9月', 'OCT 10月', 'NOV 11月', 'DEC 12月'];
    mNames.forEach((m, idx) => {
      const monthNum = idx + 1;
      const workable = monthNum >= 4 && monthNum <= 10;
      mGrid.appendChild(htmlEl('div', `month-cell${workable ? ' is-workable' : ''}`, m));
    });
    gantt.append(legend, mGrid);
    wrap.appendChild(gantt);

    // Wave Height Range Overlap Chart (0.0 - 3.0 m)
    const chartBox = htmlEl('div', 'range-chart-box');
    const maxScale = 3.0;

    for (const r of ranges) {
      const row = htmlEl('div', 'range-row');
      row.appendChild(htmlEl('div', 'range-row-title', r.label));

      const track = htmlEl('div', 'range-track');
      track.appendChild(htmlEl('div', 'range-danger-zone'));

      const fill = htmlEl(
        'div',
        `range-bar-fill${r.mode === 'limit' ? ' is-limit' : r.mode === 'danger' ? ' is-danger' : ''}`
      );
      const leftPct = Math.max(0, (r.min / maxScale) * 100);
      const widthPct = Math.min(100 - leftPct, ((r.max - r.min) / maxScale) * 100);
      fill.style.left = `${leftPct}%`;
      fill.style.width = `${widthPct}%`;
      track.appendChild(fill);

      row.append(track, htmlEl('div', 'range-row-val', r.valText));
      chartBox.appendChild(row);
    }

    const scaleRow = htmlEl('div', 'range-scale-ticks');
    scaleRow.appendChild(htmlEl('div', '', '有效波高 Hs (m)'));
    const ticks = htmlEl('div', 'ticks-bar');
    ['0.0 m', '0.5 m', '1.0 m', '1.5 m', '2.0 m', '2.5 m (上限)', '3.0 m'].forEach((t) => {
      ticks.appendChild(htmlEl('span', '', t));
    });
    scaleRow.append(ticks, htmlEl('div', '', '▲ >2.5m 超出 Jack-up 作業極限'));
    chartBox.appendChild(scaleRow);
    wrap.appendChild(chartBox);

    const quote = extractBlockquote(slide.bodyMarkdown);
    if (quote) {
      const osha = htmlEl('div', 'excursion-alert-box');
      appendInlineMarkdown(osha, quote);
      wrap.appendChild(osha);
    }

    container.appendChild(wrap);
  }

  /* ==========================================================================
     Slide 11: SEABED-THREATS (3 Diagram Cards with Custom Seabed Profile SVGs)
     ========================================================================== */
  function renderSeabedThreats(slide, container) {
    const wrap = htmlEl('article', 'editorial-slide');
    wrap.appendChild(buildStandardHeader(slide));

    const grid = htmlEl('div', 'trio-grid');
    const sections = extractH3Sections(slide.bodyMarkdown);

    sections.forEach((sec, idx) => {
      let diagKind = ['liquefaction', 'scour', 'freespan'][idx % 3];
      let headingRest = sec.heading;
      const m = sec.heading.match(/^\[([^\]]+)\]\s*(.+)$/);
      if (m) {
        diagKind = m[1].toLowerCase();
        headingRest = m[2];
      }
      const [kpi, title] = headingRest.includes('|')
        ? headingRest.split('|').map((s) => s.trim())
        : [headingRest, ''];

      const card = htmlEl('section', 'seabed-card');
      card.appendChild(htmlEl('div', 'seabed-kpi', kpi));

      const svgFrame = htmlEl('div', 'seabed-svg-frame');
      svgFrame.appendChild(buildSeabedThreatSvg(diagKind));
      card.appendChild(svgFrame);

      card.appendChild(htmlEl('h3', 'impact-title', title));
      const p = htmlEl('p', 'impact-body');
      appendInlineMarkdown(p, sec.body);
      card.appendChild(p);

      grid.appendChild(card);
    });

    wrap.appendChild(grid);
    container.appendChild(wrap);
  }

  function buildSeabedThreatSvg(kind) {
    const svg = svgEl('svg', { viewBox: '0 0 360 140' });

    if (kind === 'liquefaction') {
      // Seabed + >10m liquefiable sand layer + seismic shear waves
      svg.appendChild(svgEl('rect', { x: 0, y: 42, width: 360, height: 82, fill: 'rgba(226, 160, 74, 0.16)' }));
      svg.appendChild(svgEl('line', { x1: 0, y1: 42, x2: 360, y2: 42, stroke: '#e2a04a', 'stroke-width': '2' }));
      svg.appendChild(svgEl('path', { d: 'M 20,105 Q 45,92 70,105 T 120,105 T 170,105', fill: 'none', stroke: '#e05342', 'stroke-width': '2.2' }));
      svg.appendChild(svgEl('circle', { cx: 230, cy: 74, r: 9, fill: '#7c89f2', stroke: '#ffffff', 'stroke-width': '2' }));
      svg.appendChild(svgEl('line', { x1: 230, y1: 50, x2: 230, y2: 98, stroke: '#e05342', 'stroke-width': '2', 'stroke-dasharray': '3 3' }));
      const t = svgEl('text', { x: 252, y: 78, fill: '#f7f6f2', 'font-size': '14', 'font-weight': '700' });
      t.textContent = '>10 m 液化層失穩';
      svg.appendChild(t);
    } else if (kind === 'scour') {
      // Pile foundation + deep 1.3m scour pit around base
      svg.appendChild(svgEl('path', { d: 'M 0,55 L 105,55 Q 180,122 255,55 L 360,55 L 360,140 L 0,140 Z', fill: 'rgba(154,163,176,0.18)' }));
      svg.appendChild(svgEl('path', { d: 'M 0,55 L 105,55 Q 180,122 255,55 L 360,55', fill: 'none', stroke: '#e05342', 'stroke-width': '2.5' }));
      svg.appendChild(svgEl('rect', { x: 164, y: 12, width: 32, height: 118, fill: '#eae8e1' }));
      svg.appendChild(svgEl('line', { x1: 110, y1: 55, x2: 250, y2: 55, stroke: 'rgba(234,232,225,0.35)', 'stroke-dasharray': '4 4' }));
      const t = svgEl('text', { x: 212, y: 94, fill: '#ff9c90', 'font-size': '14', 'font-weight': '700' });
      t.textContent = '淘刷深 1.3 m';
      svg.appendChild(t);
    } else {
      // Migrating sand waves + unsupported cable Free Span
      svg.appendChild(svgEl('path', { d: 'M 0,58 Q 55,32 105,68 Q 180,122 255,68 Q 305,32 360,58 L 360,140 L 0,140 Z', fill: 'rgba(124,137,242,0.16)' }));
      svg.appendChild(svgEl('path', { d: 'M 0,58 Q 55,32 105,68 Q 180,122 255,68 Q 305,32 360,58', fill: 'none', stroke: '#9aa3b0', 'stroke-width': '2' }));
      // Cable suspended across trough
      svg.appendChild(svgEl('line', { x1: 15, y1: 68, x2: 345, y2: 68, stroke: '#e05342', 'stroke-width': '4' }));
      const t = svgEl('text', { x: 180, y: 95, fill: '#ff9c90', 'font-size': '14', 'font-weight': '800', 'text-anchor': 'middle' });
      t.textContent = 'Free Span 懸空裸露段';
      svg.appendChild(t);
    }

    return svg;
  }

  /* ==========================================================================
     Slide 12: READINESS-CHAIN (4 Giant KPIs + 4-Stage Value Chain)
     ========================================================================== */
  function renderReadinessChain(slide, container) {
    const wrap = htmlEl('article', 'editorial-slide');
    wrap.appendChild(buildStandardHeader(slide));

    const banner = htmlEl('div', 'kpi-4-banner');
    for (const b of extractBullets(slide.bodyMarkdown)) {
      const tag = parseBracketDirective(b);
      if (tag && tag.type === 'kpi') {
        const [num, title, sub] = tag.parts;
        const cell = htmlEl('div', 'kpi-banner-cell');
        cell.append(
          htmlEl('div', 'kpi-banner-num', num),
          htmlEl('div', 'kpi-banner-title', title),
          htmlEl('div', 'kpi-banner-sub', sub || '')
        );
        banner.appendChild(cell);
      }
    }
    wrap.appendChild(banner);

    const chain = htmlEl('div', 'chain-4-grid');
    for (const sec of extractH3Sections(slide.bodyMarkdown)) {
      const node = htmlEl('section', 'chain-node');
      node.appendChild(htmlEl('h3', '', sec.heading));
      const p = htmlEl('p', '');
      appendInlineMarkdown(p, sec.body);
      node.appendChild(p);
      chain.appendChild(node);
    }
    wrap.appendChild(chain);
    container.appendChild(wrap);
  }

  /* ==========================================================================
     Slide 13: CAPABILITY-GAPS (Traffic-Light Matrix + 2028 & Supply Chain Alerts)
     ========================================================================== */
  function renderCapabilityGaps(slide, container) {
    const wrap = htmlEl('article', 'editorial-slide');
    wrap.appendChild(buildStandardHeader(slide));

    const grid = htmlEl('div', 'gaps-split-grid');
    const matrix = htmlEl('div', 'traffic-matrix');

    for (const b of extractBullets(slide.bodyMarkdown)) {
      const tag = parseBracketDirective(b);
      if (!tag) continue;
      if (tag.type === 'green' || tag.type === 'yellow' || tag.type === 'red') {
        const [head, items] = tag.parts;
        const row = htmlEl('div', `traffic-row is-${tag.type}`);
        const h = htmlEl('div', 'traffic-head');
        h.append(htmlEl('span', 'traffic-dot'), htmlEl('span', '', head));
        const body = htmlEl('div', 'traffic-items');
        appendInlineMarkdown(body, items);
        row.append(h, body);
        matrix.appendChild(row);
      }
    }

    const alertCol = htmlEl('div', 'gaps-alert-col');
    for (const sec of extractH3Sections(slide.bodyMarkdown)) {
      const card = htmlEl('section', 'gap-warning-card');
      card.appendChild(htmlEl('h3', '', `▲ ${sec.heading}`));
      const p = htmlEl('p', '');
      appendInlineMarkdown(p, sec.body);
      card.appendChild(p);
      alertCol.appendChild(card);
    }

    grid.append(matrix, alertCol);
    wrap.appendChild(grid);
    container.appendChild(wrap);
  }

  /* ==========================================================================
     Slide 14: BLUE-OCEAN-TRIO (3 Service Pillars + APAC Manifesto Banner)
     ========================================================================== */
  function renderBlueOceanTrio(slide, container) {
    const wrap = htmlEl('article', 'editorial-slide');
    wrap.appendChild(buildStandardHeader(slide));

    const grid = htmlEl('div', 'trio-grid');
    for (const sec of extractH3Sections(slide.bodyMarkdown)) {
      let icon = 'radar';
      let rest = sec.heading;
      const m = sec.heading.match(/^\[([^\]]+)\]\s*(.+)$/);
      if (m) {
        icon = m[1].toLowerCase();
        rest = m[2];
      }
      const [enTag, zhTitle] = rest.includes('|') ? rest.split('|').map((s) => s.trim()) : ['', rest];

      const card = htmlEl('section', 'blue-ocean-card');
      const topRow = htmlEl('div', 'bo-icon-row');
      const iconBox = htmlEl('div', 'bo-icon-box');
      iconBox.appendChild(createLineIcon(icon));
      topRow.append(iconBox, htmlEl('span', 'bo-en-tag', enTag));

      const h3 = htmlEl('h3', 'impact-title', zhTitle);
      const p = htmlEl('p', 'impact-body');
      appendInlineMarkdown(p, sec.body);

      card.append(topRow, h3, p);
      grid.appendChild(card);
    }
    wrap.appendChild(grid);

    const quote = extractBlockquote(slide.bodyMarkdown);
    if (quote) {
      const bar = htmlEl('div', 'manifesto-bar');
      bar.textContent = quote.replace(/\*\*/g, '');
      wrap.appendChild(bar);
    }

    container.appendChild(wrap);
  }

  /* ==========================================================================
     Slide 15: TAKE-HOME (4 Memory-Anchor KPIs + 4 Conclusions + Contact & QR)
     ========================================================================== */
  function renderTakeHome(slide, container) {
    const wrap = htmlEl('article', 'editorial-slide');
    wrap.appendChild(buildStandardHeader(slide));

    const banner = htmlEl('div', 'kpi-4-banner');
    const points = [];

    for (const b of extractBullets(slide.bodyMarkdown)) {
      const tag = parseBracketDirective(b);
      if (tag && tag.type === 'anchor-kpi') {
        const [num, label] = tag.parts;
        const cell = htmlEl('div', 'kpi-banner-cell');
        cell.append(htmlEl('div', 'kpi-banner-num', num), htmlEl('div', 'kpi-banner-sub', label));
        banner.appendChild(cell);
      } else {
        points.push(b);
      }
    }
    wrap.appendChild(banner);

    const pGrid = htmlEl('div', 'takehome-points-grid');
    for (const pt of points) {
      const [left, right] = pt.split('|').map((s) => (s || '').trim());
      const box = htmlEl('section', 'takehome-point');
      box.appendChild(htmlEl('div', 'takehome-point-title', left.replace(/\*\*/g, '')));
      const p = htmlEl('p', 'takehome-point-desc');
      appendInlineMarkdown(p, right);
      box.appendChild(p);
      pGrid.appendChild(box);
    }
    wrap.appendChild(pGrid);

    // Speaker Contact & Scannable QR Footer
    const contact = htmlEl('footer', 'takehome-contact-bar');
    const leftInfo = htmlEl('div', 'contact-details');
    leftInfo.append(
      htmlEl('div', 'speaker-name', slide.meta.speaker || '楊順涵 Hedy Shun-Han Yang'),
      htmlEl('div', 'speaker-affil', slide.meta.affiliation || '國立臺灣大學 工程科學及海洋工程學系 船舶與海洋結構實驗室'),
      htmlEl('div', 'contact-links', `${slide.meta.email || 'hedyshyang@ntu.edu.tw'}  ｜  ${slide.meta.web || 'smslab.esoe.ntu.edu.tw'}`)
    );

    const qrWrap = htmlEl('div', 'qr-lockup');
    const qrBox = htmlEl('div', 'qr-box');
    qrBox.appendChild(createQrSvg());
    qrWrap.appendChild(qrBox);

    contact.append(leftInfo, qrWrap);
    wrap.appendChild(contact);
    container.appendChild(wrap);
  }

  /* ==========================================================================
     Markdown Extraction & Safe Inline Renderer
     ========================================================================== */

  function extractBullets(md) {
    return (md || '')
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => /^[-*]\s+/.test(l))
      .map((l) => l.replace(/^[-*]\s+/, '').trim());
  }

  function parseBracketDirective(bulletText) {
    const m = bulletText.match(/^\[([a-zA-Z0-9_-]+):\s*(.+)\]$/);
    if (!m) return null;
    return {
      type: m[1].toLowerCase(),
      parts: m[2].split('|').map((s) => s.trim())
    };
  }

  function extractH3Sections(md) {
    const lines = (md || '').split('\n');
    const sections = [];
    let cur = null;

    for (const raw of lines) {
      const t = raw.trim();
      if (!t) continue;
      if (t.startsWith('### ')) {
        if (cur) sections.push(cur);
        cur = { heading: t.slice(4).trim(), bodyParts: [], codeFooter: '' };
      } else if (cur) {
        if (/^`[^`]+`$/.test(t)) {
          cur.codeFooter = t.slice(1, -1);
        } else if (!t.startsWith('>') && !/^[-*]\s+\[[a-zA-Z0-9_-]+:/.test(t)) {
          cur.bodyParts.push(t);
        }
      }
    }
    if (cur) sections.push(cur);
    return sections.map((s) => ({
      heading: s.heading,
      body: s.bodyParts.join(' '),
      codeFooter: s.codeFooter
    }));
  }

  function extractH3BulletSections(md) {
    const lines = (md || '').split('\n');
    const sections = [];
    let cur = null;
    for (const raw of lines) {
      const t = raw.trim();
      if (!t) continue;
      if (t.startsWith('### ')) {
        if (cur) sections.push(cur);
        cur = { heading: t.slice(4).trim(), bullets: [] };
      } else if (cur && /^[-*]\s+/.test(t) && !/^[-*]\s+\[[a-zA-Z0-9_-]+:/.test(t)) {
        cur.bullets.push(t.replace(/^[-*]\s+/, '').trim());
      }
    }
    if (cur) sections.push(cur);
    return sections;
  }

  function extractBlockquote(md) {
    return (md || '')
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.startsWith('>'))
      .map((l) => l.replace(/^>\s?/, '').trim())
      .join(' ')
      .trim();
  }

  function extractMarkdownTable(md) {
    const lines = (md || '').split('\n').map((l) => l.trim());
    for (let i = 0; i < lines.length - 1; i++) {
      if (lines[i].startsWith('|') && /^\|\s*[: -]+/.test(lines[i + 1])) {
        const headers = splitCells(lines[i]);
        const rows = [];
        for (let r = i + 2; r < lines.length && lines[r].startsWith('|'); r++) {
          rows.push(splitCells(lines[r]));
        }
        return { headers, rows };
      }
    }
    return null;
  }

  function splitCells(line) {
    return line
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((c) => c.trim());
  }

  function appendInlineMarkdown(parent, text) {
    if (!text) return;
    const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
    let lastIdx = 0;
    let match;

    while ((match = tokenRegex.exec(text)) !== null) {
      if (match.index > lastIdx) {
        parent.appendChild(document.createTextNode(text.slice(lastIdx, match.index)));
      }
      const token = match[0];
      if (token.startsWith('**')) {
        parent.appendChild(htmlEl('strong', '', token.slice(2, -2)));
      } else if (token.startsWith('`')) {
        parent.appendChild(htmlEl('code', '', token.slice(1, -1)));
      } else if (token.startsWith('*')) {
        parent.appendChild(htmlEl('em', '', token.slice(1, -1)));
      }
      lastIdx = tokenRegex.lastIndex;
    }

    if (lastIdx < text.length) {
      parent.appendChild(document.createTextNode(text.slice(lastIdx)));
    }
  }

  global.SMSLabDeck = global.SMSLabDeck || {};
  global.SMSLabDeck.parseDeckMarkdown = parseDeckMarkdown;
  global.SMSLabDeck.renderSlideToDOM = renderSlideToDOM;
  global.SMSLabDeck.appendInlineMarkdown = appendInlineMarkdown;
})(window);
