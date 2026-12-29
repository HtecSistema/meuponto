const $=id=>document.getElementById(id);
const URL_SCRIPT='https://script.google.com/macros/s/AKfycbx1LmuCxotQM3ePfHKDHm60fByhm5CZi3-7d8qyJAV1Xysvj8KCNxeKpBSHAXoTPHLzVA/exec';
const URL_CADASTRO='https://script.google.com/macros/s/AKfycbzd_hobzlk6pb1cfdq-cZlmUDUJKzd67NgYOqTVt9fAy7YvTppf4c-Dsh1PFwVVUYCWMQ/exec';
let registros=[],aberto=null,pessoa=null,ata={},cadastro=[],codigoGerado='',matAtual='';
const USAR_CODIGO=false;
const EH_PC=window.matchMedia('(min-width:769px) and (pointer:fine)').matches;
localStorage.removeItem('scorfFrequencia');

fetch(URL_CADASTRO).then(r=>r.json()).then(d=>{cadastro=d;if($('mat').value.length===5)buscarMatricula()}).catch(e=>{$('status').textContent='⚠️ Erro ao baixar cadastro: '+e.message});
const semAcento=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
let listaNome=document.createElement('div');
listaNome.style.cssText='display:none;position:absolute;left:0;right:0;top:100%;margin-top:4px;background:#fff;border:1.5px solid var(--linha);border-radius:15px;box-shadow:0 14px 30px rgba(23,53,45,.18);overflow:hidden;z-index:60;max-height:280px;overflow-y:auto';
$('nome').closest('.f').style.position='relative';
$('nome').closest('.f').appendChild(listaNome);
function esconderListaNome(){listaNome.style.display='none';listaNome.innerHTML=''}
function selecionarCadastro(p){
  esconderListaNome();
  $('mat').value=String(p.matricula).padStart(5,'0');
  buscarMatricula();
}
$('nome').addEventListener('input',()=>{
  const q=semAcento($('nome').value.trim());
  if(q.length<2){esconderListaNome();return}
  const achados=cadastro.filter(p=>semAcento(p.nome).includes(q)).slice(0,8);
  if(!achados.length){
    listaNome.innerHTML='<div style="padding:13px;color:#61766a;font-size:14px">Nenhum nome encontrado</div>';
    listaNome.style.display='block';return;
  }
  listaNome.innerHTML='';
  achados.forEach(p=>{
    let item=document.createElement('div');
    item.style.cssText='padding:11px 13px;cursor:pointer;border-bottom:1px solid #eef3ef';
    item.innerHTML='<b style="color:#17352d;font-size:15px">'+p.nome+'</b><span style="display:block;font-size:12px;color:#61766a;margin-top:2px">Mat: '+String(p.matricula).padStart(5,'0')+' • '+(p.congregacao||'')+'</span>';
    item.addEventListener('mousedown',e=>{e.preventDefault();selecionarCadastro(p)});
    listaNome.appendChild(item);
  });
  listaNome.style.display='block';
});
$('nome').addEventListener('blur',()=>{
  setTimeout(()=>{
    esconderListaNome();
    if(!$('nome').disabled&&!pessoa){
      const exato=cadastro.find(p=>semAcento(p.nome)===semAcento($('nome').value.trim()));
      if(exato)selecionarCadastro(exato);
      else if($('nome').value.trim()){
        $('nome').value='';
        $('status').textContent='⚠️ Nome não está na lista. Escolha um nome da lista.';
      }
    }
  },150);
});

