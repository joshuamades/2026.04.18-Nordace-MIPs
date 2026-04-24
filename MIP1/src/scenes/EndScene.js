import Phaser from "phaser";
import { adStart, onCtaPressed, onAudioVolumeChange } from "../networkPlugin";

export class EndScene extends Phaser.Scene {
  constructor() {
    super("EndScene");
  }

  init() {
    console.log("%cSCENE::EndScene", "color: #fff; background: rgb(255,106,0);");
    this.activeVideo = null;
    this.viewportLayoutTimeout = null;
  }

  adNetworkSetup() {
    adStart();
    onAudioVolumeChange(this.scene);
  }

  create() {
    this.adNetworkSetup();

    if (this.sound.get("bgm")) this.sound.stopByKey("bgm");
    if (this.sound.get("endcard")) this.sound.play("endcard", { volume: 0.3 });

    const W = this.scale.width;
    const H = this.scale.height;

    // White background fallback
    this.bg = this.add.rectangle(0, 0, W, H, 0xffffff).setOrigin(0, 0).setDepth(0);

    // Create both video objects (hidden by default)
    this.portraitVideo = this.add.video(W * 0.5, H * 0.5, "endcardPortrait")
      .setMute(true)
      .setDepth(1)
      .setVisible(false);

    this.landscapeVideo = this.add.video(W * 0.5, H * 0.5, "endcardLandscape")
      .setMute(true)
      .setDepth(1)
      .setVisible(false);

    // Tap anywhere = CTA
    this.input.on("pointerdown", () => onCtaPressed());

    this._applyLayout();
    this._bindResize();
  }

  _applyLayout() {
    const W = this.scale.width;
    const H = this.scale.height;
    const isLandscape = W > H;

    // Always keep camera matching real viewport
    this.cameras.main.setSize(W, H);
    this.bg.setSize(W, H);

    if (isLandscape) {
      const multiplier = this._getLandscapeMultiplier(W, H);
      this._showVideo(this.landscapeVideo, this.portraitVideo, W, H, multiplier);
    } else {
      const multiplier = this._getPortraitMultiplier(W, H);
      this._showVideo(this.portraitVideo, this.landscapeVideo, W, H, multiplier);
    }
  }

  // Returns a reduced multiplier for the three known small-portrait sizes
  _getPortraitMultiplier(W, H) {
    const TOLERANCE = 50;
    const smallSizes = [
      { w: 414, h: 896 },
      { w: 390, h: 844 },
      { w: 430, h: 930 },
    ];

    const matches = (w, h) =>
      smallSizes.some(
        s => Math.abs(w - s.w) <= TOLERANCE && Math.abs(h - s.h) <= TOLERANCE
      );

    const wIW = window.innerWidth   || 0;
    const wIH = window.innerHeight  || 0;
    const wSW = window.screen?.width  || 0;
    const wSH = window.screen?.height || 0;

    console.log(`[EndScene] portrait dims — Phaser:${W}x${H} inner:${wIW}x${wIH} screen:${wSW}x${wSH}`);

    const isSmall = matches(W, H) || matches(wIW, wIH) || matches(wSW, wSH);
    console.log(`[EndScene] portrait isSmall=${isSmall} → multiplier=${isSmall ? 0.85 : 1.0}`);

    return isSmall ? 0.85 : 1.0;
  }

  // Returns a reduced multiplier for the three known small-landscape sizes
  _getLandscapeMultiplier(W, H) {
    const TOLERANCE = 50;
    const smallSizes = [
      { w: 932, h: 430 },
      { w: 844, h: 390 },
      { w: 896, h: 414 },
    ];

    const matches = (w, h) =>
      smallSizes.some(
        s => Math.abs(w - s.w) <= TOLERANCE && Math.abs(h - s.h) <= TOLERANCE
      );

    // Check Phaser scale, window inner, and screen dimensions
    const wIW = window.innerWidth   || 0;
    const wIH = window.innerHeight  || 0;
    const wSW = window.screen?.width  || 0;
    const wSH = window.screen?.height || 0;

    console.log(`[EndScene] landscape dims — Phaser:${W}x${H} inner:${wIW}x${wIH} screen:${wSW}x${wSH}`);

    const isSmall = matches(W, H) || matches(wIW, wIH) || matches(wSW, wSH);
    console.log(`[EndScene] isSmall=${isSmall} → multiplier=${isSmall ? 0.50 : 0.998}`);

    return isSmall ? 0.85 : 0.998;
  }



  _showVideo(show, hide, W, H, sizeMultiplier = 1.0) {
    // Pause & hide the inactive video
    if (hide && hide !== show) {
      hide.setVisible(false);
      try { if (hide.isPlaying()) hide.stop(); } catch(e) {}
    }

    if (!show) return;

    // Pin to camera (no scroll)
    show.setScrollFactor(0);

    this.activeVideo = show;

    const sizeAndReveal = (vwParam, vhParam) => {
      if (this.activeVideo !== show) return;
      const W2 = this.scale.width;
      const H2 = this.scale.height;
      // Prefer params passed from the `created` event (native dims), fall back
      // to the GameObject width/height which are correct post-setSizeToFrame.
      const vw = vwParam || show.width;
      const vh = vhParam || show.height;
      if (!vw || !vh) return;
      const scale = Math.max(W2 / vw, H2 / vh) * sizeMultiplier;
      show.setPosition(W2 * 0.5, H2 * 0.5)
          .setDisplaySize(Math.ceil(vw * scale), Math.ceil(vh * scale))
          .setVisible(true);
    };

    // Phaser Video defaults width/height to 256 until the first frame is decoded.
    // Listen on "created" — it fires AFTER Phaser's internal setSizeToFrame runs,
    // so show.width/height are guaranteed to be native dimensions. "textureready"
    // fires earlier in the same tick (before setSizeToFrame), so width is stale.
    if (show.videoTexture && show.width > 256) {
      sizeAndReveal();
    } else {
      // Keep hidden AND zero-sized so no pre-texture frame can leak through.
      show.setPosition(W * 0.5, H * 0.5)
          .setDisplaySize(0, 0)
          .setVisible(false);

      show.once("created", (_v, width, height) => sizeAndReveal(width, height));
    }

    if (!show.isPlaying()) {
      show.play(true); // loop = true — triggers frame capture -> created
    }
  }



  // ── RESIZE ───────────────────────────────────────────────────────────────

  _bindResize() {
    this.onViewportChange = () => {
      if (this.viewportLayoutTimeout) window.clearTimeout(this.viewportLayoutTimeout);
      this.viewportLayoutTimeout = window.setTimeout(() => {
        this._applyLayout();
        this.viewportLayoutTimeout = null;
      }, 120);
    };

    window.addEventListener("resize", this.onViewportChange);
    window.addEventListener("orientationchange", this.onViewportChange);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", this.onViewportChange);
    }

    this.scale.on("resize", (gs) => {
      this.cameras.main.setSize(gs.width, gs.height);
      this._applyLayout();
    }, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener("resize", this.onViewportChange);
      window.removeEventListener("orientationchange", this.onViewportChange);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener("resize", this.onViewportChange);
      }
      if (this.viewportLayoutTimeout) window.clearTimeout(this.viewportLayoutTimeout);

      // Cleanup videos
      [this.portraitVideo, this.landscapeVideo].forEach(v => {
        if (v) { try { v.stop(); } catch(e) {} }
      });
    });
  }
}
