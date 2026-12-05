const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const {seed,blisSeed,loadDatabase,selectReview,reviewClause,answer,contractText,esc,norm,parseMonthlyAmount,prepareImport,money,saveSnapshot,plural,sortAlerts,sumAmounts,importReminderDetails,pointCounts,exceptionState,exceptionScope,outdatedNorms,normImpact,generateAlerts,toggleAlertReview}=require('../static/app.js');

test('every seeded alert has a real contract and exact source clause',()=>{
  const db=seed();
  assert.equal(db.contracts.length,12);
  assert.equal(db.clients.length,5);
  assert.equal(db.alerts.length,8);
  for(const a of db.alerts){const c=db.contracts.find(c=>c.id===a.contract);assert.ok(c);assert.ok(c.clauses.some(cl=>cl.id===a.clause));}
});
test('review sources distinguish changed, removed and missing-document excerpts',()=>{
  const {contracts,alerts}=seed();
  const excerpt=id=>{
    const alert=alerts.find(a=>a.id===id);
    return contracts.find(c=>c.id===alert.contract).clauses.find(cl=>cl.id===alert.clause);
  };
  const changed=excerpt('a4'),removed=excerpt('a8'),annex=excerpt('a6');
  assert.match(changed.text,/60 dias/);
  assert.doesNotMatch(changed.text,/30 dias/);
  assert.match(reviewClause(changed,alerts,true,alerts.find(a=>a.id==='a4')),/Versão anterior:<\/strong> Prazo de pagamento: 30 dias\./);
  assert.match(removed.title,/Garantia de execução \(versão anterior\)/);
  assert.match(removed.text,/5%/);
  assert.match(reviewClause(removed,alerts,true,alerts.find(a=>a.id==='a8')),/Excluída em/);
  assert.match(contracts.find(c=>c.id==='ct4').clauses.find(cl=>cl.id==='foro').text,/foro da comarca/);
  assert.equal(annex.id,'objeto');
  assert.match(annex.text,/Anexo Operacional/);
  assert.match(excerpt('a3').text,/dados de saúde/);
  assert.match(excerpt('a5').text,/operadora/);
  assert.match(excerpt('a7').text,/após seu encerramento/);
});
test('old browser data adopts corrected excerpts without losing imports or review state',()=>{
  const saved=seed(),contract=saved.contracts.find(c=>c.id==='ct4');
  saved.version=1;
  contract.clauses=contract.clauses.filter(cl=>cl.id!=='garantia');
  contract.clauses.find(cl=>cl.id==='foro').text='[Trecho excluído] Garantia';
  const removed=saved.alerts.find(a=>a.id==='a8'),annex=saved.alerts.find(a=>a.id==='a6');
  Object.assign(removed,{clause:'foro',resolved:true,resolvedAt:'2026-12-05'});
  annex.clause='foro';
  const imported={id:'custom',client:'new',clauses:[{id:'p0',text:'Documento importado'}]};
  saved.contracts.push(imported);
  saved.clients.push({id:'new',name:'Cliente local'});
  const migrated=loadDatabase(saved,'2026-12-07');
  assert.equal(migrated.version,3);
  assert.deepEqual([removed.clause,removed.resolved,removed.resolvedAt],['garantia',true,'2026-12-05']);
  assert.equal(annex.clause,'objeto');
  assert.deepEqual(migrated.contracts.at(-1),{...imported,amountPeriod:'mensal',reviewStatus:'Não revisado'});
  assert.equal(migrated.alerts.find(a=>a.id==='a8').resolved,true);
  assert.equal(migrated.contracts.filter(c=>c.client==='alfa').length,6);
  assert.deepEqual(saved.clients.at(-1),{id:'new',name:'Cliente local'});
  assert.equal(contract.clauses.filter(cl=>cl.id==='garantia').length,1);
});
test('explicitly selected review stays selected when a clause has multiple alerts',()=>{
  const open={id:'open',clause:'dados',resolved:false},resolved={id:'resolved',clause:'dados',resolved:true};
  assert.equal(selectReview([open,resolved],'dados','resolved'),resolved);
  assert.equal(selectReview([open,resolved],'dados'),open);
});
test('payment questions quote source text and link to the source clause',()=>{
  const c=seed().contracts[0];const html=answer('Qual é o valor e a condição de pagamento?',c);
  assert.ok(html.includes(esc(c.clauses.find(cl=>cl.id==='pagamento').text)));
  assert.match(html,/data-clause="pagamento"/);
});
test('assistant searches previous payment text and TXT labels it separately from the current term',()=>{
  const c=seed().contracts.find(c=>c.code==='CT-2026-006');
  const html=answer('anterior',c);
  assert.match(html,/60 dias[^<]*Versão anterior: Prazo de pagamento: 30 dias\./);
  assert.match(html,/data-clause="pagamento"/);
  assert.match(contractText(c),/60 dias[^\n]*\n\nVersão anterior: Prazo de pagamento: 30 dias\./);
});
test('unknown answers are not invented',()=>{
  assert.match(answer('Qual o endereço residencial do fiador?',seed().contracts[0]),/Não encontrei um trecho/);
});
test('timeline separates recorded events and document dates in order',()=>{
  const c={id:'imported',code:'CA-IMP-001',imported:true,timeline:[{date:'2026-12-05',title:'Carta importada',text:'Recebida hoje'}],clauses:[{id:'p0',title:'Trecho 1',text:'Em 15/04/2026 foi enviada uma carta. Em 02/02/2026 houve notificação. A data inválida é 31/02/2026.'}]};
  const html=answer('Mostre a linha do tempo do problema',c);
  assert.match(html,/Carta importada/);assert.match(html,/Datas encontradas no documento/);
  assert.ok(html.indexOf('02 de fev')<html.indexOf('15 de abr'));
  assert.equal((html.match(/data-clause="p0"/g)||[]).length,2);
});
test('uploaded HTML and document text are escaped',()=>{
  const c={id:'x',code:'X',imported:true,clauses:[{id:'p0',title:'Pagamento',text:'O pagamento é <img src=x onerror=alert(1)> no dia 10.'}]};
  const html=answer('pagamento',c);assert.ok(!html.includes('<img'));assert.ok(html.includes('&lt;img'));
});
test('accented queries normalize consistently',()=>assert.equal(norm('Rescisão e Vigência'),'rescisao e vigencia'));