function relogio(){const d=new Date();$('relogio').textContent=d.toLocaleTimeString('pt-BR');$('dataHoje').textContent=d.toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long',year:'numeric'})}
setInterval(relogio,1000);relogio();

function partesData(s){
  s=String(s||'').trim();
  let m=s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if(m)return{dia:m[1],mes:m[2],ano:m[3],texto:m[1]+'/'+m[2]+'/'+m[3]};
  m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if(m)return{dia:m[3],mes:m[2],ano:m[1],texto:m[3]+'/'+m[2]+'/'+m[1]};
  return{dia:'',mes:'',ano:'',texto:s};
}

let modalBusca=document.createElement('div');
modalBusca.style.cssText='display:none;position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:10005;align-items:center;justify-content:center;padding:20px';
modalBusca.innerHTML=`<div style="background:#fff;border-radius:20px;padding:16px 14px;max-width:420px;width:100%;text-align:center;box-shadow:0 12px 30px rgba(23,53,45,.25)">
<div id="textoBusca" style="font-size:16px;font-weight:800;color:#17352d;line-height:1.5;white-space:pre-line;text-align:center">🔎 Buscando ATA de Reunião</div>
<div id="subBusca" style="color:#61766a;font-size:14px;margin-top:8px">Aguarde um Instante</div>
<button type="button" id="btnOkBusca" style="display:none;width:100%;margin-top:16px;background:linear-gradient(90deg,var(--roxo),var(--rosa));color:#fff;border:none;padding:14px;border-radius:13px;font-weight:900;font-size:15px;cursor:pointer;pointer-events:auto">OK</button>
</div>`;
document.body.appendChild(modalBusca);
function fecharBusca(){}
let timerBusca=null;
let suprimirAviso=false;
let aoFecharJanelinha=null;
function mostrarNaJanelinha(msg){
  if(!msg||suprimirAviso)return;
  const buscando=String(msg).includes('Buscando');
  if(String(msg).includes('<div')){
    $('textoBusca').innerHTML=msg;
  }else{
    $('textoBusca').innerHTML=`<div style="border-radius:22px;padding:14px 16px;color:#27272a;border:1px solid rgba(255,255,255,.8);box-shadow:0 18px 38px rgba(39,39,42,.18);background:radial-gradient(340px 340px at 0% 110%,rgba(250,204,21,.55),rgba(253,224,71,.25) 45%,transparent 65%),linear-gradient(120deg,#e4e4e7,#f4f4f5,#d4d4d8,#f4f4f5,#e4e4e7)">
      <div style="height:5px;border-radius:99px;background:linear-gradient(90deg,var(--roxo),var(--azul),var(--rosa));margin:0 18px 10px"></div>
      <div style="font-size:16px;font-weight:900;line-height:1.45;color:var(--escuro);white-space:pre-line">${msg}</div>
    </div>`;
  }
  $('subBusca').style.display=buscando?'block':'none';
  $('btnOkBusca').style.display=buscando?'none':'block';
  modalBusca.style.display='flex';
  clearTimeout(timerBusca);
  if(buscando){
    timerBusca=setTimeout(()=>{
      modalBusca.style.display='none';
      if(!$('mat').disabled)$('mat').focus();
    },2500);
  }
}

document.addEventListener('click',e=>{
  if(e.target.id!=='btnOkBusca')return;
  modalBusca.style.display='none';
  if(aoFecharJanelinha){const f=aoFecharJanelinha;aoFecharJanelinha=null;f()}
  else if(!$('nome').disabled&&!pessoa)$('nome').focus();
  else if(!$('mat').disabled)$('mat').focus();
});
let _statusTexto='';
Object.defineProperty($('status'),'textContent',{
  get(){return _statusTexto},
  set(v){_statusTexto=v;mostrarNaJanelinha(v)}
});
Object.defineProperty($('status'),'innerHTML',{
  get(){return _statusTexto},
  set(v){_statusTexto=String(v).replace(/<br\s*\/?>/gi,' ');mostrarNaJanelinha(_statusTexto)}
});

let todasAtas=[],todasAtasGeral=[];
let freqAta={};
async function carregarFreqAta(){
  freqAta={};
  if(!ata.numAta)return;
  try{
    const r=await fetch(URL_SCRIPT+'?action=frequenciasata&numAta='+encodeURIComponent(ata.numAta));
    const lista=await r.json();
    if(Array.isArray(lista))lista.forEach(reg=>{freqAta[reg.mat]=reg});
  }catch(e){}
}
let modalAta=document.createElement('div');
modalAta.style.cssText='display:none;position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:10006;align-items:flex-start;justify-content:center;padding:20px;overflow-y:auto';
modalAta.innerHTML=`<div style="background:#fff;border-radius:20px;padding:16px 14px;max-width:420px;width:100%;box-shadow:0 12px 30px rgba(23,53,45,.25);display:flex;flex-direction:column;max-height:calc(100dvh - 40px);box-sizing:border-box">
<div style="border-radius:22px;padding:14px 16px;color:#27272a;border:1px solid rgba(255,255,255,.8);box-shadow:0 18px 38px rgba(39,39,42,.18);background:radial-gradient(340px 340px at 0% 110%,rgba(250,204,21,.55),rgba(253,224,71,.25) 45%,transparent 65%),linear-gradient(120deg,#e4e4e7,#f4f4f5,#d4d4d8,#f4f4f5,#e4e4e7);margin-bottom:12px">
  <div style="height:5px;border-radius:99px;background:linear-gradient(90deg,var(--roxo),var(--azul),var(--rosa));margin:0 18px 9px"></div>
  <div style="text-align:center;font-size:11px;font-weight:900;letter-spacing:2.5px;color:var(--roxo)">📋 REUNIÕES DE HOJE</div>
  <div style="text-align:center;font-size:20px;font-weight:900;line-height:1.15;color:var(--escuro);margin:7px 0 5px">Qual é a sua reunião?</div>
  <div style="text-align:center;color:#71717a;font-size:14px;font-weight:600">Toque na reunião do seu departamento</div>
</div>

<input id="buscaAta" type="text" placeholder="🔎 Digite aqui sua reunião..." style="width:100%;padding:14px;box-sizing:border-box;border:2.5px solid var(--roxo);border-radius:13px;margin-bottom:12px;font-size:16px;font-weight:700;color:#17352d;background:#faf5ff;box-shadow:0 0 0 4px rgba(124,58,237,.15)">
<div id="listaAtas" style="overflow-y:auto;flex:1;min-height:0;-webkit-overflow-scrolling:touch;padding-right:4px"></div>
<button type="button" onclick="verTodasAtasAdm()" style="width:100%;margin-top:10px;background:#DC2626;color:#fff;border:none;padding:13px;border-radius:13px;font-weight:800;cursor:pointer">🔒 Ver fechadas e antigas (adm)</button>
<button type="button" onclick="modalAta.style.display='none'" style="width:100%;margin-top:10px;background:#E5E7EB;color:#17352d;border:none;padding:13px;border-radius:13px;font-weight:800;cursor:pointer">Fechar</button>
</div>`;
document.body.appendChild(modalAta);

function selecionarAta(a){
  const meses=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  ata=a;
  carregarFreqAta();
  if(EH_PC)localStorage.setItem('scorfAtaPC',JSON.stringify(a));
  modalAta.style.display='none';
  const p=partesData(ata.dataAta);
  $('numAta').value=ata.numAta;
  $('data').value=p.texto;
  $('mes').value=meses[parseInt(p.mes,10)-1]||'';
  $('ano').value=p.ano;
  $('mesTexto').textContent=$('mes').value;
  $('anoTexto').textContent=$('ano').value;
  $('tipo').value=ata.tipo||'';
  $('inicio').value=ata.horaIni||'';
  if(document.getElementById('horaFim'))$('horaFim').value=ata.horaFim||'';
  $('usuario').textContent=ata.usuario||'';
  $('congregacao').value=ata.congregacao||'';
  $('status').textContent=`
<div style="position:relative;overflow:hidden;border-radius:22px;padding:8px 14px;color:#27272a;border:1px solid rgba(255,255,255,.8);box-shadow:0 18px 38px rgba(39,39,42,.18);background:radial-gradient(340px 340px at 0% 110%,rgba(250,204,21,.55),rgba(253,224,71,.25) 45%,transparent 65%),linear-gradient(120deg,#e4e4e7,#f4f4f5,#d4d4d8,#f4f4f5,#e4e4e7)">
  <div style="height:5px;border-radius:99px;background:linear-gradient(90deg,var(--roxo),var(--azul),var(--rosa));margin:0 18px 5px"></div>
  <div style="text-align:center;font-size:11px;font-weight:900;letter-spacing:2.5px;color:var(--roxo)">✅ REUNIÃO SELECIONADA</div>
  <div style="text-align:center;font-size:17px;font-weight:900;line-height:1.15;color:var(--escuro);margin:3px 0 2px">📌 ${ata.tipo}</div>
  <div style="font-size:13px">
    <div style="display:flex;justify-content:space-between;padding:3px 4px;border-bottom:1px solid rgba(39,39,42,.10)"><span style="color:#71717a;font-weight:700">📅 Data</span><b>${p.texto}</b></div>
    <div style="display:flex;justify-content:space-between;padding:3px 4px;border-bottom:1px solid rgba(39,39,42,.10)"><span style="color:#71717a;font-weight:700">🕐 Horário</span><b>${ata.horaIni||''} às ${ata.horaFim||''}</b></div>
    <div style="display:flex;justify-content:space-between;padding:3px 4px 1px"><span style="color:#71717a;font-weight:700">📋 Ata nº</span><b>${ata.numAta}</b></div>
  </div>
</div>
<div style="text-align:center;margin-top:6px;font-weight:900;color:var(--escuro)">Informe sua matrícula<br><span style="font-weight:600;color:#7a7596;font-size:13px">para registrar a frequência</span></div>`;
  if($('mat').value.length===5)buscarMatricula();
}


function mostrarCardsAta(lista){
  const caixa=document.getElementById('listaAtas');
  caixa.innerHTML='';
  if(!lista.length){
    if(document.getElementById('buscaAta').value.trim()){
      caixa.innerHTML='<div style="padding:16px;color:#61766a;text-align:center">Nenhuma reunião encontrada</div>';
    }else{
      caixa.innerHTML='<div style="padding:16px;color:#61766a;text-align:center;line-height:1.6">⚠️ Nenhuma reunião de hoje encontrada.<br>Procure o responsável do seu departamento para criar a ata da reunião.<br><br><button type="button" onclick="carregarAta()" style="background:#2f7d67;color:#fff;border:none;padding:12px 20px;border-radius:13px;font-weight:800;cursor:pointer">🔄 Tentar novamente</button></div>';
    }
    return;
  }
  lista.forEach(a=>{
    const p=partesData(a.dataAta);
    let card=document.createElement('button');
    card.type='button';
    card.style.cssText='display:block;width:100%;text-align:left;border:1px solid rgba(255,255,255,.8);border-radius:18px;padding:14px;margin-bottom:10px;cursor:pointer;box-shadow:0 10px 24px rgba(39,39,42,.12);background:radial-gradient(260px 260px at 0% 110%,rgba(250,204,21,.45),rgba(253,224,71,.20) 45%,transparent 65%),linear-gradient(120deg,#e4e4e7,#f4f4f5,#d4d4d8,#f4f4f5,#e4e4e7)';
    card.innerHTML='<b style="color:#17352d;font-size:13px">'+(a.tipo||'Reunião')+'</b>'
      +'<span style="display:block;color:#61766a;font-size:12px;margin-top:4px">🕐 '+(a.horaIni||'')+' às '+(a.horaFim||'')+' • '+p.texto+'</span>'
      +'<span style="display:block;color:#61766a;font-size:12px;margin-top:2px">📍 '+(a.congregacao||'')+(a.respReuniao?' • Resp. '+a.respReuniao:'')+'</span>';
    card.onclick=()=>selecionarAta(a);
    caixa.appendChild(card);
  });
}

document.addEventListener('input',e=>{
  if(e.target.id!=='buscaAta')return;
  const q=semAcento(e.target.value.trim());
  mostrarCardsAta(todasAtas.filter(a=>semAcento(Object.values(a).join(' ')).includes(q)));
});

async function carregarAta(dataAlvo){
  $('status').textContent='Buscando ATA de Reunião';
  modalBusca.style.display='flex';
  try{
    const r=await fetch(URL_SCRIPT+'?action=listar');
    const texto=await r.text();
    let lista;
    try{lista=JSON.parse(texto)}
    catch(e){$('status').textContent='⚠️ O script não devolveu JSON: '+texto.slice(0, 140);return}
    if(!Array.isArray(lista)){$('status').textContent='⚠️ Resposta inesperada: '+texto.slice(0, 140);return}
    todasAtasGeral=lista.filter(a=>a&&String(a.numAta||'').trim()!=='');
    const validas=todasAtasGeral.filter(a=>String(a.fechada||'').trim().toUpperCase()!=='FECHADA');
    if(dataAlvo){
      const achadas=validas.filter(a=>partesData(a.dataAta).texto===dataAlvo);
      if(achadas.length===1){selecionarAta(achadas[0]);return}
      todasAtas=achadas.slice().reverse();
    }else{
      const hoje=new Date().toLocaleDateString('pt-BR');
      const deHoje=validas.filter(a=>partesData(a.dataAta).texto===hoje);
      todasAtas=deHoje.slice().reverse();
    }
    modalBusca.style.display='none';
    document.getElementById('buscaAta').value='';
    mostrarCardsAta(todasAtas);
    modalAta.style.display='flex';
  }catch(e){$('status').textContent='⚠️ Erro na busca: '+e.message}
}

let modalSenhaTodas=document.createElement('div');
modalSenhaTodas.style.cssText='display:none;position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:10008;align-items:center;justify-content:center;padding:20px';
modalSenhaTodas.innerHTML=`<div style="background:#fff;border-radius:20px;padding:16px 14px;max-width:380px;width:100%;text-align:center;box-shadow:0 12px 30px rgba(23,53,45,.25)">
<div style="border-radius:22px;padding:14px 16px;color:#27272a;border:1px solid rgba(255,255,255,.8);box-shadow:0 18px 38px rgba(39,39,42,.18);background:radial-gradient(340px 340px at 0% 110%,rgba(250,204,21,.55),rgba(253,224,71,.25) 45%,transparent 65%),linear-gradient(120deg,#e4e4e7,#f4f4f5,#d4d4d8,#f4f4f5,#e4e4e7)">
  <div style="height:5px;border-radius:99px;background:linear-gradient(90deg,var(--roxo),var(--azul),var(--rosa));margin:0 18px 9px"></div>
  <div style="font-size:11px;font-weight:900;letter-spacing:2.5px;color:var(--roxo)">🔒 ÁREA DO ADMINISTRADOR</div>
  <div style="font-size:19px;font-weight:900;color:var(--escuro);margin:7px 0 4px">Ver fechadas e antigas</div>
  <div style="font-size:14px;color:#71717a;font-weight:600">Digite a senha do adm pra liberar todas as atas</div>
</div>
<input type="password" id="senhaTodas" placeholder="Digite a senha do adm" autocomplete="off" style="text-align:center;width:100%;padding:14px;box-sizing:border-box;margin-top:14px;border:2.5px solid var(--roxo);border-radius:13px;font-size:16px;font-weight:700;color:#17352d;background:#faf5ff;box-shadow:0 0 0 4px rgba(124,58,237,.15)">
<div id="erroSenhaTodas" style="display:none;color:#DC2626;font-weight:800;font-size:13px;margin-top:10px">Senha incorreta</div>
<div style="display:flex;gap:10px;margin-top:16px">
<button type="button" id="btnCancelarTodas" style="flex:1;background:#E5E7EB;color:#17352d;border:none;padding:13px;border-radius:13px;font-weight:800;cursor:pointer">Cancelar</button>
<button type="button" id="btnConfirmarTodas" style="flex:1;background:#DC2626;color:#fff;border:none;padding:13px;border-radius:13px;font-weight:800;cursor:pointer">Liberar</button>
</div></div>`;
document.body.appendChild(modalSenhaTodas);

function verTodasAtasAdm(){
  $('senhaTodas').value='';$('erroSenhaTodas').style.display='none';
  modalSenhaTodas.style.display='flex';
  setTimeout(()=>$('senhaTodas').focus(),100);
}
$('btnCancelarTodas').onclick=()=>modalSenhaTodas.style.display='none';
$('senhaTodas').addEventListener('keydown',e=>{if(e.key==='Enter')$('btnConfirmarTodas').click()});
$('btnConfirmarTodas').onclick=async()=>{
  const senha=$('senhaTodas').value.trim();
  if(!senha)return;
  const btn=$('btnConfirmarTodas');btn.disabled=true;btn.textContent='⏳ Conferindo...';
  try{
    const r=await fetch(URL_SCRIPT,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'validarSenhaAdm',senha})});
    const d=await r.json();
    if(!d.ok)throw new Error('Senha do adm incorreta');
    modalSenhaTodas.style.display='none';
    todasAtas=todasAtasGeral.slice().reverse();
    document.getElementById('buscaAta').value='';
    mostrarCardsAta(todasAtas);
    toast('🔓 Todas as atas liberadas');
  }catch(e){
    $('erroSenhaTodas').textContent=e.message;$('erroSenhaTodas').style.display='block';
    $('senhaTodas').value='';$('senhaTodas').focus();
  }
  btn.disabled=false;btn.textContent='Liberar';
};

