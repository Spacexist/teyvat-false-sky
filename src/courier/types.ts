import type { Group, Object3D } from 'three'

/** Inputs are smoothed by the flight controller before posing the rig. */
export interface Motion {
  time: number     // seconds
  glide: number    // 0 hovering to 1 flying
  boost: number    // 0..1 diving / sprinting
  bank: number     // -1 banking left, +1 banking right
  climb: number    // -1 descending, +1 ascending
  reach: number    // 0..1 reaching out with right hand for a star
  calm: boolean    // minimize secondary motion
}

export interface Part {
  root: Group
  tip?: Object3D
  update(motion: Motion): void
}

export interface Sails extends Part {
  tips: [Object3D, Object3D]
}

export const palette = {
  skin: 0xffd6bd, gold: 0xf2b75a, gilding: 0xffde91, bronze: 0x97551e,
  silk: 0xfff6e2, pearl: 0xecf5ff, night: 0x152044, ink: 0x202e58,
  blue: 0x265c9d, jade: 0x0b9aab, light: 0x8dfff6,
  cinnabar: 0xf43d29, red: 0xa61637, sunset: 0xff8454
} as const
