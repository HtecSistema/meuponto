const $=id=>document.getElementById(id);
const URL_SCRIPT='https://script.google.com/macros/s/AKfycbx1LmuCxotQM3ePfHKDHm60fByhm5CZi3-7d8qyJAV1Xysvj8KCNxeKpBSHAXoTPHLzVA/exec';
const URL_CADASTRO='https://script.google.com/macros/s/AKfycbzd_hobzlk6pb1cfdq-cZlmUDUJKzd67NgYOqTVt9fAy7YvTppf4c-Dsh1PFwVVUYCWMQ/exec';
let registros=[],aberto=null,pessoa=null,ata={},cadastro=[],codigoGerado='',matAtual='';
const USAR_CODIGO=false;
localStorage.removeItem('scorfFrequencia');

fetch(URL_CADASTRO).then(r=>r.json()).then(d=>{cadastro=d}).catch(e=>{$('status').textContent='⚠️ Erro ao baixar cadastro: '+e.message});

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

async function carregarAta(dataAlvo){
  const meses=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  $('status').textContent='Buscando ata...';
  try{
    const r=await fetch(URL_SCRIPT+'?action=listar');
    const texto=await r.text();
    let lista;
    try{lista=JSON.parse(texto)}
    catch(e){$('status').textContent='⚠️ O script não devolveu JSON: '+texto.slice(0, 140);return}
    if(!Array.isArray(lista)){$('status').textContent='⚠️ Resposta inesperada: '+texto.slice(0, 140);return}
    const validas=lista.filter(a=>a&&String(a.numAta||'').trim()!=='');
    const achadas=dataAlvo?validas.filter(a=>partesData(a.dataAta).texto===dataAlvo):validas;
    ata=achadas[achadas.length-1]||{};
    if(!ata.numAta){$('status').textContent='⚠️ Nenhuma ata em '+(dataAlvo||'nenhuma data')+'. Total na planilha: '+validas.length;return}
    const p=partesData(ata.dataAta);
    $('numAta').value=ata.numAta;
    $('data').value=p.texto;
    $('mes').value=meses[parseInt(p.mes,10)-1]||'';
    $('ano').value=p.ano;
    $('tipo').value=ata.tipo||'';
    $('inicio').value=ata.horaIni||'';
    $('usuario').value=ata.usuario||'';
    $('chipAta').textContent='Ata '+ata.numAta;
    $('status').textContent='Ata carregada ('+p.texto+'). Digite a matrícula.';
  }catch(e){$('status').textContent='⚠️ Erro na busca: '+e.message}
}
carregarAta();

$('data').addEventListener('change',()=>{
  const p=partesData($('data').value.trim());
  if(p.texto)carregarAta(p.texto);
});

function buscarMatricula(){
  $('status').classList.remove('piscando');
  const achado=cadastro.find(p=>p.matricula===Number($('mat').value));
  pessoa=achado?{nome:achado.nome,congregacao:achado.congregacao,telefone:achado.telefone||'',funcaoEclesiastica:achado.funcaoEclesiastica||achado.funcao||'',funcaoCongregacao:achado.funcaoCongregacao||''}:null;
  $('nome').value=pessoa?pessoa.nome:'';
  $('congregacao').value=pessoa?pessoa.congregacao:'';
  $('telefone').value=pessoa?pessoa.telefone:'';
  $('funcaoEclesiastica').value=pessoa?pessoa.funcaoEclesiastica:'';
  $('funcaoCongregacao').value=pessoa?pessoa.funcaoCongregacao:'';
  if($('mat').value!==matAtual){
    matAtual=$('mat').value;codigoGerado='';$('codigo').value='';
    $('btnEntrada').disabled=true;$('horaEntrada').textContent='aguardando código';
    $('btnSaida').disabled=true;$('codigo').disabled=!USAR_CODIGO;
  }
  $('btnZap').disabled=!(pessoa&&pessoa.telefone);
  if(pessoa&&!pessoa.telefone)$('status').textContent='⚠️ '+pessoa.nome+' sem telefone no cadastro';
  else if(pessoa)$('status').textContent='Olá, '+pessoa.nome.split(' ')[0]+'. Toque em ENVIAR CÓDIGO NO ZAP.';
  else if($('mat').value.length===5)$('status').textContent='Matrícula '+$('mat').value+' não encontrada';
  if(pessoa&&!USAR_CODIGO){
    $('btnZap').disabled=true;
    $('codigo').disabled=true;
    $('btnEntrada').disabled=false;
    $('horaEntrada').textContent='toque para registrar';
    $('status').textContent='Olá, '+pessoa.nome.split(' ')[0]+'. Pode registrar a entrada.';
  }
  if(pessoa)verificarFrequencia();   // <-- ADICIONA ESSA LINHA
}