const letter={
  id:'letter',code:'CA-IMP-001',imported:true,
  timeline:[{date:'2026-12-05',title:'Carta importada',text:'Texto disponível no Radar.'}],
  clauses:[
    {id:'p0',title:'Trecho 1',text:'Em 5 de março de 2026, a Aurora notificou a entrega incompleta. Em 5 de março de 2026, a fornecedora confirmou o recebimento.'},
    {id:'p1',title:'Trecho 2',text:'CLÁUSULA 2 — Regularização. A fornecedora deverá regularizar a entrega até 15 de março de 2026.'},
    {id:'p2',title:'Trecho 3',text:'CLÁUSULA 3 — Consequências. Se a fornecedora não regularizar a entrega no prazo, poderá ser aplicada multa de R$ 5.000.'},
    {id:'p3',title:'Trecho 4',text:'CLÁUSULA 20 — Partes. Contratante: Aurora Ltda. Contratada: Fornecedora Brasil Ltda.'},
  ],
};
const sources=html=>[...html.matchAll(/data-clause="([^"]+)"/g)].map(m=>m[1]);

test('deadline questions phrased with quando cite the passage that sets the deadline, not an incidental reference',()=>{
  const html=answer('Quando vence o prazo de regularização?',letter);
  assert.match(html,/Prazo indicado no documento/);
  assert.match(html,/deverá regularizar a entrega até 15 de março de 2026/);
  assert.doesNotMatch(html,/Linha do tempo disponível|poderá ser aplicada multa/);
  assert.deepEqual(sources(html),['p1']);
  assert.match(html,/Fonte: Cláusula 2 · CA-IMP-001/);
  assert.match(html,/data-action="source"/);
});

test('a generic deadline question does not require the source to literally say prazo',()=>{
  const html=answer('Qual é o prazo?',letter);
  assert.match(html,/Prazo indicado no documento/);
  assert.match(html,/regularizar a entrega até 15 de março de 2026/);
  assert.deepEqual(sources(html),['p1']);
});

test('current payment deadline excludes wording explicitly marked as superseded',()=>{
  const c={...letter,clauses:[{id:'payment',title:'Cláusula 2',text:'Na versão anterior, o prazo de pagamento era de 30 dias. O pagamento será realizado em até 60 dias após a emissão da nota fiscal.'}]};
  const html=answer('Qual é o prazo de pagamento?',c);
  assert.match(html,/60 dias após a emissão/);
  assert.doesNotMatch(html,/30 dias/);
  assert.deepEqual(sources(html),['payment']);
  assert.match(answer('O que mudou na cláusula 2?',c),/30 dias/);
});

test('a current deadline remains available when the same sentence also describes an older version',()=>{
  for(const text of [
    'Na versão anterior, o prazo de pagamento era de 30 dias; nesta versão, o pagamento será realizado em até 60 dias após a nota fiscal.',
    'Na versão anterior, o prazo de pagamento era de 30 dias, mas pela nova redação o pagamento será realizado em até 60 dias após a nota fiscal.',
  ]){
    const c={...letter,clauses:[{id:'payment',title:'Cláusula 2',text}]};
    const html=answer('Qual é o prazo de pagamento?',c);
    assert.match(html,/60 dias após a nota fiscal/);
    assert.doesNotMatch(html,/30 dias/);
    assert.deepEqual(sources(html),['payment']);
    assert.match(answer('O que mudou na cláusula 2?',c),/30 dias/);
  }
});

test('numbered clause queries use exact legal numbers and never infer them from chunk numbers',()=>{
  const html=answer('O que mudou na cláusula 2?',letter);
  assert.match(html,/Não há outra versão para comparar/);
  assert.match(html,/deverá regularizar a entrega/);
  assert.doesNotMatch(html,/Fornecedora Brasil Ltda/);
  assert.deepEqual(sources(html),['p1']);
  const missing=answer('O que diz a cláusula 4?',letter);
  assert.match(missing,/Não encontrei a cláusula 4/);
  assert.deepEqual(sources(missing),[]);
  const subclause={...letter,clauses:[...letter.clauses,{id:'sub',title:'Trecho 5',text:'CLÁUSULA 2.1 — A obrigação pode ser cumprida em duas etapas.'}]};
  assert.deepEqual(sources(answer('O que diz a cláusula 2.1?',subclause)),['sub']);
});

test('numbered import clauses keep continuation paragraphs in scope until the next heading',()=>{
  const c={...letter,clauses:[
    {id:'p0',title:'Trecho 1',text:'CLÁUSULA 2 — Regularização.'},
    {id:'p1',title:'Trecho 2',text:'A fornecedora deverá regularizar a entrega até 15 de março de 2026.'},
    {id:'p2',title:'Trecho 3',text:'CLÁUSULA 3 — Renovação. O prazo de renovação é de 20 dias.'},
  ]};
  const html=answer('Qual é o prazo da cláusula 2?',c);
  assert.match(html,/15 de março de 2026/);
  assert.match(html,/Fonte: Cláusula 2 · CA-IMP-001/);
  assert.doesNotMatch(html,/20 dias/);
  assert.deepEqual(sources(html),['p1']);
});

test('an annex or a new section stops clause inheritance, including a heading within a stored chunk',()=>{
  for(const texts of [
    ['CLÁUSULA 2 — Regularização.','A remessa deve ocorrer até 15 de março de 2026.','Anexo I — Fiscalização','A inspeção ocorrerá até 20 de abril de 2026.'],
    ['CLÁUSULA 2 — Regularização.\nA remessa deve ocorrer até 15 de março de 2026.\nSeção III — Fiscalização\nA inspeção ocorrerá até 20 de abril de 2026.'],
  ]){
    const c={...letter,clauses:texts.map((text,i)=>({id:'p'+i,title:'Trecho '+(i+1),text}))};
    const html=answer('Qual é o prazo da cláusula 2?',c);
    assert.match(html,/15 de março de 2026/);
    assert.doesNotMatch(html,/20 de abril de 2026/);
    assert.match(answer('Qual é o prazo?',c),/20 de abril de 2026/);
  }
});

