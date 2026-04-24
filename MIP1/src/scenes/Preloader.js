import Phaser from "phaser";

import { Base64Manager } from "../utils/Base64Manager.js";
import { LoadBase64Audio } from "../utils/LoadBase64Audio.js";
import { LoadBase64Video } from "../utils/LoadBase64Video.js";
import { adReady } from "../networkPlugin";

import { bgmMP3 } from '../../media/audio_bgm.mp3.js';
import { endcardMP3 } from '../../media/audio_endcard.mp3.js';
import { WitchCombo1MP3 } from '../../media/audio_switch-combo-1.mp3.js';
import { WitchCombo2MP3 } from '../../media/audio_switch-combo-2.mp3.js';
import { WitchCombo3MP3 } from '../../media/audio_switch-combo-3.mp3.js';
import { WitchMP3 } from '../../media/audio_switch.mp3.js';
import { confetti1PNG } from '../../media/images_confetti1.png.js';
import { confetti2PNG } from '../../media/images_confetti2.png.js';
import { confetti3PNG } from '../../media/images_confetti3.png.js';
import { LandscapeContainerPNG } from '../../media/images_LandscapeContainer.png.js';
import { LogoPNG } from '../../media/new_images_Logo.png.js';
import { product1PNG } from '../../media/new_images_product1.png.js';
import { product2PNG } from '../../media/new_images_product2.png.js';
import { product3PNG } from '../../media/new_images_product3.png.js';
import { product1MiIngPNG } from '../../media/new_images_product1_missing.png.js';
import { product2MiIngPNG } from '../../media/new_images_product2_missing.png.js';
import { product3MiIngPNG } from '../../media/new_images_product3_missing.png.js';
import { Collect3BagtoadvancePNG } from '../../media/new_images_Collect 3 Bags\u2028to advance.png.js';
import { PromoPNG } from '../../media/new_images_Promo.png.js';
import { SummerSalePNG } from '../../media/new_images_Summer Sale.png.js';
import { HurryStockarerunningoutfaTPNG } from '../../media/new_images_Hurry! Stocks are running out fast!.png.js';
import { Shape1PNG } from '../../media/new_images_Shape-1.png.js';
import { ctaPNGPNG } from '../../media/new_images_ctaPNG.png.js';
import { handCursorWEBP } from '../../media/new_images_hand_cursur.webp.js';
import { portraitMP4 } from '../../media/images_endcard_portrait.mp4.js';
import { landscapeMP4 } from '../../media/images_endcard_landscape.mp4.js';




export class Preloader extends Phaser.Scene {
  constructor() {
    super("Preload");
  }

  init() {
    console.log("%cSCENE::Preloader", "color: #fff; background: #f00;");
  }

  preload() {
    //  Invoke the Base64Manager - pass in the current scene reference and a callback to invoke when it's done
    Base64Manager(this, () => this.base64LoaderComplete());

    //  Images load normally as base64 encoded strings
    this.load.image("cta", ctaPNGPNG);
    this.load.image("landscapeContainer", LandscapeContainerPNG);
    this.load.image("logo", LogoPNG);
    this.load.image("m1", product1PNG);
    this.load.image("m2", product2PNG);
    this.load.image("m3", product3PNG);
    this.load.image("missing1", product1MiIngPNG);
    this.load.image("missing2", product2MiIngPNG);
    this.load.image("missing3", product3MiIngPNG);
    this.load.image("topText", Collect3BagtoadvancePNG);
    this.load.image("promo", PromoPNG);
    this.load.image("summerSale", SummerSalePNG);
    this.load.image("hurryText", HurryStockarerunningoutfaTPNG);
    this.load.image("shape1", Shape1PNG);

    this.load.image("handCursor", handCursorWEBP);

    this.load.image("confetti1", confetti1PNG);
    this.load.image("confetti2", confetti2PNG);
    this.load.image("confetti3", confetti3PNG);

    // Endcard orientation videos (base64)
    LoadBase64Video(this, "endcardPortrait", portraitMP4, 'video/mp4');
    LoadBase64Video(this, "endcardLandscape", landscapeMP4, 'video/mp4');



    // Sfx
    LoadBase64Audio(this, [
      { key: "switch", data: WitchMP3 },
      { key: "bgm", data: bgmMP3 },
      { key: "endcard", data: endcardMP3 },
      { key: "switchCombo1", data: WitchCombo1MP3 },
      { key: "switchCombo2", data: WitchCombo2MP3 },
      { key: "switchCombo3", data: WitchCombo3MP3 },
    ]);
  }

  create() {
    //  This may run before the Loader has completed, so don't use in-flight assets here
  }

  base64LoaderComplete() {
    adReady();

    this.scene.start("Game");
  }
}