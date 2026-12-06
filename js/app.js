const F = GEO.features, P = f => f.properties;
const nf = new Intl.NumberFormat('id-ID'), n1 = new Intl.NumberFormat('id-ID',{minimumFractionDigits:1,maximumFractionDigits:1});
const $ = id => document.getElementById(id);
const COL = ['#73b3d8','#2879b9','#08306b'];            // palet biru dari peta pada zip
const KLS = ['Rendah','Sedang','Tinggi'];
const IND = {
  sekolah:{tab:'Sekolah',t:'Layer Sekolah',kol:'Jumlah Sekolah',u:'sekolah',d:0,
    narr:'Layer sekolah ditampilkan berdasarkan kolom Jumlah Sekolah. Jumlah sekolah terbanyak ada di Mayong dan Welahan (45 sekolah), sedangkan paling sedikit di Karimunjawa (14 sekolah) yang berupa wilayah kepulauan, sehingga membentuk kelas tersendiri.'},
  pd:{tab:'Siswa',t:'Layer Siswa',kol:'Jumlah PD',u:'siswa',d:0,
    narr:'Layer siswa ditampilkan berdasarkan kolom Jumlah PD. Siswa terbanyak berada di Kecamatan Jepara (8.197) dan Mayong (7.341); paling sedikit di Karimunjawa (1.113), Donorojo (2.383), dan Keling (2.863).'},
  gtk:{tab:'Guru',t:'Layer Guru',kol:'Jumlah GTK',u:'GTK',d:0,
    narr:'Layer guru ditampilkan berdasarkan kolom Jumlah GTK. Guru terbanyak berada di Kecamatan Jepara (520) dan Mayong (490); paling sedikit di Karimunjawa (111). Polanya mengikuti jumlah siswa, tetapi tidak sebanding persis, sehingga rasio siswa per guru berbeda antarkecamatan.'},
  rasio:{tab:'Rasio Siswa/Guru',t:'Rasio Siswa per Guru',kol:'Siswa/Guru',u:'siswa/guru',d:1,
    narr:'Rata-rata kabupaten 13,8 siswa per guru. Rasio terendah di Donorojo (8,4) dan Keling (8,6), tertinggi di Pecangaan (16,5), Tahunan (15,9), serta Jepara dan Kalinyamatan (15,8). Karena GTK mencakup tenaga kependidikan, rasio ini dibaca sebagai indikator beban layanan.'}
};
const fmt = (k,v)=> IND[k].d? n1.format(v) : nf.format(v);
const topBy = k => F.slice().sort((a,b)=>P(b)[k]-P(a)[k]);
let cur='sekolah', selected=null;

/* dropdown hero */
const hs=$('heroSel'); F.map(f=>P(f).kec).sort().forEach(k=>hs.add(new Option(k,k)));

/* peta */
const map = L.map('map',{scrollWheelZoom:false,zoomSnap:.25});
const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
const carto = L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',{maxZoom:19,subdomains:'abcd',attribution:'&copy; OpenStreetMap, &copy; CARTO'});
const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:18,attribution:'Tiles &copy; Esri'});
const sty = f => ({fillColor:COL[P(f).cls[cur]],fillOpacity:1,color:'#fff',opacity:.85,weight:.9});
const layer = L.geoJSON(GEO,{style:sty,onEachFeature:(f,l)=>{
  const p=P(f);
  l.bindTooltip(p.kec,{permanent:true,direction:'center',className:'klabel'});
  l.bindPopup(()=>`<div class="pop"><h5>Kec. ${p.kec}</h5><table>
    <tr><td>Jumlah sekolah</td><td>${p.sekolah}</td></tr>
    <tr><td>Jumlah siswa</td><td>${nf.format(p.pd)}</td></tr>
    <tr><td>Jumlah guru (GTK)</td><td>${nf.format(p.gtk)}</td></tr>
    <tr><td>Siswa per guru</td><td>${n1.format(p.rasio)}</td></tr>
    <tr><td>Sudah sinkronisasi</td><td>${p.sudah} sekolah</td></tr>
    <tr><td>Belum sinkronisasi</td><td>${p.belum} sekolah</td></tr>
    <tr><td>Persentase</td><td>${p.persen}%</td></tr></table></div>`);
  l.on({
    mouseover:e=>{if(l!==selected){e.target.setStyle({weight:2.5,color:'#f0a830',opacity:1});e.target.bringToFront()}},
    mouseout:e=>{if(l!==selected) layer.resetStyle(e.target)},
    click:()=>choose(l,p)
  });
}}).addTo(map);
L.control.layers({'OpenStreetMap':osm,'Peta terang (CARTO)':carto,'Citra satelit':sat},{'Kecamatan':layer},{collapsed:true}).addTo(map);
const bounds=L.latLngBounds([]);
layer.eachLayer(l=>{if(P(l.feature).kec!=='Karimunjawa') bounds.extend(l.getBounds())});
const home=()=>map.fitBounds(bounds,{padding:[16,16]});
const labels=()=>$('map').classList.toggle('nolab',map.getZoom()<10);
map.on('zoomend',labels); home(); setTimeout(()=>{map.invalidateSize();home();labels()},300);
map.on('focus',()=>map.scrollWheelZoom.enable()); map.on('blur',()=>map.scrollWheelZoom.disable());

