// Short, bounded particle show. Positions and gravity use CSS pixels and seconds.
function celebrate(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const rand = (min,max) => min + Math.random()*(max-min);
  let w,h,frame;
  const resize = () => {
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w*scale;
    canvas.height = h*scale;
    ctx.setTransform(scale,0,0,scale,0,0);
  };
  resize();
  window.addEventListener('resize',resize);
  const mobile = w < 700;
  const colors = ['#ffdda2','#ffb4c5','#fff9db','#ffc259'];
  const rockets = [
    [0.7,.16,.32],[1.35,.83,.28],[2.4,.72,.55],[3.3,.23,.22],
    [4.6,.91,.38],[5.7,.1,.52],[7.1,.32,.18],[8,.76,.24]
  ];
  const sparks = [];
  const petals = Array.from({length:mobile?86:180}, (_,i) => ({
    type:i%8,x:Math.random(),start:rand(.5,5.8),duration:rand(4,7),
    size:rand(5,mobile?10:14),angle:rand(0,6.28),spin:rand(-3,3),wind:rand(16,60)
  }));
  const stars = Array.from({length:mobile?42:95},()=>({
    x:Math.random(),y:Math.random(),speed:rand(.01,.045),size:rand(.6,2.4),phase:rand(0,6.28)
  }));
  // Pre-render curved petals and five-petal blossoms once per show.
  const flowers = ['#d71940','#ff657d','#ff97c5','#fffaf1'].map((color,index)=>{
    const sprite=document.createElement('canvas');
    sprite.width=sprite.height=64;
    const c=sprite.getContext('2d');
    c.translate(32,32);
    const fill=c.createLinearGradient(0,-30,0,12);
    fill.addColorStop(0,index===3?'#fff': '#ffd1d6');
    fill.addColorStop(.45,color);
    fill.addColorStop(1,index<2?'#86032a':'#ed9b84');
    c.fillStyle=fill;
    if(index<2){
      c.beginPath();c.moveTo(-23,-12);c.bezierCurveTo(-13,-34,28,-20,20,-6);
      c.quadraticCurveTo(18,13,-4,25);c.quadraticCurveTo(-25,12,-23,-12);c.fill();
    }else{
      for(let k=0;k<5;k++){
        c.beginPath();c.ellipse(0,-15,10,15,0,0,Math.PI*2);c.fill();c.rotate(Math.PI*2/5);
      }
      c.fillStyle='#e4a32e';c.beginPath();c.arc(0,0,5,0,Math.PI*2);c.fill();
    }
    return sprite;
  });
  function line(x,y,u,v,color,width) {
    ctx.strokeStyle=color; ctx.lineWidth=width;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
  }
  function firework(x,y,color) {
    const count=mobile?44:74;
    for(let i=0;i<count;i++){
      const angle=i*2*Math.PI/count+rand(-.04,.04);
      const speed=Math.min(w*.29,h*.26)*rand(.45,1.35);
      sparks.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
        color:i%4?color:'#fff8cb',age:0,life:rand(.95,1.8)});
    }
  }
  function stop(){
    cancelAnimationFrame(frame);
    window.removeEventListener('resize',resize);
    ctx.clearRect(0,0,w,h);
  }
  const start=performance.now();
  let last=start;
  function draw(now){
    const t=(now-start)/1000;
    if(t>14)return stop();
    frame=requestAnimationFrame(draw);
    if(now-last<30)return;
    const dt=Math.min(.08,(now-last)/1000);
    last=now;
    ctx.clearRect(0,0,w,h);
    for(const s of stars){
      ctx.globalAlpha=(.5+.45*Math.sin(s.phase+t*2))*Math.min(1,(14-t)/2);
      const x=s.x*w,y=((s.y-t*s.speed+1)%1)*h;
      ctx.fillStyle='#ffdf99';ctx.fillRect(x,y,s.size,s.size);
      if(s.size>2){ctx.fillRect(x-3,y,8,1);ctx.fillRect(x,y-3,1,8)}
    }
    ctx.globalAlpha=1;
    for(const rocket of rockets){
      const [at,x,y]=rocket;
      if(rocket.done||t<at)continue;
      const progress=(t-at)/.75;
      if(progress>=1){
        rocket.done=true;
        firework(x*w,y*h,colors[rockets.indexOf(rocket)%4]);
      }else{
        const top=h*(y+(1-y)*(1-progress)**2);
        line(x*w,top,x*w,top+18*(1-progress),'#ffda8b',1.6);
      }
    }
    ctx.globalCompositeOperation='lighter';
    for(let i=sparks.length-1;i>=0;i--){
      const p=sparks[i];
      p.age+=dt;
      if(p.age>=p.life){sparks.splice(i,1);continue}
      p.vx*=Math.exp(-1.2*dt);p.vy=p.vy*Math.exp(-1.2*dt)+65*dt;
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      ctx.globalAlpha=Math.sqrt(1-p.age/p.life)*.9;
      line(p.x,p.y,p.x-p.vx*.12,p.y-p.vy*.12,p.color,1.6);
      ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,1.9,1.9);
    }
    ctx.globalCompositeOperation='source-over';
    for(const p of petals){
      const u=(t-p.start)/p.duration;
      if(u<0||u>1)continue;
      const x=w*p.x+Math.sin(p.angle+t*1.5)*p.wind;
      const y=(h+70)*(.78*u+.22*u*u)-35;
      ctx.save();
      ctx.globalAlpha=Math.abs(x-w/2)<Math.min(w*.34,340) ? .48 : .95;
      ctx.translate(x,y);ctx.rotate(p.angle+p.spin*t);ctx.scale(1,.68+.31*Math.cos(t*4+p.angle));
      const r=p.size;
      if(p.type<4)ctx.drawImage(flowers[p.type],-r,-r,2*r,2*r);
      else{ctx.fillStyle=p.type%2?'#ffdf77':'#e5ac38';ctx.fillRect(-r*.18,-r*.48,r*.36,r)}
      ctx.restore();
    }
  }
  frame=requestAnimationFrame(draw);
  return stop;
}
