const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const {seed,loadDatabase,selectReview,reviewClause,answer,contractText,esc,norm,parseMonthlyAmount,prepareImport,money,saveSnapshot,plural,sortAlerts,sumAmounts,importReminderDetails}=require('../static/app.js');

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
  assert.equal(loadDatabase(saved).version,2);
  assert.deepEqual([removed.clause,removed.resolved,removed.resolvedAt],['garantia',true,'2026-12-05']);
  assert.equal(annex.clause,'objeto');
  assert.deepEqual(loadDatabase(saved).contracts.at(-1),imported);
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
    assert.ok(html.includes(title));assert.match(html,/05 de dez/);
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
  const client=seed().clients[0];
  click('client',{id:client.id});
  assert.match(app.innerHTML,/<h1>Contratos<\/h1>/);
  assert.ok(app.innerHTML.includes(`value="${client.id}" selected`));
  assert.equal(focused,'main');
});
