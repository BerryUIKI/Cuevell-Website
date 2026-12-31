const $ = s => document.querySelector(s)
const tabs = [...document.querySelectorAll('.modes button')]
const thumbs = [...document.querySelectorAll('.thumbs button')]
const system = matchMedia('(prefers-color-scheme: dark)')
let mode = 1, frame = 1
function color(){
  const choice = $('#theme').value
  document.documentElement.classList.toggle('dark',choice==='dark'||choice==='system'&&system.matches)
}
function draw(){
  const lang = $('#locale').value
  const t = copy[lang]
  document.documentElement.lang = lang
  document.querySelectorAll('[data-t]').forEach(el=>{
    const [a,b] = t[el.dataset.t].split('|')
    el.textContent=a
    if(b){el.append(document.createElement('br'));const accent=document.createElement('span');accent.textContent=b;el.append(accent)}
  })
  ;[...$('#theme').options].forEach((o,i)=>o.textContent=t.theme[i])
  $('#terms').innerHTML=[0,2,4].map(i=>'<div class="line"><b>'+t.terms[i]+'</b><p>'+t.terms[i+1]+'</p></div>').join('')
  tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===mode))
  thumbs.forEach((b,i)=>{b.setAttribute('aria-pressed',i===frame);b.setAttribute('aria-label',t.frames[i])})
  $('#modeCopy').textContent=t.modes[mode]
  $('#mode').textContent=tabs[mode].textContent
  $('#brief').textContent=t.brief[mode]
  $('#panel').textContent='0'+(frame+1)+' / '+t.frames[frame]
  $('#rows').innerHTML=(mode===1?['512 × 1024 px','Seed   0482'+frame,'Steps   04']:['Sirocco / 0'+(frame+1)]).map(s=>'<div class="line">'+s+'</div>').join('')
  $('.photo').classList.toggle('wide',mode===2)
  $('.photo').style.backgroundPosition=['left','center','right'][frame]+' center'
  $('#counter').textContent='0'+(frame+1)+' / 03'
}
tabs.forEach((b,i)=>b.onclick=()=>{mode=i;draw()})
thumbs.forEach((b,i)=>b.onclick=()=>{frame=i;draw()})
$('#locale').onchange=draw
$('#theme').onchange=color
system.onchange=color
color();draw()
