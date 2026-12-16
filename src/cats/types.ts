export type Face = "mochi" | "classic" | "slender" | "fluffy";
export type Ears = "pointy" | "round" | "fold" | "tufted";
export type Pattern =
  | "solid"
  | "tabby"
  | "tuxedo"
  | "calico"
  | "point"
  | "cap"
  | "patch"
  | "hearts"
  | "stars";
export type Eyes = "sparkle" | "gem" | "almond" | "happy" | "sleepy" | "wink";
export type Mouth = "omega" | "smile" | "tiny" | "open" | "fang";
export type Accessory =
  | "none"
  | "bow"
  | "flower"
  | "leaf"
  | "bell"
  | "glasses"
  | "bowtie"
  | "scarf"
  | "beret"
  | "headphones"
  | "pearls"
  | "monocle"
  | "crown"
  | "tiara"
  | "witch";

export interface CatStyle {
  id: string;
  name: string;
  face: Face;
  ears: Ears;
  /** 0 = baby-round and wide-eyed, 100 = grown-up and elegant */
  maturity: number;
  fur: string;
  muzzle: string;
  pattern: Pattern;
  patternColor: string;
  /** second patch colour (calico) */
  patternColor2: string;
  eyes: Eyes;
  eyeColor: string;
  /** second eye colour; equal to eyeColor unless odd-eyed */
  eyeColor2: string;
  mouth: Mouth;
  nose: string;
  blush: boolean;
  lashes: boolean;
  accessory: Accessory;
  accColor: string;
}
