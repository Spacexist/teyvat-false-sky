import * as T from 'three'

// One swatch per cut piece. Drawn in the flat before the cloth is draped.
export const panels = {
  bodice: [0, 0, 704, 672],
  tails: [704, 0, 512, 1024],
  liner: [1216, 0, 384, 832],
  scarf: [1600, 0, 224, 1088],
  pennant: [1824, 0, 224, 672],
  mantle: [1216, 832, 384, 224],
  outsole: [1824, 672, 224, 384],
  tabard: [0, 672, 704, 384],
  sleeve: [0, 1056, 432, 512],
  bracer: [432, 1056, 416, 512],
  boot: [848, 1056, 512, 832],
  pants: [1360, 1104, 672, 816],
  sash: [0, 1568, 848, 196],
  slipper: [0, 1764, 624, 284],
}
export type Panel = keyof typeof panels
type Pigment = string | CanvasGradient
const night = '#121932', navy = '#202e58', deep = '#121b3f', jade = '#1c98a8',
  ice = '#94fff2', sky = '#50c9cd', bronze = '#995027', amber = '#ffb84b',
  pale = '#ffe6a2', gold = '#eeb057', silk = '#fff5d8', white = '#f5fbff'

export function atlas(low: boolean) {
  const page = document.createElement('canvas')
  page.width = page.height = low ? 1024 : 2048
  const c = page.getContext('2d')!
  c.scale(page.width / 2048, page.height / 2048)
  c.fillStyle = 'white'
  c.fillRect(0, 0, 2048, 2048)
  c.lineJoin = c.lineCap = 'round'
  function ramp(x: number, y: number, w: number, h: number, ...colors: string[]) {
    const g = c.createLinearGradient(x, y, w, h)
    colors.forEach((t, i) => g.addColorStop(i / (colors.length - 1), t))
    return g
  }
  const burnished = ramp(0, 10, 218, 702, amber, pale, '#e2953a', pale, amber, '#ffedac')
  const moon = ramp(0, 0, 240, 564, '#aab2d7', white, silk, '#cfe4ee')
  const dark = ramp(0, 0, 130, 540, night, '#254276', deep, '#141d37')
  function cut(id: Panel, base: Pigment, draw: (w: number, h: number) => void) {
    const [x, y, w, h] = panels[id]
    c.save()
    c.translate(x + 8, y + 8)
    c.scale((w - 16) / w, (h - 16) / h)
    c.beginPath()
    c.rect(-8, -8, w + 16, h + 16)
    c.clip()
    c.fillStyle = base
    c.fill()
    draw(w, h)
    c.restore()
  }
  function path(d: string, fill?: Pigment, line?: Pigment, width = 3) {
    const p = new Path2D(d)
    if (fill) { c.fillStyle = fill; c.fill(p) }
    if (line) { c.strokeStyle = line; c.lineWidth = width; c.stroke(p) }
  }
  function edge(d: string, trim: Pigment = burnished, size = 10) {
    path(d, undefined, '#23152b99', size + 4)
    path(d, undefined, trim, size)
    path(d, undefined, '#fff4c7aa', size * .23)
  }
  function dot(x: number, y: number, radius: number, fill: Pigment) {
    c.beginPath()
    c.arc(x, y, radius, 0, Math.PI * 2)
    c.fillStyle = fill
    c.fill()
  }
  function glint(x: number, y: number, w: number, h: number, fill: Pigment, twist = 0) {
    c.save()
    c.translate(x, y)
    c.rotate(twist)
    c.scale(w, h)
    path('M0 -1 Q.08 -.08 1 0 Q.08 .08 0 1 Q-.08 .08 -1 0 Q-.08 -.08 0 -1', fill)
    c.restore()
  }
  function mark(x: number, y: number, w: number, h: number, fill: Pigment) {
    c.save()
    c.translate(x, y)
    c.scale(w, h)
    path('M0 -1 L.34 -.33 L1 0 L.34 .33 L0 1 L-.34 .33 L-1 0 L-.34 -.33 Z', fill)
    c.restore()
  }
  function seal(x: number, y: number, r: number) {
    mark(x, y, r * 1.17, r * 1.65, bronze)
    mark(x, y, r * 1.12, r * 1.54, burnished)
    mark(x, y, r * .78, r * 1.16, deep)
    glint(x, y, r, r, gold, Math.PI / 4)
    glint(x, y, r * .87, r * 1.46, pale)
    mark(x, y, r * .32, r * .61, jade)
    glint(x, y, r * .24, r * .45, ice)
  }
  function mirror(x: number, draw: () => void) {
    draw()
    c.save()
    c.translate(2 * x, 0)
    c.scale(-1, 1)
    draw()
    c.restore()
  }
  // Floating cloud bank, in the negative space between feather quills.
  function cloud(x: number, y: number, k: number, color: Pigment) {
    c.save()
    c.translate(x, y)
    c.scale(k, k)
    path('M0 0 C5 -44 95 -64 96 -16 C97 11 60 13 66 -6 Q68 -12 76 -9 M81 -40 C59 -80 126 -102 147 -66 Q154 -52 144 -43 C165 -52 188 -46 185 -27 Q183 -11 152 -12 C124 -13 112 0 113 6 C114 26 152 8 181 18', undefined, color, 5)
    path('M28 15 Q60 31 98 15 Q82 42 28 15 M158 -3 Q202 -7 208 -39 Q223 -10 158 -3', color)
    c.restore()
  }

  cut('bodice', dark, () => {
    // Back seam to sternum, with the seam tucked under the wing harness.
    path('M-10 -16 H725 L718 255 C674 226 551 177 412 131 Q364 110 333 128 C262 193 124 230 -11 238Z', moon)
    path('M-10 114 C222 122 244 223 305 235 Q168 432 168 683 H-12Z', moon)
    const back = 'M180 67 Q208 208 309 235 C187 404 177 465 154 680'
    edge(back, burnished, 13)
    path('M268 152 Q298 185 351 183 C224 300 238 534 304 688 L182 680 Q219 445 265 370 Q221 412 201 494 C228 300 342 245 268 152', '#3277a3')
    path('M337 234 C235 358 268 554 343 676 M320 358 Q300 505 391 551', undefined, '#58cfdfaa', 5)
    path('M394 59 C413 163 456 258 420 362 Q493 512 531 695 H728 V12 Z', moon)
    edge('M379 96 Q436 241 423 351 C486 485 498 570 522 690')
    path('M399 406 Q480 567 499 687 L435 686 Q415 594 393 570 Q421 473 399 406', jade)
    path('M568 -10 C614 111 688 201 741 242 L750 -19Z', navy)
    path('M462 -4 C512 144 678 280 731 311 L755 193 C611 71 623 60 599 -4Z', ramp(540, 0, 662, 288, navy, night, '#135471'))
    edge('M468 2 C548 199 646 241 732 306', burnished, 16)
    path('M490 -5 Q542 121 711 245', undefined, sky, 6)
    path('M-12 273 C103 326 166 373 149 487 Q127 568 9 678 M721 387 C565 395 515 504 551 657', undefined, '#93accdaa', 7)
    path('M-12 291 C131 373 169 456 74 540 Q112 451 41 408 Q96 469 7 544Z', '#99bbc880')
    cloud(545, 526, .87, '#cfa46eaa')
    cloud(-12, 389, .65, '#bc995c88')
    path('M10 288 Q14 464 32 516 M700 440 L672 658', undefined, gold, 5)
    // The harness echoes the astrolabe and pinches in at the natural waist.
    path('M-9 89 H235 C131 310 160 367 44 519 L-9 660Z', dark)
    path('M-9 125 H200 Q136 363 -9 506Z', ramp(80, 209, 11, 438, jade, '#185088'))
    edge('M-5 603 C49 485 110 445 155 309 L215 111', burnished, 11)
    path('M-7 541 Q116 349 162 210 M-10 411 Q73 357 114 250', undefined, gold, 5)
    path('M-4 333 Q83 342 108 280 Q86 364 -4 403Z', '#2085a4')
    mark(0, 409, 59, 97, gold)
    mark(0, 409, 48, 79, deep)
    glint(0, 409, 37, 74, pale)
  })

  cut('tails', ramp(114, 0, 134, 1100, night, '#283c76', '#144e88', '#1891b2', sky), () => {
    // Long white crane quills over a graduated lapis ground.
    path('M-9 -9 H530 V534 C442 446 439 358 405 342 C452 508 429 596 492 719 C340 603 350 429 254 394 Q305 549 249 602 C230 527 207 426 124 329 C155 540 137 681 -15 813Z', ramp(0, 10, 305, 628, '#8ba9ca', '#f4f9ff', silk, '#c8fbf2'))
    path('M452 196 Q349 348 496 498 Q422 322 452 196 M137 275 Q223 368 232 488 C202 426 146 407 137 275 M370 235 Q294 311 361 404 Q337 294 370 235 M52 573 Q117 407 53 298 Q79 457 52 573', '#6d9dc080')
    cloud(108, 222, 1.49, '#ab8f5599')
    cloud(101, 144, .74, '#a5733775')
    path('M517 476 Q370 475 365 168 Q219 283 255 530 Q160 409 187 182 Q175 336 144 378 C126 248 68 206 -12 156 L-10 -8 H521Z', '#f9efe199')
    path('M109 733 Q272 717 229 440 C358 565 272 806 123 841 Q156 778 109 733 M379 581 C396 716 291 871 38 913 Q382 895 424 712Z', '#142f6899')
    path('M14 747 Q159 620 121 327 C189 441 226 475 250 601 C277 505 272 445 249 389 Q368 457 420 669', undefined, gold, 7)
    path('M-2 881 C100 863 306 685 291 536 M439 722 C403 868 245 916 173 958', undefined, '#61d7e3', 6)
    edge('M16 -10 L16 973 Q123 1061 286 981 C471 867 482 784 497 575 L497 -10', burnished, 20)
    path('M38 0 L38 937 Q156 1021 291 928 C482 798 470 615 472 453 L472 0', undefined, gold, 4)
    path('M222 728 C337 685 348 751 312 785 Q328 730 243 749 C144 777 196 887 284 854 C205 910 93 782 222 728', pale)
    glint(262, 786, 76, 87, '#f8bc60')
    glint(263, 785, 65, 75, '#fff2c5')
    mark(263, 785, 23, 30, '#13748b')
    glint(260, 783, 17, 20, ice)
    path('M321 601 L395 706 L348 805 L407 823', undefined, pale, 3)
    for (const [x, y, r] of [[321,601,5],[395,706,6],[348,805,6],[407,823,8],[184,661,7],[120,732,9],[111,842,5],[67,788,3],[294,890,4],[233,951,7]]) {
      dot(x, y, r, ice)
      glint(x, y, 2.5 * r, 3 * r, silk)
    }
  })

  cut('liner', ramp(3, 0, 44, 836, '#0b274c', '#126a89', '#1198ac', '#60ecd2'), () => {
    path('M-5 736 Q189 700 190 377 Q272 550 375 442 L392 854 H-5Z', '#0a617e77')
    path('M29 772 Q201 610 190 318 Q132 562 29 772 M368 471 Q206 618 222 749 Q249 627 368 471', '#8bfff099')
    path('M291 269 C160 441 373 473 229 713 Q270 561 185 501 Q212 557 143 680 Q234 409 291 269', '#2dced3')
    edge('M19 0 L19 818 H364 V0', burnished, 15)
    path('M55 0 V739 Q211 844 330 610 V0', undefined, ice, 5)
    glint(164, 701, 59, 62, pale)
    glint(226, 640, 23, 28, ice)
  })

  function redSilk(w: number, h: number) {
    path('M-14 5 H242 V320 Q181 66 124 256 Q78 502 -13 361Z', '#820e3990')
    path('M33 82 Q199 296 118 595 Q162 352 33 82 M182 342 Q129 524 191 836 Q148 643 182 342', '#ff97555a')
    c.save()
    c.translate(0, h - 378)
    path('M-8 209 Q80 154 112 56 Q137 155 233 204 V396 H-8Z', '#b31737')
    path('M4 235 Q104 172 113 90 Q131 186 219 235 V386 H-12Z', ramp(0, 176, 12, 384, '#f83823', '#ff8056'))
    path('M5 256 L112 162 L220 256 M6 193 Q86 144 112 47 Q144 150 222 194', undefined, burnished, 6)
    mark(112, 179, 61, 110, amber)
    mark(112, 179, 45, 82, '#bd143b')
    glint(112, 179, 67, 103, '#ffe197')
    glint(112, 179, 28, 56, '#fffbe3')
    glint(112, 7, 15, 38, pale)
    dot(112, -54, 5, pale)
    path('M0 361 L224 361', undefined, amber, 18)
    c.restore()
    for (const x of [11, w - 11]) {
      path('M' + x + ' -9 V' + (h + 9), undefined, burnished, 9)
    }
    path('M29 -9 V1104 M195 -9 V1104', undefined, '#ffa060bb', 3)
  }
  for (const id of ['scarf', 'pennant'] as const) {
    cut(id, ramp(0, 0, 224, 32, '#b61031', '#f3351c', '#ff6642', '#ef162b', '#a2103a'), redSilk)
  }

  cut('tabard', moon, () => {
    path('M706 37 Q608 182 319 106 Q96 113 -5 258 L-9 390 H717Z', '#b4cadf')
    path('M713 111 C620 178 391 80 275 205 Q376 168 500 219 Q223 168 -9 327 V400 H718Z', dark)
    path('M38 266 Q274 185 495 266 Q375 247 278 333 Q488 239 719 220 V394 H-7Z', '#236589')
    path('M132 305 Q293 269 395 275 Q210 324 193 350 Q300 275 709 251', undefined, sky, 6)
    edge('M8 -9 V367 H686 V-9', burnished, 17)
    path('M34 281 Q237 161 452 211 Q443 192 325 188 Q419 137 677 184 M167 346 C267 271 553 299 655 239', undefined, gold, 5)
    glint(568, 245, 59, 72, pale)
    glint(518, 268, 16, 17, ice)
    cloud(101, 108, .83, '#c6905f99')
  })

  cut('sleeve', moon, () => {
    path('M-9 227 C99 304 130 321 216 205 C319 332 359 267 447 217 V539 H-9Z', '#a0bada')
    path('M-10 270 C116 359 176 322 216 194 C284 352 330 337 451 261 V523 H-10Z', dark)
    path('M-10 381 C97 421 152 420 216 346 C255 394 308 436 449 372 V533 H-10Z', jade)
    path('M8 348 Q140 408 185 283 Q159 410 8 348 M265 323 Q342 392 409 329 Q332 432 265 323', sky)
    edge('M-10 270 C116 359 176 322 216 194 C284 352 330 337 451 261', gold, 10)
    edge('M-10 491 H448', burnished, 28)
    path('M-12 474 Q118 485 216 409 Q309 486 450 474 M-12 455 Q108 470 216 412 Q305 470 450 455', undefined, pale, 4)
    seal(216, 301, 47)
    glint(216, 159, 17, 26, '#d79f56')
    cloud(40, 182, .61, '#c79d6799')
    cloud(266, 175, .66, '#c79d6799')
  })
  cut('mantle', moon, () => {
    path('M-9 164 C76 110 124 116 212 165 Q271 196 391 140 V234 H-9Z', '#b0cede')
    path('M-9 197 C97 137 169 173 239 180 Q306 186 391 86 V232 H-9Z', dark)
    path('M87 226 Q131 182 219 198 C254 202 302 204 357 161 Q302 206 302 238Z', jade)
    edge('M-10 196 Q91 135 206 176 Q303 216 388 76', burnished, 8)
    path('M4 218 H393 M352 -8 Q350 103 267 142', undefined, amber, 4)
    cloud(67, 86, .84, '#c48746a6')
    glint(274, 94, 36, 43, gold)
    glint(274, 94, 24, 32, silk)
    glint(308, 59, 12, 19, '#bf893a')
  })

  cut('bracer', dark, () => {
    path('M43 -9 Q88 67 71 224 Q139 339 102 532 H304 Q247 400 346 250 Q327 114 382 -9Z', '#14788e')
    path('M75 -9 Q142 69 104 218 Q184 360 208 471 Q240 340 311 219 Q268 116 343 -9Z', moon)
    path('M74 -9 Q84 156 165 170 L208 310 L259 170 Q359 139 356 -9Z', '#b3cfdd')
    path('M94 -9 Q107 151 210 224 Q306 141 321 -9Z', '#12365d')
    path('M136 25 L210 191 L283 25 Q217 80 136 25', jade)
    mirror(208, () => {
      edge('M43 -9 Q88 67 71 224 Q139 339 102 532', burnished, 10)
      path('M103 19 Q113 136 208 230 M101 160 Q173 249 208 401', undefined, gold, 6)
    })
    edge('M-10 16 L426 16 M-10 489 L426 489', burnished, 22)
    path('M-8 467 H428 M-8 502 H428', undefined, gold, 5)
    seal(208, 117, 44)
    glint(208, 319, 23, 45, '#da964d')
  })

  cut('pants', ramp(0, 0, 662, 100, '#111732', '#232952', '#17254f', '#353966', '#151d39'), () => {
    path('M266 -9 Q310 276 274 822 H385 Q360 283 427 -9Z', '#114872')
    path('M318 -9 Q336 210 301 708 Q390 269 386 -9 M394 28 Q361 464 365 670 L397 640Z', '#2183a1')
    path('M291 -9 Q333 262 286 831 M403 -9 Q361 414 381 823', undefined, '#deb16c', 6)
    path('M-9 306 Q224 257 409 393 L681 318 V421 Q232 349 -9 409Z', '#10173266')
    path('M11 367 Q182 315 335 393 Q491 305 650 342', undefined, '#5988ac66', 5)
    path('M1 403 Q177 351 337 442 Q504 374 666 389', undefined, '#dab07299', 4)
    mark(338, 414, 56, 92, navy)
    glint(337, 416, 49, 90, gold)
    glint(337, 416, 23, 36, pale)
    glint(337, 544, 14, 30, '#00a9b4')
  })

  cut('boot', ramp(0, 0, 112, 762, '#264575', '#182544', '#111638', '#293860'), () => {
    path('M-7 -10 H531 V227 Q351 203 253 399 Q183 218 -7 230Z', '#12486c')
    path('M-8 30 H531 V177 Q362 180 259 293 Q105 147 -7 165Z', '#2f9aa8')
    path('M-8 175 Q167 202 251 393 Q344 267 528 192 V344 Q344 409 254 772 Q198 396 -8 311Z', '#274773')
    path('M-8 159 Q228 174 258 466 Q295 220 521 163 V219 C366 238 317 303 253 655 Q221 319 -8 235Z', moon)
    mirror(256, () => {
      edge('M-8 235 Q221 319 256 655', burnished, 10)
      path('M0 146 Q126 150 204 262 Q146 221 43 216 Q190 231 233 418 Q169 302 9 260Z', '#6abed288')
      path('M17 327 Q162 334 236 560 Q181 405 31 369Z', jade)
      path('M28 354 Q206 402 234 586', undefined, gold, 5)
    })
    path('M75 -7 C151 118 169 355 76 722 Q197 670 182 403 Q210 266 195 -4Z', '#141f4188')
    path('M93 181 Q125 324 120 669 Q130 378 145 231', undefined, '#78efefab', 4)
    edge('M-5 17 H517', burnished, 24)
    edge('M-5 742 Q121 695 252 643 Q370 739 520 775', burnished, 13)
    path('M-8 775 Q119 738 252 686 Q377 779 521 812', undefined, '#5ae0d9', 6)
    seal(255, 172, 79)
    glint(129, 381, 29, 61, pale)
    glint(129, 458, 8, 14, ice)
    glint(386, 332, 26, 58, gold)
    glint(386, 408, 9, 16, ice)
    glint(253, 470, 20, 50, '#b88c54')
    glint(253, 652, 48, 72, pale)
    mark(253, 652, 20, 32, jade)
  })
  cut('sash', dark, () => {
    path('M-11 97 C321 130 520 29 860 128 L860 160 Q428 145 -11 176Z', '#9a1537')
    path('M-11 104 C312 138 548 48 861 134', undefined, '#ff5731', 12)
    path('M-11 122 C312 156 559 58 861 152', undefined, '#ff9152', 5)
    edge('M-11 12 H860 M-11 186 H860', burnished, 13)
    path('M-9 32 H860 M-9 171 H861', undefined, amber, 3)
    for (let i = 0; i < 8; i++) {
      const x = 54 + i * 106
      glint(x, 66, 17, 23, gold)
      dot(x + 50, 66, 4, pale)
    }
  })
  cut('slipper', dark, () => {
    path('M-8 122 Q154 55 313 178 Q441 29 641 145 V293 H-8Z', '#276589')
    path('M-8 162 Q167 98 313 198 Q454 102 641 174 V292 H-8Z', '#152040')
    edge('M-8 199 Q171 164 313 239 Q492 159 641 213', gold, 9)
    path('M-8 16 H636 M-8 263 H636', undefined, amber, 11)
    seal(313, 177, 47)
    glint(150, 161, 21, 30, pale)
    glint(475, 161, 21, 30, pale)
  })
  cut('outsole', ramp(38, 330, 157, 77, '#15152e', '#382949', '#713139', '#3c203b'), () => {
    path('M107 10 C169 6 232 104 202 175 C163 242 215 318 146 361 Q94 382 57 346 C30 313 62 251 35 185 C-7 102 50 6 107 10Z', undefined, '#bf7946', 6)
    path('M103 28 C167 25 204 125 178 170 Q154 236 156 274 Q124 217 80 261 C36 177 10 88 103 28Z', '#2c1b35', '#99554a', 4)
    path('M55 161 C65 190 91 208 119 196 Q161 179 172 134 C177 181 170 203 113 237 Q68 220 55 161Z', '#ab633e')
    path('M109 51 L158 128 L113 179 L68 131Z', '#592a3b', '#c77b43', 4)
    mark(111, 126, 56, 76, '#d4824c')
    mark(111, 126, 41, 58, '#68363b')
    glint(111, 126, 34, 56, '#fcd278')
    glint(111, 126, 12, 18, pale)
    glint(111, 210, 14, 19, '#d39a6b')
    for (const [x, y] of [[42,116],[180,116],[76,52],[144,52],[60,186],[160,186]]) {
      dot(x, y, 4, '#d4a072')
    }
  })
  const texture = new T.CanvasTexture(page)
  texture.name = '凌绡 · 金线绣片'
  texture.flipY = false
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = low ? 1 : 4
  return texture
}
