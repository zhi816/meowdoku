export type Species = "cat" | "dog" | "bunny" | "bear" | "hamster" | "panda" | "frog";
export type Face = "mochi" | "classic" | "slender" | "fluffy";
export type Ears = "pointy" | "round" | "fold" | "tufted";
/** A pose id from POSES in poses.tsx (old saves used sit/loaf/lie/stretch, which still exist). */
export type Pose = string;
export type Expr =
  | "normal"
  | "happy"
  | "blank"
  | "side"
  | "smug"
  | "shock"
  | "sleep"
  | "cry"
  | "angry"
  | "blep"
  | "dizzy"
  | "dead"
  | "sus"
  | "squint"
  | "big"
  | "yawn"
  | "tired"
  | "shy";
export type Pattern = "solid" | "tabby" | "tuxedo" | "bicolor" | "calico" | "point" | "cap" | "patch";
export type Eyes = "dot" | "bean" | "line" | "happy" | "sleepy" | "wink";
export type Mouth = "omega" | "smile" | "tiny" | "open" | "fang";
export type Accessory =
  | "none"
  | "bell"
  | "scarf"
  | "bowtie"
  | "bow"
  | "leaf"
  | "flower"
  | "glasses"
  | "beret"
  | "headphones"
  | "crown"
  | "witch";

export interface CatStyle {
  id: string;
  name: string;
  /** cats by default; a few other doodle animals can join the quilt */
  species: Species;
  face: Face;
  ears: Ears;
  /** how the cat sits when shown whole */
  pose: Pose;
  /** 0 = round baby proportions, 100 = slimmer grown-up proportions */
  maturity: number;
  fur: string;
  /** chest / chin colour for tuxedo and bicolour coats */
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
  /** kept for saved cats; not drawn in the doodle style */
  nose: string;
  blush: boolean;
  /** kept for saved cats; not drawn in the doodle style */
  lashes: boolean;
  accessory: Accessory;
  accColor: string;
}