function completarMatricula(){
  const v=$('mat').value.replace(/\D/g,'').slice(0, 5);
  $('mat').value=v?v.padStart(5,'0'):'';
  buscarMatricula();
}
$('mat').addEventListener('input',()=>{
  $('mat').value=$('mat').value.replace(/\D/g,'').slice(0, 5);
  if($('mat').value.length===5)buscarMatricula();
  else{pessoa=null;matAtual='';codigoGerado='';$('codigo').value='';$('nome').value='';$('congregacao').value='';$('telefone').value='';$('funcaoEclesiastica').value='';$('funcaoCongregacao').value='';$('btnZap').disabled=true;$('btnEntrada').disabled=true}
});
$('mat').addEventListener('blur',completarMatricula);
$('mat').addEventListener('keydown',e=>{if(e.key==='Enter'){completarMatricula();$('mat').blur()}});

function enviarCodigo(){
  if(!USAR_CODIGO)return;
  if(!pessoa||!pessoa.telefone)return;
  codigoGerado=String(Math.floor(100000+Math.random()*900000));
  let tel=String(pessoa.telefone).replace(/\D/g,'');
  if(tel.length<=11)tel='55'+tel;
  const msg='SCorF - Olá '+pessoa.nome.split(' ')[0]+', seu código de confirmação de presença é: '+codigoGerado;
  window.open('https://wa.me/'+tel+'?text='+encodeURIComponent(msg),'_blank');
  $('status').textContent='Código enviado para '+pessoa.telefone+'. Digite o código que ele informar.';
  $('codigo').focus();
}
$('codigo').addEventListener('input',()=>{
  $('codigo').value=$('codigo').value.replace(/\D/g,'').slice(0, 6);
  if(codigoGerado&&$('codigo').value===codigoGerado){
    $('btnEntrada').disabled=false;$('horaEntrada').textContent='toque para registrar';
    $('status').textContent='✅ Código confirmado. Pode registrar a entrada.';
  }else{
    $('btnEntrada').disabled=true;$('horaEntrada').textContent='aguardando código';
  }
});

function toast(msg){$('toast').textContent=msg;$('toast').classList.add('mostra');setTimeout(()=>$('toast').classList.remove('mostra'),3200)}
const hora=d=>d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});


function pendentes(){try{return JSON.parse(localStorage.getItem('scorfPendentes')||'[]')}catch(e){return[]}}
function guardarPendentes(f){localStorage.setItem('scorfPendentes',JSON.stringify(f))}

async function enviarFrequencia(dados){
  const r=await fetch(URL_SCRIPT,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(dados)});
  const d=await r.json();
  if(!d.ok)throw new Error(d.erro||'erro na planilha');
}

async function salvarNaPlanilha(){
  if(!aberto)return;
  const dados={action:'registrarFrequencia',...aberto,justificativa:$('justificativa').value,obs:$('obs').value};
  try{
    await enviarFrequencia(dados);
    toast('✅ Salvo na planilha');
  }catch(e){
    const f=pendentes().filter(p=>!(p.numAta===dados.numAta&&p.mat===dados.mat));
    f.push(dados);guardarPendentes(f);
    toast('📴 Sem internet. Vai sincronizar depois');
  }
}

