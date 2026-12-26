import { readFileSync, writeFileSync } from "node:fs";
const src = JSON.parse(readFileSync("d:/Game of Thrones Campaign/scripts/source/westeros-source.json", "utf8"));
// region: default side, then "place=House[:side]" ; place may be @lon,lat
const R = {
  "The North": ["U", "Winterfell=Stark*|White Harbor=Manderly|The Dreadfort=Bolton|Karhold=Karstark|Last Hearth=Umber|Deepwood Motte=Glover|@10.52,32.0=Mormont|Barrowton=Dustin|Torrhen's Square=Tallhart|Hornwood=Hornwood|Cerwyn=Cerwyn|Widow's Watch=Flint|Flint's Finger=Flint|Greywater Watch=Reed|Oldcastle=Locke|Ramsgate=Woolfield"],
  "The Gift": ["N", "Castle Black=Night's Watch"],
  "The Vale": ["U", "The Eyrie=Arryn*|Gulltown=Grafton|Runestone=Royce|Redfort=Redfort|Ironoaks=Waynwood|Heart's Home=Corbray|Longbow Hall=Hunter|Strongsong=Belmore|Old Anchor=Melcolm|Snakewood=Lynderly|Coldwater=Coldwater|Sisterton=Sunderland"],
  Riverlands: ["U", "Riverrun=Tully*|The Twins=Frey|Seagard=Mallister|Raventree Hall=Blackwood|Stone Hedge=Bracken|Harrenhal=Strong:G|Darry=Darry|Maidenpool=Mooton|Acorn Hall=Smallwood|Pinkmaiden=Piper|Wayfarer's Rest=Vance|Lort Harroway's Town=Roote"],
  "The Iron Islands": ["U", "Pyke=Greyjoy*|Ten Towers=Harlaw|Pebbleton=Merlyn|Castle Goodbrother=Goodbrother"],
  "The Westerlands": ["G", "Lannisport=Lannister*|Golden Tooth=Lefford|The Crag=Westerling|Ashemark=Marbrand|Castamere=Reyne|Tarbeck Hall=Tarbeck|Crakehall=Crakehall|Cornfield=Swyft|Silverhill=Serrett|Hornvale=Brax|Deep Den=Lydden|Sarsfield=Sarsfield|Kayce=Kenning|Feastfires=Prester|Banefort=Banefort|Faircastle=Farman"],
  Crownsland: ["U", "King's Landing=Crown*:G|Dragonstone=Targaryen*:B|@23.55,6.6=Velaryon:B|@25.4,8.8=Celtigar:B|Duskendale=Darklyn:B|Rook's Rest=Staunton:B|Sharp Point=Bar Emmon:B|Stonedance=Massey:B|Rosby=Rosby|Stokeworth=Stokeworth|Hayford Castle=Hayford:B|Antlers=Buckwell|Dyre Den=Brune|The Whispers=Crabb"],
  Stormlands: ["U", "Storm's End=Baratheon*|Bronzegate=Buckler|Evenfall Hall=Tarth|Nightsong=Caron|Blackhaven=Dondarrion|Griffin's Roost=Connington|Crow's Nest=Morrigen|Stonehelm=Swann|Mistwood=Mertyns|Rain House=Wylde|Greenstone=Estermont|Haystack Hall=Errol|Felwood=Fell|Parchments=Penrose|Grandview=Grandison|Fawnton=Cafferen"],
  "The Reach": ["U", "Highgarden=Tyrell*|Oldtown=Hightower:G|Honeyholt=Beesbury:B|Bitterbridge=Caswell:B|Horn Hill=Tarly|Goldengrove=Rowan|@5.4,-9.9=Redwyne|Brightwater Keep=Florent|Old Oak=Oakheart|Red Lake=Crane|Cider Hall=Fossoway|Ashford=Ashford|Longtable=Merryweather|Three Towers=Costayne|Uplands=Mullendore|Sunflower Hall=Cuy|Blackcrown=Bulwer|Bandallon=Blackbar|Grassy Vale=Meadows|Tumbleton=Footly|@7.2,-2.6=Shield Islands"],
  Dorne: ["U", "Sunspear=Martell*|Yronwood=Yronwood|Starfall=Dayne|Blackmont=Blackmont|Wyl=Wyl|Sandstone=Qorgyle|Skyreach=Fowler|Kingsgrave=Manwoody|Hellholt=Uller|Vaith=Vaith|Salt Shore=Gargalen|Godsgrace=Allyrion|The Tor=Jordayne|Ghost Hill=Toland|Lemonwood=Dalt"],
};
const seats = [];
for (const [region, [def, list]] of Object.entries(R)) for (const e of list.split("|")) {
  const [place, rest] = e.split("="); const [h, side] = rest.split(":");
  const ll = place[0] === "@" ? place.slice(1).split(",").map(Number) : src.locations[place];
  if (!ll) throw Error("no place " + place);
  seats.push({ region, place: ({Mormont:"Bear Island",Farman:"Fair Isle",Tarth:"Tarth",Estermont:"Estermont",Velaryon:"Driftmark",Sunderland:"The Three Sisters",Harlaw:"Harlaw",Celtigar:"Claw Isle",Redwyne:"The Arbor","Lannister*":"Casterly Rock"})[h] ?? place, x: ll[0], y: ll[1], name: h.replace("*", ""), major: h.endsWith("*"), side: side ?? def });
}
const strong=["Stark","Manderly","Bolton","Arryn","Tully","Frey","Strong","Greyjoy","Lannister","Crown","Targaryen","Velaryon","Baratheon","Tyrell","Hightower","Martell"],castle=["Karstark","Umber","Dustin","Reed","Mormont","Glover","Night's Watch","Royce","Grafton","Corbray","Redfort","Waynwood","Sunderland","Blackwood","Bracken","Mallister","Mooton","Darry","Piper","Harlaw","Reyne","Crakehall","Lefford","Westerling","Farman","Darklyn","Staunton","Celtigar","Massey","Caron","Dondarrion","Swann","Tarth","Estermont","Buckler","Tarly","Redwyne","Rowan","Oakheart","Florent","Beesbury","Caswell","Fossoway","Costayne","Footly","Brune","Yronwood","Dayne","Fowler","Uller","Wyl"];
for(const n of [...strong,...castle])if(!seats.some(x=>x.name===n))throw Error("no house "+n);
seats.splice(0,seats.length,...seats.filter(x=>strong.includes(x.name)||castle.includes(x.name)));for(const x of seats)x.big=strong.includes(x.name);
console.log("strongholds",seats.filter(x=>x.big).length,"castles",seats.filter(x=>!x.big).length);
seats.push({region:"Wildlings",x:17.4,y:37.6,name:"Beyond the Wall",side:"N"});
const count = {}; for (const s of seats) count[s.side] = (count[s.side] ?? 0) + 1;
console.log(seats.length, count);
const data = { political: src.political, wall: src.wall, islands: src.islands.filter((i) => ["Skagos"].includes(i.name)), seats, count };
writeFileSync("dance10.html", `<body style="margin:0"><canvas id=c></canvas><script>
const D=${JSON.stringify(data)};
const S=46,L=1.5,T=39.6,W=Math.round(28.5*S),H=Math.round(51.6*S);const c=document.getElementById("c");c.width=W;c.height=H;const g=c.getContext("2d",{willReadFrequently:true});
const P=(x,y)=>[(x-L)*S,(T-y)*S];
const path=mp=>{g.beginPath();for(const poly of mp)for(const r of poly){r.forEach(([x,y],i)=>{const p=P(x,y);i?g.lineTo(...p):g.moveTo(...p)});g.closePath()}};
const names=Object.keys(D.political);
// region mask
const mask=new Uint8Array(W*H);names.forEach((n,i)=>{g.clearRect(0,0,W,H);path(D.political[n]);g.fillStyle="#000";g.fill("evenodd");const d=g.getImageData(0,0,W,H).data;for(let k=0;k<W*H;k++)if(d[k*4+3]>127)mask[k]=i+1});
// gentle warping makes borders wander instead of running straight
const hash=(x,y,s)=>{let h=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return h-Math.floor(h)};
const noise=(x,y,s)=>{const X=Math.floor(x),Y=Math.floor(y),f=x-X,h=y-Y,u=f*f*(3-2*f),v=h*h*(3-2*h);return (hash(X,Y,s)*(1-u)+hash(X+1,Y,s)*u)*(1-v)+(hash(X,Y+1,s)*(1-u)+hash(X+1,Y+1,s)*u)*v-.5};
const warp=(x,y,s)=>noise(x/70,y/70,s)*46+noise(x/26,y/26,s+9)*18+noise(x/10,y/10,s+5)*6;
const by=names.map(n=>D.seats.map((s,i)=>({...s,i,p:P(s.x,s.y)})).filter(s=>s.region===n));
const own=new Int16Array(W*H).fill(-1);
for(let y=0;y<H;y++)for(let x=0;x<W;x++){const m=mask[y*W+x];if(!m)continue;const X=x+warp(x,y-138,1),Y=y+warp(x,y-138,2);let b=1e12,o=-1;for(const s of by[m-1]){const dx=X-s.p[0],dy=Y-s.p[1],q=dx*dx+dy*dy;if(q<b){b=q;o=s.i}}own[y*W+x]=o}
const log=[];{const seen=new Uint8Array(W*H),parts=[];for(let k0=0;k0<W*H;k0++){if(seen[k0]||own[k0]<0)continue;const o=own[k0],px=[k0],nb={};seen[k0]=1;for(let q=0;q<px.length;q++){const k=px[q];for(const n of [k-1,k+1,k-W,k+W]){if(n<0||n>=W*H)continue;if(own[n]===o){if(!seen[n]){seen[n]=1;px.push(n)}}else if(own[n]>=0&&mask[n]===mask[k])nb[own[n]]=(nb[own[n]]||0)+1}}parts.push({o,px,nb})}
const main={};for(const p of parts)if(!main[p.o]||p.px.length>main[p.o].px.length)main[p.o]=p;
for(const p of parts){if(main[p.o]===p)continue;const b=Object.entries(p.nb).sort((a,b)=>b[1]-a[1])[0];if(!b)continue;for(const k of p.px)own[k]=+b[0];log.push(D.seats[p.o].name+">"+D.seats[b[0]].name+" "+p.px.length+" @"+p.px[0]%W+","+(p.px[0]/W|0))}}
document.title=log.join("; ");
const INK={G:["#f6cf5c","#143423"],B:["#ff6a5e","#120e10"]};
const col={G:[38,98,66],B:[34,30,33],U:[233,220,190],D:[205,190,160],N:[214,221,222]},sea=[106,156,189];
const im=g.createImageData(W,H);for(let k=0;k<W*H;k++){const o=own[k],v=o<0?sea:col[D.seats[o].side];im.data.set([...v,255],k*4)}
const put=(x,y,v)=>{if(x>=0&&y>=0&&x<W&&y<H)im.data.set([...v,255],(y*W+x)*4)};
for(let pass=0;pass<2;pass++)for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const k=y*W+x,a=k+1,b=k+W;for(const n of [a,b]){if(own[k]===own[n]||(own[k]>=0&&own[n]>=0&&D.seats[own[k]].side==="N"&&D.seats[own[n]].side==="N"))continue;const big=mask[k]!==mask[n];if(big!==!!pass)continue;const r=big?2:1,v=big?[40,30,20]:[120,102,76];for(let i=-r+1;i<=r;i++)for(let j=-r+1;j<=r;j++)put(x+i,y+j,v)}}
g.putImageData(im,0,0);
for(const i of D.islands){path(i.poly);g.fillStyle="rgb(214,221,222)";g.fill();g.strokeStyle="#6b5a42";g.stroke()}
g.textAlign="center";g.lineJoin="round";

const SH=[{"box":[44,52,468,276],"d":"M44 52H70V73H98V52H124V73H152V52H178V105L160 116L174 328H47L62 116L44 105ZM93 225V186a17 17 0 0 1 34 0V225ZM175 150H204V167H234V150H263V167H293V150H323V167H352V150H382V328H328V275a50 50 0 0 0 -100 0V328H175ZM379 52H405V73H432V52H459V73H486V52H512V105L495 116L508 328H382L396 116L379 105ZM428 225V186a17 17 0 0 1 34 0V225Z"},{"box":[116,72,468,456],"d":"M134 338H226L232 528H128ZM164 429V398a16 16 0 0 1 32 0V429ZM116 288H132V298H138Q168 262 177 220V170H184V220Q193 262 222 298H229V288H245V327H116ZM184 175Q203 172 213 179Q222 187 267 183Q240 190 226 204Q215 212 184 207ZM233 345H263V363H293V255H274Q318 212 334 142V74H343V142Q359 212 403 255H384V363H415V345H445V528H390V473a51 51 0 0 0 -102 0V528H233ZM325 317V289a13.5 13.5 0 0 1 27 0V317ZM343 81Q370 78 380 87Q392 97 455 92Q420 102 402 120Q385 130 343 122ZM451 287H543L549 528H445ZM481 377V346a16 16 0 0 1 32 0V377ZM433 236H449V246H455Q485 212 493 168V118H501V168Q509 212 539 246H545V236H561V275H433ZM501 123Q519 120 530 128Q540 134 584 131Q555 138 542 152Q530 160 501 154Z"}];
// keep each icon and name on its own land
const near=(i,x,y,r)=>{for(const[a,b]of[[0,0],[r,0],[-r,0],[0,r],[0,-r]]){const X=Math.round(x+a),Y=Math.round(y+b);if(own[Y*W+X]!==i)return false}return true};

// the ice wall: dark edge, pale ice, battlements and block joints
{const w=D.wall.map(q=>P(...q));w.push(P(16.05,35.08),P(15.6,34.85),P(15.2,34.45));w.unshift(P(20.82,34.77));
const line=(dy,lw,c)=>{g.beginPath();w.forEach(([x,y],i)=>i?g.lineTo(x,y+dy):g.moveTo(x,y+dy));g.lineWidth=lw;g.strokeStyle=c;g.stroke()};
g.lineCap="butt";const at=[];for(let i=0;i+1<w.length;i++){const[a,b]=[w[i],w[i+1]],n=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let t=0;t<n;t++)at.push([a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n])}
const teeth=(c,e)=>{g.fillStyle=c;for(let i=5;i<at.length-4;i+=11)g.fillRect(at[i][0]-3-e,at[i][1]-15-e,6+2*e,8+2*e)};
teeth("#2f4a5c",2);line(0,22,"#2f4a5c");line(0,18,"#a9d3e6");teeth("#f2fbff",0);line(-5,8,"#f2fbff");
g.strokeStyle="#7fb2ca";g.lineWidth=1.2;for(let i=8;i<at.length-4;i+=13){g.beginPath();g.moveTo(at[i][0],at[i][1]);g.lineTo(at[i][0],at[i][1]+8);g.stroke()}}
D.seats.forEach((s,i)=>{if(s.side==="N"){const[x,y]=s.name==="Beyond the Wall"?P(17.4,37.3):P(18.7,33.75);g.font="italic 20px Georgia";g.fillStyle="#5d6b72";g.fillText(s.name==="Beyond the Wall"?s.name:"The Night's Watch",x,y);return}
let [x,y]=P(s.x,s.y);const nudge={Targaryen:[34,-20],Velaryon:[-8,16],Celtigar:[4,-6],Sunderland:[0,0],Grafton:[-6,12]}[s.name];if(nudge){x+=nudge[0];y+=nudge[1]}else if(!near(i,x,y,9)){let best=null,bd=1e9;for(const r of [16,9,4]){for(let Y=20;Y<H-20;Y+=2)for(let X=20;X<W-20;X+=2){if(own[Y*W+X]!==i)continue;const q=(X-x)**2+(Y-y)**2;if(q<bd&&near(i,X,Y,r)){bd=q;best=[X,Y]}}if(best)break}if(best)[x,y]=best}
const at={Westerling:[345,1392],Reyne:[326,1476],Reed:[572,1012],Blackwood:[642,1446],Bracken:[634,1372],Strong:[724,1522],Beesbury:[343,2068],Florent:[272,2004],Caron:[592,1962],Royce:[1088,1260],Grafton:[1050,1312],Mallister:[548,1222],Velaryon:[1000,1535],Celtigar:[1106,1402]}[s.name];if(at)[x,y]=at;
const dark=s.side==="B"||s.side==="G",[bx,by,bw,bh]=SH[s.big?1:0].box,w=s.big?42:30,k=w/bw;g.save();g.translate(x-w/2,y+9-bh*k);g.scale(k,k);g.translate(-bx,-by);const p=new Path2D(SH[s.big?1:0].d);g.lineJoin="round";g.lineWidth=5/k;g.strokeStyle=dark?INK[s.side][1]:"#f7efdc";g.stroke(p);g.fillStyle=dark?INK[s.side][0]:"#1d160d";g.fill(p,"evenodd");g.restore();
g.font=(s.big?"bold 21px":"16px")+" Georgia";g.lineWidth=4;g.strokeStyle=dark?INK[s.side][1]:"#f7efdc";g.fillStyle=dark?INK[s.side][0]:"#2c2115";const t=s.big?({Crown:"AEGON II",Targaryen:"RHAENYRA"}[s.name]??s.name.toUpperCase()):s.name;g.strokeText(t,x,y+(s.big?29:25));g.fillText(t,x,y+(s.big?29:25));{g.font="italic "+(s.big?16:14)+"px Georgia";const q=y+(s.big?47:41);g.strokeText(s.place,x,q);g.fillText(s.place,x,q)}});
// key
g.textAlign="left";g.fillStyle="#f4ecd6";g.fillRect(24,24,335,176);g.strokeStyle="#3b2f20";g.lineWidth=2;g.strokeRect(24,24,335,176);g.fillStyle="#3b2f20";g.font="bold 19px Georgia";g.fillText("Right after Aegon's crowning",42,58);
[["G","Greens (Aegon II)"],["B","Blacks (Rhaenyra)"],["U","Undeclared"]].forEach(([k,t],i)=>{const y=78+i*36;g.fillStyle="rgb("+col[k]+")";g.fillRect(42,y,34,24);if(INK[k]){g.fillStyle=INK[k][0];g.beginPath();g.moveTo(76,y);g.lineTo(76,y+24);g.lineTo(42,y+24);g.fill()}g.strokeRect(42,y,34,24);g.fillStyle="#3b2f20";g.font="19px Georgia";g.fillText(t+": "+D.count[k],88,y+19)});

</script>`);

writeFileSync("areas.json",JSON.stringify(seats.filter(x=>x.side!=="N").map(({region,place,name,side,big})=>({region,place,name,side,big})),null,1));