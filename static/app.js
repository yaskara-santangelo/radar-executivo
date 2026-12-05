'use strict';

const icons = {
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  spark:'<path d="m12 3 2.6 6.4L21 12l-6.4 2.6L12 21l-2.6-6.4L3 12l6.4-2.6zM20 2v4M18 4h4"/>',
  search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', arrow:'<path d="M5 12h14m-5-5 5 5-5 5"/>',
  chevron:'<path d="m9 5 7 7-7 7"/>', down:'<path d="m6 9 6 6 6-6"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>', clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  scale:'<path d="M12 3v18M6 21h12M3 7h18M6 7l-4 8h8L6 7zm12 0-4 8h8l-4-8z"/>',
  check:'<path d="m5 12 4 4L19 6"/>', upload:'<path d="M12 16V3m-5 5 5-5 5 5M3 16v5h18v-5"/>',
  external:'<path d="M14 3h7v7m0-7L10 14M10 3H3v18h18v-7"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5"/>', menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
};
const icon=(name,cls='')=>`<svg class="icon ${cls}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]||icons.file}</svg>`;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>v==null?'Não informado':new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',minimumFractionDigits:Number.isInteger(v)?0:2}).format(v);
const plural=(n,one,many=one+'s')=>`${n} ${n===1?one:many}`;
const severityRank={Alta:0,Média:1,Baixa:2};
const sortAlerts=list=>[...list].sort((a,b)=>(severityRank[a.severity]??9)-(severityRank[b.severity]??9)||(b.date||'').localeCompare(a.date||''));
const annualAmount=c=>c.amount==null?null:c.amount*(c.amountPeriod==='anual'?1:12);
const sumAmounts=(contracts,period='mensal')=>{const priced=contracts.filter(c=>c.amount!=null);return priced.length?priced.reduce((n,c)=>n+annualAmount(c),0)/(period==='anual'?1:12):null;};
const localDay=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const date=v=>{if(!v)return 'Não informada'; const d=new Date(v.length===10?v+'T12:00:00':v);return Number.isNaN(+d)?v:d.toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'});};
const norm=v=>String(v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const categories=['Legislação','Exceção contratual','Outros'];
const clientsSeed=[
  {id:'c1',name:'Aurora Tecnologia',initials:'AT',sector:'Tecnologia',color:'blue'},
  {id:'c2',name:'Vértice Engenharia',initials:'VE',sector:'Engenharia',color:'purple'},
  {id:'c3',name:'Grupo Alvorada',initials:'GA',sector:'Varejo',color:'amber'},
  {id:'c4',name:'Oliva Saúde',initials:'OS',sector:'Saúde',color:'green'},
  {id:'c5',name:'Nexo Logística',initials:'NL',sector:'Logística',color:'slate'},
];
function seed(){
  const titles=['Prestação de serviços de tecnologia','Licenciamento de software','Confidencialidade e proteção de dados','Empreitada e execução de obra','Consultoria técnica especializada','Fornecimento de equipamentos','Locação comercial','Prestação de serviços médicos','Tratamento de dados pessoais','Transporte e distribuição','Armazenagem e operação logística','Manutenção de infraestrutura'];
  const owners=['c1','c1','c1','c2','c2','c3','c3','c4','c4','c5','c5','c2'];
  const amounts=[18500,8200,null,45000,12500,24000,16000,32000,6800,28000,19000,9500];
  const contracts=titles.map((title,i)=>({id:'ct'+(i+1),code:'CT-2026-'+String(i+1).padStart(3,'0'),client:owners[i],title,amount:amounts[i],start:'2026-01-15',end:['2027-01-15','2027-06-30','2026-12-20','2027-03-31'][i%4],reviewed:true,imported:false,updated:'2026-12-0'+(4-i%4),clauses:[
    {id:'objeto',title:'1. Objeto do contrato',text:`O presente instrumento tem por objeto ${title.toLowerCase()}, conforme o escopo acordado entre as partes e descrito no Anexo I.`},
    {id:'pagamento',title:'2. Preço e condições de pagamento',text:amounts[i]?`O valor mensal dos serviços será de ${money(amounts[i])}, com pagamento até o dia 10 do mês subsequente à prestação. O reajuste observará o índice e a periodicidade pactuados entre as partes.`:'Este instrumento não prevê remuneração mensal. As obrigações de confidencialidade subsistem após seu encerramento.'},
    {id:'vigencia',title:'3. Vigência e rescisão',text:'Este contrato tem início em 15/01/2026. A rescisão antecipada deverá ser comunicada com antecedência mínima de 30 dias. Eventuais penalidades devem ser expressamente acordadas entre as partes.'},
    {id:'dados',title:'4. Proteção de dados e responsabilidades',text:'As partes se comprometem a proteger os dados pessoais tratados no âmbito deste contrato. O operador poderá compartilhar os dados com terceiros, a seu exclusivo critério, sem necessidade de comunicação à contratante.'},
    {id:'foro',title:'5. Disposições gerais',text:'Qualquer alteração contratual deverá ser formalizada por escrito, por meio de aditivo assinado pelos representantes das partes. Fica eleito o foro da comarca de São Paulo.'},
  ],timeline:[{date:'2026-01-15',title:'Assinatura do contrato',text:'Início da relação contratual.'},{date:'2026-11-24',title:'Documento recebido para revisão',text:'Versão original incluída na carteira demonstrativa.'}]}));
  const alerts=[
    {id:'a1',contract:'ct1',clause:'dados',category:'Legislação',severity:'Alta',title:'Compartilhamento de dados sem critérios',description:'A cláusula permite o compartilhamento irrestrito. Revisar finalidades, responsabilidades e condições aplicáveis.',suggestion:'O compartilhamento de dados com terceiros dependerá de finalidade definida, base legal aplicável e salvaguardas contratuais documentadas.',change:'Alteração sugerida',date:'2026-12-04'},
    {id:'a2',contract:'ct4',clause:'vigencia',category:'Exceção contratual',severity:'Alta',title:'Multa de rescisão fora do padrão',description:'A minuta prevê multa de 50% do saldo remanescente, divergindo do padrão interno demonstrativo de 10%.',suggestion:'Reavaliar o percentual da multa de rescisão e registrar a negociação e a aprovação da exceção.',change:'Exceção identificada',date:'2026-12-04'},
    {id:'a3',contract:'ct8',clause:'dados',category:'Legislação',severity:'Alta',title:'Dados sensíveis exigem revisão',description:'O tratamento de informações de saúde precisa de condições específicas, ausentes nesta minuta demonstrativa.',suggestion:'Detalhar categorias de dados, finalidades, controle de acesso e obrigações das partes para o tratamento de dados sensíveis.',change:'Inclusão sugerida',date:'2026-12-03'},
    {id:'a4',contract:'ct6',clause:'pagamento',category:'Exceção contratual',severity:'Média',title:'Prazo de pagamento alterado',description:'O prazo passou de 30 para 60 dias. Confirmar o impacto financeiro e a aprovação comercial.',suggestion:'Confirmar com a área financeira a viabilidade do prazo de 60 dias antes da assinatura.',change:'Cláusula alterada',date:'2026-12-03'},
    {id:'a5',contract:'ct9',clause:'dados',category:'Legislação',severity:'Média',title:'Responsabilidades do operador indefinidas',description:'Faltam instruções documentadas para o operador de dados pessoais.',suggestion:'Incluir instruções de tratamento e procedimento de comunicação de incidentes no anexo de proteção de dados.',change:'Inclusão sugerida',date:'2026-12-02'},
    {id:'a6',contract:'ct10',clause:'foro',category:'Outros',severity:'Baixa',title:'Anexo operacional não localizado',description:'O anexo citado no instrumento não foi incluído no pacote recebido.',suggestion:'Solicitar o anexo operacional e conferir se a versão corresponde à minuta.',change:'Documento pendente',date:'2026-12-02'},
    {id:'a7',contract:'ct3',clause:'dados',category:'Legislação',severity:'Média',title:'Prazo de retenção não definido',description:'O instrumento não define critérios para eliminação ou devolução dos dados após o encerramento.',suggestion:'Definir os prazos de retenção e os procedimentos de devolução ou eliminação, observadas as obrigações legais aplicáveis.',change:'Inclusão sugerida',date:'2026-12-01'},
    {id:'a8',contract:'ct4',clause:'foro',category:'Exceção contratual',severity:'Média',title:'Garantia de execução excluída',description:'A obrigação de garantia foi retirada da última versão. Validar a exceção antes de aprovar.',suggestion:'Reintroduzir a garantia de execução ou registrar a aprovação expressa da sua exclusão.',change:'Cláusula excluída',date:'2026-12-01'},
  ];
  contracts[3].clauses.find(c=>c.id==='vigencia').text='Em caso de rescisão antecipada pela contratante, será devida multa correspondente a 50% do saldo remanescente do contrato, além dos valores devidos pelos serviços já executados.';
  for(const a of alerts){a.resolved=false;contracts.find(c=>c.id===a.contract).timeline.push({date:a.date,title:a.change,text:a.title,alert:a.id});}
  return updateReviewSources({clients:clientsSeed.map(client=>({...client})),contracts,alerts});
}
function updateReviewSources(data){
  const clause=(contract,id)=>data.contracts.find(c=>c.id===contract)?.clauses.find(cl=>cl.id===id);
  const update=(contract,id,excerpt)=>{const cl=clause(contract,id);if(cl)Object.assign(cl,excerpt);};
  update('ct3','dados',{text:'As partes manterão a confidencialidade dos dados pessoais recebidos durante a execução deste contrato, inclusive após seu encerramento.'});
  update('ct6','pagamento',{
    text:'O valor mensal será de R$ 24.000. O pagamento será realizado em até 60 dias após a emissão da nota fiscal.',
    previousVersion:'Prazo de pagamento: 30 dias.',
  });
  update('ct8','dados',{text:'A contratada poderá tratar os dados de saúde necessários à prestação dos serviços médicos previstos neste instrumento.'});
  update('ct9','dados',{text:'A contratada atuará como operadora no tratamento de dados pessoais em nome da contratante, para a execução dos serviços previstos neste contrato.'});
  update('ct10','objeto',{text:'O presente instrumento tem por objeto o transporte e a distribuição de mercadorias, conforme o escopo e os procedimentos definidos no Anexo I — Anexo Operacional.'});
  const missingAnnex=data.alerts.find(a=>a.id==='a6');
  if(missingAnnex)missingAnnex.clause='objeto';
  const removed=data.alerts.find(a=>a.id==='a8'),contract=data.contracts.find(c=>c.id==='ct4');
  if(removed&&contract){
    update('ct4','foro',{text:'Qualquer alteração contratual deverá ser formalizada por escrito, por meio de aditivo assinado pelos representantes das partes. Fica eleito o foro da comarca de São Paulo.'});
    contract.clauses.push({
      id:'garantia',title:'6. Garantia de execução (versão anterior)',
      text:'A contratada apresentará garantia de execução correspondente a 5% do valor total contratado.',
      removedAt:removed.date,
    });
    removed.clause='garantia';
  }
  data.version=2;
  return data;
}
const CONFIDENCE_FLOOR=80;
const daysBetween=(earlier,later)=>(Date.parse(later)-Date.parse(earlier))/86400000;
function exceptionState(exception,today){
  const days=daysBetween(today,exception.validUntil);
  return days<0?{kind:'expired',label:'Vencida'}:days<=30?{kind:'expiring',label:`Vencendo em ${plural(days,'dia')}`}:{kind:'valid',label:'Vigente'};
}
function exceptionScope(exception,contract){
  return exception.client===contract.client&&(!exception.supplierCategory||exception.supplierCategory===contract.supplierCategory)&&
    (exception.maxAnnualAmount==null||(annualAmount(contract)!=null&&annualAmount(contract)<=exception.maxAnnualAmount));
}
const outdatedNorms=(position,norms)=>norms.filter(n=>position.norms.includes(n.id)&&n.changedOn>position.lastReviewed);
function normImpact(data,id){
  const positions=data.positions.filter(p=>p.norms.includes(id)),ids=new Set(positions.map(p=>p.id));
  const clauses=[...new Set(positions.flatMap(p=>p.templates))];
  const exceptions=data.exceptions.filter(e=>ids.has(e.position));
  const contractIds=new Set(data.points.filter(p=>ids.has(p.position)).map(p=>p.contract));
  return {positions,clauses,exceptions,contracts:data.contracts.filter(c=>contractIds.has(c.id))};
}
function generateAlerts(data,today=localDay()){
  const generated=[];
  for(const point of data.points){
    const contract=data.contracts.find(c=>c.id===point.contract);
    const position=data.positions.find(p=>p.id===point.position);
    const exception=data.exceptions.find(e=>e.id===point.exception&&e.position===position.id&&e.client===contract.client);
    const norms=outdatedNorms(position,data.norms);
    const state=exception&&exceptionState(exception,today);
    const outOfScope=exception&&!exceptionScope(exception,contract);
    const client=data.clients.find(c=>c.id===contract.client);
    const causes=[];
    if(state?.kind==='expired')causes.push({
      key:'validade',title:'Exceção vencida em uso',category:'Exceção contratual',severity:'Alta',recipient:exception.approver,
      description:`A autorização de ${exception.approvedValue} venceu em ${date(exception.validUntil)}.`,
      suggestion:'Reavalie a cláusula e confirme a substituição ou uma nova aprovação antes de aceitar.'});
    if(outOfScope)causes.push({
      key:'alcance',title:'Precedente fora do alcance',category:'Exceção contratual',severity:'Alta',recipient:client.associate,
      description:`A exceção ${exception.id} não cobre a categoria ou o valor anual deste contrato.`,
      suggestion:`Não aplique o precedente. Prepare um pedido de aprovação para ${exception.approver}.`,approvalChance:point.approvalChance});
    for(const legal of norms)causes.push({
      key:`norma-${legal.id}`,title:`Playbook desatualizado: ${position.topic.toLowerCase()}`,category:'Legislação',severity:'Alta',
      recipient:position.id==='P-JUROS'?'Escritório':client.associate,
      description:`${legal.name} foi alterada após a revisão da posição ${position.id}.`,
      suggestion:position.id==='P-TRIB'?'Não rejeite ainda. Confira o pedido do fornecedor à luz da LC 214/2025.':'Confira a mudança legal e revise a posição e o trecho antes de aceitar.'});
    if(point.acceptance!=='advogado'&&point.confidence<CONFIDENCE_FLOOR)causes.push({
      key:'confianca',title:'Leitura precisa de conferência',category:'Outros',severity:'Média',recipient:client.associate,
      description:`Houve ${point.confidence}% de concordância em cinco leituras, abaixo do limite de ${CONFIDENCE_FLOOR}%.`,
      suggestion:'Confira o texto original e confirme manualmente a leitura.'});
    if(state?.kind==='expiring'&&!outOfScope)causes.push({
      key:'vencimento',title:'Exceção próxima do vencimento',category:'Exceção contratual',severity:'Média',recipient:exception.approver,
      description:`A exceção ${exception.id} é válida até ${date(exception.validUntil)}.`,suggestion:'Verifique se a exceção precisa ser renovada.'});
    if(!causes.length)continue;
    const {title,category,severity,recipient,approvalChance}=causes[0];
    generated.push({id:`blis-${point.id}-${causes.map(c=>c.key).join('-')}`,generated:true,contract:contract.id,clause:point.clause,
      point:point.id,position:position.id,exception:exception?.id,norms:position.norms,title,category,severity,recipient,approvalChance,
      confirmReading:causes.length===1&&causes[0].key==='confianca',
      change:'Próximo passo',description:causes.map(c=>c.description).join(' '),suggestion:causes.map(c=>c.suggestion).join(' '),
      date:today,resolved:false});
  }
  return generated;
}
function syncAlerts(data,today){
  const active=generateAlerts(data,today),previous=new Map(data.alerts.map(a=>[a.id,a]));
  const ids=new Set(active.map(a=>a.id));
  data.alerts=data.alerts.filter(a=>!a.generated||(a.resolved&&!ids.has(a.id))).concat(active.map(a=>{
    const old=previous.get(a.id);
    return old?{...a,date:old.date,resolved:old.resolved,resolvedAt:old.resolvedAt}:a;
  }));
  return data;
}
function toggleAlertReview(data,alert,now){
  alert.resolved=!alert.resolved;
  alert.resolvedAt=now;
  if(alert.confirmReading)data.points.find(p=>p.id===alert.point).acceptance=alert.resolved?'advogado':'pendente';
  const contract=data.contracts.find(c=>c.id===alert.contract);
  contract.updated=now;
  contract.timeline.push({date:now,title:alert.resolved?'Revisão concluída':'Revisão reaberta',text:alert.title,alert:alert.id});
}
function pointCounts(data,contract){
  const points=contract?data.points.filter(p=>p.contract===contract):data.points;
  const flagged=new Set(data.alerts.filter(a=>a.point&&!a.resolved).map(a=>a.point));
  return {checked:points.length,compliant:points.filter(p=>p.result==='Conforme').length,flagged:points.filter(p=>flagged.has(p.id)).length};
}
function blisSeed(today=localDay()){
  const clients=[{id:'alfa',name:'Alfa Alimentos',initials:'AA',sector:'Alimentos',color:'blue',associate:'João Tanaka',partner:'Helena Lins',returnDeadline:'Quinta-feira, 10/12/2026'}];
  const norms=[
    {id:'LC214',name:'LC 214/2025',article:'Art. 1º',changedOn:'2025-01-16',effectiveOn:'2025-01-16',summary:'Institui o IBS e a CBS, com transição prevista na reforma tributária.',source:'Normas.leg.br',url:'https://normas.leg.br/?urn=urn:lex:br:federal:lei.complementar:2025-01-16;214'},
    {id:'ANPD15',name:'Res. ANPD 15/2024',article:'Art. 6º',changedOn:'2024-04-24',effectiveOn:'2024-04-26',summary:'Prazo de três dias úteis para comunicar um incidente de segurança à ANPD, conforme o regulamento.',source:'Diário Oficial da União',url:'https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-15-de-24-de-abril-de-2024-556243024'},
    {id:'L14905',name:'Lei 14.905/2024',article:'Art. 2º (CC, art. 406)',changedOn:'2024-06-28',effectiveOn:'2024-08-30',summary:'Altera o critério de cálculo dos juros legais no Código Civil.',source:'Normas.leg.br',url:'https://normas.leg.br/?urn=urn:lex:br:federal:lei:2024-06-28;14905'},
    {id:'L13874',name:'Lei 13.874/2019',article:'Art. 7º (CC, art. 421-A)',changedOn:'2019-09-20',effectiveOn:'2019-09-20',summary:'Prevê o respeito à alocação de riscos convencionada pelas partes.',source:'Normas.leg.br',url:'https://normas.leg.br/?urn=urn:lex:br:federal:lei:2019-09-20;13874'},
    {id:'L13709',name:'Lei 13.709/2018',article:'Art. 46',changedOn:'2018-08-14',effectiveOn:'2020-09-18',summary:'Prevê medidas técnicas e administrativas de proteção de dados pessoais.',source:'Normas.leg.br',url:'https://normas.leg.br/?urn=urn:lex:br:federal:lei:2018-08-14;13709'},
    {id:'L10406',name:'Lei 10.406/2002',article:'Art. 473',changedOn:'2002-01-10',effectiveOn:'2003-01-11',summary:'Disciplina a denúncia unilateral e a comunicação à outra parte.',source:'Normas.leg.br',url:'https://normas.leg.br/?urn=urn:lex:br:federal:lei:2002-01-10;10406'},
  ];
  const positions=[
    ['P-TRIB','Tributos','Vedada revisão tributária.','2023-05-01','LC214','Revisão tributária'],
    ['P-TETO','Teto de responsabilidade','Limitar a responsabilidade a doze meses.','2026-02-01','L13874','Limite de responsabilidade'],
    ['P-LGPD','Incidente de dados','Comunicar incidentes em até cinco dias úteis.','2023-02-01','ANPD15','Comunicação de incidentes'],
    ['P-JUROS','Juros','Aplicar juros de mora de 1% ao mês no modelo.','2023-10-01','L14905','Juros de mora'],
    ['P-SIGILO','Proteção de dados','Prever salvaguardas e obrigação de confidencialidade.','2026-03-01','L13709','Dados e confidencialidade'],
    ['P-RESC','Rescisão','Prever notificação com antecedência de 30 dias.','2026-04-01','L10406','Notificação de rescisão'],
  ].map(([id,topic,rule,lastReviewed,legal,template])=>({id,topic,rule,lastReviewed,owner:'Helena Lins',norms:[legal],templates:[template]}));
  const expiresSoon=new Date(Date.parse(today)+26*86400000).toISOString().slice(0,10);
  const exceptions=[
    ['E1','P-RESC','45 dias','transporte',1500000,expiresSoon],
    ['E2','P-TETO','6 meses','TI',500000,'2028-12-31'],
    ['E3','P-LGPD','10 dias úteis','segurança',null,'2025-06-30'],
    ['E4','P-JUROS','2% ao mês','software',null,'2028-12-31'],
    ['E5','P-SIGILO','Sigilo por 24 meses',null,null,'2028-12-31'],
  ].map(([id,position,approvedValue,supplierCategory,maxAnnualAmount,validUntil])=>({id,position,approvedValue,supplierCategory,maxAnnualAmount,validUntil,
    client:'alfa',author:'João Tanaka',approver:'Helena Lins',origin:`E-mail de aprovação (referência fictícia: Alfa/${id})`}));
  const specs=[
    ['Nuvem Clara','software','Licenciamento de software',1250000],
    ['Embalix','embalagens','Fornecimento de embalagens',2650000],
    ['Frio Sul','transporte','Transporte refrigerado',1300000],
    ['DataGuard','segurança','Serviços de segurança de dados',1500000],
    ['Grão Bom','insumos','Fornecimento de insumos',2550000],
    ['Pixel','marketing','Serviços de marketing',350000],
  ];
  const points=[];
  const contracts=specs.map(([supplier,supplierCategory,title,amount],i)=>{
    const id=`alfa-${i+1}`,clauses=[];
    function check(position,text,readValue,result='Conforme',options={}){
      const clause=`p${clauses.length+1}`,topic=positions.find(p=>p.id===position).topic;
      clauses.push({id:clause,title:`${clauses.length+1}. ${topic}`,text});
      points.push({id:`${id}-${clause}`,contract:id,clause,topic,position,readValue,result,confidence:100,acceptance:'automático',...options});
    }
    check('P-JUROS','Em caso de atraso, incidirão juros de mora de 2% ao mês.','2% ao mês','Desvio',i===0?{exception:'E4'}:{});
    if(i===1)check('P-TRIB','Os preços poderão ser revistos para refletir o impacto da implantação do IBS e da CBS.','Revisão por IBS/CBS','Desvio');
    else check('P-RESC','A rescisão deverá ser notificada com antecedência de 30 dias.','30 dias');
    if(i===3)check('P-LGPD','A DataGuard comunicará incidentes de segurança à contratante em até 10 dias úteis.','10 dias úteis','Desvio',{exception:'E3'});
    else if(i===1)check('P-SIGILO','O tratamento das informações comerciais observará as condições do Anexo I.','Cláusula de dados não localizada','Ausente',{confidence:60,acceptance:'pendente'});
    else check('P-SIGILO','As partes devem limitar o acesso aos dados e manter a confidencialidade.','Salvaguardas e sigilo');
    if(i===5)check('P-TETO','A responsabilidade da Pixel fica limitada ao valor pago nos seis meses anteriores.','6 meses','Desvio',{exception:'E2',exceptionUse:false,approvalChance:{estimate:33,low:11,high:60}});
    else check('P-TETO','A responsabilidade fica limitada ao valor pago nos últimos doze meses.','12 meses');
    check('P-RESC','A notificação de encerramento em caso de renovação será enviada com antecedência de 30 dias.','30 dias','Conforme',{acceptance:'advogado'});
    check('P-SIGILO','As partes manterão sigilo por 24 meses após o encerramento.','24 meses','Desvio',{exception:'E5'});
    clauses.push({id:'preco',title:'7. Preço',text:`O valor anual deste contrato é de ${money(amount)}.`});
    return {id,client:'alfa',code:`CT-2026-${101+i}`,title,supplier,supplierCategory,amount,amountPeriod:'anual',start:'2026-12-07',end:'2027-12-06',
      reviewDeadline:'2026-12-10',reviewStatus:['Em revisão','Em revisão','Não revisado','Em revisão','Revisado','Em revisão'][i],updated:'2026-12-07',
      imported:false,clauses,timeline:[{date:'2026-12-07',title:'Minuta recebida',text:'Documento recebido para a revisão demonstrativa da Alfa Alimentos.'}]};
  });
  return syncAlerts({version:3,clients,contracts,positions,exceptions,norms,points,alerts:[]},today);
}
function loadDatabase(saved,today=localDay()){
  if(!Array.isArray(saved?.contracts)||!Array.isArray(saved.clients)||!Array.isArray(saved.alerts))return blisSeed(today);
  if(saved.version===1)updateReviewSources(saved);
  if(saved.version===2){
    const sample=blisSeed(today);
    const demoClient=sample.clients[0];
    const names=new Set(saved.clients.map(c=>norm(c.name.trim())));
    if(names.has(norm(demoClient.name))){
      const label=demoClient.name+' (demonstração)';
      demoClient.name=label;
      for(let n=2;names.has(norm(demoClient.name));n++)demoClient.name=label+' '+n;
    }
    return {...sample,clients:[...sample.clients,...saved.clients],
      contracts:[...sample.contracts,...saved.contracts.map(c=>({...c,amountPeriod:'mensal',reviewStatus:c.reviewed?'Revisado':'Não revisado'}))],
      alerts:[...saved.alerts,...sample.alerts]};
  }
  return saved.version===3?syncAlerts(saved,today):blisSeed(today);
}
const STORAGE_KEY='radar-executivo-v1';
let db,storedSnapshot=null;
try{storedSnapshot=localStorage.getItem(STORAGE_KEY);db=loadDatabase(JSON.parse(storedSnapshot));}catch{db=blisSeed();}
let committedSnapshot=JSON.stringify(db);
let ui={page:'overview',query:'',category:'Todas',severity:'Todas',alertStatus:'Abertos',client:'Todos',expanded:null,context:'positions',drawer:null,drawerContract:null,contract:null,clause:null,drawerAlert:null,chat:[],question:'',menu:false,storageError:''};
let returnFocus=null;
const getClient=id=>db.clients.find(c=>c.id===id);
const getContract=id=>db.contracts.find(c=>c.id===id);
const activeAlerts=()=>db.alerts.filter(a=>!a.resolved);
const contractAlerts=id=>activeAlerts().filter(a=>a.contract===id);
function saveSnapshot(storage,expected,next){
  if(storage.getItem(STORAGE_KEY)!==expected)return {ok:false,reason:'conflict'};
  const value=JSON.stringify(next);storage.setItem(STORAGE_KEY,value);return {ok:true,value};
}
function persist(data=db){
  try{const result=saveSnapshot(localStorage,storedSnapshot,syncAlerts(data));if(!result.ok){ui.storageError='Outra aba alterou a carteira. Esta alteração não foi salva. Recarregue a página antes de tentar novamente.';}else{db=data;storedSnapshot=result.value;committedSnapshot=result.value;ui.storageError='';return true;}}
  catch{ui.storageError='Não foi possível salvar: o armazenamento está cheio ou indisponível. Esta alteração não foi aplicada. Exporte seus dados antes de liberar espaço.';}
  db=JSON.parse(committedSnapshot);toast(ui.storageError);return false;
}
function toast(message){const el=document.getElementById('toast');el.textContent=message;el.classList.add('visible');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('visible'),5000);}
const button=(label,action,cls='btn',attrs='')=>`<button class="${cls}" data-action="${action}" ${attrs}>${label}</button>`;
const avatar=c=>`<span class="avatar ${c.color}">${esc(c.initials)}</span>`;
const badge=(label,type='')=>`<span class="badge ${type}">${esc(label)}</span>`;
const severity=a=>badge(a.severity,a.severity==='Alta'?'red':a.severity==='Média'?'amber':'slate');
const empty=(title,body)=>`<div class="empty">${icon('search')}<h3>${title}</h3><p>${body}</p>${button('Limpar filtros','clear','btn')}</div>`;
function nav(page,{client='Todos',category='Todas',expanded=null}={}){ui.page=page;ui.query='';ui.category=category;ui.severity='Todas';ui.client=client;ui.alertStatus='Abertos';ui.expanded=expanded;ui.menu=false;render();window.scrollTo(0,0);document.getElementById('main').focus({preventScroll:true});}
function setMenu(open){
  ui.menu=open;render();
  document.querySelector(open?'#primary-nav [aria-current="page"]':'[data-action="menu"]').focus({preventScroll:true});
}
function jumpToDocumentSection(id){
  const section=document.getElementById(id);
  if(!section)return;
  section.focus({preventScroll:true});
  section.scrollIntoView({block:'start'});
}
function render(){
  const titles={overview:'Visão geral',contracts:'Contratos',clients:'Clientes',alerts:'Alertas de revisão',context:'Base de revisão',assistant:'Assistente documental'};
  document.title='Radar Executivo · '+titles[ui.page];
  document.getElementById('app').innerHTML=`
  <aside class="sidebar ${ui.menu?'mobile-open':''}" id="primary-sidebar">
    <a class="brand" href="#" data-action="nav" data-page="overview"><img src="/static/icon.svg" width="35" height="35" alt=""/><span>radar<span class="brand-sub">EXECUTIVO</span></span></a>
    <div class="workspace"><span class="workspace-mark">RE</span><div>Meu escritório<small>Gestão de contratos</small></div>${icon('down')}</div>
    <span class="nav-label">ESPAÇO DE TRABALHO</span>
    <nav id="primary-nav" aria-label="Navegação principal">${[['overview','grid','Visão geral'],['contracts','file','Contratos'],['clients','users','Clientes'],['alerts','bell','Alertas de revisão'],['context','scale','Base de revisão'],['assistant','spark','Assistente']].map(([page,i,label])=>`<button class="nav-item ${ui.page===page?'active':''}" data-action="nav" data-page="${page}" ${ui.page===page?'aria-current="page"':''}>${icon(i)}${label}${page==='alerts'?`<span class="nav-count">${activeAlerts().length}</span>`:''}${page==='assistant'?'<span class="local-dot"></span>':''}</button>`).join('')}</nav>
    <div class="sidebar-bottom"><div class="help-card">${icon('spark')}<strong>Do detalhe à decisão.</strong><p>Encontre o que importa em cada contrato.</p>${button('Consultar documento '+icon('arrow'),'nav','text-btn','data-page="assistant"')}</div><a class="request-link" href="https://app.devin.ai/sessions/cb35dc0db4b84e53bbcd5d973999b233" target="_blank" rel="noopener">Sugerir uma melhoria ${icon('external')}</a><div class="profile"><span class="avatar blue">YS</span><div>Yaskara Santangelo<small>Área demonstrativa</small></div></div></div>
  </aside>
  ${ui.menu?'<div class="nav-scrim" data-action="dismiss-menu" aria-hidden="true"></div>':''}
  <div class="app-shell"><header class="topbar">${button(icon(ui.menu?'close':'menu'),'menu','icon-btn mobile-only',`aria-label="${ui.menu?'Fechar navegação':'Abrir navegação'}" aria-controls="primary-sidebar" aria-expanded="${ui.menu}"`)}<div class="breadcrumb">Meu escritório <span>/</span> <strong>${titles[ui.page]}</strong></div><div class="topbar-right"><span class="demo-pill"><span></span> Demonstração</span>${button(icon('bell')+(activeAlerts().length?'<span class="notification-dot"></span>':''),'nav','icon-btn','data-page="alerts" aria-label="Ver alertas"')}<span class="avatar small blue">YS</span></div></header>
  <main id="main" tabindex="-1"><div class="demo-notice">${icon('info')}<span>Dados fictícios para explorar a plataforma. Documentos importados ficam apenas neste navegador.</span>${button('Sobre esta versão','about','text-btn')}</div>
  ${ui.storageError?`<div class="storage-warning" role="alert">${icon('info')}<span>${esc(ui.storageError)}</span></div>`:''}
  ${ui.page==='overview'?overview():ui.page==='contracts'?contractsPage():ui.page==='clients'?clientsPage():ui.page==='alerts'?alertsPage():ui.page==='context'?contextPage():assistantPage()}
  <footer>Radar Executivo <span>Clareza para decidir. Segurança para agir.</span><div>${button('Exportar dados','export','footer-btn')}<span>·</span>${button('Restaurar demonstração','reset','footer-btn')}</div></footer></main></div>`;
  if(ui.drawer)renderOverlay();
}
function heading(eyebrow,title,description,actions=''){return `<div class="page-heading"><div><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p class="subtitle">${description}</p></div><div class="heading-actions">${actions}</div></div>`;}
function overview(){
  const alerts=sortAlerts(activeAlerts()),high=alerts.filter(a=>a.severity==='Alta').length,pricedCount=db.contracts.filter(c=>c.amount!=null).length,total=sumAmounts(db.contracts,'anual'),counts=pointCounts(db);
  return heading('SEU PANORAMA CONTRATUAL','Visão geral','Tudo o que você precisa acompanhar, em um só lugar.',button(icon('plus')+' Novo contrato','import','btn primary'))+`
  <div class="stats-grid">
  <button class="stat-card" data-action="nav" data-page="contracts"><span class="stat-top">Total de contratos <span class="stat-icon blue">${icon('file')}</span></span><strong>${db.contracts.length}<span>${icon('arrow')}</span></strong><span class="stat-note">Organizados por cliente</span></button>
  <button class="stat-card" data-action="nav" data-page="clients"><span class="stat-top">Clientes <span class="stat-icon purple">${icon('users')}</span></span><strong>${db.clients.length}<span>${icon('arrow')}</span></strong><span class="stat-note">Relacionamentos em um só lugar</span></button>
  <button class="stat-card" data-action="nav" data-page="alerts"><span class="stat-top">Alertas de revisão <span class="stat-icon amber">${icon('bell')}</span></span><strong>${alerts.length}<span>${icon('arrow')}</span></strong><span class="stat-note">${high?`<i class="status-dot amber"></i> ${high} de alta prioridade`:'Nenhum de alta prioridade'}</span></button>
  <button class="stat-card" data-action="nav" data-page="contracts"><span class="stat-top">Valor anual da carteira <span class="stat-icon green">R$</span></span><strong class="money-stat">${money(total)}<span>${icon('arrow')}</span></strong><span class="stat-note">${plural(pricedCount,'contrato')} com valor informado</span></button>
  </div>
  <div class="panel blis-summary"><div><strong>Revisão BLIS II</strong><p>${counts.checked} pontos verificados · ${counts.compliant} conformes · ${counts.flagged} com alerta aberto</p></div>${contextLink('Pontos verificados','points')}</div>
  <div class="overview-middle"><section class="panel review-panel"><div class="panel-heading"><div><h2>O que precisa da sua atenção</h2><p>Revisões pendentes, por tipo de ocorrência</p></div>${button('Ver todos '+icon('arrow'),'nav','text-btn','data-page="alerts"')}</div><div class="category-grid">${categories.map((category,i)=>{const count=alerts.filter(a=>a.category===category).length,pct=alerts.length?Math.round((count/alerts.length)*100):0;return `<button class="category-card" data-action="category" data-category="${category}"><span class="category-symbol ${['blue','purple','slate'][i]}">${icon(['scale','file','info'][i])}</span><strong>${count.toString().padStart(2,'0')}</strong><span>${category}</span><small>${['Mudanças e adequações legais','Condições fora do padrão','Pendências e documentos'][i]}</small><span class="category-share">${pct}% dos alertas</span><progress class="progress ${['blue','purple','slate'][i]}" max="${Math.max(alerts.length,1)}" value="${count}" aria-label="${plural(count,'alerta')} de ${category} (${pct}%)"></progress></button>`;}).join('')}</div></section>
  <section class="assistant-promo"><span class="promo-label">${icon('spark')} SEU APOIO NA REVISÃO</span><h2>Seu contrato tem<br>uma história.<br><span>Entenda cada detalhe.</span></h2><p>Consulte cláusulas, encontre respostas e acompanhe a linha do tempo do documento.</p>${button('Abrir assistente '+icon('arrow'),'nav','btn primary','data-page="assistant"')}<span class="promo-foot">Busca por trechos · Sem IA externa</span></section></div>
  <section class="panel"><div class="panel-heading"><div><h2>Revisões em destaque <span class="heading-count">${alerts.length}</span></h2><p>${alerts.length>5?`Comece pelos pontos mais importantes · Mostrando 5 de ${alerts.length}`:'Comece pelos pontos mais importantes da sua carteira'}</p></div>${button('Todos os alertas '+icon('arrow'),'nav','text-btn','data-page="alerts"')}</div>${alertTable(alerts.slice(0,5))}</section>
  <div class="bottom-grid"><section class="panel"><div class="panel-heading"><div><h2>Seus clientes</h2><p>Da visão da carteira ao detalhe do contrato</p></div>${button('Ver clientes '+icon('arrow'),'nav','text-btn','data-page="clients"')}</div><div class="client-list">${db.clients.slice(0,5).map(c=>{const ctList=db.contracts.filter(ct=>ct.client===c.id),clAlerts=alerts.filter(a=>ctList.some(ct=>ct.id===a.contract)).length;return `<button class="client-line" data-action="client" data-id="${esc(c.id)}">${avatar(c)}<span><strong>${esc(c.name)}</strong><small>${esc(c.sector)}</small></span><span class="client-line-count">${clAlerts?`<span class="badge amber">${plural(clAlerts,'alerta')}</span>`:''}<span>${plural(ctList.length,'contrato')}</span>${icon('chevron')}</span></button>`;}).join('')}</div></section><section class="panel next-panel"><div class="panel-heading"><div><h2>Próximos vencimentos</h2><p>Planeje suas renovações com antecedência</p></div>${icon('clock')}</div>${[...db.contracts].filter(c=>c.end&&c.end>=new Date().toISOString().slice(0,10)).sort((a,b)=>a.end.localeCompare(b.end)).slice(0,3).map(c=>`<button class="expiry-line" data-action="contract" data-id="${esc(c.id)}"><span class="date-square"><strong>${new Date(c.end+'T12:00:00').getDate()}</strong><small>${new Date(c.end+'T12:00:00').toLocaleDateString('pt-BR',{month:'short'})}</small></span><span><strong>${esc(c.title)}</strong><small>${esc(getClient(c.client).name)} · ${date(c.end)}</small></span>${icon('chevron')}</button>`).join('')||'<p class="muted padded">Nenhum vencimento informado.</p>'}</section></div>`;
}
function alertTable(alerts){return alerts.length?`<div class="table-scroll"><table role="table"><thead role="rowgroup"><tr role="row"><th scope="col">Ocorrência / contrato</th><th scope="col">Cliente</th><th scope="col">Tipo de revisão</th><th scope="col">Prioridade</th><th scope="col"><span class="sr-only">Ação</span></th></tr></thead><tbody role="rowgroup">${alerts.map(a=>{const c=getContract(a.contract),cl=getClient(c.client);return `<tr role="row"><td role="cell"><button class="table-title" data-action="alert" data-id="${esc(a.id)}"><span class="row-file">${icon('file')}</span><span><strong>${esc(a.title)}</strong><small>${esc(c.code)} · ${esc(c.supplier||c.title)}${a.recipient?` · Para ${esc(a.recipient)}`:''} </small></span></button></td><td role="cell"><span class="client-cell">${avatar(cl)}${button(esc(cl.name),'client','plain-link',`data-id="${esc(cl.id)}"`)}</span></td><td role="cell">${badge(a.category,a.category==='Legislação'?'blue':a.category==='Exceção contratual'?'purple':'slate')}</td><td role="cell">${a.resolved?badge('Revisado','green'):severity(a)}</td><td role="cell">${button(icon('arrow'),'alert','icon-btn',`data-id="${esc(a.id)}" aria-label="Abrir ${esc(a.title)} no contrato"`)}</td></tr>`;}).join('')}</tbody></table></div>`:empty('Nenhum alerta por aqui','Altere os filtros ou importe documentos para continuar.');}
function searchField(placeholder){return `<label class="search-input">${icon('search')}<span class="sr-only">${placeholder}</span><input id="search" type="search" placeholder="${placeholder}" value="${esc(ui.query)}" autocomplete="off" /></label>`;}
function options(list,value){return list.map(v=>`<option ${v===value?'selected':''}>${esc(v)}</option>`).join('');}
const amountLabel=c=>c.amountPeriod==='anual'?'Valor anual':'Valor mensal';
const contextLink=(label,group,id)=>button(esc(label)+icon('arrow'),'context-link','text-btn',`data-group="${group}"${id?` data-id="${esc(id)}"`:''}`);
const contractLink=c=>button(esc(c.supplier||c.title)+icon('arrow'),'alert-contract','text-btn',`data-id="${esc(c.id)}"`);
const fields=entries=>entries.map(([key,value])=>`<div><dt>${esc(key)}</dt><dd>${value}</dd></div>`).join('');
function contextCard(group,id,title,kicker,status,entries){
  return `<article class="panel blis-card" id="context-${group}-${esc(id)}" tabindex="-1">
    <div class="blis-card-heading"><div><p class="eyebrow">${esc(kicker)}</p><h2>${esc(title)}</h2></div>${status}</div>
    <dl>${fields(entries)}</dl></article>`;
}
function contextPage(){
  const groups={positions:'Posições do playbook',exceptions:'Exceções aprovadas',norms:'Normas e alterações',points:'Pontos verificados'};
  const group=ui.context,today=localDay();
  const cards=db[group].map(item=>{
    if(group==='positions'){
      const outdated=outdatedNorms(item,db.norms);
      return contextCard(group,item.id,item.topic,item.id,badge(outdated.length?'Desatualizada':'Em dia',outdated.length?'amber':'green'),[
        ['Regra',esc(item.rule)],['Responsável',esc(item.owner)],['Última revisão',date(item.lastReviewed)],
        ['Normas de referência',db.norms.filter(n=>item.norms.includes(n.id)).map(n=>contextLink(`${n.name} · ${n.article}`,'norms',n.id)).join('')],
        ['Modelos de cláusula',esc(item.templates.join(' · '))],
      ]);
    }
    if(group==='exceptions'){
      const state=exceptionState(item,today);
      const links=use=>db.contracts.filter(c=>db.points.some(p=>p.contract===c.id&&p.exception===item.id&&(p.exceptionUse!==false)===use)).map(contractLink).join('');
      return contextCard(group,item.id,item.approvedValue,item.id,badge(state.label,state.kind==='expired'?'red':state.kind==='expiring'?'amber':'green'),[
        ['Cliente',esc(getClient(item.client).name)],['Autor / aprovador',esc(`${item.author} / ${item.approver}`)],
        ['Posição flexibilizada',contextLink(item.position,'positions',item.position)],
        ['Alcance',esc(`${item.supplierCategory||'Todas as categorias'} · ${item.maxAnnualAmount==null?'sem limite de valor':'até '+money(item.maxAnnualAmount)+'/ano'}`)],
        ['Válida até',date(item.validUntil)],['Origem',esc(item.origin)],['Contratos em uso',links(true)||'Nenhum'],
        ...(links(false)?[['Precedente consultado',links(false)]]:[]),
      ]);
    }
    if(group==='norms'){
      const impact=normImpact(db,item.id);
      return contextCard(group,item.id,item.name,item.article,'',[
        ['Alteração / vigência',`${date(item.changedOn)} / ${date(item.effectiveOn)}`],['Mudança',esc(item.summary)],
        ['Fonte',`<a href="${esc(item.url)}" target="_blank" rel="noopener">${esc(item.source)}</a>`],
        ['Impacto',`${plural(impact.positions.length,'posição','posições')} · ${plural(impact.clauses.length,'modelo')} · ${plural(impact.exceptions.length,'exceção','exceções')} · ${plural(impact.contracts.length,'contrato')}`],
        ...(impact.positions.length?[
          ['Posições',impact.positions.map(p=>contextLink(p.id,'positions',p.id)).join('')],
          ['Modelos de cláusula',esc(impact.clauses.join(' · '))],
          ['Exceções',impact.exceptions.map(e=>contextLink(e.id,'exceptions',e.id)).join('')||'Nenhuma'],
          ['Contratos',impact.contracts.map(contractLink).join('')||'Nenhum'],
        ]:[]),
      ]);
    }
    const contract=getContract(item.contract),clause=contract.clauses.find(c=>c.id===item.clause);
    return contextCard(group,item.id,item.topic,`${contract.supplier} · ${contract.code}`,pointBadge(item),[
      ['Cláusula',sourceLink(item,clause.title)],['Trecho exato',esc(clause.text)],
      ['Valor lido',esc(item.readValue)],['Posição aplicada',contextLink(item.position,'positions',item.position)],
      ['Confiança da leitura',`${item.confidence}% de concordância em 5 leituras (demo)`],['Aceite',acceptanceLabel(item)],
      ...(item.exception?[['Exceção',contextLink(item.exception,'exceptions',item.exception)]]:[]),
    ]);
  });
  return heading('CONTEXTO BLIS II','Base de revisão','Consulte o playbook, as exceções, as fontes legais e os pontos que sustentam as revisões.')+
    `<div class="category-tabs" role="group" aria-label="Registros BLIS II">${Object.entries(groups).map(([id,label])=>button(`${label} <span>${db[id].length}</span>`,'context-link',`category-tab ${group===id?'selected':''}`,`data-group="${id}" aria-pressed="${group===id}"`)).join('')}</div>
    <div class="blis-grid">${cards.join('')}</div>`;
}
const acceptanceLabel=p=>p.acceptance==='advogado'?'Conferido pelo advogado':p.acceptance==='automático'?'Automático':'Aguardando conferência do advogado';
const pointBadge=p=>badge(p.result,p.result==='Conforme'?'green':'amber');
const sourceLink=(p,label)=>button(esc(label)+icon('arrow'),'source','text-btn',`data-id="${esc(p.contract)}" data-clause="${esc(p.clause)}"`);
function contractPoints(c){
  const points=db.points.filter(p=>p.contract===c.id);
  if(!points.length)return '';
  return `<details class="contract-points"><summary>Pontos verificados</summary><ul>${points.map(p=>`<li>${sourceLink(p,p.topic)} ${pointBadge(p)} <span>${esc(p.readValue)} · ${p.confidence}% · ${acceptanceLabel(p)}</span></li>`).join('')}</ul></details>`;
}
function contractFields(c){
  const counts=pointCounts(db,c.id);
  return fields([
    [amountLabel(c),money(c.amount)],['Fornecedor',esc(c.supplier||'Não informado')],['Categoria do fornecedor',esc(c.supplierCategory||'Não informada')],
    ['Início da vigência',date(c.start)],['Fim da vigência',date(c.end)],['Última movimentação',date(c.updated)],
    ['Status de revisão',esc(c.reviewStatus)],['Prazo da revisão',date(c.reviewDeadline)],
    ['Pontos verificados',counts.checked],['Pontos conformes',counts.compliant],['Pontos com alerta aberto',counts.flagged],
  ]);
}
function contractsPage(){
  const matches=db.contracts.filter(c=>(ui.client==='Todos'||ui.client===c.client)&&norm([c.title,c.code,c.supplier,c.supplierCategory,getClient(c.client).name].join(' ')).includes(norm(ui.query)));
  const isFiltered=ui.client!=='Todos'||Boolean(ui.query);
  return heading('SUA CARTEIRA','Contratos','Uma visão por cliente. Todos os detalhes a um clique.',button(icon('plus')+' Novo contrato','import','btn primary'))+`
  <div class="toolbar">${searchField('Buscar contrato ou cliente')}<label class="filter-label">Cliente<select id="client-filter"><option value="Todos">Todos os clientes</option>${db.clients.map(c=>`<option value="${esc(c.id)}" ${ui.client===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>${isFiltered?button('Limpar filtros','clear','text-btn'):''}<span class="result-count">${plural(matches.length,'contrato')}</span></div>
  <section class="contract-groups">${db.clients.filter(cl=>matches.some(c=>c.client===cl.id)).map(cl=>{const contracts=matches.filter(c=>c.client===cl.id),groupAlerts=activeAlerts().filter(a=>contracts.some(c=>c.id===a.contract)).length,groupTotal=sumAmounts(contracts);return `<section class="panel contract-group"><div class="group-heading">${avatar(cl)}<div><h2>${esc(cl.name)}</h2><p>${esc(cl.sector)} · ${plural(contracts.length,'contrato')}${groupAlerts?` · ${plural(groupAlerts,'alerta aberto','alertas abertos')}`:''}</p></div><span class="group-value">${money(groupTotal)}<small>${groupTotal!=null?'/ mês informado':'valor mensal'}</small></span></div>${contracts.map(c=>{const cAlerts=sortAlerts(contractAlerts(c.id));return `<div class="contract-item"><button class="contract-summary" data-action="expand" data-id="${esc(c.id)}" aria-expanded="${ui.expanded===c.id}"><span class="file-box">${icon('file')}</span><span class="contract-name"><strong>${esc(c.title)}</strong><small>${esc(c.code)}${c.supplier?` · ${esc(c.supplier)}`:''} · Vencimento ${date(c.end)}</small></span>${cAlerts.length?badge(plural(cAlerts.length,'alerta'),'amber'):badge(c.reviewStatus,'slate')}<span class="contract-price">${money(c.amount)}<small>${c.amount!=null?(c.amountPeriod==='anual'?'/ ano':'/ mês'):'valor contratual'}</small></span>${icon(ui.expanded===c.id?'down':'chevron')}</button>${ui.expanded===c.id?`<div class="contract-expanded"><dl>${contractFields(c)}</dl>${contractPoints(c)}<div class="expanded-alerts">${cAlerts.map(a=>button(icon('bell')+`<span class="inline-alert-title">${esc(a.title)}</span><span class="inline-alert-meta">${badge(a.category,a.category==='Legislação'?'blue':a.category==='Exceção contratual'?'purple':'slate')}${severity(a)}</span>`+icon('arrow'),'alert','inline-alert',`data-id="${esc(a.id)}"`)).join('')||'<p>Sem alertas de revisão registrados para este contrato.</p>'}</div><div class="expanded-actions"><label class="filter-label">Atualizar status<select id="contract-review-status" data-id="${esc(c.id)}">${options(['Não revisado','Em revisão','Revisado'],c.reviewStatus)}</select></label>${button('Ver documento '+icon('arrow'),'contract','btn',`data-id="${esc(c.id)}"`)}${button(icon('spark')+' Perguntar ao assistente','ask-contract','text-btn',`data-id="${esc(c.id)}"`)}</div></div>`:''}</div>`;}).join('')}</section>`;}).join('')||empty('Nenhum contrato encontrado','Tente outro termo ou selecione todos os clientes.')}</section>`;
}
function clientsPage(){const clients=db.clients.filter(c=>norm(c.name+' '+c.sector).includes(norm(ui.query)));return heading('SEUS RELACIONAMENTOS','Clientes','Uma carteira organizada começa por quem está do outro lado.',button(icon('plus')+' Novo contrato','import','btn primary'))+`<div class="toolbar">${searchField('Buscar cliente')}<span class="result-count">${plural(clients.length,'cliente')}</span></div><div class="clients-grid">${clients.map(cl=>{const contracts=db.contracts.filter(c=>c.client===cl.id),alerts=activeAlerts().filter(a=>contracts.some(c=>c.id===a.contract)),clientTotal=sumAmounts(contracts);return `<button class="panel client-card" data-action="client" data-id="${esc(cl.id)}"><div>${avatar(cl)}${icon('arrow')}</div><h2>${esc(cl.name)}</h2><p>${esc(cl.sector)}</p>${cl.associate?`<p><strong>Responsáveis:</strong> ${esc(cl.associate)} / ${esc(cl.partner)}<br><strong>Retorno pedido:</strong> ${esc(cl.returnDeadline)}</p>`:''}<dl><div><dt>Contratos</dt><dd>${contracts.length}</dd></div><div><dt>Alertas abertos</dt><dd>${alerts.length}</dd></div></dl><div class="client-card-footer"><span>Valor mensal informado</span><strong>${money(clientTotal)}</strong></div></button>`;}).join('')||empty('Nenhum cliente encontrado','Tente outro nome ou segmento.')}</div>`;}
function alertsPage(){const baseAlerts=db.alerts.filter(a=>(ui.alertStatus==='Todos'||(ui.alertStatus==='Revisados'?a.resolved:!a.resolved))&&(ui.severity==='Todas'||a.severity===ui.severity)&&norm([a.title,a.recipient,getContract(a.contract).title,getContract(a.contract).supplier,getClient(getContract(a.contract).client).name].join(' ')).includes(norm(ui.query)));const alerts=sortAlerts(baseAlerts.filter(a=>ui.category==='Todas'||a.category===ui.category));return heading('ATENÇÃO AOS DETALHES','Alertas de revisão','Cada alerta leva você ao trecho exato que precisa de atenção.')+`<div class="category-tabs" role="group" aria-label="Tipo de revisão">${['Todas',...categories].map(c=>button((c==='Todas'?'Todos os tipos':c)+` <span>${baseAlerts.filter(a=>c==='Todas'||a.category===c).length}</span>`,'category-filter',`category-tab ${ui.category===c?'selected':''}`,`data-category="${c}" aria-pressed="${ui.category===c}"`)).join('')}</div><div class="toolbar">${searchField('Buscar ocorrência, contrato ou cliente')}<label class="filter-label">Prioridade<select id="severity-filter">${options(['Todas','Alta','Média','Baixa'],ui.severity)}</select></label><label class="filter-label">Situação<select id="alert-status">${options(['Abertos','Revisados','Todos'],ui.alertStatus)}</select></label><span class="result-count">${plural(alerts.length,'ocorrência')}</span></div><section class="panel">${alertTable(alerts)}</section><p class="footnote">${icon('info')} Os alertas iniciais são exemplos fictícios, não uma análise jurídica automatizada.</p>`;}
function assistantPage(){const selected=getContract(ui.contract)||db.contracts[0];ui.contract=selected.id;return heading('LEITURA COM CONTEXTO','Assistente documental','Consulte contratos e cartas, confira as fontes e organize os fatos por data.',button(icon('upload')+' Importar documento','import','btn'))+`<div class="assistant-layout"><aside class="panel context-panel"><div class="panel-heading"><h2>Documento em contexto</h2></div><div class="context-inner"><label class="field">Selecione um documento<select id="chat-contract">${db.contracts.map(c=>`<option value="${esc(c.id)}" ${c.id===selected.id?'selected':''}>${esc(c.code+' · '+c.title)}</option>`).join('')}</select></label><span class="file-box large">${icon('file')}</span><h3>${esc(selected.title)}</h3><p>${esc(getClient(selected.client).name)}</p>${badge(selected.code,'slate')}<dl><div><dt>Trechos disponíveis</dt><dd>${selected.clauses.length}</dd></div><div><dt>Alertas abertos</dt><dd>${contractAlerts(selected.id).length}</dd></div></dl>${button('Abrir documento '+icon('external'),'contract','btn full',`data-id="${esc(selected.id)}"`)}<div class="local-info">${icon('info')}<p><strong>Como funciona</strong>Busca local por palavras e temas no documento selecionado. Mostra os trechos encontrados, sem gerar parecer jurídico ou usar IA externa.</p></div></div></aside><section class="panel chat-panel"><div class="chat-top"><span class="assistant-mark">${icon('spark')}</span><div><strong>Assistente Radar</strong><small><i class="status-dot green"></i> Leitura local do documento</small></div>${button('Limpar conversa','clear-chat','text-btn')}</div><div class="chat-messages" id="chat-messages" aria-live="polite">${ui.chat.length?ui.chat.map(m=>`<div class="message ${m.role}">${m.role==='assistant'?`<span class="message-avatar">${icon('spark')}</span>`:''}<div class="message-content">${m.html||`<p>${esc(m.text)}</p>`}</div>${m.role==='user'?'<span class="avatar small blue">YS</span>':''}</div>`).join(''):`<div class="chat-welcome"><span class="welcome-icon">${icon('spark')}</span><h2>O que vamos esclarecer?</h2><p>Faça uma pergunta sobre <strong>${esc(selected.title)}</strong> ou explore uma das sugestões abaixo.</p><div class="suggestions">${[['Qual é o valor e a condição de pagamento?','file'],['Quais pontos precisam de revisão?','bell'],['Mostre a linha do tempo do problema','clock']].map(([q,i])=>button(icon(i)+esc(q)+icon('arrow'),'suggestion','suggestion',`data-question="${esc(q)}"`)).join('')}</div></div>`}</div><form id="chat-form" class="chat-form"><label class="sr-only" for="question">Sua pergunta sobre o documento</label><textarea id="question" name="question" placeholder="Pergunte sobre o documento selecionado..." rows="2" maxlength="1000" required></textarea><button class="send-button" type="submit" aria-label="Enviar pergunta">${icon('arrow')}</button></form><p class="chat-disclaimer">Respostas por extração de trechos. Confirme o contexto antes de decidir.</p></section></div>`;}

function openDrawer(type,id,clause,alert){if(!ui.drawer)returnFocus=document.activeElement;ui.drawer=type;if(id)ui.drawerContract=id;ui.clause=clause||null;ui.drawerAlert=alert||null;renderOverlay();}
function closeDrawer(){ui.drawer=null;document.getElementById('overlay').innerHTML='';document.getElementById('app').inert=false;document.body.classList.remove('modal-open');(returnFocus?.isConnected?returnFocus:document.getElementById('main')).focus();}
function selectReview(related,clause,id){
  if(id)return related.find(a=>a.id===id);
  return related.find(a=>a.clause===clause&&!a.resolved)||related.find(a=>a.clause===clause);
}
function reviewClause(cl,related,focused,selected,point){
  const status=cl.removedAt?'Excluída em '+date(cl.removedAt):focused?selected?.change:null;
  return `<section id="clause-${esc(cl.id)}"${focused?' tabindex="-1"':''} class="clause ${focused?'highlighted':''}">
    <div class="clause-heading"><h4${focused&&selected?' tabindex="-1"':''}>${esc(cl.title)}</h4>${focused?badge(selected?'Trecho do alerta':'Trecho citado','slate'):''}${status?badge(status,'amber'):''}</div>
    <p>${esc(cl.text)}</p>
    ${point?`<div class="blis-excerpt">${pointBadge(point)}<span>${esc(point.readValue)} · ${point.confidence}% · ${acceptanceLabel(point)}</span>${contextLink(point.position,'positions',point.position)}</div>`:''}
    ${cl.previousVersion?`<div class="clause-previous"><strong>Versão anterior:</strong> ${esc(cl.previousVersion)}</div>`:''}
    ${focused&&selected?button('Ver detalhes da revisão '+icon('down'),'review-details','text-btn document-jump'):''}
    ${related.filter(a=>a.clause===cl.id).map(a=>button(icon(a.resolved?'check':'bell')+esc(a.title),'focus-alert',`clause-alert ${a.resolved?'resolved':''}`,`data-id="${esc(a.id)}"`)).join('')}
  </section>`;
}
function importForm(){
  return `<div class="drawer-header"><div><p class="eyebrow">AMPLIE SUA CARTEIRA</p><h2 id="dialog-title">Adicionar documento</h2></div>${button(icon('close'),'close','icon-btn','aria-label="Fechar importação"')}</div>
  <form id="import-form" class="import-form">
    <p class="subtitle">Importe o texto e confirme o cliente, o valor mensal e a vigência antes de salvar.</p>
    <label class="upload-area" for="document-file">${icon('upload')}<strong>Selecione um PDF ou TXT</strong><span>PDF com texto selecionável ou TXT · Até 10 MB / 150 páginas</span><input type="file" id="document-file" accept=".pdf,.txt"/><span id="file-status" role="status"></span></label>
    <p id="file-error" class="form-error" role="alert"></p>
    ${button('Colar texto manualmente','paste-document','text-btn hidden','id="paste-document" type="button"')}
    <p class="or-divider">ou cole o texto abaixo</p>
    <label class="field">Texto do documento<textarea id="document-text" rows="6" placeholder="Cole o contrato ou a carta aqui..." maxlength="250000" minlength="20" required></textarea></label>
    <label class="field">Título do documento<input id="document-title" placeholder="Ex.: Contrato de prestação de serviços" maxlength="150" required/></label>
    <div class="form-grid"><label class="field">Cliente<select id="document-client" required><option value="" selected disabled>Selecione um cliente</option>${db.clients.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}<option value="new">+ Novo cliente</option></select></label><label class="field">Tipo<select id="document-kind"><option>Contrato</option><option>Carta</option></select></label></div>
    <label class="field hidden" id="new-client-field">Nome do novo cliente<input id="new-client-name" maxlength="100" /></label>
    <div class="form-grid"><label class="field">Valor em R$ (opcional)<input id="document-amount" inputmode="decimal" maxlength="20" placeholder="Ex.: 12.345,67" /></label><label class="field">Periodicidade<select id="document-period"><option value="mensal">Mensal</option><option value="anual">Anual</option></select></label></div>
    <div class="form-grid"><label class="field">Fornecedor (opcional)<input id="document-supplier" maxlength="120"/></label><label class="field">Categoria do fornecedor (opcional)<input id="document-supplier-category" maxlength="120"/></label></div>
    <div class="form-grid"><label class="field">Fim da vigência (opcional)<input type="date" id="document-end"/></label><label class="field">Prazo da revisão (opcional)<input type="date" id="document-review-deadline"/></label></div>
    <div class="local-info">${icon('info')}<p>O arquivo é processado temporariamente. O texto e os dados preenchidos ficam neste navegador. A importação cria um lembrete de conferência, sem análise jurídica ou OCR.</p></div>
    <p id="import-error" class="form-error" role="alert"></p>
    <div class="form-actions">${button('Cancelar','close','btn','type="button"')}<button id="import-submit" type="submit" class="btn primary">${icon('plus')} Adicionar documento</button></div>
  </form>`;
}
function importReminderDetails(contract,clientName){
  return `<p><b>Cliente:</b> ${esc(clientName)}<br><b>${amountLabel(contract)}:</b> ${esc(money(contract.amount))}<br><b>Fim da vigência:</b> ${esc(date(contract.end))}</p>`;
}
function alertContext(alert,contract){
  const point=db.points.find(p=>p.id===alert.point);
  const exception=db.exceptions.find(e=>e.id===alert.exception);
  const trail=db.norms.filter(n=>alert.norms.includes(n.id)).map(n=>contextLink(`${n.name} · ${n.article}`,'norms',n.id));
  trail.push(contextLink(alert.position,'positions',alert.position));
  if(exception)trail.push(contextLink(exception.id,'exceptions',exception.id));
  trail.push(contractLink(contract));
  const chance=alert.approvalChance;
  return `<div class="blis-alert-context">
    <p><strong>Destinatário:</strong> ${esc(alert.recipient||'Escritório')}</p>
    ${chance?`<p><strong>Chance de aprovação:</strong> ${chance.estimate}% (${chance.low}–${chance.high}%) <small>· estimativa fictícia</small></p>
      ${button('Gerar rascunho para aprovação','approval-draft','btn full',`data-id="${esc(alert.id)}"`)}`:''}
    <h4>Por que estou vendo isso?</h4>
    <ol>${trail.map(link=>`<li>${link}</li>`).join('')}</ol>
    ${contextLink('Ver ponto verificado','points',point.id)}
  </div>`;
}
function renderOverlay(){
  let html='';
  if(ui.drawer==='document'){
    const c=getContract(ui.drawerContract),client=getClient(c.client),related=db.alerts.filter(a=>a.contract===c.id),selected=ui.drawerAlert?selectReview(related,ui.clause,ui.drawerAlert):null;
    html=`<div class="drawer-header"><div><p class="eyebrow">${esc(c.code)} · ${esc(client.name)}</p><h2 id="dialog-title">${esc(c.title)}</h2>
      ${ui.drawerAlert?`<div class="review-destinations">${button('Cliente: '+esc(client.name)+icon('arrow'),'client','text-btn',`data-id="${esc(client.id)}"`)}${button('Ver ficha do contrato '+icon('arrow'),'alert-contract','text-btn',`data-id="${esc(c.id)}"`)}</div>`:''}</div>${button(icon('close'),'close','icon-btn','aria-label="Fechar documento"')}</div><div class="document-toolbar">${badge(c.imported?'Documento importado':'Documento demonstrativo','slate')}<div>${button(icon('download')+' Baixar texto','download','text-btn')}${button(icon('spark')+' Perguntar','drawer-ask','btn primary')}</div></div><div class="document-body"><div class="document-pages"><div class="document-page"><p class="document-kicker">${c.imported?'DOCUMENTO IMPORTADO':'MINUTA DEMONSTRATIVA · NÃO É UM DOCUMENTO JURÍDICO REAL'}</p><h3>${esc(c.title)}</h3><p class="document-client">${esc(client.name)}${c.supplier?` · ${esc(c.supplier)} (${esc(c.supplierCategory)})`: ''}</p>${c.clauses.map(cl=>reviewClause(cl,related,ui.clause===cl.id,selected,db.points.find(p=>p.contract===c.id&&p.clause===cl.id))).join('')}</div></div><aside class="review-sidebar">${selected?`<div class="review-box" id="review-details" tabindex="-1">${button('Voltar ao trecho','review-clause','text-btn document-jump')}<p class="eyebrow">PONTO DE ATENÇÃO</p>${severity(selected)}<h3>${esc(selected.title)}</h3>${badge(selected.category,selected.category==='Legislação'?'blue':'purple')}<p>${esc(selected.description)}</p><div class="suggestion-box"><strong>${esc(selected.change)}</strong><p>${esc(selected.suggestion)}</p>${selected.intake?importReminderDetails(c,client.name):''}</div>${selected.generated?alertContext(selected,c):''}<small class="muted">${selected.intake?'Lembrete de importação. Não é uma análise jurídica.':'Exemplo de revisão. Validação jurídica necessária.'}</small>${button(icon(selected.resolved?'clock':'check')+(selected.resolved?' Reabrir revisão':selected.confirmReading?' Confirmar leitura como advogado':' Marcar como revisado'),'resolve',`btn full ${selected.resolved?'':'primary'}`,`data-id="${esc(selected.id)}"`)}<span class="review-state">${selected.resolved?'Revisado em '+date(selected.resolvedAt):'Identificado em '+date(selected.date)}</span></div>`:`<div class="review-box"><h3>${c.imported?'Documento disponível para consulta':'Visão do documento'}</h3><p>${c.imported?'A importação não realiza análise jurídica. Para conferir os dados, abra o lembrete no trecho correspondente.':'Selecione um alerta no documento para ver o contexto e a sugestão de revisão.'}</p></div>`}<div class="timeline"><h3>${icon('clock')} Linha do tempo</h3>${[...c.timeline].sort((a,b)=>b.date.localeCompare(a.date)).map(t=>`<div class="timeline-event"><small>${date(t.date)}</small><strong>${esc(t.title)}</strong><p>${esc(t.text)}</p>${t.alert&&related.some(a=>a.id===t.alert)?button('Ver trecho '+icon('arrow'),'focus-alert','text-btn',`data-id="${esc(t.alert)}"`):''}</div>`).join('')}</div></aside></div>`;
  }else if(ui.drawer==='import'){
    html=importForm();
  }else{
    html=`<div class="drawer-header"><h2 id="dialog-title">Sobre esta primeira versão</h2>${button(icon('close'),'close','icon-btn','aria-label="Fechar"')}</div><div class="about-content"><img src="/static/icon.svg" width="52" height="52" alt=""/><h3>Clareza para sua carteira de contratos.</h3><p>Layout executivo próprio, pois o design original não foi disponibilizado. Estilo workbench, com navegação por clientes, contratos e trechos.</p><h4>O que você pode experimentar</h4><p>Explore os totais, expanda contratos por cliente, abra alertas no trecho relevante, marque revisões e consulte a linha do tempo. Importe contratos e cartas em PDF com texto ou TXT.</p><h4>Limites desta versão</h4><p>Os dados iniciais e alertas são fictícios. O assistente usa busca local por palavras e temas; não é IA generativa e não produz pareceres. A importação cria um lembrete de conferência, não uma análise jurídica.</p><p>Alterações ficam no navegador atual, sem conta, sincronização ou backup em nuvem. Use “Exportar dados” para guardar uma cópia. Não há OCR de imagens.</p></div>`;
  }
  document.getElementById('overlay').innerHTML=`<div class="overlay-backdrop" data-action="backdrop"><section class="dialog ${ui.drawer==='document'?'document-dialog':ui.drawer==='import'?'import-dialog':'about-dialog'}" role="dialog" aria-modal="true" aria-labelledby="dialog-title" tabindex="-1">${html}</section></div>`;
  document.getElementById('app').inert=true;document.body.classList.add('modal-open');
  const dialog=document.querySelector('.dialog');
  requestAnimationFrame(()=>{
    if(!dialog.isConnected)return;
    const clause=ui.clause&&document.getElementById('clause-'+ui.clause);
    const target=ui.drawerAlert&&clause?.querySelector('h4');
    (target||dialog).focus({preventScroll:true});
    clause?.scrollIntoView?.({block:'center',behavior:ui.drawerAlert?'instant':'smooth'});
  });
}

function clauseContext(cl){return cl.previousVersion?`${cl.text}\n\nVersão anterior: ${cl.previousVersion}`:cl.text;}
function contractText(c){return c.title+'\n\n'+c.clauses.map(cl=>cl.title+'\n'+clauseContext(cl)).join('\n\n');}

const stopWords=new Set('a o as os de da do das dos um uma uns umas e em no na nos nas por para com que qual quais como quando onde quanto sobre este esse esta essa eu me ao aos se ou tem ser foi sao mostre fale pode preciso quero saber contrato documento carta favor explique todos todas quem mudou clausula prazo prazos vence vencimento risco riscos partes obrigacao obrigacoes multa multas penalidade penalidades sancao sancoes consequencia consequencias data termina alteracao mudanca anterior versao deve dias previstos previstas envolvidas aplicavel aplicaveis'.split(' '));
const clauseReference=/\bclausulas?\s*(?:(?:n[º°o.]|numero)\s*)?(\d+(?:\.\d+)*)(?!\d|\.\d)|(?<![\w.])(\d+(?:\.\d+)*)[ªº]?\s+clausula\b/g;
const clauseHeading=/^\s*(?:clausula\s*(?:(?:n[º°o.]|numero)\s*)?(\d+(?:\.\d+)*)|(\d+(?:\.\d+)*)(?=[.)-](?!\d)|\s+[–—-]))/;
const sectionPrefix=/^(?:(?:anexos?|apendice|adendo|secao|capitulo|titulo)\b(?:[ \t]+(?:[ivxlcdm]+|\d+(?:\.\d+)*|[a-z])\b|[ \t]*(?=[.:–—-]|$))|parte\b(?:[ \t]+(?:[ivxlcdm]+|\d+)\b|(?:[ \t]+[a-z])?[ \t]*(?=[.:–—-]|$)))/;
const sentenceVerb=/\b(?:deve(?:m|ra|rao|ria|riam)?|sera(?:o)?|fica(?:m|ra|rao)?|pod(?:e|em|era|erao)|ocorre(?:m|ra|rao)|foi|foram|sao|consta(?:m)?|estabelece(?:m)?|aplica(?:m)?-se)\b/;
const sentences=new Intl.Segmenter('pt-BR',{granularity:'sentence'});
const months='janeiro fevereiro marco abril maio junho julho agosto setembro outubro novembro dezembro'.split(' ');
const datePattern=new RegExp(String.raw`\b(?:(\d{4})-(\d{2})-(\d{2})|(\d{1,2})([/.-])(\d{1,2})\5(\d{4})|(\d{1,2})(?:[º°]|o)?\s+de\s+(${months.join('|')})(?:\s+de|\s*,)?\s+(\d{4}))\b`,'g');
const sections=text=>text.split(/\n\s*\n/).flatMap(paragraph=>[...sentences.segment(paragraph)].map(({segment})=>segment.trim()).filter(Boolean));
function dateMentions(text){
  return [...norm(text).matchAll(datePattern)].flatMap(m=>{
    const year=m[1]||m[7]||m[10], month=m[2]||m[6]||months.indexOf(m[9])+1, day=m[3]||m[4]||m[8];
    const iso=[year,String(month).padStart(2,'0'),day.padStart(2,'0')].join('-');
    const parsed=new Date(iso+'T00:00:00Z');
    return !Number.isNaN(+parsed)&&parsed.toISOString().slice(0,10)===iso?[{value:iso,start:m.index,end:m.index+m[0].length}]:[];
  });
}
const datesIn=text=>dateMentions(text).map(mention=>mention.value);
function isSectionHeading(line){
  const text=norm(line.trim());
  return text.length<=100&&sectionPrefix.test(text)&&!sentenceVerb.test(text)&&!text.match(datePattern);
}
function sectionParts(text){
  const lines=text.split('\n');
  const parts=[];
  let start=0;
  for(let i=1;i<lines.length;i++){
    if(!isSectionHeading(lines[i]))continue;
    parts.push(lines.slice(start,i).join('\n'));
    start=i;
  }
  parts.push(lines.slice(start).join('\n'));
  return parts;
}
function clauseNumber(cl){
  const heading=norm(/^Trecho \d+$/.test(cl.title)?cl.text:cl.title).match(clauseHeading);
  return cl.number??(heading&&(heading[1]||heading[2]));
}
function documentClauses(c){
  if(!c.imported)return c.clauses;
  let number=null;
  return c.clauses.flatMap(cl=>sectionParts(cl.text).map(text=>{
    const part={...cl,text};
    number=isSectionHeading(text.trimStart().split('\n',1)[0])?null:clauseNumber(part)||number;
    return number?{...part,number}:part;
  }));
}
function clauseLabel(cl){
  const number=clauseNumber(cl);
  return number?'Cláusula '+number:cl.title;
}
function source(c,cl,alert){
  return button(icon('file')+' Fonte: '+esc(clauseLabel(cl)+' · '+c.code)+' '+icon('arrow'),alert?'alert':'source','source-link',`data-id="${esc(alert?.id||c.id)}" data-clause="${esc(cl.id)}"`);
}
function clauseStatus(cl,alerts){
  const markedAs=change=>alerts.some(a=>a.clause===cl.id&&a.change===change);
  if(cl.removedAt||markedAs('Cláusula excluída'))return '<p><strong>Cláusula excluída.</strong> O trecho é da redação anterior.</p>';
  if(cl.previousVersion||markedAs('Cláusula alterada'))return '<p><strong>Cláusula alterada.</strong></p>';
  return '';
}
function excerpt(cl,quotes,alerts,cite){
  return `<blockquote><strong>${esc(clauseLabel(cl))}</strong>${clauseStatus(cl,alerts)}${quotes.map(text=>`<p>${esc(text)}</p>`).join('')}${cite(cl)}</blockquote>`;
}
const timelineTitle=title=>title==='Carta importado'?'Carta importada':title;
function recordedActivity(events,title){
  if(!events.length)return '';
  const activity=[...events].sort((a,b)=>a.date.localeCompare(b.date)).map(t=>`<div><small>${date(t.date)}</small><strong>${esc(timelineTitle(t.title))}</strong><p>${esc(t.text)}</p>${t.alert&&db.alerts.some(a=>a.id===t.alert)?button('Ver alerta','alert','source-link',`data-id="${esc(t.alert)}"`):''}</div>`).join('');
  return `<p><strong>${title}</strong></p><div class="answer-timeline">${activity}</div>`;
}
function timelineAnswer(c,clauses,alerts,cite){
  const dated=clauses.flatMap(cl=>[
    ...sections(cl.text),
    ...sections(cl.previousVersion||'').map(text=>'Versão anterior: '+text),
  ].flatMap(text=>[...new Set(datesIn(text))].map(value=>({cl,text,value})))).sort((a,b)=>a.value.localeCompare(b.value));
  const excerpts=dated.map(({cl,text,value})=>`<blockquote><small>${date(value)}</small>${clauseStatus(cl,alerts)}<p>${esc(text)}</p>${cite(cl)}</blockquote>`).join('');
  return '<p><strong>Linha do tempo disponível</strong></p><p>Os trechos mostram o que o documento menciona em cada data. Um prazo citado não confirma que a ação foi realizada.</p><p><strong>Datas encontradas no documento</strong></p>'+
    (excerpts||'<p>Não encontrei datas explícitas nos trechos consultados.</p>')+
    recordedActivity(c.timeline||[],'Movimentações registradas no Radar');
}
function alertAnswer(c,clauses,alerts){
  alerts=alerts.filter(a=>!a.intake&&clauses.some(cl=>cl.id===a.clause));
  if(!alerts.length)return '';
  const blocks=alerts.map(a=>{
    const cl=clauses.find(cl=>cl.id===a.clause);
    return `<blockquote><strong>${esc(a.title)}</strong><p>${esc(a.description)}</p><small>${a.resolved?'Revisado':'Em aberto'} · ${esc(a.category)}</small>${source(c,cl,a)}</blockquote>`;
  }).join('');
  return '<p><strong>Alertas registrados no Radar</strong></p>'+blocks+'<p class="answer-note">Alertas demonstrativos; não são uma análise jurídica automática.</p>';
}
const changeEvidence=/\b(?:versao anterior|redacao anterior|antes (?:era|previa)|passou (?:de|a)|substitui[du]|exclui[du]|suprimid|retirad|foi (?:alterad|incluid|acrescentad))/;
const riskEvidence=/\b(?:multas?|penalidad\w*|sanc(?:ao|oes)|indeniz\w*|juros|perda|inadimplemento|descumprimento|sem (?:limite|autorizacao)|a seu exclusivo criterio)\b/;
const partyEvidence=/\b(?:contratante|contratad[oa]|fornecedor[ae]?s?|comprador[ae]?s?|vendedor[ae]?s?|locador[ae]?s?|locatari[oa]s?|notificad[oa]|notificante|beneficiari[oa]|partes|cnpj|cpf)\b/;
const partyIdentity=/\b(?:cnpj|cpf|(?:a |o )?seguir denominad\w+|doravante denominad\w+|(?:contratante|contratad[oa]|fornecedor[ae]?|notificante|notificad[oa])\s*:)/;
const obligationEvidence=/\b(?:dever[ao]\w*|obriga(?:m-se|cao|coes)|compromet\w*|cabe [aao]|responsabil\w*|devida|fica a cargo|sera(?:o)? (?:fornecid|pag|entreg|realiz)|obrigatori\w*)/;
const identityScore=text=>partyIdentity.test(text)?10:0;
const obligationScore=text=>obligationEvidence.test(text)?(partyEvidence.test(text)?10:5):0;
const previousDeadline=/\b(?:na (?:versao|redacao) anterior|anteriormente|antes da alteracao|antes (?:era|previa)|prazo (?:anterior|revogado))\b/;
const deadlineSections=text=>sections(text).flatMap(sentence=>previousDeadline.test(norm(sentence))
  ?sentence.split(/;\s*|,\s*(?=(?:mas|por[eé]m|enquanto)\b)|(?=\b(?:agora|atualmente|nesta vers[aã]o|na (?:vers[aã]o|reda[cç][aã]o) (?:atual|vigente)|prazo atual|novo prazo)\b)/i).map(part=>part.trim()).filter(Boolean)
  :[sentence]);
function deadlineScore(text){
  if(previousDeadline.test(text))return 0;
  const duration=/\b(?:\d+|um|uma|dois|duas|tres|cinco|dez|quinze|trinta|sessenta|noventa)\s+(?:dias?|mes(?:es)?|anos?|horas?|semanas?)\b/.test(text);
  const limit=/\b(?:ate|prazo|antecedencia|venc\w*|vigencia|expira\w*|validade|termino|data[- ]limite|limite de)\b/.test(text);
  const dated=datesIn(text).length||/\b(?:dia\s+\d{1,2}|primeiro dia|ultimo dia)\b/.test(text);
  if(limit&&(duration||dated))return 8;
  if(duration&&/\b(?:apos|a contar|dentro de|em)\b/.test(text))return 6;
  return 0;
}
const historicalEvent=/\b(assin|receb|importad|revisad|alterad|excluid|envi|notific)\w*/g;
function historicalDateTerm(q){
  return /\b(?:quando|em que data|em qual data)\b/.test(q)&&!/\b(?:prazo\w*|venc\w*|pagar|pagamento|multa|rescis\w*|reajust\w*|devo|devemos|deve)\b/.test(q)
    ?[...q.matchAll(historicalEvent)][0]?.[1]:null;
}
function eventDateScore(text,term){
  if(!term)return datesIn(text).length?8:0;
  const attributed=text.split(';').some(phrase=>{
    const events=[...phrase.matchAll(historicalEvent)];
    return dateMentions(phrase).some(({start,end})=>{
      const nearby=events.map(event=>{
        const before=event.index<start;
        const gap=before?phrase.slice(event.index+event[0].length,start):phrase.slice(end,event.index);
        const context=gap.replace(/,\s*(?:conforme|como|segundo|de acordo com)\b[^,]*,/g,'');
        const newEvent=before&&/\b(?:e|mas|entao)\s*,?\s*(?:foi\s+)?(?:(?:so|apenas)\s+)?(?:em|no dia)\s*$/.test(context);
        return {term:event[1],boundaries:(context.match(/[,()]/g)||[]).length+Number(newEvent),distance:context.trim().length};
      }).sort((a,b)=>a.boundaries-b.boundaries||a.distance-b.distance);
      const best=nearby[0];
      return best?.term===term&&!nearby.some(event=>event.term!==term&&event.boundaries===best.boundaries&&event.distance===best.distance);
    });
  });
  return attributed?8:0;
}
const reviewPoints=/\bpontos? (?:de revisao|(?:que )?precisam? de revisao)\b/;
const reviewRequest=new RegExp(String.raw`\b(?:(?:qual|quais) (?:e |sao )?)?(?:o |os )?${reviewPoints.source}`,'g');
const factRequest=/\b(?:qual|quais|quanto|quant[oa]s|quando|como|quem|o que|em que data)\b/;
function intentFor(q){
  if(/\b(?:linha do tempo|cronologi\w*|historico|sequencia dos fatos|o que aconteceu)\b/.test(q))return 'timeline';
  if(reviewPoints.test(q))return 'review';
  if(/\bquando\b.*\b(?:necessari[oa]|obrigatori[oa]|exigid[oa])\b/.test(q))return 'search';
  if(historicalDateTerm(q))return 'eventDate';
  if(/\b(?:mudou|mudanca\w*|alterad\w*|alteracao\w*|excluid\w*|exclusao|diferenca\w*|versao anterior|redacao anterior|compar\w*|aditiv\w*)\b/.test(q))return 'change';
  if(/\b(?:risco\w*|multas?|penalidad\w*|sanc(?:ao|oes)|consequencia\w*|descumpr\w*|inadimplemento|pontos? de atencao)\b/.test(q))return 'risk';
  if(/\b(?:prazo\w*|venc\w*|vigencia|expira\w*|data[- ]limite|ate quando|quanto tempo|quantos dias|quando termina|quando .*deve)\b/.test(q))return 'deadline';
  if(/\b(?:alerta\w*|lembretes? de importacao)\b/.test(q)||(/\b(?:revisao|revisad\w*)\b/.test(q)&&!/\b(?:preco|reajust\w*|valor)\b/.test(q)))return 'review';
  if(/\b(?:quem|partes|cnpj|cpf|signatari\w*|obrigac\w*|responsab\w*|dever\w*)\b/.test(q))return 'parties';
  if(/\bquando (?:eu )?(?:(?:devo|devemos|deverei|preciso|precisamos|tenho que|temos que) )?pagar\b/.test(q))return 'search';
  if(/\b(?:quando|em que data|em qual data)\b/.test(q))return 'eventDate';
  return 'search';
}
function queryWords(q){
  const words=q.split(/[^a-z0-9]+/).filter(w=>/[a-z]/.test(w)&&w.length>2&&!stopWords.has(w));
  const expansions=[[/valor|preco|pagamento|pagar|custo|mensal/,['valor','pagamento','mensal','remuneracao','preco']], [/rescis|cancel|multa|encerr/,['rescisao','multa','antecipada','penalidade']], [/vigen|venc|duracao/,['vigencia','prazo','vencimento','inicio']], [/dados|lgpd|privacidade|compartilha/,['dados','pessoais','compartilhar','operador']], [/objeto|resumo|trata|finalidade/,['objeto','instrumento','escopo']], [/foro|comarca/,['foro','comarca']], [/assin/,['assin']], [/receb/,['receb']], [/import/,['import']], [/revis/,['revis']], [/exclu/,['exclu']], [/alter/,['alter']], [/envi/,['envi']], [/notific/,['notific']]];
  for(const [test,extra]of expansions)if(test.test(q))words.push(...extra);
  return [...new Set(words)];
}
function rankEvidence(clauses,words,scoreEvidence,requireTopic,quoteSections=sections){
  const terms=text=>words.filter(word=>text.includes(word)).length;
  return clauses.flatMap(cl=>{
    const titleHits=terms(norm(cl.title));
    const hits=terms(norm(cl.text))+titleHits;
    if(requireTopic&&words.length&&!hits)return [];
    const quotes=quoteSections(cl.text).map(text=>{
      const plain=norm(text), evidence=scoreEvidence(plain);
      const topic=terms(plain);
      return {text,topic,score:evidence?evidence+topic*3+titleHits:0};
    }).filter(q=>q.score).sort((a,b)=>b.score-a.score);
    const relevant=quotes.some(q=>q.topic)?quotes.filter(q=>q.topic):quotes;
    return relevant.length?[{cl,quotes:relevant.slice(0,2).map(q=>q.text),score:relevant[0].score}]:[];
  }).sort((a,b)=>b.score-a.score).slice(0,3);
}
function answer(question,c,alerts=db.alerts.filter(a=>a.contract===c.id)){
  const q=norm(question).trim();
  const refs=[...q.matchAll(clauseReference)].map(m=>m[1]||m[2]);
  const allClauses=documentClauses(c);
  const clauses=refs.length?allClauses.filter(cl=>refs.includes(clauseNumber(cl))):allClauses;
  if(refs.length&&!clauses.length)return '<p>Não encontrei a cláusula '+esc(refs.join(', '))+' no documento selecionado. Confira a numeração ou indique o assunto da cláusula.</p>';
  const fact=q.replace(reviewRequest,'');
  const mixed=fact!==q&&factRequest.test(fact);
  const cited=new Set();
  const cite=cl=>{
    cited.add(cl);
    return source(c,cl);
  };
  const result=answerIntent(mixed?fact:q,c,alerts,clauses,refs,mixed,cite);
  return result+(mixed?alertAnswer(c,refs.length?clauses:[...cited],alerts):'');
}
function answerIntent(q,c,alerts,clauses,refs,mixed,cite){
  const intent=intentFor(q);
  if(intent==='timeline')return timelineAnswer(c,clauses,alerts,cite);
  const words=queryWords(q.replace(clauseReference,''));
  const relatedActivity=terms=>refs.length?'':recordedActivity((c.timeline||[]).filter(t=>terms.some(term=>norm(t.title+' '+t.text).includes(term))).slice(0,6),'Movimentações registradas relacionadas');
  if(intent==='review'&&!c.imported)return (alertAnswer(c,clauses,alerts)||'<p>Não há alertas registrados para os trechos consultados. Isso não significa que o documento esteja livre de riscos. Você pode perguntar sobre multas, prazos ou obrigações.</p>')+relatedActivity(words);
  const openImportAlerts=intent==='review'&&c.imported?alerts.filter(a=>!a.resolved&&clauses.some(cl=>cl.id===a.clause)):null;
  const pendingReminder=openImportAlerts?.find(a=>a.intake);
  const importReviewNote=pendingReminder?'<p class="answer-note">Lembrete de importação pendente: '+button(esc(pendingReminder.title),'alert','source-link',`data-id="${esc(pendingReminder.id)}"`)+'. Não é uma análise jurídica.</p>'
    :openImportAlerts?.length===0?'<p>Não há alertas em aberto'+(refs.length?' nos trechos consultados':' para este documento')+'. Isso não significa que o documento esteja livre de riscos.</p>':'';
  const note='<p class="answer-note">Confira o texto completo na fonte. Esta resposta não é um parecer jurídico.</p>';
  const renderRanked=ranked=>ranked.map(({cl,quotes})=>excerpt(cl,quotes,alerts,cite)).join('');
  const renderFinding=(title,missing,ranked)=>'<p>'+(ranked.length?'<strong>'+title+'</strong>':missing)+'</p>'+renderRanked(ranked);
  if(intent==='change'){
    const versions=rankEvidence(clauses.filter(cl=>cl.previousVersion),words,()=>8,!refs.length,text=>[text]);
    if(versions.length)return '<p><strong>Redação atual e versão anterior registradas</strong></p>'+renderRanked(versions.map(({cl})=>({cl,quotes:[cl.text,'Versão anterior: '+cl.previousVersion]})))+note;
    const matches=rankEvidence(clauses,words,text=>changeEvidence.test(text)?8:0,!refs.length);
    return (matches.length
      ? '<p><strong>O que o documento informa sobre a mudança</strong></p><p>O texto registra a mudança abaixo. O Radar não tem outra versão para conferir o que mudou de forma independente.</p>'+renderRanked(matches.map(({cl})=>({cl,quotes:[cl.text]})))
      : '<p><strong>Não há outra versão para comparar</strong></p><p>Não encontrei uma descrição da mudança nos trechos consultados. '+(refs.length?'Veja o trecho registrado:':'Selecione a cláusula ou mencione o assunto para localizar a redação.')+'</p>'+(refs.length?renderRanked(clauses.map(cl=>({cl,quotes:[cl.text]}))):'')
    )+note;
  }
  const identityQuestion=/\b(?:quem (?:sao|e) (?:as partes|[ao] (?:contratante|contratad[oa]|fornecedor[ae]?))|quais (?:sao )?as partes|cnpj|cpf|signatari\w*)\b/.test(q);
  const obligationQuestion=/\b(?:obrigac\w*|dever(?:es)?|responsab\w*)\b/g;
  if(intent==='parties'&&identityQuestion&&q.search(obligationQuestion)!==-1){
    const obligationWords=queryWords(q.replace(clauseReference,'').replace(obligationQuestion,''));
    const identities=rankEvidence(clauses,[],identityScore,false);
    const obligations=rankEvidence(clauses,obligationWords,obligationScore,!refs.length);
    return renderFinding('Partes identificadas','Não encontrei a identificação das partes nos trechos consultados.',identities)+
      renderFinding('Obrigações mencionadas','Não encontrei obrigações explícitas para essa pergunta nos trechos consultados.',obligations)+note;
  }
  const historical=intent==='eventDate'&&historicalDateTerm(q);
  const intents={
    deadline:['Prazo indicado no documento','Não encontrei um prazo explícito para esse assunto nos trechos consultados.',deadlineScore],
    risk:['Consequências e condições previstas no texto','Não encontrei uma consequência expressa para essa pergunta. Isso não significa que não haja risco.',text=>riskEvidence.test(text)?8:0],
    parties:['Partes e obrigações mencionadas no texto','Não encontrei um trecho que identifique as partes ou atribua essa obrigação.',identityQuestion?identityScore:obligationScore],
    eventDate:['Data mencionada no documento','Não encontrei uma data explícita para esse assunto nos trechos consultados.',text=>eventDateScore(text,historical)],
  };
  if(intents[intent]){
    const [title,missing,score]=intents[intent];
    const ranked=rankEvidence(clauses,historical?[...words,historical]:words,score,!refs.length&&!identityQuestion,intent==='deadline'?deadlineSections:sections);
    const activity=historical?relatedActivity([historical]):intent==='risk'?relatedActivity(words):'';
    const relatedAlerts=intent==='risk'&&!mixed&&!words.length?alertAnswer(c,clauses,alerts):'';
    return renderFinding(title,missing,intent==='eventDate'?ranked.slice(0,1):ranked)+activity+relatedAlerts+note;
  }
  const searchWords=intent==='search'&&/\banterior\b/.test(q)?[...words,'anterior']:words;
  const ranked=clauses.map(cl=>{
    const title=norm(cl.title),text=clauseContext(cl),plain=norm(text);
    return {cl,text,score:searchWords.reduce((n,w)=>n+(title.includes(w)?3:plain.includes(w)?1:0),0)};
  }).filter(r=>r.score||refs.length).sort((a,b)=>b.score-a.score).slice(0,3);
  const activity=relatedActivity(words);
  if(!ranked.length&&!activity&&!importReviewNote)return '<p>Não encontrei um trecho relacionado a essa pergunta no documento selecionado.</p><p>Tente mencionar uma cláusula ou um termo do texto, como “pagamento”, “rescisão” ou “dados”.</p>';
  return (ranked.length?'<p><strong>Trechos relacionados à sua pergunta</strong></p>'+renderRanked(ranked.map(({cl,text})=>({cl,quotes:[text]}))):'')+activity+importReviewNote+note;
}
function ask(q){q=q.trim();if(!q)return;const c=getContract(ui.contract);ui.chat.push({role:'user',text:q},{role:'assistant',html:answer(q,c)});render();requestAnimationFrame(()=>{const el=document.getElementById('chat-messages');el.scrollTop=el.scrollHeight;document.getElementById('question').focus();});}
function download(content,name,type='text/plain;charset=utf-8'){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}

function parseAmount(value){
  const input=value.trim();
  if(!input)return null;
  const amount=input.replace(/^R\$\s*/i,'');
  if(/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(amount)){
    const result=Number(amount.replace(/\./g,'').replace(',','.'));
    return result<=999999999?result:NaN;
  }
  if(/^\d+\.\d{1,2}$/.test(amount)&&Number(amount)<=999999999)return Number(amount);
  return NaN;
}

function prepareImport(data,{text,title,client,newName,amount,amountPeriod='mensal',kind,end,supplier,supplierCategory,reviewDeadline},now,uuid){
  let clients=data.clients;
  if(client==='new'){
    const existing=clients.find(c=>norm(c.name)===norm(newName));
    if(existing)client=existing.id;
    else{
      client='c-'+uuid();
      clients=[...clients,{id:client,name:newName,initials:newName.split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase(),sector:'Cliente adicionado',color:'blue'}];
    }
  }
  const paragraphs=text.split(/\n\s*\n|(?=^\s*(?:CL[ÁA]USULA\b|\d+[.\-]\s))/im).map(p=>p.trim()).filter(Boolean);
  const clauses=[];
  for(const p of paragraphs){
    for(let i=0;i<p.length;i+=2500)clauses.push({id:'p'+clauses.length,title:'Trecho '+(clauses.length+1),text:p.slice(i,i+2500)});
  }
  const id='ct-'+uuid();
  const alert={
    id:'a-'+uuid(),contract:id,clause:clauses[0].id,date:now,category:'Outros',severity:'Baixa',resolved:false,intake:true,
    title:'Conferir dados do documento importado',
    description:'Este lembrete foi criado na importação. Nenhuma cláusula foi avaliada automaticamente.',
    change:'Conferência dos dados',
    suggestion:`Compare o cliente, o valor ${amountPeriod} e o fim da vigência cadastrados com o documento original.`
  };
  const contract={
    id,code:(kind==='Carta'?'CA':'CT')+'-IMP-'+String(data.contracts.filter(c=>c.imported).length+1).padStart(3,'0'),
    client,title,amount,amountPeriod,supplier,supplierCategory,reviewDeadline,start:null,end,updated:now,reviewStatus:'Não revisado',imported:true,clauses,
    timeline:[{date:now,title:kind==='Carta'?'Carta importada':'Contrato importado',text:'Texto disponível para consulta. Confira os dados cadastrados.',alert:alert.id}]
  };
  return {contract,data:{...data,clients,contracts:[...data.contracts,contract],alerts:[...data.alerts,alert]}};
}

const extractionStates=new WeakMap();
async function extractFile(input){
  const form=input.form, file=input.files[0], fields=form.elements;
  const text=fields['document-text'], title=fields['document-title'], submit=fields['import-submit'];
  const status=form.querySelector('#file-status'), error=form.querySelector('#file-error'), paste=fields['paste-document'];
  const previous=extractionStates.get(input);
  previous?.controller.abort();
  if(previous?.extracted)text.value='';
  if(previous?.autoTitle&&title.value===previous.autoTitle)title.value='';
  const state={controller:new AbortController(),failed:false};
  extractionStates.set(input,state);
  error.textContent='';
  status.textContent='';
  paste.classList.add('hidden');
  form.querySelector('#import-error').textContent='';
  if(!file){submit.disabled=false;text.readOnly=false;return;}
  submit.disabled=true;
  text.readOnly=true;
  status.textContent='Lendo '+file.name+'…';
  try{
    if(file.size>10*1024*1024)throw new Error('O arquivo deve ter no máximo 10 MB.');
    const data=new FormData();
    data.append('file',file);
    const response=await fetch('/api/extract',{method:'POST',body:data,signal:state.controller.signal});
    const result=await response.json().catch(()=>({}));
    if(!response.ok||typeof result.text!=='string')throw new Error(result.error||'Não foi possível ler o arquivo. Tente novamente ou cole o texto.');
    if(!input.isConnected||state.controller.signal.aborted)return;
    text.value=result.text;
    state.extracted=true;
    if(!title.value)title.value=state.autoTitle=file.name.replace(/\.[^.]+$/,'').slice(0,150);
    status.textContent=file.name+' · Texto extraído. '+(result.warning||'Confira o texto antes de salvar.');
  }catch(e){
    if(!input.isConnected||state.controller.signal.aborted)return;
    state.failed=true;
    status.textContent='';
    error.textContent=file.name+' · '+e.message;
    paste.classList.remove('hidden');
  }finally{
    if(input.isConnected&&!state.controller.signal.aborted){submit.disabled=false;text.readOnly=false;}
  }
}

if(typeof document!=='undefined'){
document.addEventListener('click',event=>{
  const el=event.target.closest('[data-action]');if(!el)return;const action=el.dataset.action,id=el.dataset.id;if(action==='backdrop'&&event.target!==el)return;event.preventDefault();
  if(action==='nav'){nav(el.dataset.page);}
  else if(action==='context-link'){
    if(ui.drawer)closeDrawer();
    ui.context=el.dataset.group;
    nav('context');
    if(id)jumpToDocumentSection(`context-${ui.context}-${id}`);
    else document.querySelector('[data-group][aria-pressed="true"]')?.focus();
  }
  else if(action==='menu'){setMenu(!ui.menu);}
  else if(action==='dismiss-menu'){setMenu(false);}
  else if(action==='clear'){ui.query='';ui.category='Todas';ui.severity='Todas';ui.client='Todos';ui.alertStatus='Abertos';render();}
  else if(action==='client'){if(ui.drawer)closeDrawer();nav('contracts',{client:id});}
  else if(action==='alert-contract'){
    const c=getContract(id);
    closeDrawer();
    nav('contracts',{client:c.client,expanded:id});
    document.querySelector('.contract-summary[aria-expanded="true"]')?.focus();
  }
  else if(action==='expand'){ui.expanded=ui.expanded===id?null:id;const y=window.scrollY;render();window.scrollTo(0,y);document.querySelector(`.contract-summary[data-id="${CSS.escape(id)}"]`)?.focus({preventScroll:true});}
  else if(action==='category'){nav('alerts',{category:el.dataset.category});}
  else if(action==='category-filter'){ui.category=el.dataset.category;render();}
  else if(action==='contract'){openDrawer('document',id);}
  else if(action==='alert'||action==='focus-alert'){const a=db.alerts.find(a=>a.id===id);openDrawer('document',a.contract,a.clause,a.id);}
  else if(action==='source'){openDrawer('document',id,el.dataset.clause);}
  else if(action==='review-details'){jumpToDocumentSection('review-details');}
  else if(action==='review-clause'){jumpToDocumentSection('clause-'+ui.clause);}
  else if(action==='close'){closeDrawer();}
  else if(action==='backdrop'&&event.target===el){closeDrawer();}
  else if(action==='import'){openDrawer('import');}
  else if(action==='paste-document'){
    const input=document.getElementById('document-file');
    input.value='';
    extractFile(input);
    document.getElementById('document-text').focus();
  }
  else if(action==='about'){openDrawer('about');}
  else if(action==='approval-draft'){
    const a=db.alerts.find(a=>a.id===id),c=getContract(a.contract),e=db.exceptions.find(e=>e.id===a.exception),p=db.points.find(p=>p.id===a.point);
    download(`Para: ${e.approver}\nAssunto: Aprovação de exceção · ${c.code}\n\n${c.supplier} (${c.supplierCategory}) propõe ${p.readValue} para ${p.topic.toLowerCase()}.\n${a.description}\n\nVocê aprova esse desvio? Em caso positivo, confirme o alcance e a validade da nova exceção.`,c.code+'-pedido-de-aprovacao.txt');
  }
  else if(action==='resolve'){
    const a=db.alerts.find(a=>a.id===id);
    toggleAlertReview(db,a,new Date().toISOString());
    if(!persist()){render();return;}
    if(!db.alerts.some(alert=>alert.id===a.id))ui.drawerAlert=null;
    render();toast(a.resolved?'Alerta marcado como revisado.':'Alerta reaberto.');
  }
  else if(action==='ask-contract'||action==='drawer-ask'){const selected=id||ui.drawerContract;closeDrawer();ui.contract=selected;ui.chat=[];nav('assistant');}
  else if(action==='suggestion'){ask(el.dataset.question);}
  else if(action==='clear-chat'){ui.chat=[];render();}
  else if(action==='download'){const c=getContract(ui.drawerContract);download(contractText(c),c.code+'.txt');}
  else if(action==='export'){download(JSON.stringify(db,null,2),'radar-executivo-dados.json','application/json');toast('Cópia dos dados exportada.');}
  else if(action==='reset'){if(confirm('Restaurar os dados de demonstração? Os documentos importados e suas revisões serão removidos deste navegador. Exporte uma cópia antes de continuar.')){db=blisSeed();if(!persist()){render();return;}ui.chat=[];ui.contract=null;nav('overview');toast('Demonstração restaurada.');}}
});
document.addEventListener('input',event=>{
  if(event.target.id==='search'){const pos=event.target.selectionStart;ui.query=event.target.value;render();const input=document.getElementById('search');input.focus();try{input.setSelectionRange(pos,pos);}catch{/* Search fields may not expose selection. */}}
});
document.addEventListener('change',event=>{
  const el=event.target;
  if(el.id==='client-filter'){ui.client=el.value;render();}
  if(el.id==='severity-filter'){ui.severity=el.value;render();}
  if(el.id==='alert-status'){ui.alertStatus=el.value;render();}
  if(el.id==='contract-review-status'){
    const c=getContract(el.dataset.id);
    c.reviewStatus=el.value;
    c.updated=new Date().toISOString();
    if(persist())toast('Status de revisão atualizado.');
    render();
    document.getElementById(el.id)?.focus({preventScroll:true});
  }
  if(el.id==='chat-contract'){ui.contract=el.value;ui.chat=[];render();}
  if(el.id==='document-client'){const isNew=el.value==='new';document.getElementById('new-client-field').classList.toggle('hidden',!isNew);document.getElementById('new-client-name').required=isNew;}
  if(el.id==='document-file')extractFile(el);
});
document.addEventListener('submit',event=>{
  if(event.target.id==='chat-form'){event.preventDefault();ask(document.getElementById('question').value);}
  if(event.target.id==='import-form'){
    event.preventDefault();
    const fields=event.target.elements, error=document.getElementById('import-error');
    if(fields['import-submit'].disabled)return;
    if(extractionStates.get(fields['document-file'])?.failed){
      error.textContent='Selecione outro arquivo ou escolha “Colar texto manualmente” antes de salvar.';
      return;
    }
    const text=fields['document-text'].value.trim(),title=fields['document-title'].value.trim();
    if(text.length<20||text.length>250000){error.textContent='Insira entre 20 e 250 mil caracteres de texto.';return;}
    if(!title){error.textContent='Informe o título do documento.';return;}
    const client=fields['document-client'].value;
    const newName=fields['new-client-name'].value.trim();
    if(!client){error.textContent='Selecione o cliente deste documento.';return;}
    if(client==='new'&&!newName){error.textContent='Informe o nome do novo cliente.';return;}
    const amount=parseAmount(fields['document-amount'].value);
    if(Number.isNaN(amount)){error.textContent='Informe um valor válido, como 12.345,67 (máximo de R$ 999.999.999).';fields['document-amount'].focus();return;}
    const {contract,data}=prepareImport(db,{text,title,client,newName,amount,amountPeriod:fields['document-period'].value,
      supplier:fields['document-supplier'].value.trim(),supplierCategory:fields['document-supplier-category'].value.trim(),
      reviewDeadline:fields['document-review-deadline'].value||null,kind:fields['document-kind'].value,end:fields['document-end'].value||null},
    new Date().toISOString(),()=>crypto.randomUUID());
    if(!persist(data)){error.textContent=ui.storageError;return;}
    closeDrawer();
    ui.contract=contract.id;
    ui.chat=[];
    nav('contracts',{client:contract.client,expanded:contract.id});
    const summary=document.querySelector(`[data-action="expand"][data-id="${contract.id}"]`);
    summary?.focus();
    toast('Documento adicionado. Confira o lembrete de revisão no contrato.');
  }
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'){if(ui.drawer)closeDrawer();else if(ui.menu&&document.querySelector('[data-action="menu"]').offsetParent!==null){setMenu(false);}}
  if(event.key==='Enter'&&!event.shiftKey&&event.target.id==='question'){event.preventDefault();document.getElementById('chat-form').requestSubmit();}
  if(event.key==='Tab'&&ui.menu&&!ui.drawer&&document.querySelector('[data-action="menu"]').offsetParent!==null){
    const focusable=[...document.querySelectorAll('#primary-sidebar button,#primary-sidebar a[href],[data-action="menu"]')].filter(el=>!el.disabled&&el.offsetParent!==null);
    const active=document.activeElement;
    if(!focusable.includes(active)||active===(event.shiftKey?focusable[0]:focusable.at(-1))){
      event.preventDefault();
      (event.shiftKey?focusable.at(-1):focusable[0])?.focus();
    }
  }
  if(event.key==='Tab'&&ui.drawer){const dialog=document.querySelector('.dialog'),focusable=[...dialog.querySelectorAll('button,input,select,textarea,a[href]')].filter(e=>!e.disabled&&e.offsetParent!==null);const first=focusable[0],last=focusable.at(-1);if(event.shiftKey&&(document.activeElement===first||document.activeElement===dialog)){event.preventDefault();last?.focus();}else if(!event.shiftKey&&(document.activeElement===last||document.activeElement===dialog)){event.preventDefault();first?.focus();}}
});
render();
}
if(typeof module!=='undefined')module.exports={seed,blisSeed,loadDatabase,selectReview,reviewClause,answer,contractText,norm,esc,date,parseMonthlyAmount:parseAmount,prepareImport,money,saveSnapshot,plural,sortAlerts,sumAmounts,importReminderDetails,pointCounts,exceptionState,exceptionScope,outdatedNorms,normImpact,generateAlerts,toggleAlertReview};
