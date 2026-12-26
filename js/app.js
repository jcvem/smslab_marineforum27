/**
 * Editorial Maritime Deck Controller
 * Manages Markdown loading (slides.md + Live Studio + drag & drop),
 * directional View Transitions, WebGL ocean mood interpolation, and accessible dialogs.
 */

(function (global) {
  const { OceanBackgroundEngine, parseDeckMarkdown, renderSlideToDOM } = global.SMSLabDeck;

  class EditorialDeckApp {
    constructor() {
      this.rawMarkdown = '';
      this.slides = [];
      this.currentIndex = 0;

      this.canvas = document.getElementById('ocean-canvas');
      this.stage = document.getElementById('slide-stage');
      this.rulerCurrent = document.getElementById('ruler-current');
      this.rulerTotal = document.getElementById('ruler-total');
      this.rulerFill = document.getElementById('ruler-fill');

      this.btnPrev = document.getElementById('btn-prev');
      this.btnNext = document.getElementById('btn-next');
      this.btnMotion = document.getElementById('btn-motion');
      this.btnGrid = document.getElementById('btn-grid');
      this.btnEditor = document.getElementById('btn-editor');
      this.btnNotes = document.getElementById('btn-notes');
      this.btnFullscreen = document.getElementById('btn-fullscreen');

      this.editorDialog = document.getElementById('editor-dialog');
      this.markdownInput = document.getElementById('markdown-input');
      this.editorStatus = document.getElementById('editor-status');
      this.filePickerInput = document.getElementById('md-file-input');

      this.gridDialog = document.getElementById('grid-dialog');
      this.overviewGrid = document.getElementById('overview-grid');

      this.notesDialog = document.getElementById('notes-dialog');
      this.notesText = document.getElementById('speaker-notes-text');
      this.dropBanner = document.getElementById('drop-banner');

      this.ocean = new OceanBackgroundEngine(this.canvas);
      this.updateMotionButtonLabel();
      this.setupDialogLightDismissFallback();
      this.bindEvents();
    }

    async init() {
      const md = await this.loadInitialMarkdown();
      this.applyMarkdown(md, { preserveIndex: false });

      const hashIdx = this.readHashSlideIndex();
      if (hashIdx !== null && hashIdx >= 0 && hashIdx < this.slides.length) {
        this.currentIndex = hashIdx;
        this.renderCurrentSlide();
      }
    }

    async loadInitialMarkdown() {
      try {
        const res = await fetch(`./slides.md?t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          const txt = await res.text();
          if (txt.trim().length > 0) return txt;
        }
      } catch {
        // Fallback smoothly when opened directly via file://
      }
      const fallback = document.getElementById('default-slides');
      return fallback ? fallback.textContent.trim() : '# OCEAN | ENERGY\n\nEdit `slides.md` to begin.';
    }

    applyMarkdown(markdownText, { preserveIndex = true } = {}) {
      const parsed = parseDeckMarkdown(markdownText);
      if (parsed.length === 0) return false;

      this.rawMarkdown = markdownText;
      this.slides = parsed;
      this.currentIndex = preserveIndex
        ? Math.min(this.currentIndex, this.slides.length - 1)
        : 0;

      this.renderCurrentSlide();
      return true;
    }

    goToSlide(targetIndex) {
      if (targetIndex < 0 || targetIndex >= this.slides.length || targetIndex === this.currentIndex) {
        return;
      }

      const direction = targetIndex > this.currentIndex ? 'forward' : 'backward';
      this.currentIndex = targetIndex;

      const updateDOM = () => {
        this.renderCurrentSlide();
      };

      if (!document.startViewTransition) {
        updateDOM();
        return;
      }

      try {
        document.startViewTransition({
          update: updateDOM,
          types: [direction]
        });
      } catch {
        document.startViewTransition(updateDOM);
      }
    }

    renderCurrentSlide() {
      const slide = this.slides[this.currentIndex];
      if (!slide) return;

      renderSlideToDOM(slide, this.stage);
      this.ocean.setScene(slide.meta.scene || 'obsidian');

      const total = this.slides.length;
      const pct = total > 1 ? ((this.currentIndex + 1) / total) * 100 : 100;
      this.rulerCurrent.textContent = String(this.currentIndex + 1).padStart(2, '0');
      this.rulerTotal.textContent = String(total).padStart(2, '0');
      this.rulerFill.style.width = `${pct}%`;

      this.btnPrev.disabled = this.currentIndex === 0;
      this.btnNext.disabled = this.currentIndex === total - 1;

      this.notesText.textContent =
        slide.notes ||
        'No speaker notes defined for this slide. Add a "Notes:" block at the bottom of the slide in slides.md.';

      history.replaceState(null, '', `#slide-${this.currentIndex + 1}`);
    }

    readHashSlideIndex() {
      const m = window.location.hash.match(/^#slide-(\d+)$/);
      return m ? Number(m[1]) - 1 : null;
    }

    updateMotionButtonLabel() {
      this.btnMotion.textContent = this.ocean.isPaused ? 'Play Motion' : 'Pause Motion';
    }

    openEditorDialog() {
      this.markdownInput.value = this.rawMarkdown;
      this.editorStatus.textContent = `${this.slides.length} slides loaded · Edit Markdown and click "Apply Live"`;
      this.editorDialog.showModal();
    }

    openGridDialog() {
      this.overviewGrid.replaceChildren();
      this.slides.forEach((slide, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `overview-tile${idx === this.currentIndex ? ' is-current' : ''}`;

        const metaRow = document.createElement('div');
        metaRow.className = 'overview-tile-meta';
        const numSpan = document.createElement('span');
        numSpan.textContent = String(idx + 1).padStart(2, '0');
        const layoutSpan = document.createElement('span');
        layoutSpan.textContent = slide.meta.layout.toUpperCase();
        metaRow.append(numSpan, layoutSpan);

        const titleDiv = document.createElement('div');
        titleDiv.className = 'overview-tile-title';
        titleDiv.textContent = slide.title.replace(/\|/g, ' ').replace(/\*/g, '');

        const subDiv = document.createElement('div');
        subDiv.className = 'overview-tile-sub';
        subDiv.textContent = slide.subtitle || slide.meta.tag || '';

        btn.append(metaRow, titleDiv, subDiv);
        btn.addEventListener('click', () => {
          this.gridDialog.close();
          this.goToSlide(idx);
        });
        this.overviewGrid.appendChild(btn);
      });
      this.gridDialog.showModal();
    }

    openNotesDialog() {
      const slide = this.slides[this.currentIndex];
      this.notesText.textContent =
        (slide && slide.notes) ||
        'No speaker notes defined for this slide. Add a "Notes:" section at the end of the slide in slides.md.';
      this.notesDialog.showModal();
    }

    downloadMarkdownFile() {
      const content = this.editorDialog.open ? this.markdownInput.value : this.rawMarkdown;
      const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'slides.md';
      a.click();
      URL.revokeObjectURL(url);
      this.editorStatus.textContent = 'Exported slides.md — save to project folder to persist.';
    }

    async reloadFromDisk() {
      try {
        const res = await fetch(`./slides.md?t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          const txt = await res.text();
          if (txt.trim()) {
            this.applyMarkdown(txt, { preserveIndex: true });
            if (this.editorDialog.open) {
              this.markdownInput.value = txt;
              this.editorStatus.textContent = 'Reloaded slides.md from local server.';
            }
          }
        }
      } catch {
        if (this.editorDialog.open) {
          this.editorStatus.textContent = 'Use "Import .md" when running from file:// without a server.';
        }
      }
    }

    toggleFullscreen() {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.();
      } else {
        document.exitFullscreen?.();
      }
    }

    isAnyModalOpen() {
      return this.editorDialog.open || this.gridDialog.open || this.notesDialog.open;
    }

    setupDialogLightDismissFallback() {
      for (const dlg of [this.editorDialog, this.gridDialog, this.notesDialog]) {
        dlg.addEventListener('close', () => {
          dlg.returnValue = '';
        });
      }

      if (!('closedBy' in HTMLDialogElement.prototype)) {
        const outside = (e, dialog) => {
          const r = dialog.getBoundingClientRect();
          return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        };
        for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
          let pressedOutside = false;
          dialog.addEventListener('pointerdown', (e) => {
            pressedOutside = outside(e, dialog);
          });
          dialog.addEventListener('pointerup', (e) => {
            if (pressedOutside && outside(e, dialog)) dialog.close();
          });
        }
      }
    }

    bindEvents() {
      this.btnPrev.addEventListener('click', () => this.goToSlide(this.currentIndex - 1));
      this.btnNext.addEventListener('click', () => this.goToSlide(this.currentIndex + 1));

      this.btnMotion.addEventListener('click', () => {
        this.ocean.togglePause();
        this.updateMotionButtonLabel();
      });

      this.btnGrid.addEventListener('click', () => this.openGridDialog());
      this.btnEditor.addEventListener('click', () => this.openEditorDialog());
      this.btnNotes.addEventListener('click', () => this.openNotesDialog());
      this.btnFullscreen.addEventListener('click', () => this.toggleFullscreen());

      document.getElementById('btn-apply-md').addEventListener('click', () => {
        const ok = this.applyMarkdown(this.markdownInput.value, { preserveIndex: true });
        this.editorStatus.textContent = ok
          ? `Updated live (${this.slides.length} slides).`
          : 'Unable to parse — ensure at least one slide exists.';
      });

      document.getElementById('btn-insert-slide').addEventListener('click', () => {
        const template = `\n\n---\n\nlayout: bento-ocean\nscene: obsidian\ntag: 新增章節 · CUSTOM SLIDE\n\n# 新增海洋工程主題頁面\n## 可直接於 Markdown 編輯標題、關鍵數據與工程重點。\n\n### 關鍵指標 A | 第一項工程重點\n輸入重點說明文字，支援 **粗體強調** 與大字體版面呈現。\n\`TRL 7–8 ｜ 實海驗證階段\`\n\n### 關鍵指標 B | 第二項工程重點\n可隨時切換 \`layout:\` 為 \`bento-ocean\`、\`impact-trio\`、\`env-matrix\` 等 15 種資訊圖表版型。\n\`TRL 6–7 ｜ 產學合作推進\`\n`;
        this.markdownInput.value = this.markdownInput.value.trimEnd() + template;
        this.applyMarkdown(this.markdownInput.value, { preserveIndex: false });
        this.goToSlide(this.slides.length - 1);
        this.editorStatus.textContent = `已新增第 ${this.slides.length} 頁投影片。`;
      });

      document.getElementById('btn-download-md').addEventListener('click', () => {
        this.applyMarkdown(this.markdownInput.value, { preserveIndex: true });
        this.downloadMarkdownFile();
      });

      document.getElementById('btn-import-md').addEventListener('click', () => {
        this.filePickerInput.click();
      });

      this.filePickerInput.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const text = await file.text();
        this.markdownInput.value = text;
        this.applyMarkdown(text, { preserveIndex: false });
        this.editorStatus.textContent = `Imported "${file.name}" (${this.slides.length} slides).`;
        this.filePickerInput.value = '';
      });

      window.addEventListener('keydown', (e) => {
        if (this.isAnyModalOpen()) return;
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

        switch (e.key) {
          case 'ArrowRight':
          case 'ArrowDown':
          case 'PageDown':
          case ' ':
            e.preventDefault();
            this.goToSlide(this.currentIndex + 1);
            break;
          case 'ArrowLeft':
          case 'ArrowUp':
          case 'PageUp':
            e.preventDefault();
            this.goToSlide(this.currentIndex - 1);
            break;
          case 'Home':
            e.preventDefault();
            this.goToSlide(0);
            break;
          case 'End':
            e.preventDefault();
            this.goToSlide(this.slides.length - 1);
            break;
          case 'e':
          case 'E':
            e.preventDefault();
            this.openEditorDialog();
            break;
          case 'g':
          case 'G':
            e.preventDefault();
            this.openGridDialog();
            break;
          case 's':
          case 'S':
            e.preventDefault();
            this.openNotesDialog();
            break;
          case 'p':
          case 'P':
            e.preventDefault();
            this.ocean.togglePause();
            this.updateMotionButtonLabel();
            break;
          case 'f':
          case 'F':
            e.preventDefault();
            this.toggleFullscreen();
            break;
          case 'r':
          case 'R':
            if (!e.metaKey && !e.ctrlKey) {
              e.preventDefault();
              this.reloadFromDisk();
            }
            break;
        }
      });

      let touchX = null;
      let touchY = null;
      window.addEventListener(
        'touchstart',
        (e) => {
          if (this.isAnyModalOpen() || e.touches.length !== 1) return;
          touchX = e.touches[0].clientX;
          touchY = e.touches[0].clientY;
        },
        { passive: true }
      );
      window.addEventListener(
        'touchend',
        (e) => {
          if (touchX === null || this.isAnyModalOpen()) return;
          const dx = e.changedTouches[0].clientX - touchX;
          const dy = e.changedTouches[0].clientY - touchY;
          touchX = null;
          touchY = null;
          if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            this.goToSlide(this.currentIndex + (dx < 0 ? 1 : -1));
          }
        },
        { passive: true }
      );

      window.addEventListener('dragover', (e) => {
        e.preventDefault();
        this.dropBanner.classList.add('is-active');
      });
      window.addEventListener('dragleave', (e) => {
        if (e.relatedTarget === null) this.dropBanner.classList.remove('is-active');
      });
      window.addEventListener('drop', async (e) => {
        e.preventDefault();
        this.dropBanner.classList.remove('is-active');
        const file = e.dataTransfer?.files?.[0];
        if (file && (file.name.endsWith('.md') || file.type.includes('markdown') || file.type.includes('text'))) {
          const text = await file.text();
          this.applyMarkdown(text, { preserveIndex: false });
        }
      });
    }
  }

  const app = new EditorialDeckApp();
  app.init();
})(window);