test('a paragraph starting with a party name remains within the clause, unlike a Parte heading',()=>{
  const c={...letter,clauses:[
    {id:'p0',title:'Trecho 1',text:'CLÁUSULA 2 — Regularização.'},
    {id:'p1',title:'Trecho 2',text:'Parte A deverá regularizar a entrega até 15 de março de 2026.'},
    {id:'p2',title:'Trecho 3',text:'Parte II — Fiscalização\nA inspeção ocorrerá até 20 de abril de 2026.'},
  ]};
  const html=answer('Qual é o prazo da cláusula 2?',c);
  assert.match(html,/Parte A deverá regularizar a entrega até 15 de março de 2026/);
  assert.doesNotMatch(html,/20 de abril de 2026/);
  assert.deepEqual(sources(html),['p1']);
});

test('an ordinal Parte heading with an unpunctuated title ends the clause',()=>{
  const c={...letter,clauses:[
    {id:'p0',title:'Trecho 1',text:'CLÁUSULA 2 — Regularização.\nParte A deverá regularizar a entrega até 15 de março de 2026.\nPARTE II DAS OBRIGAÇÕES\nA inspeção deverá ocorrer até 20 de abril de 2026.'},
  ]};
  const html=answer('Qual é o prazo da cláusula 2?',c);
  assert.match(html,/15 de março de 2026/);
  assert.doesNotMatch(html,/20 de abril de 2026/);
  assert.match(answer('Qual é o prazo?',c),/20 de abril de 2026/);
});

test('a section-like line with a sentence verb or a date remains within the clause',()=>{
  for(const text of [
    'Parte II do Anexo deverá ser entregue até 15 de março de 2026.',
    'Parte II do Anexo será entregue em até 15 dias.',
    'Parte II do Anexo: entrega até 15/03/2026.',
  ]){
    const c={...letter,clauses:[
      {id:'p0',title:'Trecho 1',text:'CLÁUSULA 2 — Regularização.'},
      {id:'p1',title:'Trecho 2',text},
    ]};
    const html=answer('Qual é o prazo da cláusula 2?',c);
    assert.ok(html.includes(text));
    assert.deepEqual(sources(html),['p1']);
  }
});

test('removed or changed clause status appears before the quoted wording',()=>{
  const {contracts,alerts}=seed();
  const construction=contracts.find(c=>c.id==='ct4');
  const guarantee=answer('O que diz a cláusula 6 sobre a garantia?',construction,[]);
  assert.match(guarantee,/Cláusula excluída\.<\/strong> O trecho é da redação anterior\.<\/p><p>[^<]*5%/);
  assert.deepEqual(sources(guarantee),['garantia']);
  const payment=contracts.find(c=>c.id==='ct6');
  const alert=alerts.find(a=>a.id==='a4');
  const withoutHistory={...payment,clauses:payment.clauses.map(cl=>({...cl,previousVersion:undefined}))};
  const question='Qual é o prazo de pagamento da cláusula 2?';
  for(const html of [answer(question,payment,[]),answer(question,withoutHistory,[alert])]){
    assert.match(html,/Cláusula alterada\.<\/strong><\/p><p>[^<]*60 dias/);
    assert.deepEqual(sources(html),['pagamento']);
  }
});

test('clause changes cite the current wording and separately stored previous wording',()=>{
  const html=answer('O que mudou na cláusula 2?',seed().contracts[5]);
  assert.match(html,/Redação atual e versão anterior registradas/);
  assert.match(html,/60 dias após a emissão da nota fiscal/);
  assert.match(html,/Versão anterior: Prazo de pagamento: 30 dias/);
  assert.deepEqual(sources(html),['pagamento']);
});

test('risk questions quote the conditional penalty in an import and avoid inventing a risk without evidence',()=>{
  const html=answer('Qual é o risco?',letter);
  assert.match(html,/Se a fornecedora não regularizar a entrega no prazo, poderá ser aplicada multa de R\$ 5\.000/);
  assert.deepEqual(sources(html),['p2']);
  const missing=answer('Qual é o risco na cláusula 20?',letter);
  assert.match(missing,/Isso não significa que não haja risco/);
  assert.deepEqual(sources(missing),[]);
  assert.deepEqual(sources(answer('Qual é o risco de compartilhar dados?',letter)),[]);
});

test('questions about parties and obligations cite identification and attribution rather than inferring from context',()=>{
  const parties=answer('Quem são as partes?',letter);
  assert.match(parties,/Aurora Ltda/);
  assert.match(parties,/Fornecedora Brasil Ltda/);
  assert.deepEqual(sources(parties),['p3']);
  const obligation=answer('Quem deve regularizar a entrega?',letter);
  assert.match(obligation,/A fornecedora deverá regularizar a entrega/);
  assert.deepEqual(sources(obligation),['p1']);
});

test('combined parties and obligations questions cite evidence for both requests',()=>{
  for(const question of ['Quem são as partes / obrigações?','Quem são as partes e quais são as obrigações?']){
    const html=answer(question,letter);
    assert.match(html,/Partes identificadas/);
    assert.match(html,/Aurora Ltda/);
    assert.match(html,/Fornecedora Brasil Ltda/);
    assert.match(html,/Obrigações mencionadas/);
    assert.match(html,/A fornecedora deverá regularizar a entrega/);
    assert.deepEqual(sources(html),['p3','p1']);
  }
});