function ranges(k){return [0,1,2].map(c=>{const v=F.filter(f=>P(f).cls[k]===c).map(f=>P(f)[k]);return {c,min:Math.min(...v),max:Math.max(...v),kec:F.filter(f=>P(f).cls[k]===c).sort((a,b)=>P(a)[k]-P(b)[k]).map(f=>P(f).kec)}})}
const lg=L.control({position:'bottomright'});
lg.onAdd=()=>{lg._d=L.DomUtil.create('div','lg');return lg._d}; lg.addTo(map);
function drawLegend(){
  lg._d.innerHTML=`<b>${IND[cur].t}</b>`+ranges(cur).map(r=>`<div><i style="background:${COL[r.c]}"></i>${KLS[r.c]} (${r.min===r.max?fmt(cur,r.min):fmt(cur,r.min)+' – '+fmt(cur,r.max)})</div>`).join('');
}
function choose(l,p){
  layer.resetStyle(); selected=l; l.setStyle({weight:3,color:'#f0a830',opacity:1}); l.bringToFront();
  const rank=topBy(cur).findIndex(f=>P(f)===p)+1;
  $('sel').innerHTML=`<b>Kec. ${p.kec}</b><br>${IND[cur].kol}: <b>${fmt(cur,p[cur])}</b> ${IND[cur].u}<br>Kelas: <b>${KLS[p.cls[cur]]}</b> · peringkat ${rank} dari ${F.length}<br>Sinkronisasi: ${p.persen}% (${p.sudah} dari ${p.sudah+p.belum} sekolah)`;
}
function focusKec(name){
  if(!name) return;
  $('peta').scrollIntoView({behavior:'smooth'});
  layer.eachLayer(l=>{if(P(l.feature).kec===name) setTimeout(()=>{map.invalidateSize();map.fitBounds(l.getBounds(),{padding:[40,40],maxZoom:12});choose(l,P(l.feature));l.openPopup(l.getBounds().getCenter())},450)});
}
$('heroGo').onclick=()=>focusKec(hs.value); $('kj').onclick=()=>focusKec('Karimunjawa');
$('reset').onclick=()=>{layer.resetStyle();selected=null;map.closePopup();home();$('sel').textContent='Klik sebuah kecamatan pada peta.'};

/* hasil: tabel kelas + grafik */
Chart.defaults.font.family="'Plus Jakarta Sans',sans-serif"; Chart.defaults.color='#5b6b7a';
const valLabel={id:'valLabel',afterDatasetsDraw(c){const{ctx}=c,m=c.getDatasetMeta(0);ctx.save();ctx.fillStyle='#0f2233';ctx.font='600 11px Plus Jakarta Sans,sans-serif';ctx.textBaseline='middle';
  m.data.forEach((b,i)=>ctx.fillText(fmt(cur,c.data.datasets[0].data[i]),b.x+6,b.y));ctx.restore()}};