async function sincronizarPendentes(){
  let f=pendentes();
  if(!f.length||!navigator.onLine)return;
  const restou=[];
  for(const dados of f){
    try{await enviarFrequencia(dados)}catch(e){restou.push(dados)}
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
    const r=await fetch(URL_SCRIPT+'?action=frequencia&numAta='+encodeURIComponent(ata.numAta)+'&mat='+mat);
    const reg=await r.json();
    if(!reg||mat!==$('mat').value)return;
    if(reg.saida){
      $('btnEntrada').disabled=true;$('btnSaida').disabled=true;$('btnZap').disabled=true;
      $('horaEntrada').textContent='registrada às '+reg.entrada;
      $('horaSaida').textContent='registrada às '+reg.saida;
      $('tempo').value=reg.tempo;
      $('status').textContent='⚠️ '+reg.nome+' já fez entrada e saída nesta ata.';
      $('status').classList.add('piscando');
      return;
    }
    if(reg.entrada){
      const [h,m]=reg.entrada.split(':').map(Number);
      const d=new Date();d.setHours(h,m,0,0);
      aberto={mat,...pessoa,tipo:ata.tipo,numAta:ata.numAta,inicio:ata.horaIni,usuario:ata.usuario,mes:$('mes').value,ano:$('ano').value,entrada:d.toISOString(),saida:'',tempo:'',horas:'',data:d.toISOString().slice(0,10),justificativa:'',obs:''};
      $('btnEntrada').disabled=true;$('btnSaida').disabled=false;$('btnZap').disabled=true;$('codigo').disabled=true;
      $('horaEntrada').textContent='registrada às '+reg.entrada;
      $('horaSaida').textContent='toque ao sair';
      $('status').textContent='👋 '+pessoa.nome.split(' ')[0]+', entrada de '+reg.entrada+' recuperada. Toque em SAÍDA ao sair.';
    }
  }catch(e){}
}

function registrar(tipo){
  if(tipo==='entrada')completarMatricula();
  if(!ata.numAta){toast('⚠️ Sem ata carregada, não dá pra registrar');return}
  if(!pessoa){toast('⚠️ Matrícula não encontrada');$('mat').focus();return}
  if(USAR_CODIGO&&tipo==='entrada'&&$('codigo').value!==codigoGerado){toast('⚠️ Código não confirmado');return}
  const d=new Date();
  if(tipo==='entrada'){
    aberto={mat:$('mat').value,...pessoa,tipo:ata.tipo,numAta:ata.numAta,inicio:ata.horaIni,usuario:ata.usuario,mes:$('mes').value,ano:$('ano').value,entrada:d.toISOString(),saida:'',tempo:'',horas:'',data:d.toISOString().slice(0, 10), justificativa:'', obs:''};
    registros.unshift(aberto);
    $('horaEntrada').textContent='registrada às '+hora(d);$('horaSaida').textContent='toque ao sair';
    $('btnEntrada').disabled=true;$('btnSaida').disabled=false;$('mat').disabled=true;$('btnZap').disabled=true;$('codigo').disabled=true;
    $('status').textContent='✅ '+pessoa.nome+' presente desde '+hora(d);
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
  listar();
}
function listar(){
  const hoje=new Date().toISOString().slice(0, 10),dia=registros.filter(r=>r.data===hoje);
  $('qTotal').textContent=dia.length+(dia.length===1?' registro':' registros');
  $('lista').innerHTML=dia.length?dia.map(r=>`<div class="item"><div><b>${r.nome}</b><span>Mat: ${r.mat} • ${r.congregacao} • ${r.tipo}</span><span>Entrada: ${hora(new Date(r.entrada))} • Saída: ${r.saida?hora(new Date(r.saida)):'--:--'} • Tempo: ${r.tempo||'--:--'}</span></div><div class="tag ${r.saida?'':'aberto'}">${r.saida?'CONCLUÍDO':'PRESENTE'}</div></div>`).join(''):'<div class="vazio">Ninguém registrou ainda hoje.</div>';
}
listar();