test('timeline orders Portuguese and numeric dates and keeps separate events on the same day',()=>{
  const c={...letter,clauses:[...letter.clauses,{id:'p4',title:'Trecho 5',text:'Em 2026-02-03, foi aberta a apuração. Em 4-2-2026, o prazo foi comunicado. Em 6.3.2026, enviamos o aviso. Em 31 de fevereiro de 2026, consta uma data inválida.'}]};
  const html=answer('Mostre a linha do tempo do problema',c);
  const events=['foi aberta a apuração','o prazo foi comunicado','notificou a entrega incompleta','confirmou o recebimento','enviamos o aviso','regularizar a entrega','Carta importada'];
  let previous=-1;
  for(const event of events){
    const i=html.indexOf(event);
    assert.ok(i>previous,event);
    previous=i;
  }
  assert.doesNotMatch(html,/uma data inválida/);
  assert.deepEqual(sources(html),['p4','p4','p0','p0','p4','p1']);
  assert.match(html,/Movimentações registradas no Radar/);
});

test('timeline corrects the legacy letter import label without relabeling contract imports',()=>{
  const timeline=[{date:'2026-12-05',title:'Carta importado',text:'Carta disponível.'},{date:'2026-12-06',title:'Contrato importado',text:'Contrato disponível.'}];
  const html=answer('Mostre a linha do tempo',{...letter,timeline});
  assert.match(html,/Carta importada/);
  assert.match(html,/Contrato importado/);
  assert.doesNotMatch(html,/Carta importado/);
});

test('asking when a specific event happened cites that event, not the general timeline',()=>{
  const html=answer('Quando a fornecedora confirmou o recebimento?',letter);
  assert.match(html,/Data mencionada no documento/);
  assert.match(html,/confirmou o recebimento/);
  assert.doesNotMatch(html,/notificou a entrega|Carta importada/);
  assert.deepEqual(sources(html),['p0']);
});

test('a letter receipt date is not evidence of when it was sent',()=>{
  for(const text of [
    'A carta foi enviada e recebida em 5 de março de 2026.',
    'A carta foi enviada. O destinatário confirmou o recebimento em 5 de março de 2026.',
    'A carta foi enviada; em 5 de março de 2026, o destinatário confirmou o recebimento.',
    'A carta, recebida em 5 de março de 2026, foi enviada por correio.',
  ]){
    const c={...letter,clauses:[{id:'p0',title:'Trecho 1',text}]};
    const html=answer('Quando a carta foi enviada?',c);
    assert.match(html,/Não encontrei uma data explícita/);
    assert.deepEqual(sources(html),[]);
    assert.deepEqual(sources(answer('Quando a carta foi recebida?',c)),['p0']);
  }
  const c={...letter,clauses:[{id:'p0',title:'Trecho 1',text:'Em 5 de março de 2026, enviamos a carta, recebida na semana seguinte.'}]};
  assert.deepEqual(sources(answer('Quando a carta foi enviada?',c)),['p0']);
});

test('a comma-delimited aside does not steal the date from the signing event',()=>{
  const c={...letter,clauses:[{id:'p0',title:'Trecho 1',text:'O contrato foi recebido e em 2 de março de 2026, conforme combinado, assinou-se o instrumento.'}]};
  const receipt=answer('Quando foi recebido o contrato?',c);
  assert.match(receipt,/Não encontrei uma data explícita/);
  assert.deepEqual(sources(receipt),[]);
  const signature=answer('Quando foi assinado o contrato?',c);
  assert.match(signature,/2 de março de 2026/);
  assert.deepEqual(sources(signature),['p0']);
});

test('a new event after an aside can name its subject before the signing verb',()=>{
  const c={...letter,clauses:[{id:'p0',title:'Trecho 1',text:'O contrato foi recebido e em 2 de março de 2026, conforme combinado, o diretor assinou o instrumento.'}]};
  assert.deepEqual(sources(answer('Quando foi recebido o contrato?',c)),[]);
  const signature=answer('Quando foi assinado o contrato?',c);
  assert.match(signature,/2 de março de 2026/);
  assert.deepEqual(sources(signature),['p0']);
});

test('an aside or emphasis does not attach a coordinated signing date to the earlier receipt',()=>{
  for(const text of [
    'O contrato foi recebido e em 2 de março de 2026, de acordo com o combinado, o diretor assinou o instrumento.',
    'O contrato foi recebido e foi só em 2 de março de 2026, conforme combinado, que o diretor assinou o instrumento.',
  ]){
    const c={...letter,clauses:[{id:'p0',title:'Trecho 1',text}]};
    assert.deepEqual(sources(answer('Quando foi recebido o contrato?',c)),[]);
    assert.deepEqual(sources(answer('Quando foi assinado o contrato?',c)),['p0']);
  }
});

test('explicit review points about a clause value include its open payment alert',()=>{
  const {contracts,alerts}=seed();
  const payment=contracts.find(c=>c.id==='ct6');
  const html=answer('Pontos de revisão sobre o valor na cláusula 2',payment,alerts.filter(a=>a.contract===payment.id));
  assert.match(html,/Prazo de pagamento alterado/);
  assert.match(html,/Em aberto/);
  assert.match(html,/data-action="alert"[^>]*data-id="a4" data-clause="pagamento"/);
  assert.deepEqual(sources(html),['pagamento']);
});

test('a factual question mentioning review points cites the fact and adds the alert',()=>{
  const {contracts,alerts}=seed();
  const payment=contracts.find(c=>c.id==='ct6');
  for(const question of [
    'Para os pontos de revisão, qual é o valor mensal da cláusula 2?',
    'Qual é o valor mensal da cláusula 2 e quais são os pontos de revisão?',
    'Na cláusula 2, para os pontos de revisão, qual é o valor mensal?',
  ]){
    const html=answer(question,payment,alerts.filter(a=>a.contract===payment.id));
    assert.match(html,/O valor mensal será de R\$ 24\.000/);
    assert.match(html,/data-action="source"[^>]*data-id="ct6" data-clause="pagamento"/);
    assert.match(html,/data-action="alert"[^>]*data-id="a4" data-clause="pagamento"/);
    assert.equal([...html.matchAll(/data-action="alert"/g)].length,1);
    assert.ok(html.indexOf('R$ 24.000')<html.indexOf('Prazo de pagamento alterado'));
  }
});