let ataSalva=null;
try{ataSalva=JSON.parse(localStorage.getItem('scorfAtaPC')||'null')}catch(e){}
if(EH_PC&&ataSalva&&ataSalva.numAta){
  suprimirAviso=true;
  selecionarAta(ataSalva);
  suprimirAviso=false;
}else{
  carregarAta();
}
$('data').addEventListener('change',()=>{
  const p=partesData($('data').value.trim());
  if(p.texto)carregarAta(p.texto);
});



function buscarMatricula(){
  $('status').classList.remove('piscando');
  const b=document.getElementById('btnAlterar');if(b)b.style.display='none';
  const bf=document.getElementById('btnLiberarFim');if(bf)bf.style.display='none';
  const achado=cadastro.find(p=>Number(p.matricula)===Number($('mat').value));
  esconderListaNome();
  pessoa=achado?{nome:achado.nome,congregacao:achado.congregacao,telefone:achado.telefone||'',funcaoEclesiastica:achado.funcaoEclesiastica||achado.funcao||'',funcaoCongregacao:achado.funcaoCongregacao||''}:null;
  $('nome').value=pessoa?pessoa.nome:'';
  $('nome').disabled=!!pessoa;
  $('congUsuario').textContent=pessoa?pessoa.congregacao:'';
  $('telefone').textContent=pessoa?pessoa.telefone:'';
  $('funcaoEclesiastica').textContent=pessoa?pessoa.funcaoEclesiastica:'';
  $('funcaoCongregacao').textContent=pessoa?pessoa.funcaoCongregacao:'';
  if($('mat').value!==matAtual){
    matAtual=$('mat').value;codigoGerado='';$('codigo').value='';
    $('btnEntrada').disabled=true;$('horaEntrada').textContent='aguardando código';
    $('btnSaida').disabled=true;$('codigo').disabled=!USAR_CODIGO;
  }
  $('btnZap').disabled=!(pessoa&&pessoa.telefone);
  if(!pessoa){
    if($('mat').value.length===5){
            $('status').textContent=cadastro.length?'⚠️ Matrícula '+$('mat').value+' não encontrada\nPor gentileza, pesquise pelo nome':'⏳ Aguarde, baixando o cadastro...';
      $('nome').disabled=false;$('nome').focus();
    }
    return;
  }
  if(!USAR_CODIGO){
    $('btnZap').disabled=true;
    $('codigo').disabled=true;
    $('btnEntrada').disabled=false;
    $('horaEntrada').textContent='toque para registrar';
  }
  verificarFrequencia();
}

function completarMatricula(){
  const v=$('mat').value.replace(/\D/g,'').slice(0, 5);
  if(!v||Number(v)===0)return;
  if(v.padStart(5,'0')===matAtual&&pessoa)return;
  $('mat').value=v.padStart(5,'0');
  buscarMatricula();
}

$('mat').addEventListener('input',()=>{
  $('mat').value=$('mat').value.replace(/\D/g,'').slice(0, 5);
  pessoa=null;matAtual='';codigoGerado='';$('codigo').value='';
  $('nome').value='';$('congUsuario').textContent='';
  $('telefone').textContent='';
  $('funcaoEclesiastica').textContent='';
  $('funcaoCongregacao').textContent='';
  $('btnZap').disabled=true;
  $('btnEntrada').disabled=true;
  $('btnSaida').disabled=true;
  const v=$('mat').value;
  if(!v)return;
  const achado=cadastro.find(p=>Number(p.matricula)===Number(v));
  if(achado){
    $('nome').value=achado.nome||'';
    $('congUsuario').textContent=achado.congregacao||'';
    $('telefone').textContent=achado.telefone||'';
    $('funcaoEclesiastica').textContent=achado.funcaoEclesiastica||achado.funcao||'';
    $('funcaoCongregacao').textContent=achado.funcaoCongregacao||'';
  }
  if(v.length===5)buscarMatricula();
});

$('mat').addEventListener('blur',()=>{
  if($('mat').value&&Number($('mat').value)>0)completarMatricula();
});

$('mat').addEventListener('keydown',e=>{
  if(e.key==='Enter')$('mat').blur();
});

function enviarCodigo(){
  if(!USAR_CODIGO)return;
  if(!pessoa||!pessoa.telefone)return;
  codigoGerado=String(Math.floor(100000+Math.random()*900000));
  let tel=String(pessoa.telefone).replace(/\D/g,'');
  if(tel.length<=11)tel='55'+tel;
  const msg='SCORF - Olá '+pessoa.nome.split(' ')[0]+', seu código de confirmação de presença é: '+codigoGerado;
  window.open('https://wa.me/'+tel+'?text='+encodeURIComponent(msg),'_blank');
  $('status').textContent='Código enviado para '+pessoa.telefone+'. Digite o código que ele informar.';
  $('codigo').focus();
}
$('codigo').addEventListener('input',()=>{
  $('codigo').value=$('codigo').value.replace(/\D/g,'').slice(0, 6);
  if(codigoGerado&&$('codigo').value===codigoGerado){
    $('btnEntrada').disabled=false;$('horaEntrada').textContent='toque para registrar';
    $('status').textContent='✅ Código confirmado. Pode registrar a sua ENTRADA.';
  }else{
    $('btnEntrada').disabled=true;$('horaEntrada').textContent='aguardando código';
  }
});

