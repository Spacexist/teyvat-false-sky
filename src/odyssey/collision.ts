import type {Vector3} from 'three'

/**
 * Static broad phase for the flight body and the many samples along a
 * camera arm. A miss can bypass the exact solver. On a hit, run the whole
 * solver in authoring order so one correction may still enter another cell.
 */
export class CollisionCells {
  private readonly cells=new Map<number,number[]>()
  constructor(private readonly size=10){}
  private key(x:number,z:number){return x*65536+z}

  cover(x0:number,y0:number,z0:number,x1:number,y1:number,z1:number){
    // Include points on cell boundaries despite local/world round-off.
    const eps=1e-5
    x0-=eps;y0-=eps;z0-=eps;x1+=eps;y1+=eps;z1+=eps
    const east=Math.floor(x1/this.size),south=Math.floor(z1/this.size)
    for(let i=Math.floor(x0/this.size);i<=east;i++){
      for(let j=Math.floor(z0/this.size);j<=south;j++){
        const id=this.key(i,j)
        let bounds=this.cells.get(id)
        if(!bounds){bounds=[];this.cells.set(id,bounds)}
        bounds.push(x0,y0,z0,x1,y1,z1)
      }
    }
  }

  near({x,y,z}:Vector3){
    const list=this.cells.get(this.key(Math.floor(x/this.size),Math.floor(z/this.size)))
    if(list)for(let i=0;i<list.length;i+=6){
      if(y>=list[i+1]&&y<=list[i+4]&&x>=list[i]&&x<=list[i+3]&&z>=list[i+2]&&z<=list[i+5])return true
    }
    return false
  }
}
