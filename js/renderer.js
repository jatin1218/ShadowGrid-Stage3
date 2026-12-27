import {operative} from './agentArt.js'
import {flashlight,shade} from './lighting.js'
import {environment,beam,flicker} from './environment.js'
import {trajectory} from './player.js'
import { field } from './ai/vision.js'
import { distances } from './ai/pathfinding.js'
import { neighbors, xy, W } from './grid.js'
export const colors = ['#ff6379', '#ffb151', '#d492ff', '#ff896f']
let board,
  ctx,
  bg,
  c,
  grid,
  H,
  map,
  options,
  prev,
  current,
  started,
  views,
  paths
let tiles, effects, layer, layerFrame, animated, painted = null,
  paintKey = ''
const S = 48
export function prepare(el, level, prefs) {
  map = level
  grid = map.grid
  H = map.height
  options = prefs
  board = el
  ctx = board.getContext('2d', { alpha: false })
  bg = document.createElement('canvas')
  bg.width = S * W
  bg.height = S * H
  const display=board.parentElement?.id==='board' ? board.parentElement : null
  const native = Math.min((display?.clientWidth || innerWidth) / bg.width,
    (display?.clientHeight || innerHeight) / bg.height) * devicePixelRatio
  const factor =
    Math.min(1.35, Math.sqrt(1100000 / (bg.width*bg.height)), Math.max(0.45, native)) * ({Low:0.64, Medium:0.82, High:1}[prefs.quality] || 1)
  board.width = Math.round(bg.width * factor)
  board.height = Math.round(bg.height * factor)
  ctx.scale(board.width / bg.width, board.height / bg.height)
  tiles=environment(map)
  effects=[]
  terrain()
  // Flatten thousands of terrain operations once, at the display resolution.
  const flat = document.createElement('canvas')
  flat.width = board.width
  flat.height = board.height
  const surface = flat.getContext('2d', {
    alpha: false,
    willReadFrequently: true,
  })
  surface.drawImage(bg, 0, 0, flat.width, flat.height)
  // Resolve deferred paint commands once. Replaying source canvas recordings
  // on every drawImage is particularly costly on software graphics backends.
  const pixels=surface.getImageData(0,0,flat.width,flat.height)
  surface.putImageData(pixels,0,0)
  bg = flat
  layer = document.createElement('canvas')
  layer.width = board.width
  layer.height = board.height
  layerFrame = painted = current = prev = null
}
export function frame(r, now = performance.now()) {
  grid = r.grid
  prev = current
  started = now
  current = { ...r, exposure:r.exposure.slice(), waves: r.waves.slice() }
  views = r.guards.map((g) => field(r.optical || grid, g))
  paths = null
  animated = prev && (r.player !== prev.player || r.facing !== prev.facing ||
    r.guards.some((g,i)=>g.p !== prev.guards[i].p || g.d !== prev.guards[i].d))
}
function routes(r) {
  return r.guards.map((g) => {
    const points = [g.p]
    if (g.target == null) return points
    const d = distances(grid, g.target)
    let p = g.p
    while (d[p] > 0 && isFinite(d[p])) {
      p = neighbors(grid, p).find((n) => d[n] < d[p])
      points.push(p)
    }
    return points
  })
}
function rect(x, y, w, h, color) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}
function glow(x, y, r, color) {
  let g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, 'transparent')
  rect(x - r, y - r, 2 * r, 2 * r, g)
}
function floor(p) {
  const tile=tiles[p]
  if(tile.radius===5) {
    rect(2,2,44,44,'#abc8d014')
    for(let i=0;i<5;i++) for(let j=0;j<4;j++)
      rect(5+8*i,6+10*j+(i%2)*3,4,2,'#b5cadd35')
  } else if(tile.radius===1) {
    rect(2,2,44,44,'#24635a48')
    for(let i=0;i<6;i++) rect(4,4+7*i,40,1,'#8ab5ba25')
  }
  if(tile.shade) rect(0,0,48,48,'#02091a78')
  if(tile.lamp) {
    glow(24,24,53,'#ffd7973b')
    rect(14,4,20,3,'#f3dcb7')
    if(tile.industrial) effects.push([p,'light'])
  }
}
// Props occupy existing opaque tiles. Decorations never create invisible obstacles.
function fixture(p) {
  const a=map.color
  if(grid[p]===1) {
    if(map.id==='office' && p%4===0){
      rect(3,4,42,27,'#6696ab')
      for(let k=0;k<3;k++) rect(7+k*12,5,4,25,'#bffaff66')
    }
    if(map.id==='maze' && p%7===2) rect(6,31,36,3,a)
    if(map.id==='parking' && !grid[p+W]) for(let i=0;i<4;i++) rect(5+i*10,36,6,7,'#f9c663')
    return
  }
  if(grid[p]===3) {
    if(map.id==='metro') rect(0,42,48,4,'#f1ce62')
    if(map.id==='factory' && p%5===0) effects.push([p,'belt'])
    return
  }
  switch(map.id) {
    case 'warehouse':
      if(p%4!==0) break
      rect(2,1,44,45,'#162032')
      for(let y of [4,33]) rect(4,y,24,10,'#09121c')
      rect(2,8,27,31,'#efae48')
      rect(8,12,17,23,'#243041')
      rect(26,5,5,37,'#8a939b')
      for(let y of [11,32]) rect(31,y,15,4,'#cbd6db')
      break
    case 'courtyard':
      rect(3,4,42,36,'#204237')
      for(let i=0;i<9;i++) rect(6+i*4,7+(i*17)%20,6,10,i%2?a:'#478868')
      break
    case 'metro':
      rect(3,4,42,35,'#142737')
      for(let i=0;i<3;i++) {
        rect(5+13*i,6,11,28,'#56768e')
        rect(5+13*i,9,11,4,a)
      }
      if(p%5===0) rect(8,10,32,17,'#ffc655')
      break
    case 'yard':
      rect(5,5,9,6,'#e8e7cd')
      for(let x of [32,38]) rect(x,4,2,32,'#12263b')
      break
    case 'data':
      if(p%4===0) effects.push([p,'server'])
      if(p%5===0) {
        effects.push([p,'fan'])
        rect(9,4,30,30,'#112432')
        for(let i=0;i<4;i++) {
          c.translate(24,19)
          c.rotate(Math.PI/2)
          c.translate(-24,-19)
          rect(21,6,7,11,'#5c85a8')
        }
      }
      break
    case 'lab':
      rect(12,8,24,24,'#6ef4c34d')
      rect(15,9,4,18,'#d6fff6')
      rect(28,35,11,5,'#57d9cc')
      break
    case 'factory':
      if(p%7===1) effects.push([p,'steam'])
      break
    case 'facility':
      if(p%2===0) {
        rect(4,1,40,41,'#222b40')
        for(let i=0;i<5;i++) rect(6+i*8,4,5,36,'#65788a')
        rect(11,20,26,5,'#ff6379')
      }
      break
    case 'base':
      for(let k=0;k<4;k++) rect(7+9*k,34,6,6,'#e7ca73')
      break
    case 'office':
      rect(10,27,21,7,'#a0b4c8')
      rect(34,27,4,7,'#9fedff')
      break
    case 'parking':
      if(!grid[p-1]) glow(3,23,30,'#ffe99955')
  }
}
function terrain() {
  c = bg.getContext('2d',{alpha:false,willReadFrequently:true})
  let n = 126
  const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647
  rect(0, 0, bg.width, bg.height, '#101925')
  for (let i = 0; i < grid.length; i++) {
    let [x, y] = xy(i)
    c.save()
    c.translate(x * S, y * S)
    rect(
      1,
      1,
      46,
      46,
      ['#1b2938', '#1c2a3a', '#1c2b3b', '#1e2d3d'][Math.floor(rnd() * 4)],
    )
    if (!options.grid) rect(0, 0, 48, 48, '#1c2a3a')
    rect(0, 0, 48, 48, map.color + '0c')
    if (options.grid) rect(1, 1, 46, 1, '#34475988')
    if (options.grid) rect(1, 1, 1, 46, '#31445677')
    for (let j = 0; j < 16; j++)
      rect(
        Math.floor(rnd() * 46),
        Math.floor(rnd() * 46),
        rnd() * 4,
        2,
        j % 2 ? '#0a161f44' : '#70808819',
      )
    if (rnd() < 0.09) {
      rect(6, 6, 36, 36, '#14202d')
      for (let j = 0; j < 6; j++) rect(10, 10 + 5 * j, 28, 2, '#314253')
    }
    if(!grid[i]) floor(i)
    if (grid[i - W]) rect(0, 0, 48, 13, '#070d1899')
    if (grid[i - 1]) rect(0, 0, 6, 48, '#070d1855')
    c.restore()
  }
  for (let i = 0; i < grid.length; i++) {
    if (!grid[i]) continue
    let [x, y] = xy(i)
    c.save()
    c.translate(x * S, y * S)
    if (grid[i] === 3) {
      rect(0, 0, 48, 48, '#050b12')
      for (let k = 0; k < 4; k++) rect(2, k * 12, 44, 6, '#334151')
      for (const k of [8, 36]) rect(k, 0, 4, 48, '#899fb0')
      rect(0, 0, 48, 3, map.color)
    } else if (
      grid[i] === 2 &&
      !['warehouse', 'courtyard', 'maze'].includes(map.id)
    ) {
      const a = map.color
      rect(1, 0, 46, 48, '#070e19')
      rect(3, 1, 42, 42, '#344554')
      rect(3, 2, 42, 36, a + '77')
      rect(6, 4, 36, 32, '#1c2d3b')
      if (map.id === 'data' || map.id === 'yard') {
        for (let j = 0; j < 5; j++) {
          rect(8, 6 + j * 6, 32, 4, a + (map.id === 'data' ? '44' : 'bb'))
          if (map.id === 'data') rect(10 + (j % 2) * 3, 6 + j * 6, 3, 3, a)
        }
      } else if (map.id === 'parking') {
        const left = grid[i - 1] === 2,
          right = grid[i + 1] === 2
        rect(left ? 0 : 4, 0, 40 + 4 * left + 4 * right, 44, a + '77')
        if (!left || !right) {
          rect(left ? 1 : 29, 4, 18, 37, '#142235')
          rect(left ? 40 : 4, 4, 11, left ? '#ff826a' : '#fff9de')
        }
      } else if (['lab', 'factory'].includes(map.id)) {
        for (let j = 0; j < 3; j++) {
          c.beginPath()
          c.arc(24, 20, 14 - 5 * j, 0, 7)
          c.fillStyle = [a + 'aa', '#24394a', a][j]
          c.fill()
        }
        rect(6, 38, 18, 3, a)
      } else {
        rect(8, 7, 32, 21, '#536577')
        rect(12, 10, 24, 13, a + '88')
        for (let j = 0; j < 3; j++) rect(9 + j * 6, 30, 4, 3, a)
      }
    } else if (grid[i] === 2) {
      rect(0, 0, 48, 48, '#11121c')
      rect(2, 2, 44, 44, '#654939')
      rect(3, 2, 42, 37, '#bc9160')
      rect(6, 5, 36, 32, '#835d3f')
      rect(9, 8, 30, 26, '#634733')
      for (let j = 0; j < 5; j++) rect(10 + j * 6, 8, 4, 26, '#79573e')
      for (let j = 0; j < 10; j++) {
        rect(7 + 3 * j, 6 + j * 3, 7, 5, '#b58959')
        rect(7 + 3 * j, 33 - j * 3, 7, 5, '#ae8050')
      }
      rect(4, 40, 40, 2, '#906544')
      for (let k of [3, 39]) for (let l of [2, 33]) rect(k, l, 6, 6, '#453d36')
    } else {
      let down = grid[i + W] === 1,
        up = grid[i - W] === 1,
        left = x && grid[i - 1] === 1,
        right = x < W - 1 && grid[i + 1] === 1
      let h = down ? 48 : 35
      rect(0, 0, 48, 48, '#0a111e')
      rect(1, 0, 46, 45, '#273747')
      rect(0, 0, 48, h, '#4c6378')
      rect(3, 4, 42, h - 8, '#40566b')
      rect(5, 6, 38, h - 12, '#455d73')
      rect(0, 0, 48, up ? 2 : 4, up ? '#354a5d' : '#738ca2')
      rect(0, 0, left ? 1 : 3, h, left ? '#374e62' : '#637e97')
      rect(45, 0, right ? 2 : 3, h, '#354959')
      if (!down) {
        rect(0, 35, 48, 3, '#60788b')
        rect(0, 38, 48, 2, '#1a2939')
        rect(4, 41, 40, 4, '#304458')
      }
      for (let a of [6, 39])
        for (let b of [7, h - 9]) rect(a, b, 3, 3, '#2c4157')
      if ((x * 3 + y * 7) % 11 === 0) {
        rect(8, 9, 32, 17, '#34485a')
        for (let k = 0; k < 5; k++) rect(11 + 6 * k, 12, 3, 11, '#1b2c3d')
      }
      if (!down && (x + 2 * y) % 5 === 2) {
        rect(8, 34, 32, 10, '#151b25')
        for (let k = 0; k < 4; k++) {
          rect(11 + k * 7, 36, 4, 3, '#dfad56')
          rect(9 + k * 7, 39, 4, 3, '#dfad56')
        }
      }
    }
    fixture(i)
    if (grid[i] === 1) rect(0, 0, 48, 35, map.color + '19')
    c.restore()
  }
  for (let [x, y] of [
    [3, 0],
    [11, 0],
    [17, 0],
    [0, 7],
    [W - 1, 5],
    [W - 1, 12],
    [5, H - 1],
    [W - 8, H - 1],
  ]) {
    c.save()
    c.translate(x * S + 24, y * S + 24)
    if (x === 0) c.rotate(-Math.PI / 2)
    if (x === W - 1) c.rotate(Math.PI / 2)
    if (y === H - 1) c.rotate(Math.PI)
    glow(0, 22, 100, '#67cbff33')
    rect(-18, 10, 36, 12, '#132334')
    rect(-14, 13, 28, 6, map.color)
    rect(-12, 14, 24, 4, '#d5faff')
    c.restore()
  }
  c.save()
  c.translate((map.goal % W) * S, Math.floor(map.goal / W) * S)
  glow(24, 18, 99, '#23ff9988')
  rect(0, -19, 48, 66, '#0a4438')
  rect(4, -14, 40, 59, '#12614b')
  rect(0, -19, 48, 5, '#83ffd3')
  for (let x of [1, 43]) rect(x, -18, 4, 62, '#53ffc0')
  rect(20, 7, 8, 25, '#b7ffe4')
  for (let j = 0; j < 5; j++)
    rect(20 - j * 3, 5 + j * 3, 8 + j * 6, 3, '#afffdd')
  c.restore()
}
function centre(p) {
  const [x, y] = xy(p)
  return [x * S + 24, y * S + 24]
}
function ring(p, r, color, line = 3) {
  c.strokeStyle = color
  c.lineWidth = line
  c.beginPath()
  c.arc(...centre(p), r, 0, 2 * Math.PI)
  c.stroke()
}
function actor(p, old, d, oldD, t, g) {
  const [x, y] = centre(p),
    [u, v] = centre(old),
    color = g ? colors[g.id] : '#38e4ff'
  const stride =
    p === old ? 0 : Math.sin(t * Math.PI) * (g || !current.running ? 5 : 10)
  c.save()
  c.translate(x + (u - x) * (1 - t), y + (v - y) * (1 - t))
  if(!g && current.peek!=null) {
    const [a,b]=centre(current.peek)
    c.translate((a-x)*0.36,(b-y)*0.36)
  }
  if(!g && current.crouch) c.scale(0.8,0.8)
  if (options.quality === 'High') glow(0, 0, 42, color + '66')
  c.rotate(((d + (((oldD - d + 6) % 4) - 2) * (1 - t)) * Math.PI) / 2)
  if(current.tactical){
    const phase=p===old ? 0 : (Math.round(t*4)+4*((Math.floor(p/W)+p%W)&1))%8
    operative(c,color,g?.id??-1,phase,!g && current.crouch)
    c.restore()
    return
  }
  const box = (x, y, w, h, r, col) => {
    c.fillStyle = col
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  }
  box(-18, -18, 36, 40, 13, '#040b15af')
  for (const sign of [-1, 1]) {
    box(-12 + sign * stride, sign * 9 - 6, 23, 11, 5, '#050b14')
    box(-13-sign*stride/2, sign * 15 - 5, 24, 11, 5, '#060d16')
    box(-11-sign*stride/2, sign * 15 - 4, 18, 8, 3, color)
    box(-6, sign * 15 - 4, 8, 8, 2, '#263548')
  }
  box(-18, -14, 31, 28, 9, '#040c19')
  box(-15, -12, 26, 24, 8, color)
  box(-12, -10, 21, 20, 8, g ? '#25364c' : '#0d435a')
  box(-9,-9,20,18,8,g?'#596a81':'#197da0')
  box(-6,-8,13,5,3,'#ffffff30')
  box(2, -9, 11, 18, 5, '#010913')
  box(6, -7, 4, 14, 2, '#edfcff')
  box(-18, -8, 4, 16, 2, '#162334')
  c.fillStyle = color
  c.beginPath()
  c.moveTo(18, -8)
  c.lineTo(29, 0)
  c.lineTo(18, 8)
  c.fill()
  c.restore()
}
function label(p, text, color, larger) {
  const [x, y] = centre(p)
  c.font = 'bold ' + (larger ? 25 : 19) + 'px monospace'
  const w = c.measureText(text).width + 14,
    h = larger ? 32 : 26
  const a = Math.max(w / 2, Math.min(x, W * S - w / 2)),
    b = y - (current.tactical?46:41)
  rect(a - w / 2, b - h / 2, w, h, '#020914ed')
  c.fillStyle = color
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(text, a, b)
}
export function draw(now, view) {
  if (!current) return
  const r = current
  const t =
    !animated || options.reduced || view.frozen
      ? 1
      : Math.min(
          1,
          Math.max(0, (now - started) / Math.min(110, 135 / view.speed)),
        )
  const pulse = options.reduced ? 0 : Math.sin(now / 350)
  c = ctx
  const key = [
    view.heat,
    view.vision,
    view.last,
    view.paths,
    view.small,
    options.safe,
    options.opacity,
    options.labels,
    options.reduced,
  ].join()
  if (current === painted && key === paintKey) return
  // A tick without a visible change needs no work on either surface.
  if(!view.frozen && painted===prev && prev && key===paintKey && !animated &&
    !view.paths && !view.heat && !view.last && !effects.length &&
    !r.waves.length && !prev.waves.length && r.grid===prev.grid &&
    r.radioAt==null && prev.radioAt==null && r.aim===prev.aim && r.peek===prev.peek &&
    r.crouch===prev.crouch && r.guards.every((g,i)=>g.state===prev.guards[i].state &&
      g.scanning===prev.guards[i].scanning && r.exposure[i]===prev.exposure[i])){
    painted=current
    return
  }
  const reuse = layerFrame === current && key === paintKey
  const maintain = !view.frozen && layerFrame && key===paintKey && !view.heat && !view.paths &&
    !view.last && !r.waves.length && !layerFrame.waves.length &&
    (r.radioAt==null || r.tick-r.radioAt>4) && (layerFrame.radioAt==null || layerFrame.tick-layerFrame.radioAt>4) && !r.aim && !layerFrame.aim &&
    r.peek==null && layerFrame.peek==null && r.grid===layerFrame.grid
  const previousLayer = layerFrame
  let dirty=null
  painted = t === 1 ? current : null
  paintKey = key
  if (!reuse) {
    layerFrame = current
    c = layer.getContext('2d',{alpha:false})
    c.save()
    if (maintain) {
      // Integer device-pixel rectangles avoid seams. Union clipping restores
      // overlapping beams only once, including rays left by the prior turn.
      dirty = []
      const sx=board.width/(S*W), sy=board.height/(S*H)
      function mark(p,radius) {
        const [x,y]=centre(p)
        dirty.push([Math.floor((x-radius)*sx),Math.floor((y-radius)*sy),
          Math.ceil(radius*2*sx)+2,Math.ceil(radius*2*sy)+2])
      }
      mark(map.goal,34)
      mark(previousLayer.player,140)
      mark(r.player,140)
      for(const g of r.guards) {
        const last=previousLayer.guards[g.id]
        const moved=last.p!==g.p || last.d!==g.d || previousLayer.turns?.includes(g.id)
        mark(g.p,moved ? 435 : 132)
        if(moved) mark(last.p,435)
      }
      for (const [p,type] of effects) {
        if(type==='light'){
          if(flicker(p,r.tick)!==flicker(p,previousLayer.tick)) mark(p,200)
        } else mark(p,54)
      }
      c.beginPath()
      for(const rect of dirty) c.rect(...rect)
      c.clip()
    }
    r.turns=r.guards.filter(g=>prev && prev.guards[g.id].d!==g.d).map(g=>g.id)
    c.drawImage(bg,0,0)
    c.setTransform(ctx.getTransform())
    paintOverlay(r,view,pulse)
    c.restore()
  }
  c = ctx
  c.save()
  c.resetTransform()
  if (!reuse) {
    if(dirty){
      c.beginPath()
      for(const bounds of dirty) c.rect(...bounds)
      c.clip()
    }
    c.drawImage(layer,0,0)
  }
  else {
    // A moving sprite and its label fit in this patch at either endpoint.
    const sx=board.width/(S*W), sy=board.height/(S*H)
    const patch = p=>{
      const [x,y]=centre(p)
      const a=Math.floor((x-140)*sx), b=Math.floor((y-70)*sy)
      const w=Math.ceil(280*sx)+1, h=Math.ceil(130*sy)+1
      c.drawImage(layer,a,b,w,h,a,b,w,h)
    }
    const turning=r.tactical && view.vision && options.quality!=='Low'
      ? r.guards.filter(g=>prev.guards[g.id].d!==g.d) : []
    if(turning.length>1) c.drawImage(layer,0,0)
    else {
      for(const g of turning) {
        const [x,y]=centre(g.p)
        const a=Math.floor((x-430)*sx), b=Math.floor((y-430)*sy)
        const w=Math.ceil(860*sx),h=Math.ceil(860*sy)
        c.drawImage(layer,a,b,w,h,a,b,w,h)
      }
    patch(r.player)
    if (prev.player!==r.player) patch(prev.player)
    for (const g of r.guards) {
      patch(g.p)
      if (prev.guards[g.id].p!==g.p) patch(prev.guards[g.id].p)
    }
    }
  }
  c.restore()
  c.save()
  paintActors(r,view,t)
  c.restore()
}
function paintOverlay(r,view,pulse) {
  if (view.paths && !paths) paths=routes(r)
  if(r.tactical) {
    for(const p of r.glass){
      const [x,y]=centre(p)
      rect(x-24,y-24,48,48,'#163e51')
      rect(x-22,y-20,44,39,'#58cede88')
      for(let i=-1;i<2;i++) rect(x+i*13,y-19,3,36,'#bdffff88')
      rect(x-24,y+17,48,3,'#a5f9ff')
    }
    for(const p of r.gates){
      const [x,y]=centre(p)
      rect(x-24,y-24,48,48,grid[p]?'#345061':'#162c33')
      if(grid[p]){
        for(let i=-2;i<=2;i++) rect(x+i*8-3,y-20,6,40,'#19293b')
        rect(x-20,y-5,40,10,'#ffc567')
        rect(x-5,y-8,10,16,'#421b21')
      } else for(const side of [-1,1]) rect(x+19*side-2,y-20,4,40,'#63ffbc')
    }
    r.tiles.forEach((tile,p)=>{
      if(grid[p]) return
      if(shade(tile,r.tick)){
        const [x,y]=centre(p)
        rect(x-24,y-24,48,48,tile.shadow?'#01091755':'#02091c3a')
      } else if(tile.shade){
        const [x,y]=centre(p)
        rect(x-24,y-24,48,48,'#f1e6be13')
      }
      if(tile.lamp && map.id==='warehouse'){
        const [x,y]=centre(p)
        rect(x-11,y-20,22,5,'#071420')
        rect(x-8,y-17,16,3,'#ffe6b1')
      }
    })
  }
  if (r.realistic) for(const [p,type] of effects) {
    const [x,y]=centre(p), phase=options.reduced ? 0 : (r.tick+p)%8
    if(type==='light' && flicker(p,r.tick)) rect(x-24,y-24,48,48,'#060c1a99')
    if(options.quality==='Low') continue
    if(type==='fan'){
      c.save()
      c.translate(x,y-5)
      rect(-15,-15,30,30,'#0b1b2d')
      c.rotate(phase*Math.PI/16)
      for(let k=0;k<4;k++){
        c.rotate(Math.PI/2)
        rect(-3,-13,6,11,'#73adce')
      }
      c.restore()
    }
    if(type==='server') rect(x-12,y-15,6,4,phase<4?'#4ff5bb':'#417794')
    if(type==='belt') rect(x-16+phase*4,y-10,4,20,'#ede2cd99')
    if(type==='steam' && options.quality==='High') glow(x+phase,y-3*phase,6+phase*2,'#e7faff77')
  }
  if (view.vision)
    r.guards.forEach((g, i) => {
      const [a, b] = centre(g.p)
      for (const cell of views[i]) {
        const [x, y] = centre(cell)
        c.globalAlpha = 0.6 - 0.00135 * Math.hypot(x - a, y - b)
        rect(x - 24, y - 24, 48, 48, options.safe ? '#ffbd50' : '#ff384d')
        if(r.realistic && (!r.tactical || options.quality==='Low') && beam(g,cell)) {
          rect(x-24,y-24,48,48,'#ffdf9999')
          if(options.quality==='High' && grid[cell+W]) rect(x-24,y+17,48,7,'#12213877')
        }
        if (options.safe) rect(x - 9, y, 18, 3, '#fff3ba')
      }
      c.globalAlpha = 1
    })
  if(r.tactical && view.vision && options.quality!=='Low'){
    for(const g of r.guards) {
      const old=prev?.guards[g.id] || g
      if(old.d===g.d) flashlight(c,r.optical,g,old,1,options.quality)
    }
  }
  if (view.heat && !r.mode) {
    const max = Math.max(...r.weights)
    r.weights.forEach((w, i) => {
      if (!w) return
      const [x, y] = centre(i),
        f = w / max
      const scale = options.safe
        ? ['#3d54ff', '#00bbe8', '#faf37d', '#ffa84c', '#ff67ce']
        : ['#337cff', '#34e486', '#ffea5a', '#ff902e', '#ff3247']
      c.globalAlpha = ((0.37 + 0.63 * Math.sqrt(f)) * options.opacity) / 100
      rect(
        x - 23,
        y - 23,
        46,
        46,
        scale[f >= 0.99 ? 4 : f >= 0.66 ? 3 : f >= 0.35 ? 2 : f >= 0.1 ? 1 : 0],
      )
      c.globalAlpha = 1
      if (w === max) ring(i, 20, 'white', 3)
    })
  }
  if(view.heat && r.tactical && !r.mode){
    for(const route of r.escapeRoutes||[]){
      c.save()
      c.lineWidth=5
      c.strokeStyle='#81fff2'
      c.setLineDash([8,6])
      c.beginPath()
      route.forEach(p=>c.lineTo(...centre(p)))
      c.stroke()
      ring(route.at(-1),9,'#8afff1')
      c.restore()
    }
  }
  if (view.last && r.lastSeen != null) {
    const [x, y] = centre(r.lastSeen)
    c.save()
    c.translate(x, y)
    c.rotate(0.7854)
    c.strokeStyle = '#fff'
    c.lineWidth = 3
    c.strokeRect(-14, -14, 28, 28)
    c.restore()
  }
  r.guards.forEach((g, i) => {
    if (view.paths) {
      c.strokeStyle = colors[i]
      c.lineWidth = 4
      c.setLineDash([7, 6])
      c.beginPath()
      paths[i].forEach((p) => c.lineTo(...centre(p)))
      c.stroke()
      c.setLineDash([])
    }
    if (
      (view.paths || view.heat) &&
      g.target != null &&
      (view.paths || !['Patrol', 'Return'].includes(g.state))
    )
      ring(g.target, 13, colors[i], 4)
  })
  if (r.radioAt != null && r.tick - r.radioAt < 4) {
    const from = r.realistic ? r.guards[r.sender] : r.guards.find((g) => g.observed === r.radioAt)
    if (from) {
      c.strokeStyle = '#b7eaff80'
      c.lineWidth = 2
      c.setLineDash([5, 10])
      c.beginPath()
      r.guards.forEach((g) => {
        c.moveTo(...centre(from.p))
        c.lineTo(...centre(g.p))
      })
      c.stroke()
      c.setLineDash([])
    }
  }
  for (const e of r.waves)
    ring(
      e.cell,
      17 + (r.tick - e.tick + 1) * Math.min(18, e.radius * 4),
      '#ffd479aa',
    )
  if(r.aim) {
    const path=trajectory(grid,r.player,r.facing)
    for (const p of path) ring(p,p===path.at(-1)?16:4,'#ffde7d')
  }
  if(r.peek!=null) {
    for(const p of field(r.optical||grid,{p:r.peek,d:r.facing})) {
      const [x,y]=centre(p)
      rect(x-22,y-22,44,44,'#46dbff44')
    }
    ring(r.peek,19,'#65efff')
  }
  ring(map.goal, 24 + 3 * pulse, '#63ffc7aa')
}
function paintActors(r,view,t) {
  t = t*t*(3-2*t)
  if(r.tactical && view.vision && options.quality!=='Low') {
    for(const g of r.guards) {
      const old=prev?.guards[g.id] || g
      if(old.d!==g.d) flashlight(c,r.optical,g,old,t,options.quality)
    }
  }
  r.guards.forEach((g, i) => {
    const old = prev?.guards[i] ?? g
    if(r.realistic && options.quality!=='Low') {
      const [x,y]=centre(g.p),[a,b]=centre(old.p)
      c.beginPath()
      c.ellipse(a+(x-a)*t+4,b+(y-b)*t+8,20,17,0,0,Math.PI*2)
      c.fillStyle='#020b17aa'
      c.fill()
    }
    actor(g.p, old.p, g.d, old.d, t, g)
    if (g.state === 'Chase') ring(g.p, 28, '#ff4964')
  })
  actor(
    r.player,
    prev?.player ?? r.player,
    r.facing,
    prev?.facing ?? r.facing,
    t,
  )
  if(r.tactical) for(const g of r.guards){
    const [x,y]=centre(g.p), value=r.exposure[g.id]
    rect(x-22,y-29,44,6,'#081222')
    rect(x-21,y-28,42*value,4,value>=1?'#ff4559':'#ffd077')
  }
  const risk=Math.max(...r.exposure)
  if(risk) {
    c.beginPath()
    c.arc(...centre(r.player),29,-Math.PI/2,Math.PI*(risk*2-0.5))
    c.lineWidth=5
    c.strokeStyle=risk>=1?'#ff495f':'#ffdb72'
    c.stroke()
  }
  if (options.labels) {
    r.guards.forEach((g) =>
      label(
        g.p,
        'G' +
          (g.id + 1) +
          (view.small
            ? ''
            : ' ' + (g.scanning ? 'SCAN' : g.state.toUpperCase())),
        colors[g.id],
        W >= 30 || view.small,
      ),
    )
    label(r.player, 'YOU', '#75f2ff', W >= 30 || view.small)
  }
}
export function thumb(el, m, guards = null) {
  const a = el.getContext('2d'),
    s = el.width / m.width
  el.height = Math.round(s * m.height)
  a.fillStyle = '#09121e'
  a.fillRect(0, 0, el.width, el.height)
  function tile(i, color, scale = 1) {
    a.fillStyle = color
    const offset = ((1 - scale) * s) / 2
    a.fillRect(
      (i % m.width) * s + offset,
      Math.floor(i / m.width) * s + offset,
      s * scale,
      s * scale,
    )
  }
  m.grid.forEach((v, i) => {
    if (v) tile(i, v === 1 ? m.color + '66' : m.color + 'aa', 0.94)
  })
  if (guards) {
    for (const g of guards)
      for (const p of field(m.grid, g)) tile(p, '#ff556655')
    for (const g of guards) tile(g.p, '#ff626c', 1.24)
  } else {
    for (const [x, y] of m.guards) tile(y * m.width + x, '#ff6678')
    tile(m.start, '#38edff', 1.25)
    tile(m.goal, '#55ffaf', 1.25)
  }
}