function toast(msg){$('toast').textContent=msg;$('toast').classList.add('mostra');setTimeout(()=>$('toast').classList.remove('mostra'),3200)}
const hora=d=>d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});

function mostrarFreq(ok){
  const el=document.getElementById('freqStatus');
  if(!el)return;
  el.textContent=ok?'✅ Frequencia registrada com sucesso':'⚠️ Frequencia nao foi registrada';
  el.className=ok?'ok':'erro';
}

function limparFreq(){
  const el=document.getElementById('freqStatus');
  if(el){el.textContent='';el.className=''}
}

function pendentes(){try{return JSON.parse(localStorage.getItem('scorfPendentes')||'[]')}catch(e){return[]}}
function guardarPendentes(f){localStorage.setItem('scorfPendentes',JSON.stringify(f))}

async function enviarFrequencia(dados){
  const r=await fetch(URL_SCRIPT,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(dados)});
  const d=await r.json();
  if(d.jaRegistrado){
    $('status').textContent='⚠️ '+(d.nome||'Matrícula '+dados.mat)+' (mat. '+dados.mat+') já está registrado na ata nº '+dados.numAta+'.\nEntrada: '+(d.entrada||'-')+(d.saida?' • Saída: '+d.saida:'');
    toast('⚠️ Já registrado na ata '+dados.numAta+': mat. '+dados.mat);
    const e=new Error(d.mensagem||'já registrada');e.jaRegistrado=true;throw e;
  }
  if(!d.ok)throw new Error(d.erro||'erro na planilha');
}

function limparPessoa(){
  pessoa=null;aberto=null;matAtual='';codigoGerado='';
  $('mat').value='';$('mat').disabled=false;
  $('nome').value='';$('nome').disabled=true;
  $('telefone').textContent='';
  $('congUsuario').textContent='';
  $('funcaoEclesiastica').textContent='';
  $('funcaoCongregacao').textContent='';
  $('justificativa').value='';$('obs').value='';
  $('tempo').value='--:--';$('codigo').value='';
  $('btnEntrada').disabled=true;$('horaEntrada').textContent='';
  $('btnSaida').disabled=true;$('horaSaida').textContent='';
  $('btnZap').disabled=true;
  const b=document.getElementById('btnAlterar');if(b)b.style.display='none';
  limparFreq();
  $('mat').focus();
}

let filaEnvio=Promise.resolve();
function salvarNaPlanilha(){
  if(!aberto)return;
  const dados={action:'registrarFrequencia',...aberto,localReuniao:ata.congregacao||'',horaFim:ata.horaFim||'',justificativa:$('justificativa').value,obs:$('obs').value};

  freqAta[dados.mat]={mat:dados.mat,nome:dados.nome,entrada:hora(new Date(dados.entrada)),saida:dados.saida?hora(new Date(dados.saida)):'',tempo:dados.tempo||'',justificativa:dados.justificativa||'',obs:dados.obs||''};

  mostrarFreq(true);
  toast('✅ Registrado');
  if(EH_PC)setTimeout(limparPessoa,300);
  filaEnvio=filaEnvio.then(async()=>{
    try{
 await enviarFrequencia(dados);
    }catch(e){
      if(e.jaRegistrado)return;
      const f=pendentes().filter(p=>!(p.numAta===dados.numAta&&p.mat===dados.mat&&p.saida===dados.saida));
      f.push(dados);guardarPendentes(f);
      toast('📴 Um registro ficou pendente, vai sincronizar depois');
    }
  });
}

async function sincronizarPendentes(){
  let f=pendentes();
  if(!f.length||!navigator.onLine)return;
  const restou=[];
  for(const dados of f){
try{await enviarFrequencia(dados)}catch(e){if(!e.jaRegistrado)restou.push(dados)}
  }
  guardarPendentes(restou);
  if(f.length>restou.length)toast('✅ '+(f.length-restou.length)+' registro(s) sincronizado(s)');
}
window.addEventListener('online',sincronizarPendentes);
sincronizarPendentes();

async function verificarFrequencia(){
  if(!pessoa||!ata.numAta)return;
  const mat=$('mat').value;
  try{
    let reg=freqAta[mat]||null;
    if(!reg){
      const r=await fetch(URL_SCRIPT+'?action=frequencia&numAta='+encodeURIComponent(ata.numAta)+'&mat='+mat);
      reg=await r.json();
      if(reg)freqAta[mat]=reg;
    }
      if(mat!==$('mat').value)return;
    if(!reg){$('justificativa').value='';$('obs').value='';$('tempo').value='';mostrarFreq(false);return}
    if(reg.saida){
    mostrarFreq(true);
      $('btnEntrada').disabled=true;$('btnSaida').disabled=true;$('btnZap').disabled=true;
      $('horaEntrada').textContent='registrada às '+reg.entrada;
      $('horaSaida').textContent='registrada às '+reg.saida;
      $('tempo').value=reg.tempo;
      $('justificativa').value=reg.justificativa||'';
      $('obs').value=reg.obs||'';
      if(reg.justificativa){
        $('status').textContent='📋 '+reg.nome+' fechou por justificativa ('+reg.justificativa+'). Desistiu? Pede o aval do adm.';
        $('status').classList.remove('piscando');
        document.getElementById('btnAlterar').style.display='block';
      }else{
        $('status').textContent='⚠️ '+reg.nome+' (mat. '+mat+') já fez entrada e saída na ata nº '+ata.numAta+'.';
        $('status').classList.add('piscando');
      }
      return;
    }
    if(reg.entrada){
    mostrarFreq(true);
      $('justificativa').value='';$('obs').value='';$('tempo').value='';
      const [h,m]=reg.entrada.split(':').map(Number);
      const d=new Date();d.setHours(h,m,0,0);

      aberto={mat,...pessoa,tipo:ata.tipo,numAta:ata.numAta,inicio:ata.horaIni,usuario:ata.usuario,localReuniao:ata.congregacao||'',mes:$('mes').value,ano:$('ano').value,entrada:d.toISOString(),saida:'',tempo:'',horas:'',data:d.toISOString().slice(0,10)}
      $('btnEntrada').disabled=true;$('btnSaida').disabled=false;$('btnZap').disabled=true;$('codigo').disabled=true;
      $('horaEntrada').textContent='registrada às '+reg.entrada;
      $('horaSaida').textContent='toque ao sair';
      $('status').textContent='⚠️ '+pessoa.nome+' (mat. '+mat+') já está registrado na ata nº '+ata.numAta+'. Entrada às '+reg.entrada+'. Toque em SAÍDA ao sair.';
    }
  }catch(e){}
}

async function registrar(tipo){
  if(tipo==='entrada'){suprimirAviso=true;completarMatricula();suprimirAviso=false}
  if(!ata.numAta){toast('⚠️ Sem ata carregada, não dá pra registrar');return}
  if(!pessoa){toast('⚠️ Matrícula não encontrada');$('mat').focus();return}
  if(tipo==='entrada'&&freqAta[$('mat').value]){
    const reg=freqAta[$('mat').value];
    $('status').textContent='⚠️ '+reg.nome+' (mat. '+$('mat').value+') já está registrado na ata nº '+ata.numAta+'.\nEntrada: '+reg.entrada+(reg.saida?' • Saída: '+reg.saida:'');
    return;
  }
  if($('justificativa').value==='Outros Motivos'&&!$('obs').value.trim()){
    toast('⚠️ Outros Motivos: Por gentileza, justifique em Observações');
    $('status').textContent='⚠️ Outros Motivos precisa de justificativa em Observações.';
    $('obs').focus();return;
  }
if(USAR_CODIGO&&tipo==='entrada'&&$('codigo').value!==codigoGerado){toast('⚠️ Código não confirmado');return}
  if(tipo==='entrada'&&passouFim()){
    let liberado=false,pendente=false;
    try{
      const r=await fetch(URL_SCRIPT,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},
        body:JSON.stringify({action:'consultarLiberacao',numAta:ata.numAta,mat:$('mat').value})});
      const d=await r.json();
      liberado=!!d.liberado;
      pendente=!!d.pendente;
    }catch(e){}
    if(liberado){
      const agora=new Date();
      $('justificativa').value='Outros Motivos';
      $('obs').value='Registro de frequência pós-reunião, liberado pelo administrador a pedido do obreiro que esqueceu de registrar durante a reunião.';
      aberto={mat:$('mat').value,...pessoa,tipo:ata.tipo,numAta:ata.numAta,inicio:ata.horaIni,usuario:ata.usuario,mes:$('mes').value,ano:$('ano').value,entrada:agora.toISOString(),saida:agora.toISOString(),tempo:'00:00',horas:'0,00',data:agora.toISOString().slice(0,10)}
      registros.unshift(aberto);
      $('horaEntrada').textContent='registrada às '+hora(agora);
      $('horaSaida').textContent='registrada às '+hora(agora);
      $('tempo').value='00:00 (0,00h)';
      $('btnEntrada').disabled=true;$('btnSaida').disabled=true;$('mat').disabled=false;
      $('status').textContent='✅ '+pessoa.nome.split(' ')[0]+', você já foi liberado pelo administrador.\nSua frequência foi registrada às '+hora(agora)+'.';
      toast('✅ Frequência registrada com liberação do adm');
      salvarNaPlanilha();aberto=null;
      return;
    }
    if(pendente){
      $('status').textContent='⏳ '+pessoa.nome.split(' ')[0]+', você já fez o pedido de liberação pra esta ata.\nAguarde o administrador liberar e tente registrar novamente.';
      toast('⏳ Pedido já enviado, aguardando o adm');
      return;
    }