let chart;
function drawChart(){
  const s=topBy(cur);
  const data={labels:s.map(f=>P(f).kec),datasets:[{data:s.map(f=>P(f)[cur]),backgroundColor:s.map(f=>COL[P(f).cls[cur]]),borderRadius:4}]};
  $('cTitle').textContent=IND[cur].t.replace('Layer ','')+' per kecamatan';
  if(chart){chart.data=data;chart.update();return}
  chart=new Chart($('cBar'),{type:'bar',data,plugins:[valLabel],options:{indexAxis:'y',responsive:true,aspectRatio:.9,layout:{padding:{right:36}},plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>fmt(cur,c.raw)+' '+IND[cur].u}}},scales:{x:{grid:{color:'#eef2f6'}},y:{grid:{display:false}}}}});
}
function drawClasses(){
  $('clsT').tBodies[0].innerHTML=ranges(cur).map(r=>`<tr><td><span class="dot"><i style="background:${COL[r.c]}"></i>${KLS[r.c]}</span></td><td>${r.min===r.max?fmt(cur,r.min):fmt(cur,r.min)+' – '+fmt(cur,r.max)}</td><td>${r.kec.join(', ')}</td></tr>`).join('');
  $('narr').textContent=IND[cur].narr;
}
/* penyeragaman layer */
function setInd(k){
  cur=k; selected=null; layer.setStyle(sty); drawLegend(); drawClasses(); drawChart();
  document.querySelectorAll('[data-k]').forEach(b=>{if(b.tagName==='BUTTON')b.classList.toggle('on',b.dataset.k===k)});
  $('sel').textContent='Klik sebuah kecamatan pada peta.';
}
['seg','tabs'].forEach(id=>Object.keys(IND).forEach(k=>{const b=document.createElement('button');b.textContent=id==='seg'?IND[k].t:IND[k].tab;b.dataset.k=k;b.onclick=()=>setInd(k);$(id).appendChild(b)}));
setInd('sekolah');

/* tabel */
let sk='kec',sd=1;
function render(){
  const q=$('q').value.toLowerCase();
  const rows=F.map(P).filter(p=>p.kec.toLowerCase().includes(q)).sort((a,b)=>(typeof a[sk]==='string'?a[sk].localeCompare(b[sk]):a[sk]-b[sk])*sd);
  $('tbl').tBodies[0].innerHTML=rows.map(p=>`<tr><td>${p.kec}</td><td>${p.sekolah}</td><td>${nf.format(p.pd)}</td><td>${nf.format(p.gtk)}</td><td>${n1.format(p.rasio)}</td><td><span class="pill">${p.persen}%</span></td></tr>`).join('');
  $('tbl').tFoot.innerHTML=(rows.length===F.length)?'<tr><td>Kabupaten</td><td>571</td><td>79.500</td><td>5.750</td><td>13,8</td><td></td></tr>':'';
}
document.querySelectorAll('#tbl th').forEach(th=>th.onclick=()=>{const k=th.dataset.k;sd=sk===k?-sd:1;sk=k;render()});
$('q').oninput=render; render();
$('csv').onclick=()=>{
  const r=F.map(P).sort((a,b)=>a.kec.localeCompare(b.kec)).map(p=>[p.kec,p.sekolah,p.pd,p.gtk,p.rasio,p.sudah,p.belum,p.persen].join(','));
  r.push('Kabupaten,571,79500,5750,13.8,571,0,100');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([['Kecamatan,Sekolah,Siswa,Guru (GTK),Siswa/Guru,Sudah Sinkron,Belum Sinkron,Persen',...r].join('\n')],{type:'text/csv'}));a.download='data-kecamatan-jepara.csv';a.click();
};

/* UI */
const links=[...document.querySelectorAll('nav a')], tt=$('totop');
addEventListener('scroll',()=>{tt.classList.toggle('show',scrollY>600);
  let cu='';document.querySelectorAll('main section[id],main .hero').forEach(s=>{if(s.getBoundingClientRect().top<120)cu='#'+s.id});
  links.forEach(a=>a.classList.toggle('on',a.getAttribute('href')===cu))},{passive:true});
links.forEach(a=>a.addEventListener('click',()=>$('nav').classList.remove('open')));
