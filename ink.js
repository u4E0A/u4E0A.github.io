/* The linework is a still print. Only the sky and the low mist have a clock. */
(() => {
  'use strict'
  const canvas=document.getElementById('ink')
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const ctx=canvas.getContext('2d')
  const landscape=document.createElement('canvas')
  const paper=getComputedStyle(document.body).backgroundColor
  const {sin,cos,exp,pow,min,max,PI,floor}=Math
  const clamp=x=>min(1,max(0,x))
  const ease=x=>clamp(x)**2*(3-2*clamp(x))
  const riseTime=6.5
  let time=motion.matches ? riseTime : 0
  let visible=true, last=null, frame=0
  let w=0,h=0,mobile=false,safeLeft=0
  const peaks=[
    [[-.04,.33,.17],[.17,.19,.11],[.36,.13,.115],[.48,.23,.10],[.545,.196,.092],[.77,.38,.14],[.92,.28,.091],[1.04,.21,.14]],
    [[-.013,.28,.12],[.167,.219,.09],[.255,.18,.11],[.489,.17,.126],[.61,.17,.11],[.708,.275,.078],[.78,.484,.092],[.902,.17,.1],[1.02,.39,.122]],
    [[-.008,.2,.082],[.096,.28,.103],[.215,.21,.14],[.34,.126,.12],[.567,.11,.091],[.702,.21,.128],[.884,.345,.114],[1.04,.28,.148]]
  ]
  const pens=['93,130,216','10,58,204','22,59,185']
  const density=[34,73,58]
  const points=new Float32Array(512)
  let seed=0x4e0a
  for(let i=0;i<512;++i){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    points[i]=seed/2147483648-1
  }
  const noise=x=>{
    const j=floor(x), f=x-j
    return points[j&511]+(points[(j+1)&511]-points[j&511])*f*f*(3-2*f)
  }
  // Trace a fixed cross-section of the 0x4E0A height field once per canvas size.
  function trace(ctx,layer){
    const section=4.6
    const base=[.636,.765,.874][layer]
    const pen=pens[layer], count=mobile ? Math.round(density[layer]*.74) : density[layer]
    const columns=min(780,Math.ceil(w/(mobile ? 1.55 : 2.4)))
    const values=new Float32Array(columns+1), wind=new Float32Array(columns+1)
    const landscape=peaks[layer]
    const shift=.007*sin(section*.73+layer*2)
    const spread=sin(.78*section+layer)
    for(let i=0;i<=columns;i++){
      const u=i/columns
      wind[i]=sin(7*u+section*.4+layer)
      const s=u+shift+.007*sin(u*16+section*.91+layer)
      let peak=0
      for(let k=0;k<landscape.length;k++){
        const [at, height, width]=landscape[k]
        const d=(s-at)/width
        peak+=height*exp(-d*d)
      }
      values[i]=peak*(.95+.046*cos(section*.88+s*14+layer)+.092*noise(s*20+layer*29)+.048*noise(s*51+layer*12)+.016*noise(s*148)+.005*noise(s*355))
    }
    for(let n=0;n<count;n++){
      const z=n/(count-1), fade=pow(1-z,1.15)
      const retreat=(.72+.28*layer)*z
      const baseY=base+z*(.938-base), flow=.2+.8*sin(PI*z)
      const wobble=cos(section*.88-6*z+layer)
      const alpha=(.66+.18*cos(4*z+layer)+.09*sin(z*15+section))*(1-pow(z,3.5))
      const dx=(.063+.014*spread)*sin(z*PI*.93)*cos(layer*3.1)
      ctx.beginPath()
      for(let i=0;i<=columns;i++){
        const u=i/columns
        const x=u+dx*wind[i]+.041*retreat*wobble
        const j=clamp(x)*columns, jj=min(columns-1,floor(j))
        const hill=values[jj]+(values[jj+1]-values[jj])*(j-jj)
        const rough=.021*noise(x*26+layer*19+3.9*z+section*.16)+.009*noise(x*91+layer*11+1.4*z)+.003*noise(x*228)
        const eddy=sin(25*x-7*z+section*.78)
        const swell=(.036*eddy+.022*sin(41*x+5*z-section*.64))*flow
        const raw=baseY-fade*(hill+rough+swell)
        // Keep the skyline clear of the introduction.
        const limit=.032+.282*clamp((.68-u)*6)
        const y=raw<limit+.12 ? limit+.12*exp((raw-limit-.12)/.12) : raw
        if(i===0)ctx.moveTo(0,y*h)
        else ctx.lineTo(u*w,y*h)
      }
      // An opaque back ridge hides the birds until they clear the skyline.
      if(n===0){
        ctx.save()
        ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.closePath()
        ctx.fillStyle=paper
        ctx.fill()
        ctx.restore()
        continue
      }
      ctx.strokeStyle='rgba('+pen+','+clamp(alpha)+')'
      ctx.lineWidth=(mobile ? .79 : 1.04)*(.87+.12*cos(n*2))
      if(n%9===2)ctx.setLineDash([.6,2.2])
      ctx.stroke()
      if(n%9===2)ctx.setLineDash([])
    }
  }

  function drawLandscape(){
    const layer=landscape.getContext('2d')
    layer.setTransform(ctx.getTransform())
    layer.lineJoin='round'
    for(let i=0;i<3;i++)trace(layer,i)
    const fade=layer.createLinearGradient(0,h*.75,0,h*.933)
    fade.addColorStop(0,'rgba(0,0,0,0)')
    fade.addColorStop(1,'rgba(0,0,0,1)')
    layer.globalCompositeOperation='destination-out'
    layer.fillStyle=fade
    layer.fillRect(0,h*.75,w,h*.25)
  }

  // Staggered flights leave stretches of empty sky between groups.
  const flocks=[
    {at:0,  from:.415, travel:17,   count:3},
    {at:28, from:.372, travel:18.5, count:2},
    {at:59, from:.445, travel:16.5, count:4}
  ]
  // Delay, relative wingspan, elevation, phase.
  const birds=[[0,1,0,.3],[1.08,.81,.031,2.1],[2.04,.68,-.008,4.2],[3.42,.78,.019,1.2]]
  function flight(t,flock){
    const start=max(safeLeft+.022,flock.from-(mobile ? .09 : 0))
    const wing=min(13,max(6.5,w*.0096))
    ctx.fillStyle='#223e8b'
    for(let i=0;i<flock.count;i++){
      const [delay,size,offset,seed]=birds[i]
      const age=t-delay
      const progress=age/flock.travel
      if(progress<0||progress>1)continue

      // Start below the rear ridge, gain height, then glide above the right peaks.
      const x=start+(1.06-start)*progress
      const lift=1-(1-clamp(progress/.32))**2.6
      const phase=seed+flock.at*.37
      const glide=mobile
        ? .025+.044*(1-ease((x-.445)/.225))+.015*ease((x-.79)/.22)
        : -.048+.137*(1-ease((x-.49)/.26))+.074*ease((x-.77)/.24)
      const path=glide+offset+.009*sin(age*.96+phase)+.006*cos(age*.49+seed)
      const stroke=age*(6.9+.34*i)+phase
      const power=.17+.83*max(1-lift,ease(.52+.62*cos(age*1.09+phase)))
      const beat=power*sin(stroke)
      const y=.56+(path-.56)*lift+beat*.003
      const scale=wing*size*(.58+.42*ease(progress/.25)-.18*ease((progress-.74)/.26))
      ctx.save()
      ctx.translate(x*w,y*h)
      ctx.rotate(-.22*(1-lift)+.12*sin(age*.76+phase))
      ctx.scale(scale*(1-.1*beat*beat),scale)

      // The wrist leads the wingtips on each stroke, with glides between beats.
      const tip=.39+.59*beat, wrist=.37+.25*power*sin(stroke+.87)
      ctx.beginPath()
      ctx.moveTo(-1,-tip*.84)
      ctx.quadraticCurveTo(-.51,-wrist,-.015,-.065)
      ctx.quadraticCurveTo(.45,-wrist*1.28,1,-tip)
      ctx.quadraticCurveTo(.51,-wrist*1.02,.035,.145)
      ctx.quadraticCurveTo(-.5,-wrist*.72,-1,-tip*.84)
      ctx.fill()
      ctx.restore()
    }
  }
  function sky(t){
    const rise=1-(1-clamp(t/riseTime))**2
    ctx.beginPath()
    ctx.fillStyle='#f45a34'
    ctx.arc(w*(.605+.013*rise),h*(.444-.266*rise),h*.055,0,2*PI)
    ctx.fill()
    const cycle=t%88
    for(const flock of flocks){
      const elapsed=cycle-flock.at
      if(elapsed>=0&&elapsed<=flock.travel+birds[flock.count-1][0])flight(elapsed,flock)
    }
  }

  // Pre-render two layers of mist. Only the layers drift, never the linework.
  const mistTop=.49, mistDepth=.41
  function mistSheet(wisps){
    const sheet=document.createElement('canvas')
    const width=sheet.width=1440, height=sheet.height=160
    const layer=sheet.getContext('2d')
    layer.fillStyle=paper
    layer.fillRect(0,0,width,height)
    const pixels=layer.getImageData(0,0,width,height)
    const alpha=new Float32Array(width*height)
    for(const [mid,level,radius,thickness,strength] of wisps){
      const seed=mid*87+level*133
      for(let col=Math.floor((mid-radius)*width);col<(mid+radius)*width;col++){
        const u=col/width, d=(u-mid)/radius
        const edge=clamp(1-d*d)
        const ripple=noise(seed+u*26)+.39*noise(seed+u*71)+.12*noise(seed+u*169)
        const center=level+.011*ripple+.012*sin(seed+4*d)
        const reach=thickness*(.8+.3*noise(seed+u*42)+.16*noise(seed+u*113))*edge
        if(reach<=0)continue
        const x=(col+width)%width
        const y=(center-mistTop)*height/mistDepth, r=reach*height/mistDepth
        for(let row=max(0,Math.ceil(y-r));row<min(height,y+r);row++){
          const z=(row-y)/r, k=row*width+x
          alpha[k]+=(1-alpha[k])*strength*edge*(1-z*z)**2
        }
      }
    }
    for(let i=0;i<alpha.length;i++)pixels.data[4*i+3]=Math.round(255*alpha[i])
    layer.putImageData(pixels,0,0)
    return sheet
  }
  const haze=[
    [mistSheet([
      [.04,.647,.159,.045,.83],[.104,.624,.088,.025,.6],
      [.324,.572,.155,.043,.76],[.256,.608,.1,.019,.64],
      [.573,.652,.195,.059,.87],[.632,.613,.088,.019,.57],
      [.851,.582,.137,.047,.79],[.776,.601,.101,.027,.64]
    ]),.012],
    [mistSheet([
      [.172,.738,.207,.073,.91],[.101,.699,.09,.023,.76],
      [.386,.795,.173,.055,.82],[.502,.734,.111,.028,.81],
      [.746,.717,.188,.068,.91],[.677,.686,.104,.023,.7],
      [.938,.785,.144,.043,.86]
    ]),.018]
  ]
  function mist(t){
    for(const [sheet,speed] of haze){
      const offset=(t*speed)%1
      const lift=.006*sin(2*PI*offset*3+speed*310)
      for(const edge of [offset-1,offset]){
        ctx.drawImage(sheet,w*edge,h*(mistTop+lift),w,h*mistDepth)
      }
    }
  }

  function paint(){
    if(!w||!h)return
    ctx.save()
    ctx.resetTransform()
    ctx.clearRect(0,0,canvas.width,canvas.height)
    ctx.restore()
    sky(time)
    ctx.save()
    ctx.resetTransform()
    ctx.drawImage(landscape,0,0)
    ctx.restore()
    mist(time)
  }
  function resize(){
    const box=canvas.parentElement.getBoundingClientRect()
    const fullHeight=canvas.getBoundingClientRect().height
    if(!box.width||!box.height)return
    w=box.width;h=box.height
    const intro=document.querySelector('.lead p').getBoundingClientRect()
    const note=document.getElementById('explanation').getBoundingClientRect()
    safeLeft=intro.bottom>box.top ? (max(intro.right,note.right)-box.left)/w : 0
    mobile=w<=720
    const scale=min(2.5,max(1.5,devicePixelRatio))
    canvas.width=landscape.width=Math.round(w*scale)
    canvas.height=landscape.height=Math.round(fullHeight*scale)
    const sy=canvas.height/fullHeight
    ctx.setTransform(canvas.width/w,0,0,sy,0,(fullHeight-h)*sy)
    drawLandscape()
    paint()
  }
  function queue(){
    if(!motion.matches && visible && !document.hidden){
      if(!frame)frame=requestAnimationFrame(tick)
    }else{
      cancelAnimationFrame(frame)
      frame=0
      last=null
    }
  }
  function tick(now){
    frame=0
    if(last===null)last=now
    if(now-last>=32){
      time+=min(.25,(now-last)/1000)
      last=now
      paint()
    }
    queue()
  }
  motion.addEventListener('change',()=>{
    if(motion.matches){
      time=max(time,riseTime)
      paint()
    }
    queue()
  })
  document.addEventListener('visibilitychange',queue)
  window.addEventListener('pageshow',queue)
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;queue()}).observe(canvas)
  new ResizeObserver(resize).observe(canvas)
  resize()
  queue()
})()