const msg='*Pedido de Justificativa de Ausência*\n------------------------------------------------------------\nNome: *'+pessoa.nome+'*\nMatrícula: *'+$('mat').value+'*\nNº Ata: *'+ata.numAta+'*\n------------------------------------------------------------\nSolicito liberação de Registro de Frequência para Justificativa de Ausência';
mostrarAvisoFim(msg);
return;
  }
  if(tipo==='saida'&&antesFim()&&!/\bsa[ií]da\b/i.test($('obs').value)){
    $('status').textContent='⚠️ A reunião ainda não terminou, termina às '+ata.horaFim+'. Pra sair antes, escreva o motivo em Observações usando a palavra saída. Ex: Saída antecipada: ...';
    toast('⚠️ Reunião não terminou');
    $('obs').focus();return;
  }
  const d=new Date();
  if(tipo==='entrada'){
    aberto={mat:$('mat').value,...pessoa,tipo:ata.tipo,numAta:ata.numAta,inicio:ata.horaIni,usuario:ata.usuario,mes:$('mes').value,ano:$('ano').value,entrada:d.toISOString(),saida:'',tempo:'',horas:'',data:d.toISOString().slice(0,10), obs:''};
    if($('justificativa').value){fecharPorJustificativa();return}
    registros.unshift(aberto);
    $('horaEntrada').textContent='registrada às '+hora(d);$('horaSaida').textContent='toque ao sair';
    $('btnEntrada').disabled=true;$('btnSaida').disabled=false;$('mat').disabled=true;$('btnZap').disabled=true;$('codigo').disabled=true;
    toast('✅ Entrada registrada!');
    salvarNaPlanilha();
  }else{
    aberto.saida=d.toISOString();
    const min=Math.round((d-new Date(aberto.entrada))/60000);
    aberto.tempo=String(Math.floor(min/60)).padStart(2,'0')+':'+String(min%60).padStart(2,'0');
    aberto.horas=(min/60).toFixed(2).replace('.',',');
    aberto.justificativa=$('justificativa').value;aberto.obs=$('obs').value;
    $('tempo').value=aberto.tempo+' ('+aberto.horas+'h)';
    $('horaSaida').textContent='registrada às '+hora(d);
    $('btnEntrada').disabled=true;$('horaEntrada').textContent=USAR_CODIGO?'aguardando código':'aguardando matrícula';$('btnSaida').disabled=true;$('mat').disabled=false;$('codigo').disabled=!USAR_CODIGO;
    $('status').textContent='Saída registrada. Tempo total: '+aberto.tempo;
    toast('👋 Saída registrada • '+aberto.tempo);salvarNaPlanilha();aberto=null;
  }
}

let btnAlterar=document.createElement('button');
btnAlterar.type='button';btnAlterar.id='btnAlterar';
btnAlterar.textContent='🔓 Alterar';
btnAlterar.style.cssText='display:none;flex:.9;width:auto;margin:0;background:linear-gradient(135deg,#f97316,#ea580c);padding:10px 4px';
$('btnEncerrar').before(btnAlterar);

let modalAdm=document.createElement('div');
modalAdm.style.cssText='display:none;position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:10002;align-items:center;justify-content:center;padding:20px';
modalAdm.innerHTML=`<div style="background:#fff;border-radius:12px;padding:24px 20px;max-width:360px;width:100%;text-align:center">
<div style="font-size:16px;font-weight:800;color:#DC2626;margin-bottom:12px">🔒 Senha do Administrador</div>
<input type="password" id="senhaAdm" placeholder="Digite a senha do adm" autocomplete="off" style="text-align:center;width:100%;padding:12px;box-sizing:border-box">
<div id="erroSenhaAdm" style="display:none;color:#DC2626;font-weight:700;font-size:13px;margin-top:10px">Senha incorreta</div>
<div style="display:flex;gap:10px;margin-top:20px">
<button type="button" id="btnCancelarAdm" style="flex:1;background:#E5E7EB;border:none;padding:13px;border-radius:8px;font-weight:800;cursor:pointer">Cancelar</button>
<button type="button" id="btnConfirmarAdm" style="flex:1;background:#DC2626;color:#fff;border:none;padding:13px;border-radius:8px;font-weight:800;cursor:pointer">Confirmar</button>
</div></div>`;
document.body.appendChild(modalAdm);

btnAlterar.onclick=()=>{
  $('senhaAdm').value='';$('erroSenhaAdm').style.display='none';
  modalAdm.style.display='flex';
  setTimeout(()=>$('senhaAdm').focus(),100);
};
$('btnCancelarAdm').onclick=()=>modalAdm.style.display='none';
$('senhaAdm').addEventListener('keydown',e=>{if(e.key==='Enter')$('btnConfirmarAdm').click()});
$('btnConfirmarAdm').onclick=async()=>{
  const senha=$('senhaAdm').value.trim();
  if(!senha)return;
  const btn=$('btnConfirmarAdm');btn.disabled=true;btn.textContent='⏳ Conferindo...';
  try{
    const r=await fetch(URL_SCRIPT,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},
      body:JSON.stringify({action:'liberarFrequencia',numAta:ata.numAta,mat:$('mat').value,senha})});
    const d=await r.json();
    if(!d.ok)throw new Error(d.erro||'erro');
    modalAdm.style.display='none';btnAlterar.style.display='none';
    const agora=new Date();
    aberto={mat:$('mat').value,...pessoa,tipo:ata.tipo,numAta:ata.numAta,inicio:ata.horaIni,usuario:ata.usuario,mes:$('mes').value,ano:$('ano').value,entrada:agora.toISOString(),saida:'',tempo:'',horas:'',data:agora.toISOString().slice(0,10)}
    $('justificativa').value='';$('obs').value='';$('tempo').value='';
    $('horaEntrada').textContent='registrada às '+d.entrada;
    $('horaSaida').textContent='toque ao sair';
    $('btnEntrada').disabled=true;$('btnSaida').disabled=false;$('mat').disabled=true;
    $('status').classList.remove('piscando');
    $('status').textContent='✅ Aval de '+(d.nomeAdm||'adm')+'. Frequência reaberta, entrada às '+d.entrada+'.';
    toast('✅ Frequência liberada pelo adm');
  }catch(e){
    $('erroSenhaAdm').textContent=e.message;$('erroSenhaAdm').style.display='block';
    $('senhaAdm').value='';$('senhaAdm').focus();
  }
  btn.disabled=false;btn.textContent='Confirmar';
};

