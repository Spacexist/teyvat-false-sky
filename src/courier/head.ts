import * as T from 'three'
import { createFace } from './headFace'
import { createHair } from './headHair'
import { createJewels } from './headJewel'
import type { Motion, Part } from './types'

export function createHead(low: boolean): Part {
  const root = new T.Group()
  root.name = '凌绡'
  const face = createFace(root,low)
  const hair = createHair(root,low)
  const jewels = createJewels(root,low)
  function update(motion: Motion) {
    face(motion)
    hair(motion)
    jewels(motion)
  }
  update({ time:0, glide:0, boost:0, bank:0, climb:0, reach:0, calm:false })
  return { root, update }
}
