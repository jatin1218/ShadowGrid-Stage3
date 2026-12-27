// Original top-down sprites. Eight phases share cached vector artwork.
const atlas=new Map()
export function operative(ctx,color,id,phase,crouch) {
  const key=[color,id,phase,crouch].join()
  let sprite=atlas.get(key)
  if(!sprite) {
    sprite=document.createElement('canvas')
    sprite.width=sprite.height=144
    const c=sprite.getContext('2d')
    c.scale(2,2)
    c.translate(36,36)
    const stride=Math.sin(phase*Math.PI/4)*(crouch?5:10)
    const box=(x,y,w,h,r,col)=>{
      c.fillStyle=col
      c.beginPath()
      c.roundRect(x,y,w,h,r)
      c.fill()
    }
    const ink='#07111b', uniform=id<0?'#12657b':'#35485a'
    for(const side of [-1,1]){
      const swing=stride*side
      box(-13+swing,side*7-5,21,10,5,ink)
      box(-6+swing,side*7-4,12,8,4,'#617480')
      box(-10-swing*.35,side*15-5,20,10,5,ink)
      box(-8-swing*.35,side*15-4,15,8,4,uniform)
      box(-4-swing*.35,side*15-4,6,8,1,color)
      box(4-swing*.6,side*14-4,13,8,4,'#142532')
      box(13-swing*.6,side*13-3,6,6,3,'#a99078')
    }
    box(-17,-13,30,26,8,ink)
    box(-15,-11,25,22,6,uniform)
    box(-18,-9,9,18,3,'#192a32')
    for(let y of [-7,0,6]) box(-17,y,7,2,1,'#537182')
    box(-13,-10,3,20,1,color)
    box(-8,-10,21,20,9,ink)
    box(-7,-9,17,18,8,id<0?'#248aa1':'#637a8b')
    box(-5,-8,11,4,2,'#bad6de99')
    box(4,-9,9,18,4,'#061728')
    box(7,-7,4,14,2,color)
    box(9,-5,2,7,1,'#efffff')
    for(let y of [-11,8]) box(-3,y,8,4,2,'#162c3b')
    if(id>=0) {
      box(13,7,12,5,2,'#152939')
      box(23,7,3,5,1,'#fff0c1')
    }
    c.fillStyle=color
    c.beginPath()
    c.moveTo(20,-5); c.lineTo(30,0); c.lineTo(20,5); c.fill()
    atlas.set(key,sprite)
  }
  ctx.drawImage(sprite,-36,-36,72,72)
}