function fecharPorJustificativa(){
  const d=new Date();
  aberto.entrada=d.toISOString();aberto.saida=d.toISOString();
  aberto.tempo='00:00';aberto.horas='0,00';
  aberto.justificativa=$('justificativa').value;aberto.obs=$('obs').value;
  if(!registros.includes(aberto))registros.unshift(aberto);
  $('horaEntrada').textContent='registrada às '+hora(d);
  $('horaSaida').textContent='registrada às '+hora(d);
  $('tempo').value='00:00 (0,00h)';
  $('btnEntrada').disabled=true;$('btnSaida').disabled=true;$('mat').disabled=false;
  btnAlterar.style.display='block';
  $('status').textContent='📋 Frequência fechada por justificativa: '+aberto.justificativa+' às '+hora(d)+'.';
  toast('📋 Justificativa registrada');
  salvarNaPlanilha();aberto=null;
}
$('justificativa').addEventListener('change',()=>{
  if(!aberto||!$('justificativa').value)return;
  if($('justificativa').value==='Outros Motivos'&&!$('obs').value.trim()){
    toast('⚠️ Outros Motivos: justifique em Observações');$('obs').focus();return;
  }
  fecharPorJustificativa();
});
$('obs').addEventListener('change',()=>{
  if(aberto&&$('justificativa').value==='Outros Motivos'&&$('obs').value.trim())fecharPorJustificativa();
});

function minutosAgora(){const d=new Date();return d.getHours()*60+d.getMinutes()}
function minutosDe(h){const p=String(h||'').split(':');return p.length<2?null:Number(p[0])*60+Number(p[1])}
function fimDateTime(){const p=partesData(ata.dataAta);const f=minutosDe(ata.horaFim);if(!p.ano||f===null)return null;return new Date(+p.ano,+p.mes-1,+p.dia,Math.floor(f/60),f%60)}
function passouFim(){const f=fimDateTime();return f!==null&&new Date()>f}
function antesFim(){const f=fimDateTime();return f!==null&&new Date()<f}

let btnLiberarFim=document.createElement('button');
btnLiberarFim.type='button';btnLiberarFim.id='btnLiberarFim';
btnLiberarFim.textContent='🔓 Liberar registro (adm)';
btnLiberarFim.style.cssText='display:none;width:100%;margin-top:10px;background:#DC2626;color:#fff;border:none;padding:14px;border-radius:10px;font-weight:800;cursor:pointer';
document.querySelector('.card.fixa').appendChild(btnLiberarFim);

let modalFim=modalAdm.cloneNode(true);
modalFim.querySelector('input').id='senhaAdmFim';
modalFim.querySelectorAll('div')[2].id='erroSenhaAdmFim';
let botoesFim=modalFim.querySelectorAll('button');
botoesFim[0].id='btnCancelarAdmFim';botoesFim[1].id='btnConfirmarAdmFim';
document.body.appendChild(modalFim);

btnLiberarFim.onclick=()=>{
  $('senhaAdmFim').value='';$('erroSenhaAdmFim').style.display='none';
  modalFim.style.display='flex';
  setTimeout(()=>$('senhaAdmFim').focus(),100);
};
$('btnCancelarAdmFim').onclick=()=>modalFim.style.display='none';
$('senhaAdmFim').addEventListener('keydown',e=>{if(e.key==='Enter')$('btnConfirmarAdmFim').click()});
$('btnConfirmarAdmFim').onclick=async()=>{
  const senha=$('senhaAdmFim').value.trim();
  if(!senha)return;
  const btn=$('btnConfirmarAdmFim');btn.disabled=true;btn.textContent='⏳ Conferindo...';
  const agora=new Date();
  try{
    const r=await fetch(URL_SCRIPT,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},
body:JSON.stringify({action:'registrarAposFinal',senha,mat:$('mat').value,...pessoa,tipo:ata.tipo,numAta:ata.numAta,inicio:ata.horaIni,usuario:ata.usuario,localReuniao:ata.congregacao||'',horaFim:ata.horaFim||'',mes:$('mes').value,ano:$('ano').value,entrada:agora.toISOString(),saida:agora.toISOString(),tempo:'00:00',horas:'0,00',data:agora.toISOString().slice(0,10),justificativa:$('justificativa').value,obs:$('obs').value})});
    const d=await r.json();
    if(!d.ok)throw new Error(d.erro||'erro');
    modalFim.style.display='none';btnLiberarFim.style.display='none';
    registros.unshift({mat:$('mat').value,...pessoa,tipo:ata.tipo,entrada:agora.toISOString(),saida:agora.toISOString(),tempo:'00:00',data:agora.toISOString().slice(0,10)});
    $('horaEntrada').textContent='registrada às '+hora(agora);
    $('horaSaida').textContent='registrada às '+hora(agora);
    $('tempo').value='00:00 (0,00h)';
    $('btnEntrada').disabled=true;$('btnSaida').disabled=true;$('mat').disabled=false;
    $('status').textContent='✅ Liberado pelo adm '+(d.nomeAdm||'')+'. Entrada e saída registradas às '+hora(agora)+'.';
    toast('✅ Frequência registrada com aval do adm');
  }catch(e){
    $('erroSenhaAdmFim').textContent=e.message;$('erroSenhaAdmFim').style.display='block';
    $('senhaAdmFim').value='';$('senhaAdmFim').focus();
  }
  btn.disabled=false;btn.textContent='Confirmar';
};

let modalAviso=document.createElement('div');
modalAviso.style.cssText='display:none;position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:10003;align-items:flex-start;justify-content:center;padding:42vh 20px 20px';
modalAviso.innerHTML=`<div style="background:#fff;border-radius:20px;padding:24px 20px;max-width:360px;width:100%;text-align:center;box-shadow:0 12px 30px rgba(23,53,45,.25)">
<div style="font-size:17px;font-weight:800;color:#17352d;margin-bottom:12px">⚠️ ATENÇÃO</div>
<div id="textoAviso" style="color:#61766a;font-size:15px;line-height:1.5"></div>
<div style="display:flex;gap:10px;margin-top:20px">
<button type="button" id="btnCancelarAviso" style="flex:1;background:#E5E7EB;border:none;padding:13px;border-radius:13px;font-weight:800;cursor:pointer">Agora não</button>
<button type="button" id="btnOkAviso" style="flex:1;background:#2f7d67;color:#fff;border:none;padding:13px;border-radius:13px;font-weight:800;cursor:pointer">Avisar no Zap</button>
</div></div>`;
document.body.appendChild(modalAviso);
let msgAviso='';
function mostrarAvisoFim(msg){
  msgAviso=msg;
  $('textoAviso').innerHTML='A reunião '+ata.tipo+' referente ata sob nº '+ata.numAta+', finalizou às '+ata.horaFim+' do dia '+$('data').value+'. Não podendo mais Registrar a Frequencia do dia do evento.<br><br>Mas, desejas enviar um pedido de liberação ao administrador para Justificativa da Ausência?';
  modalAviso.style.display='flex';
}
$('btnCancelarAviso').onclick=()=>modalAviso.style.display='none';
$('btnOkAviso').onclick=async()=>{
  modalAviso.style.display='none';
  try{
    await fetch(URL_SCRIPT,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},
      body:JSON.stringify({action:'pedirLiberacao',numAta:ata.numAta,mat:$('mat').value,nome:pessoa.nome})});
  }catch(e){}
  window.open('https://wa.me/5591986032155?text='+encodeURIComponent(msgAviso),'_blank');
};