test('mixed questions without a clause number add only the alerts for the cited evidence',()=>{
  const {contracts,alerts}=seed();
  const payment=contracts.find(c=>c.id==='ct6');
  const paymentAlert=alerts.find(a=>a.id==='a4');
  const unrelatedAlert={...paymentAlert,id:'duration-alert',clause:'vigencia',title:'Conferir aviso de rescisão'};
  const html=answer('Qual é o prazo de pagamento e quais são os pontos de revisão?',payment,[paymentAlert,unrelatedAlert]);
  assert.match(html,/Prazo indicado no documento/);
  assert.match(html,/60 dias após a emissão da nota fiscal/);
  assert.match(html,/data-action="source"[^>]*data-clause="pagamento"/);
  assert.match(html,/data-action="alert"[^>]*data-id="a4" data-clause="pagamento"/);
  assert.doesNotMatch(html,/data-id="duration-alert"/);
});

test('mixed deadline questions use normal deadline evidence and only the named clause alerts',()=>{
  const {contracts,alerts}=seed();
  const payment=contracts.find(c=>c.id==='ct6');
  const paymentAlert=alerts.find(a=>a.id==='a4');
  const durationAlert={...paymentAlert,id:'duration-alert',clause:'vigencia',title:'Conferir aviso de rescisão',change:'Exceção identificada'};
  for(const question of [
    'Para os pontos de revisão, até quando vale o prazo da cláusula 3?',
    'Para os pontos de revisão, quantos dias de antecedência exige a cláusula 3?',
  ]){
    const html=answer(question,payment,[paymentAlert,durationAlert]);
    assert.match(html,/Prazo indicado no documento/);
    assert.match(html,/antecedência mínima de 30 dias/);
    assert.match(html,/data-action="source"[^>]*data-clause="vigencia"/);
    assert.match(html,/data-action="alert"[^>]*data-id="duration-alert" data-clause="vigencia"/);
    assert.doesNotMatch(html,/data-id="a4"|Trechos relacionados à sua pergunta/);
  }
});

test('review answers link to the specific alert, while document citations open only the cited clause',()=>{
  const c=seed().contracts[5];
  const alerts=seed().alerts.filter(a=>a.contract===c.id);
  const review=answer('Quais pontos precisam de revisão?',c,alerts);
  assert.match(review,/data-action="alert"[^>]*data-id="a4" data-clause="pagamento"/);
  assert.match(review,/Fonte: Cláusula 2 · CT-2026-006/);
  assert.match(answer('O que mudou na cláusula 2?',c),/data-action="source"[^>]*data-id="ct6" data-clause="pagamento"/);
  const clause=c.clauses.find(cl=>cl.id==='pagamento');
  assert.match(reviewClause(clause,alerts,true,alerts.find(a=>a.id==='a4')),/Trecho do alerta/);
  assert.match(reviewClause(clause,alerts,true,null),/Trecho citado/);
});


test('contract import accepts Brazilian amounts without losing cents',()=>{
  for(const input of ['R$ 12.345,67','12345,67','12345.67']){
    const amount=parseMonthlyAmount(input);
    assert.equal(amount,12345.67);
    assert.match(money(amount),/12\.345,67/);
  }
  assert.equal(parseMonthlyAmount('1.234'),1234);
  assert.equal(parseMonthlyAmount(''),null);
  assert.equal(parseMonthlyAmount('0'),0);
  for(const input of ['-10','1,234','1e4','1.00.000','1.000.000.000','R$']){
    assert.ok(Number.isNaN(parseMonthlyAmount(input)),input);
  }
});

test('contract import adds a client, exact amount and one linked review reminder without mutating the prior portfolio',()=>{
  const original=seed();
  const text='CONTRATANTE: Cooperativa das Araucárias.\n\nCLÁUSULA PRIMEIRA — Remuneração mensal.';
  let nextId=0;
  const uuid=()=>String(++nextId);
  const input={text,title:'Contrato de manutenção',client:'new',newName:'Cooperativa das Araucárias',amount:12345.67,kind:'Contrato',end:'2027-12-31'};
  const {contract,data}=prepareImport(original,input,'2026-12-05T00:00:00Z',uuid);
  const alert=data.alerts.at(-1);
  assert.deepEqual([original.clients.length,original.contracts.length,original.alerts.length],[5,12,8]);
  assert.deepEqual([data.clients.length,data.contracts.length,data.alerts.length],[6,13,9]);
  assert.equal(contract.client,data.clients.at(-1).id);
  assert.equal(contract.amount,12345.67);
  assert.equal(contract.end,'2027-12-31');
  assert.equal(alert.contract,contract.id);
  assert.equal(alert.clause,contract.clauses[0].id);
  assert.equal(alert.id,contract.timeline[0].alert);
  assert.equal(alert.intake,true);
  assert.equal(alert.resolved,false);
  assert.match(alert.description,/Nenhuma cláusula foi avaliada automaticamente/);
  const second=prepareImport(data,{...input,newName:'Cooperativa das Araucarias',kind:'Carta'},'2026-12-06T00:00:00Z',uuid);
  assert.equal(second.data.clients.length,6);
  assert.equal(second.contract.client,contract.client);
  assert.equal(second.contract.timeline[0].title,'Carta importada');
});

