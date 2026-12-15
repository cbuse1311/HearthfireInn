let windGain;
const ctx=document.querySelector('canvas').getContext('2d');
const {sin,cos,random}=Math;
const blades=[];

for(let i=0;i<17500;i++){
    const x=random()*1700-40,y=500+random()*485,d=(y-480)/460;
    const path=1220-(y-460)*1.1+24*sin(y/46);
    if(y<690-.14*x || Math.abs(x-path)<40+55*d || x<320&&y>780 || x>1400&&y>760) continue;
    blades.push([x,y,d,(10+random()*63)*d,random()*6]);
}
const colors=['#35271954','#88704577','#ecd59d73','#d2ae7066'];

// Soft-edged banks of vapor, each assembled once from many small eddies.

function vapor(){
    const c=document.createElement('canvas');c.width=900;c.height=230;
    const g=c.getContext('2d');
    for(let i=0;i<650;i++){
        let u=random(),x=110+680*u,y=115+20*sin(u*10)+(random()-.5)*75*sin(u*Math.PI);
        let r=10+random()*84;
        let a=g.createRadialGradient(x,y,0,x,y,r);
        a.addColorStop(0,'rgba(228,236,242,'+.058*sin(u*Math.PI)+')');
        a.addColorStop(1,'rgba(228,236,242,0)');
        g.fillStyle=a;g.fillRect(x-r,y-r,2*r,2*r);
    }
    return c;
}
const mist=Array.from({length:10},vapor);

// A fleeting profile traced in the leading edge of a gust.
const portrait=new Image();
const veil=document.createElement('canvas');veil.width=768;veil.height=512;

portrait.onload=()=>{
    const g=veil.getContext('2d');
    g.drawImage(portrait,0,0,768,512);
    g.globalCompositeOperation='destination-in';
    for(const [w,h,edge] of [[768,0,.04],[0,512,.11]]){
        const mask=g.createLinearGradient(0,0,w,h);
        mask.addColorStop(0,'transparent');mask.addColorStop(w?.29:.18,'white');
        mask.addColorStop(1-edge,'white');mask.addColorStop(1,'transparent');
        g.fillStyle=mask;g.fillRect(0,0,768,512);
    }
};
portrait.src="images/cathy.png";

function showCathy(time){
    const phase=(time+5)%8;
    if(phase>=5)return;
    ctx.save();
    ctx.globalAlpha=.34*sin(Math.PI*phase/5)**2;
    ctx.drawImage(veil,-295+phase*176,367-phase*23+12*sin(time*2),540,360);
    ctx.restore();
}
let t=0,last=0,drift=0;

function frame(now){
    requestAnimationFrame(frame);
    if(now-last<30)return;
    const dt=Math.min(.08,(now-last)/1000);last=now;t+=dt;
    if(begin!==null){
        const elapsed=(now-begin)/1000;
        journey(elapsed);
        if(elapsed>=5)return;
    }
    const gust=1+.35*sin(t*1.4)+.23*sin(t*2.3);
    drift+=dt*gust;
    ctx.clearRect(0,0,1672,940);
    colors.forEach((color,k)=>{
        ctx.strokeStyle=color;ctx.lineWidth=1.1;ctx.beginPath();
        for(let i=k;i<blades.length;i+=4){
            const [x,y,d,h,p]=blades[i];
            const wave=sin(t*3.7-x*.016+y*.032)+.35*sin(p+t*6);
            const bend=.53+.2*gust+.15*wave;
            ctx.moveTo(x,y);ctx.quadraticCurveTo(x+h*.18,y-h*.49,x+h*bend,y-h*(1.16-.7*bend));
        }
        ctx.stroke();
    });
    mist.forEach((cloud,i)=>{
        const x=(drift*(58+13*i)+i*827)%3000-1150;
        const y=510+i*36-.105*x+18*sin(i+t*.8);
        ctx.save();ctx.translate(x,y);ctx.rotate(-.09);
        ctx.globalAlpha=.31+.09*sin(i+t);
        ctx.drawImage(cloud,0,-100,960+i*24,125+i*14);ctx.restore();
    });
    if(begin===null)showCathy(t);
}
requestAnimationFrame(frame);

// Filtered noise with slowly changing resonances.
let audio;

function startWind(){
    if(!audio){
        audio=new AudioContext();
        const buffer=audio.createBuffer(1,audio.sampleRate*9,audio.sampleRate);
        const samples=buffer.getChannelData(0);
        for(let i=0;i<samples.length;i++)samples[i]=random()*2-1;
        const source=audio.createBufferSource();source.buffer=buffer;source.loop=true;
        windGain=audio.createGain();windGain.gain.value=0;windGain.gain.linearRampToValueAtTime(.48,audio.currentTime+2);
        windGain.connect(audio.destination);
        for(const [hz,q,rate] of [[185,.8,.16],[438,17,.095],[780,6,.23],[1590,2,.12]]){
            const filter=audio.createBiquadFilter();filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q;
            const lfo=audio.createOscillator(),depth=audio.createGain();lfo.frequency.value=rate;depth.gain.value=hz*.26;
            lfo.connect(depth).connect(filter.frequency);lfo.start();source.connect(filter).connect(windGain);
        }
        source.start();
    }
    if(audio.state!=='running')audio.resume().catch(()=>{});
}
for(const event of ['click','keydown','touchend'])document.addEventListener(event,startWind);
startWind();
const get=id=>document.getElementById(id);
const spirit=get('spirit').getContext('2d');
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
let begin=null;