if(true){
  let modalEncerrar=document.createElement('div');
  modalEncerrar.style.cssText='display:none;position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:10007;align-items:center;justify-content:center;padding:20px';
  modalEncerrar.innerHTML=`<div style="background:#fff;border-radius:20px;padding:16px 14px;max-width:460px;width:100%;text-align:center;box-shadow:0 12px 30px rgba(23,53,45,.25);max-height:90vh;overflow-y:auto">
  <div style="border-radius:22px;padding:14px 16px;color:#27272a;border:1px solid rgba(255,255,255,.8);background:radial-gradient(340px 340px at 0% 110%,rgba(250,204,21,.55),rgba(253,224,71,.25) 45%,transparent 65%),linear-gradient(120deg,#e4e4e7,#f4f4f5,#d4d4d8,#f4f4f5,#e4e4e7)">
    <div style="height:5px;border-radius:99px;background:linear-gradient(90deg,var(--roxo),var(--azul),var(--rosa));margin:0 18px 9px"></div>
    <div style="font-size:11px;font-weight:900;letter-spacing:2.5px;color:var(--roxo)">🔒 ENCERRAR ATA</div>
    <div id="tituloEncerrar" style="font-size:18px;font-weight:900;color:var(--escuro);margin:8px 0 4px">Encerrar a ata atual?</div>
    <div id="textoEncerrar" style="font-size:14px;color:#71717a;font-weight:600">Depois disso vai abrir a lista pra escolher outra reunião.</div>
  </div>
  <div id="listaPendentes" style="text-align:left;margin-top:12px"></div>
  <div id="erroEncerrar" style="display:none;margin-top:12px;background:#FEF2F2;border:1.5px solid #DC2626;color:#DC2626;font-weight:800;font-size:14px;border-radius:13px;padding:12px;line-height:1.5"></div>
  <div id="barraWrap" style="display:none;margin-top:12px;text-align:left">
    <div id="barraTexto" style="font-size:13px;font-weight:800;color:#17352d;margin-bottom:6px">Salvando... 0%</div>
    <div style="background:#E5E7EB;border-radius:99px;height:14px;overflow:hidden">
      <div id="barra" style="background:linear-gradient(90deg,var(--roxo),var(--rosa));height:100%;width:0%;border-radius:99px;transition:width .4s"></div>
    </div>
  </div>
  <div id="senhaEncerrarWrap" style="display:none;margin-top:12px">
    <input type="password" id="senhaEncerrar" placeholder="🔒 Senha do adm pra fechar mesmo assim" autocomplete="off" style="text-align:center;width:100%;padding:14px;box-sizing:border-box;border:2.5px solid var(--roxo);border-radius:13px;font-size:16px;font-weight:700;color:#17352d;background:#faf5ff;box-shadow:0 0 0 4px rgba(124,58,237,.15)">
  </div>
  <button type="button" id="btnFecharPendentes" style="display:none;width:100%;margin-top:12px;background:linear-gradient(90deg,var(--roxo),var(--rosa));color:#fff;border:none;padding:13px;border-radius:13px;font-weight:800;cursor:pointer">Dar saída nos selecionados e encerrar</button>
  <div style="display:flex;gap:10px;margin-top:10px">
    <button type="button" id="btnCancelarEncerrar" style="flex:1;background:#E5E7EB;color:#17352d;border:none;padding:13px;border-radius:13px;font-weight:800;cursor:pointer">Cancelar</button>
    <button type="button" id="btnConfirmarEncerrar" style="flex:1;background:#DC2626;color:#fff;border:none;padding:13px;border-radius:13px;font-weight:800;cursor:pointer">Encerrar</button>
  </div></div>`;
  document.body.appendChild(modalEncerrar);

  async function postAcao(dados){
    const r=await fetch(URL_SCRIPT,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(dados)});
    return r.json();
  }

  function mostrarErroEncerrar(msg){
    const el=$('erroEncerrar');
    el.textContent='⚠️ '+msg;
    el.style.display='block';
  }
  function limparErroEncerrar(){
    const el=$('erroEncerrar');
    el.textContent='';el.style.display='none';
  }

  function mostrarProgresso(pct,texto){
    $('barraWrap').style.display='block';
    $('barra').style.width=pct+'%';
    $('barraTexto').textContent=(texto||'Salvando...')+' '+pct+'%';
  }
  function esconderProgresso(){
    $('barraWrap').style.display='none';
    $('barra').style.width='0%';
  }

  function detalheAta(){
    return '<span style="display:block;text-align:left;background:#fff;border:1px solid rgba(39,39,42,.10);border-radius:13px;padding:11px 12px;margin:10px 0;line-height:1.7">'
      +'📋 <b>Ata nº:</b> '+(ata.numAta||'')+'<br>'
      +'📌 <b>Reunião:</b> '+(ata.tipo||'')+'<br>'
      +'📍 <b>Local:</b> '+(ata.congregacao||ata.endCong||'não informado')+'<br>'
      +'📅 <b>Data:</b> '+(ata.dataAta||$('data').value||'')
      +'</span>';
  }

  async function encerrarFinal(btn){
    limparErroEncerrar();
    btn.disabled=true;btn.textContent='⏳ Encerrando...';
    try{
      const d=await postAcao({action:'encerrarAta',numAta:ata.numAta});
      if(!d.ok)throw new Error(d.erro||'o script não confirmou o encerramento');
    }catch(e){
      esconderProgresso();
      btn.disabled=false;btn.textContent='Encerrar';
      mostrarErroEncerrar('Não encerrou a ata. Problema: '+e.message);
      return;
    }
    mostrarProgresso(100,'Ata finalizada!');
    localStorage.removeItem('scorfAtaPC');
    setTimeout(()=>location.reload(),700);
  }

  let btnEncerrar=$('btnEncerrar');

  btnEncerrar.onclick=async()=>{
    limparErroEncerrar();
    $('senhaEncerrarWrap').style.display='none';
    $('senhaEncerrar').value='';
    if(!ata.numAta){
      btnEncerrar.disabled=true;btnEncerrar.textContent='⏳ Buscando...';
      let abertas=[];
      try{
        const r=await fetch(URL_SCRIPT+'?action=listar');
        const lista=await r.json();
        abertas=(Array.isArray(lista)?lista:[]).filter(a=>a&&String(a.numAta||'').trim()!==''&&String(a.fechada||'').toUpperCase()!=='FECHADA').reverse();
      }catch(e){
        mostrarErroEncerrar('Não consegui buscar as atas abertas. Problema: '+e.message);
      }
      btnEncerrar.disabled=false;btnEncerrar.innerHTML='🔒 Encerrar<small>ata</small>';
      $('tituloEncerrar').textContent='⚠️ Informe a ata correta pra encerramento';
      $('textoEncerrar').textContent=abertas.length?'Nenhuma ata na tela. Escolhe uma das '+abertas.length+' ata(s) aberta(s):':'Nenhuma ata aberta encontrada.';
      const lista=$('listaPendentes');lista.innerHTML='';
      abertas.forEach(a=>{
        let card=document.createElement('button');
        card.type='button';
        card.style.cssText='display:block;width:100%;text-align:left;background:#f4f8f5;border:1.5px solid var(--linha);border-radius:13px;padding:11px 12px;margin-bottom:8px;cursor:pointer';
        card.innerHTML='<b style="color:#17352d;font-size:15px">Ata nº '+(a.numAta||'')+' • '+(a.tipo||'Reunião')+'</b>'
          +'<span style="display:block;font-size:13px;color:#61766a;margin-top:3px">📅 '+(a.dataAta||'')+' • 🕐 '+(a.horaIni||'')+' às '+(a.horaFim||'')+'</span>'
          +'<span style="display:block;font-size:13px;color:#61766a;margin-top:2px">📍 '+(a.congregacao||a.endCong||'sem local')+'</span>';
        card.onclick=()=>{
          ata=a;
          $('numAta').value=a.numAta;
          $('data').value=partesData(a.dataAta).texto;
          $('tipo').value=a.tipo||'';
          $('inicio').value=a.horaIni||'';
          if(document.getElementById('horaFim'))$('horaFim').value=a.horaFim||'';
          modalEncerrar.style.display='none';
          btnEncerrar.click();
        };
        lista.appendChild(card);
      });
      $('btnFecharPendentes').style.display='none';
      $('btnConfirmarEncerrar').style.display='none';
      modalEncerrar.style.display='flex';
      return;
    }
    btnEncerrar.disabled=true;btnEncerrar.textContent='⏳ Conferindo...';
    let pendentes=[],horaFim=ata.horaFim||'',totalFreq=0;
    esconderProgresso();
    try{
      const d=await postAcao({action:'listarPendentesAta',numAta:ata.numAta});
      if(!d.ok)throw new Error(d.erro||'o script não confirmou');
      pendentes=d.pendentes||[];horaFim=d.horaFim||horaFim;totalFreq=d.total||0;
    }catch(e){
      mostrarErroEncerrar('Não consegui conferir quem tá pendente. Problema: '+e.message);
    }
    btnEncerrar.disabled=false;btnEncerrar.innerHTML='🔒 Encerrar<small>ata</small>';

    const lista=$('listaPendentes');lista.innerHTML='';
    if(pendentes.length){
      $('tituloEncerrar').textContent='⚠️ '+pendentes.length+' pessoa(s) sem saída';
      $('textoEncerrar').innerHTML='Os participantes abaixo ainda não registraram a saída.'+detalheAta()+'Deseja finalizar esta ata? Será registrada a saída de todos às <b>'+horaFim+'</b> e a ata será encerrada em seguida.';
      $('btnFecharPendentes').textContent='Sim, dar saída e finalizar a ata';
      pendentes.forEach(p=>{
        let item=document.createElement('label');
        item.style.cssText='display:flex;gap:10px;align-items:center;background:#f4f8f5;border:1.5px solid var(--linha);border-radius:13px;padding:11px 12px;margin-bottom:8px;cursor:pointer';
        let chk=document.createElement('input');
        chk.type='checkbox';chk.checked=true;chk.value=p.mat;chk.className='chkPendente';
        chk.style.cssText='width:20px;height:20px;flex:none';
        let txt=document.createElement('span');
        txt.innerHTML='<b style="color:#17352d;font-size:15px"></b><span style="display:block;font-size:12px;color:#61766a;margin-top:2px"></span>';
        txt.querySelector('b').textContent=p.nome;
        txt.querySelector('span').textContent='Mat: '+p.mat+' • Entrada '+p.entrada+(p.congregacao?' • '+p.congregacao:'');
        item.appendChild(chk);item.appendChild(txt);lista.appendChild(item);
      });
      $('btnFecharPendentes').style.display='block';
      $('btnConfirmarEncerrar').style.display='none';
    }else if(totalFreq===0){
      $('tituloEncerrar').textContent='⚠️ Sem registro de frequência';
      $('textoEncerrar').innerHTML='Não foi localizado nenhum registro de frequência vinculado à ata abaixo.'+detalheAta()+'Deseja realmente encerrar esta ata? Digite a senha do adm pra confirmar.';
      $('btnFecharPendentes').style.display='none';
      $('btnConfirmarEncerrar').style.display='block';
      $('btnConfirmarEncerrar').textContent='Sim, fechar mesmo assim';
      $('senhaEncerrarWrap').style.display='block';
      setTimeout(()=>$('senhaEncerrar').focus(),100);
    }else{
      $('tituloEncerrar').textContent='Encerrar a ata atual?';
      $('textoEncerrar').innerHTML='Foram localizados <b>'+totalFreq+' registro(s)</b> de frequência e nenhum participante pendente de saída.'+detalheAta()+'Deseja finalizar esta ata?';
      $('btnFecharPendentes').style.display='none';
      $('btnConfirmarEncerrar').style.display='block';
      $('btnConfirmarEncerrar').textContent='Sim, finalizar a ata';
    }
    modalEncerrar.style.display='flex';
  };

  $('btnCancelarEncerrar').onclick=()=>{modalEncerrar.style.display='none'};
  $('senhaEncerrar').addEventListener('keydown',e=>{if(e.key==='Enter')$('btnConfirmarEncerrar').click()});
  $('btnConfirmarEncerrar').onclick=async()=>{
    limparErroEncerrar();
    const btn=$('btnConfirmarEncerrar');
    if($('senhaEncerrarWrap').style.display!=='none'){
      const senha=$('senhaEncerrar').value.trim();
      if(!senha){mostrarErroEncerrar('Digite a senha do adm pra fechar mesmo assim.');$('senhaEncerrar').focus();return}
      btn.disabled=true;btn.textContent='⏳ Conferindo senha...';
      try{
        const d=await postAcao({action:'validarSenhaAdm',senha});
        if(!d.ok)throw new Error('Senha do adm incorreta');
      }catch(e){
        btn.disabled=false;btn.textContent='Sim, fechar mesmo assim';
        $('senhaEncerrar').value='';$('senhaEncerrar').focus();
        mostrarErroEncerrar(e.message+'. A ata não foi fechada.');
        return;
      }
      btn.disabled=false;btn.textContent='Sim, fechar mesmo assim';
    }
    encerrarFinal(btn);
  };
  $('btnFecharPendentes').onclick=async()=>{
    limparErroEncerrar();
    const todos=[...document.querySelectorAll('.chkPendente')];
    const mats=todos.filter(c=>c.checked).map(c=>c.value);
    if(mats.length<todos.length){
      mostrarErroEncerrar('A ata só fecha sem ninguém pendente. Marca todos os '+todos.length+', faltam '+(todos.length-mats.length)+'.');
      return;
    }
    const btn=$('btnFecharPendentes');
    btn.disabled=true;btn.textContent='⏳ Salvando...';
    mostrarProgresso(10,'Conferindo pendentes...');
    try{
      mostrarProgresso(40,'Gravando saída em K e L...');
      const d=await postAcao({action:'fecharPendentesAta',numAta:ata.numAta,mats});
      if(!d.ok)throw new Error(d.erro||'o script não confirmou');
      if(d.fechados<mats.length)throw new Error('gravou a saída de só '+d.fechados+' de '+mats.length+'. Confere as colunas K e L na planilha.');
      mostrarProgresso(75,'Saída gravada. Fechando a ata...');
    }catch(e){
      esconderProgresso();
      btn.disabled=false;btn.textContent='Sim, dar saída e finalizar a ata';
      mostrarErroEncerrar('Não gravou a saída em K e L. Problema: '+e.message);
      return;
    }
    encerrarFinal(btn);
  };
}