test('restoring demo does not retain imported clients or edited seed objects',()=>{
  const first=seed();first.clients.push({id:'new-client',name:'Novo cliente'});first.clients[0].name='Alterado';
  const restored=seed();assert.equal(restored.clients.length,5);assert.equal(restored.clients[0].name,'Aurora Tecnologia');
});
test('when-to-pay question retrieves payment terms rather than timeline',()=>{
  const c=seed().contracts[0],html=answer('Quando devo pagar?',c);
  assert.ok(html.includes(esc(c.clauses.find(cl=>cl.id==='pagamento').text)));
  assert.ok(!html.includes('Linha do tempo disponível'));
});
test('signature and receipt date questions include recorded events',()=>{
  const c=seed().contracts[0];
  for(const [question,title,day] of [['Quando o contrato foi assinado?','Assinatura do contrato','15 de jan'],['Quando o documento foi recebido?','Documento recebido para revisão','24 de nov']]){
    const html=answer(question,c);assert.match(html,/Movimentações registradas relacionadas/);
    assert.ok(html.includes(title));assert.ok(html.includes(day));
  }
});
test('signature questions retain source clauses and dates written in words',()=>{
  const c={id:'x',code:'X',imported:true,timeline:[{date:'2026-12-05',title:'Documento importado',text:'Adicionado à carteira.'}],clauses:[
    {id:'aditivo',title:'Aditivo',text:'Um aditivo assinado é necessário para alterar o escopo.'},
    {id:'assinatura',title:'Assinatura',text:'O contrato foi assinado em 15 de janeiro de 2026.'}
  ]};
  assert.match(answer('Quando um aditivo assinado é necessário?',c),/data-clause="aditivo"/);
  const html=answer('Quando o contrato foi assinado?',c);
  assert.match(html,/15 de janeiro de 2026/);assert.match(html,/data-clause="assinatura"/);
  assert.ok(!html.includes('Linha do tempo disponível'));
});
test('alert terms do not hide dates from recorded events',()=>{
  const db=seed();
  const receipt=answer('Quando o documento foi recebido para revisão?',db.contracts[0]);
  assert.match(receipt,/Documento recebido para revisão/);assert.match(receipt,/24 de nov/);
  const exclusion=answer('Quando a cláusula foi excluída?',db.contracts[3]);
  assert.match(exclusion,/Cláusula excluída/);assert.match(exclusion,/01 de dez/);
});
test('event searches match import and receipt gender variations in existing portfolios',()=>{
  for(const title of ['Carta importado','Carta importada','Contrato importado']){
    const c={id:'x',code:'X',imported:true,clauses:[{id:'p0',title:'Trecho 1',text:'Conteúdo sem datas nem referência ao evento.'}],timeline:[{date:'2026-12-05',title,text:'Adicionado à carteira.'}]};
    const html=answer('Quando a carta foi importada?',c);
    assert.ok(html.includes(title==='Carta importado'?'Carta importada':title));assert.match(html,/05 de dez/);
  }
  assert.match(answer('Quando a carta foi recebida?',seed().contracts[0]),/24 de nov/);
});
test('answers preserve the matching text at the end of imported chunks',()=>{
  const c={id:'x',code:'X',imported:true,timeline:[],clauses:[{id:'p0',title:'Trecho 1',text:'Contexto do documento. '.repeat(100)+'Assinado em 15 de janeiro de 2026.'}]};
  const html=answer('Quando o contrato foi assinado?',c);
  assert.ok(c.clauses[0].text.length>1800);assert.match(html,/15 de janeiro de 2026/);
  assert.match(html,/data-clause="p0"/);
});
test('a stale tab cannot overwrite a newer stored portfolio',()=>{
  let stored=null;const storage={getItem:()=>stored,setItem:(_key,value)=>stored=value};
  const first=saveSnapshot(storage,null,{contracts:['original']});assert.equal(first.ok,true);
  const newer=saveSnapshot(storage,first.value,{contracts:['original','new-document']});assert.equal(newer.ok,true);
  const stale=saveSnapshot(storage,first.value,{contracts:['original'],reviewed:true});
  assert.equal(stale.ok,false);assert.equal(stale.reason,'conflict');assert.equal(stored,newer.value);
});
test('quota failures throw without claiming a successful save',()=>{
  const storage={getItem:()=>null,setItem:()=>{throw new Error('QuotaExceededError');}};
  assert.throws(()=>saveSnapshot(storage,null,seed()),/QuotaExceededError/);
});
test('plural formats singular and plural Portuguese counts',()=>{
  assert.equal(plural(0,'alerta'),'0 alertas');
  assert.equal(plural(1,'alerta'),'1 alerta');
  assert.equal(plural(2,'alerta'),'2 alertas');
  assert.equal(plural(1,'alerta aberto','alertas abertos'),'1 alerta aberto');
  assert.equal(plural(3,'alerta aberto','alertas abertos'),'3 alertas abertos');
});
test('sortAlerts orders by severity then newest date',()=>{
  const sorted=sortAlerts(seed().alerts);
  const ranks=sorted.map(a=>({Alta:0,Média:1,Baixa:2}[a.severity]));
  for(let i=1;i<ranks.length;i++)assert.ok(ranks[i]>=ranks[i-1]);
  assert.equal(sorted.at(-1).severity,'Baixa');
});
test('sumAmounts returns null when no contract has a value',()=>{
  assert.equal(sumAmounts([{amount:null},{amount:undefined}]),null);
  assert.equal(sumAmounts([{amount:1000},{amount:null},{amount:500}]),1500);
});

test('an import reminder does not intercept a question about price revision',()=>{
  const data=seed();
  const text='CLÁUSULA PRIMEIRA — REAJUSTE. A revisão anual do preço segue a variação do IPCA.';
  let nextId=0;
  const imported=prepareImport(data,{text,title:'Reajuste anual',client:data.clients[0].id,kind:'Contrato'},'2026-12-05T00:00:00Z',()=>String(++nextId));
  const alert=imported.data.alerts.at(-1);
  const quote=answer('revisão anual do preço',imported.contract,[alert]);
  assert.ok(quote.includes(esc(text)));
  assert.ok(!quote.includes(alert.title));
  for(const question of ['Quais são os alertas?', 'Há um lembrete de importação?']){
    assert.ok(answer(question,imported.contract,[alert]).includes(alert.title));
  }
});