get('house').onclick=()=>{
    if(begin!==null)return;
    begin=performance.now();
    get('house').hidden=true;
    if(audio){audio.resume().catch(()=>{});soundtrack()}
};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&begin!==null)location.reload()});

function journey(s){
    const a=ease(s/5.3), b=ease((s-3.1)/1.9), c=ease((s-5.3)/3);
    const out=get('outside').style, glass=get('glass').style;
    out.transform='translate('+(-28.8*a)+'%,'+(6.4*a)+'%) scale('+Math.pow(12,a)+')';
    out.filter='blur('+(ease((s-2)/2)*1.4)+'px)';
    out.opacity=1-b;
    get('room').style.opacity=b;
    glass.opacity=b*(1-ease((s-6.4)/1.7));
    glass.transform='scale('+(1+.04*b+2.4*c)+')';
    spirit.clearRect(0,0,1672,940);
    // Start the movie only after Cathy's indoor apparition has fully dissolved.
    if (s >= 15.1 && !awakeningStarted) startAwakening();
    if (closingStart !== null && s >= closingStart) writeClosingLine(s - closingStart);
    if(s<4){
        spirit.globalAlpha=.36*sin(Math.PI*s/4)**2;
        spirit.drawImage(veil,-540+s*390,360-42*s,660,440);
    }
    if(s>8&&s<15) passage((s-8)/7);
}

// Only the indoor apparition uses this separate smoke layer.
const dissolve=document.createElement('canvas');
dissolve.width=768;dissolve.height=512;
const fog=dissolve.getContext('2d');
const puff=document.createElement('canvas');
puff.width=puff.height=128;
const brush=puff.getContext('2d');
const soft=brush.createRadialGradient(64,64,0,64,64,64);
soft.addColorStop(0,'#e4eafa');soft.addColorStop(.48,'rgba(206,220,240,.36)');
soft.addColorStop(1,'rgba(190,210,231,0)');
brush.fillStyle=soft;brush.fillRect(0,0,128,128);

function passage(p){
    const x=-140+1240*p-155*ease((p-.53)/.44);
    const y=390-135*sin(p*Math.PI)+98*p;
    const arrival=ease(p*3), melt=ease((p-.42)/.34);
    spirit.save();
    spirit.globalAlpha=.29*arrival*(1-melt);
    spirit.drawImage(mist[2],x-1026,y-202.5,1242,391.5);
    // Dissolve from the leading edge back through her hair, without scaling.
    fog.globalCompositeOperation='source-over';
    fog.clearRect(0,0,768,512);fog.drawImage(veil,0,0);
    const edge=1020-1270*melt;
    const mask=fog.createLinearGradient(edge-220,0,edge+220,0);
    mask.addColorStop(0,'white');mask.addColorStop(1,'transparent');
    fog.globalCompositeOperation='destination-in';fog.fillStyle=mask;fog.fillRect(0,0,768,512);
    spirit.globalAlpha=.49*arrival;
    spirit.drawImage(dissolve,x-608.85,y-189,648,432);
    // Staggered trails peel off at the moving boundary and converge at the bodice.
    for(let j=0;j<9;j++){
        for(let i=0;i<92;i++){
            const f=i/91, birth=.444+.30*f+.008*sin(j*13+i*.29);
            const u=(p-birth)/(.238+.012*cos(j*3));
            if(u<=0||u>=1)continue;
            const q=u*u*(2-u), spread=1-q;
            const bx=-140+1240*birth-155*ease((birth-.53)/.44);
            const by=390-135*sin(birth*Math.PI)+98*birth;
            const sx=bx-445*ease(f), sy=by+55*sin(j*4+f*6)+30*cos(j*9);
            const curl=sin(8*q-17*p+j*1.7+f*5);
            const px=sx*spread+1080*q+spread*15*curl;
            const py=sy*spread+525*q+sin(Math.PI*q)*(36*curl-47+19*cos(j+q*9));
            const r=(24+17*spread+10*sin(j*9+f*13))*(1-.76*q);
            spirit.globalAlpha=.023*ease(u/.24)*(1-ease((u-.74)/.26));
            spirit.drawImage(puff,px-2*r,py-r,4*r,2*r);
        }
    }
    spirit.restore();
}