function limparTela(){
  pessoa=null;aberto=null;matAtual='';codigoGerado='';ata={};
  const limpa=id=>{const el=document.getElementById(id);if(el){if('value' in el)el.value='';else el.textContent=''}};
  ['numAta','data','mes','ano','mesTexto','anoTexto','tipo','inicio','horaFim','usuario',
   'mat','nome','telefone','congregacao','congUsuario','local','localReuniao','endCong',
   'funcaoEclesiastica','funcaoCongregacao','justificativa','obs','codigo'].forEach(limpa);
  $('tempo').value='--:--';
  $('mat').disabled=false;
  $('nome').disabled=true;
  $('btnEntrada').disabled=true;$('horaEntrada').textContent='';
  $('btnSaida').disabled=true;$('horaSaida').textContent='';
  $('btnZap').disabled=true;
  $('codigo').disabled=true;
  const b=document.getElementById('btnAlterar');if(b)b.style.display='none';
  const bf=document.getElementById('btnLiberarFim');if(bf)bf.style.display='none';
  limparFreq();
  localStorage.removeItem('scorfAtaPC');
  toast('🧹 Tela limpa');
  carregarAta();
  $('mat').focus();
}

/* LIMPAR: PERGUNTA O QUE FAZER */
let modalLimpar=document.createElement('div');
modalLimpar.style.cssText='display:none;position:fixed;inset:0;background:rgba(15,42,74,.45);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);z-index:10009;align-items:center;justify-content:center;padding:20px';
modalLimpar.innerHTML=`<div style="background:#fff;border-radius:24px;padding:22px 18px 18px;max-width:380px;width:100%;text-align:center;box-shadow:0 24px 60px rgba(15,42,74,.35)">
  <div style="background:linear-gradient(150deg,#eef3f9,#f7fafc);border-radius:18px;padding:22px 14px 18px">
    <div style="width:44px;height:3px;border-radius:99px;background:#b9cadd;margin:0 auto 14px"></div>
    <div style="font-size:12px;font-weight:800;letter-spacing:3px;color:#5b6b7f">🧹 LIMPAR</div>
    <div style="font-size:18px;font-weight:900;color:#0f2a4a;margin-top:8px">O que você quer fazer?</div>
  </div>
  <button type="button" id="btnLimparForm" style="width:100%;height:52px;margin-top:16px;border:1px solid #b9cadd;border-radius:14px;background:linear-gradient(150deg,#f4f7fb,#d7e3f1);color:#0f2a4a;font:inherit;font-size:14px;font-weight:900;cursor:pointer;box-shadow:0 5px 0 #a9bfd8">Limpar o formulário</button>
  <button type="button" id="btnBuscarAta" style="width:100%;height:52px;margin-top:12px;border:1px solid #0a3a8a;border-radius:14px;background:linear-gradient(90deg,#0a3a8a,#1555d6);color:#fff;font:inherit;font-size:14px;font-weight:900;cursor:pointer;box-shadow:0 5px 0 #06265c">Buscar nova ata</button>
  <button type="button" id="btnCancelarLimpar" style="width:100%;height:46px;margin-top:12px;border:none;border-radius:14px;background:#eef3f9;color:#5b6b7f;font:inherit;font-size:14px;font-weight:800;cursor:pointer">Cancelar</button>
</div>`;
document.body.appendChild(modalLimpar);

function limparFormulario(){
  pessoa=null;aberto=null;matAtual='';codigoGerado='';
  $('mat').value='';$('mat').disabled=false;
  $('nome').value='';$('nome').disabled=true;
  $('justificativa').value='';$('obs').value='';$('codigo').value='';
  $('telefone').textContent='';
  $('congUsuario').textContent='';
  $('funcaoEclesiastica').textContent='';
  $('funcaoCongregacao').textContent='';
  $('btnEntrada').disabled=true;$('horaEntrada').textContent='';
  $('btnSaida').disabled=true;$('horaSaida').textContent='';
  $('btnZap').disabled=true;
  const b=document.getElementById('btnAlterar');if(b)b.style.display='none';
  limparFreq();
  toast('🧹 Formulário limpo');
  $('mat').focus();
}

$('btnLimpar').onclick=()=>{
  modalLimpar.style.display='flex';
};
$('btnCancelarLimpar').onclick=()=>modalLimpar.style.display='none';
$('btnLimparForm').onclick=()=>{
  modalLimpar.style.display='none';
  limparFormulario();
};
$('btnBuscarAta').onclick=()=>{
  modalLimpar.style.display='none';
  carregarAta();
};