test('import reminder shows the saved client, exact monthly value and end date',()=>{
  const details=importReminderDetails({amount:9876.54,end:'2027-12-31'},'Serviços & Manutenção <SP>');
  assert.match(details,/Cliente:<\/b> Serviços &amp; Manutenção &lt;SP&gt;/);
  assert.match(details,/Valor mensal:<\/b> R\$\s9\.876,54/);
  assert.match(details,/Fim da vigência:<\/b> 31 de dez.*2027/);
  const optional=importReminderDetails({amount:null,end:null},'Serviços');
  assert.match(optional,/Valor mensal:<\/b> Não informado/);
  assert.match(optional,/Fim da vigência:<\/b> Não informada/);
});

test('a pending import reminder supplements review answers without replacing document search',()=>{
  const data=seed();
  const reviewText='Os pontos de revisão são o seguro e a garantia.';
  const paymentText='Os lembretes de pagamento são enviados por e-mail cinco dias antes do vencimento.';
  let nextId=0;
  const imported=prepareImport(data,{text:reviewText+'\n\n'+paymentText,title:'Contrato de serviços',client:data.clients[0].id,kind:'Contrato'},'2026-12-05T00:00:00Z',()=>String(++nextId));
  const alert=imported.data.alerts.at(-1);
  const reviewQuestion='Quais pontos precisam de revisão?';
  const review=answer(reviewQuestion,imported.contract,[alert]);
  assert.ok(review.includes(esc(reviewText)));
  assert.ok(review.indexOf(esc(reviewText))<review.indexOf(alert.title));
  assert.ok(review.includes('data-id="'+alert.id+'"'));
  const payment=answer('Como são enviados os lembretes de pagamento?',imported.contract,[alert]);
  assert.ok(payment.includes(esc(paymentText)));
  assert.ok(!payment.includes(alert.title));
  const resolved=answer(reviewQuestion,imported.contract,[{...alert,resolved:true}]);
  assert.ok(resolved.includes(esc(reviewText)));
  assert.ok(!resolved.includes(alert.title));
});

test('asking about alerts after an import review reports no open alerts',()=>{
  const data=seed();
  let nextId=0;
  const {contract,data:updated}=prepareImport(data,{text:'O pagamento vence no último dia útil do mês.',title:'Contrato de serviços',client:data.clients[0].id,kind:'Contrato'},'2026-12-05T00:00:00Z',()=>String(++nextId));
  const reminder=updated.alerts.at(-1);
  const html=answer('Quais são os alertas?',{...contract,reviewed:true},[{...reminder,resolved:true}]);
  assert.match(html,/Não há alertas em aberto para este documento/);
  assert.doesNotMatch(html,/Tente mencionar|Lembrete de importação pendente|data-action="alert"/);
});

test('mobile navigation exposes its open state and restores or moves focus',()=>{
  const handlers={},app={},controls={};
  const firstItem='#primary-nav [aria-current="page"]',menuToggle='[data-action="menu"]';
  let focused,scroll;
  const focusTarget=name=>controls[name]??={offsetParent:{},focus(){focused=name;document.activeElement=this;}};
  const document={
    addEventListener(type,handler){handlers[type]=handler;},
    getElementById(id){return id==='app'?app:focusTarget(id);},
    querySelector:focusTarget,
    querySelectorAll(){return [focusTarget(firstItem),focusTarget(menuToggle)];},
  };
  const window={scrollTo(...position){scroll=position;}};
  runInNewContext(readFileSync(require.resolve('../static/app.js'),'utf8'),{document,window});
  const click=(action,data={})=>{
    const el={dataset:{action,...data},closest(){return this;}};
    handlers.click({target:el,preventDefault(){}});
  };
  const tab=shiftKey=>{
    let prevented=false;
    handlers.keydown({key:'Tab',shiftKey,preventDefault(){prevented=true;}});
    return prevented;
  };
  assert.match(app.innerHTML,/aria-controls="primary-sidebar" aria-expanded="false"/);
  click('menu');
  assert.match(app.innerHTML,/aria-expanded="true"/);
  assert.equal(focused,'#primary-nav [aria-current="page"]');
  assert.equal(tab(true),true);
  assert.equal(focused,menuToggle);
  assert.equal(tab(false),true);
  assert.equal(focused,firstItem);
  handlers.keydown({key:'Escape'});
  assert.match(app.innerHTML,/aria-expanded="false"/);
  assert.equal(focused,'[data-action="menu"]');
  assert.equal(tab(false),false);
  click('menu');
  click('dismiss-menu');
  assert.match(app.innerHTML,/aria-expanded="false"/);
  assert.equal(focused,'[data-action="menu"]');
  click('menu');
  click('nav',{page:'clients'});
  assert.match(app.innerHTML,/<h1>Clientes<\/h1>/);
  assert.match(app.innerHTML,/aria-expanded="false"/);
  assert.equal(focused,'main');
  assert.deepEqual(scroll,[0,0]);
  const client=blisSeed().clients[0];
  click('client',{id:client.id});
  assert.match(app.innerHTML,/<h1>Contratos<\/h1>/);
  assert.ok(app.innerHTML.includes(`value="${client.id}" selected`));
  assert.equal(focused,'main');
});