// The same cues drive the pen sounds and the writing on the wall.
const closingLine = "More to come...";
const penTimes = [0,.38,.60,.78,1,1.21,1.45,1.68,1.95,2.16,2.40,2.76,3.28,3.69,4.10];
let closingStart = null;
let awakeningStarted = false;
let awakeningFinished = false;
let awakeningTimeout;
let playClosingSounds = () => {};
let playAwakeningWriting = () => {};

// The muted inline movie can start automatically, even after the initial click
// is no longer a browser user-activation event.
function startAwakening() {
    awakeningStarted = true;
    const video = get('awakening');
    video.muted = true;
    video.defaultMuted = true;

    function finish(success) {
        if (awakeningFinished) return;
        awakeningFinished = true;
        clearTimeout(awakeningTimeout);
        if (!success) {
            video.pause();
            video.classList.remove('is-playing');
        }
        // Preserve the final video frame on success; fall back to the still on error.
        const pause = .75;
        closingStart = (performance.now() - begin) / 1000 + pause;
        playClosingSounds(pause);
    }

    video.addEventListener('playing', () => {
        if (awakeningFinished) return;
        video.classList.add('is-playing');
        playAwakeningWriting();
    }, { once: true });
    video.addEventListener('ended', () => finish(true), { once: true });
    video.addEventListener('error', () => finish(false), { once: true });

    // A missing or stalled movie must never prevent the closing message.
    awakeningTimeout = setTimeout(() => finish(false), 20000);
    if (video.error) {
        finish(false);
        return;
    }
    video.play().catch(() => finish(false));
}

function writeClosingLine(seconds) {
    spirit.save();
    spirit.font = '58px "Segoe Script", "Snell Roundhand", "Apple Chancery", "URW Chancery L", cursive';
    spirit.fillStyle = '#ebd5ad';
    spirit.shadowColor = 'rgba(20,12,7,.85)';
    spirit.shadowBlur = 5;
    const width = spirit.measureText(closingLine).width;
    spirit.translate(462, 348);
    spirit.rotate(-0.035);
    spirit.scale(Math.min(1, 570 / width), 1);
    // Reveal the full line through a moving clip so the letters never shift.
    for (let i = 0; i < closingLine.length; i++) {
        const age = seconds - penTimes[i];
        if (age < 0) break;
        const left = spirit.measureText(closingLine.slice(0, i)).width;
        const right = spirit.measureText(closingLine.slice(0, i + 1)).width;
        const progress = ease(age / (i >= 12 ? .11 : .19));
        if (i === closingLine.length - 1 && progress === 1) continue;
        if (progress < 1 || seconds < penTimes[i + 1]) {
            spirit.beginPath();
            spirit.rect(-width/2 - 28, -110, 28 + left + (right-left)*progress, 170);
            spirit.clip();
            break;
        }
    }
    spirit.globalAlpha = .92 * ease(seconds / .34);
    spirit.fillText(closingLine, -width/2, 0);
    spirit.restore();
}

function soundtrack(){
    const start=audio.currentTime;
    const gain=windGain.gain;
    gain.cancelScheduledValues(start);gain.setValueAtTime(gain.value,start);
    for(const [sec,v] of [[3,.72],[6,.31],[8,.085],[12,.2],[14.8,0]])gain.linearRampToValueAtTime(v,start+sec);
    const data=audio.createBuffer(1,audio.sampleRate*4,audio.sampleRate);
    const samples=data.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=random()*2-1;
    function noise(time,duration,hz,level,type='bandpass'){
        const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),amp=audio.createGain();
        src.buffer=data;filter.type=type;filter.frequency.value=hz;
        src.connect(filter).connect(amp).connect(audio.destination);
        const at=start+time;
        amp.gain.setValueAtTime(0,at);
        amp.gain.linearRampToValueAtTime(level,at+duration*.14);
        amp.gain.exponentialRampToValueAtTime(.0001,at+duration);
        src.start(at,random());src.stop(at+duration);
    }
    for(let i=6;i<14.3;i+=.15+random()*.28){
        noise(i,Math.min(.76,14.8-i),260,.09,'lowpass');
        noise(i,.035,700+random()*1200,.022);
    }
    function writing(at){
        for(let j=0;j<11;j++){
            const len=.05+random()*.13;
            noise(at,len,2300+random()*1700,.025+random()*.035);
            at+=len*.82;
        }
    }
    writing(8);writing(10);
    // Synchronize the remaining pen sounds to actual media playback, rather
    // than a fixed clock that can get out of step when the video buffers.
    playAwakeningWriting = () => writing(audio.currentTime - start + .25);
    playClosingSounds = delay => {
        const closingCue = audio.currentTime - start + delay;
        penTimes.forEach((offset, i) => {
            if (closingLine[i] === " ") return;
            const at = closingCue + offset;
            noise(at, i >= 12 ? .065 : .17, 3100, .045);
            if (i < 12) noise(at + .075, .095, 3700, .027);
        });
    };
}