const demoDay='2026-12-07';
test('BLIS II demo links 36 checked excerpts to six contracts, positions, exceptions and legal norms',()=>{
  const db=loadDatabase(null,demoDay);
  assert.deepEqual(db.contracts.map(c=>c.supplier),['Nuvem Clara','Embalix','Frio Sul','DataGuard','Grão Bom','Pixel']);
  assert.ok(db.contracts.every(c=>c.amountPeriod==='anual'&&c.reviewDeadline));
  assert.equal(sumAmounts(db.contracts,'anual'),9600000);
  assert.equal(sumAmounts([...db.contracts,{amount:1000,amountPeriod:'mensal'}]),801000);
  assert.deepEqual([db.positions.length,db.exceptions.length,db.norms.length],[6,5,6]);
  assert.deepEqual(pointCounts(db),{checked:36,compliant:20,flagged:10});
  assert.equal(db.alerts.length,10);
  for(const point of db.points){
    assert.ok(db.contracts.find(c=>c.id===point.contract).clauses.find(c=>c.id===point.clause).text);
    const position=db.positions.find(p=>p.id===point.position);
    assert.ok(position&&position.norms.every(id=>db.norms.some(n=>n.id===id)));
    if(point.exception)assert.equal(db.exceptions.find(e=>e.id===point.exception).position,position.id);
  }
  const impact=normImpact(db,'L14905');
  assert.deepEqual([impact.positions.length,impact.clauses.length,impact.exceptions.length,impact.contracts.length],[1,1,1,6]);
});
test('BLIS II generates contextual alerts and recalculates when linked inputs change',()=>{
  const db=blisSeed(demoDay);
  const alertsFor=name=>generateAlerts(db,demoDay).filter(a=>db.contracts.find(c=>c.id===a.contract).supplier===name);
  assert.ok(alertsFor('Embalix').some(a=>a.norms.includes('LC214')&&a.recipient==='João Tanaka'&&/Não rejeite ainda/.test(a.suggestion)));
  const pixel=alertsFor('Pixel').find(a=>a.exception==='E2');
  assert.deepEqual(pixel.approvalChance,{estimate:33,low:11,high:60});
  const expired=alertsFor('DataGuard').find(a=>a.exception==='E3');
  assert.ok(expired.norms.includes('ANPD15'));
  assert.equal(expired.recipient,'Helena Lins');
  assert.match(expired.description,/venceu/);
  assert.match(expired.description,/alterada após a revisão/);
  const review=alertsFor('Embalix').find(a=>a.confirmReading);
  db.points.find(p=>p.id===review.point).acceptance='advogado';
  assert.ok(!alertsFor('Embalix').some(a=>a.confirmReading));
  db.positions.find(p=>p.id==='P-TRIB').lastReviewed='2025-01-16';
  assert.ok(!alertsFor('Embalix').some(a=>a.norms.includes('LC214')));
  db.contracts.find(c=>c.supplier==='Pixel').supplierCategory='TI';
  assert.ok(!alertsFor('Pixel').some(a=>a.exception==='E2'));
});
test('exceptions use calendar-day boundaries and compare like-for-like contract periods',()=>{
  const db=blisSeed(demoDay),entry=db.exceptions.find(e=>e.id==='E2');
  assert.equal(exceptionState({validUntil:'2027-01-07'},demoDay).kind,'valid');
  assert.equal(exceptionState({validUntil:'2027-01-06'},demoDay).label,'Vencendo em 30 dias');
  assert.equal(exceptionState({validUntil:demoDay},demoDay).kind,'expiring');
  assert.equal(exceptionState({validUntil:'2026-12-06'},demoDay).kind,'expired');
  const contract={client:'alfa',supplierCategory:'TI',amount:500000,amountPeriod:'anual'};
  assert.equal(exceptionScope(entry,contract),true);
  assert.equal(exceptionScope(entry,{...contract,amountPeriod:'mensal'}),false);
  assert.equal(exceptionScope(entry,{...contract,supplierCategory:'marketing'}),false);
  assert.equal(exceptionScope(entry,{...contract,amount:null}),false);
  assert.equal(outdatedNorms(db.positions[0],db.norms).length,1);
});
test('BLIS II reload preserves reviewed alert history and imports annual metadata',()=>{
  const db=blisSeed(demoDay),resolved=db.alerts.find(a=>a.confirmReading);
  toggleAlertReview(db,resolved,demoDay);
  assert.equal(db.points.find(p=>p.id===resolved.point).acceptance,'advogado');
  const restored=loadDatabase(JSON.parse(JSON.stringify(db)),'2026-12-08');
  assert.deepEqual(restored.alerts.find(a=>a.id===resolved.id),JSON.parse(JSON.stringify(resolved)));
  assert.equal(pointCounts(restored).flagged,9);
  let id=0;
  const {contract}=prepareImport(restored,{text:'Cláusula 1. Fornecimento de produtos.',title:'Insumos',client:'alfa',
    amount:90000,amountPeriod:'anual',supplier:'Fornecedor fictício',supplierCategory:'insumos',reviewDeadline:demoDay},demoDay,()=>String(++id));
  assert.equal(contract.reviewStatus,'Não revisado');
  assert.equal(contract.supplierCategory,'insumos');
  assert.equal(contract.reviewDeadline,demoDay);
  assert.match(importReminderDetails(contract,'Alfa Alimentos'),/Valor anual/);
});

test('a lawyer can reopen a confirmed low-confidence reading after reload',()=>{
  const db=blisSeed(demoDay),alert=db.alerts.find(a=>a.confirmReading),nextDay='2026-12-08';
  toggleAlertReview(db,alert,demoDay);
  const saved=loadDatabase(JSON.parse(JSON.stringify(db)),nextDay);
  toggleAlertReview(saved,saved.alerts.find(a=>a.id===alert.id),nextDay);
  const reopened=loadDatabase(JSON.parse(JSON.stringify(saved)),nextDay);
  assert.equal(reopened.points.find(p=>p.id===alert.point).acceptance,'pendente');
  assert.equal(reopened.alerts.find(a=>a.id===alert.id).resolved,false);
  assert.equal(pointCounts(reopened).flagged,10);
  assert.equal(reopened.contracts.find(c=>c.id===alert.contract).timeline.at(-1).title,'Revisão reaberta');
});

test('migration keeps the existing Alfa client unambiguous in the import selector',()=>{
  const original=seed(),existing={id:'c-alfa-local',name:'ALFA ALIMENTOS'};
  original.clients.push(existing);
  const migrated=loadDatabase(original,demoDay);
  assert.equal(migrated.clients.find(c=>c.id==='alfa').name,'Alfa Alimentos (demonstração)');
  assert.deepEqual(migrated.clients.find(c=>c.id===existing.id),existing);
  assert.equal(migrated.contracts.filter(c=>c.client==='alfa').length,6);
  let id=0;
  const {contract}=prepareImport(migrated,{text:'Cláusula 1. Fornecimento de produtos.',title:'Insumos',client:'new',
    newName:'Alfa Alimentos'},demoDay,()=>String(++id));
  assert.equal(contract.client,existing.id);
});
