# Radar Executivo

Primeira versão navegável de um painel de revisão de contratos em português.

## Executar

Requer Python 3.10 ou superior. Não é necessário Node para executar a aplicação.

```sh
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/gunicorn --bind 0.0.0.0:3000 --workers 2 --timeout 60 app:app
```

Abra `http://localhost:3000`. O comando acima é também o servidor de produção; os
arquivos HTML, CSS e JavaScript não precisam de uma etapa de build. Para outro
ambiente, configure a porta no argumento `--bind`.

## Funcionalidades

- Totais navegáveis de contratos, clientes, alertas e valor mensal informado.
- Contratos agrupados por cliente, com detalhes expansíveis, vigência e preços.
- Alertas por legislação, exceção contratual e outros, com filtros e busca.
- Abertura do contrato no trecho do alerta, sugestão de revisão e histórico.
- Revisões concluídas/reabertas, com atualização dos totais e linha do tempo.
- Assistente documental com seleção de contrato, fontes clicáveis e cronologia.
- Importação de contratos e cartas: PDF com texto, TXT ou texto colado.
- Escolha ou cadastro de cliente, valor mensal em reais e vencimento opcionais.
- Após a importação, o documento abre na carteira com um lembrete de conferência.
- Persistência no navegador, exportação JSON, download TXT e restauração da demo.
- Interface responsiva, atalhos de teclado, diálogos com foco contido e manifest
  com ícones para instalação pelo navegador (sem service worker/offline).

## Premissas e limites

O design original não foi fornecido: foi criado um layout executivo próprio,
estilo workbench com superfícies claras e destaque azul. Não há taxa de
conformidade. Os 12 contratos, 5 clientes, valores, trechos e 8 alertas iniciais
são **dados fictícios**, não minutas nem recomendações jurídicas reais.

O assistente **não usa IA generativa**. Sem provedor ou credencial configurado,
ele prioriza cláusulas indicadas e busca trechos sobre prazos, mudanças,
consequências, partes e obrigações. As respostas citam o texto e indicam quando
não há outra versão para comparar. A cronologia separa movimentações no Radar
das datas explícitas no documento (como `DD/MM/AAAA`, `AAAA-MM-DD` ou
“5 de março de 2026”), sem inferir datas, causalidade ou fatos externos.
Novos documentos não recebem alertas jurídicos automaticamente e permanecem
como “Não revisado”.
O lembrete de importação serve apenas para conferir os dados cadastrados.

### Dados e privacidade

Os dados da carteira ficam no `localStorage` do navegador atual, sem conta,
banco de dados, sincronização ou backup em nuvem. A conversa não é persistida.
Exportar gera uma cópia JSON; não há importação desse backup nesta versão.
Limpar os dados do navegador ou restaurar a demo remove os documentos locais.

PDFs e TXT enviados para extração transitam pelo servidor em memória e não são
salvos nem registrados nos logs da aplicação. O texto retornado é salvo no
navegador ao adicionar o documento. Limites: arquivo de até 10 MB, PDF de até
150 páginas e texto de até 250 mil caracteres. TXT aceita UTF-8, UTF-16 com BOM
e arquivos ocidentais em Windows-1252/ISO-8859-1. PDFs digitalizados precisam
de OCR externo; importe o TXT gerado ou cole o texto reconhecido. PDFs com
senha e arquivos corrompidos recebem mensagens de erro.

O deploy Devin App usa a autenticação da plataforma; não é um link anônimo.
Não há autenticação própria para uma hospedagem pública independente. Antes de
evoluir para uso compartilhado real, adicionar contas, autorização por carteira,
persistência protegida e um provedor de IA configurado no servidor.

## Verificações

```sh
.venv/bin/python -m unittest discover -s tests -v
# Opcional: Node 22+ para os testes da lógica documental, sem dependências npm.
node --test tests/assistant.test.cjs
node --check static/app.js
```

Os testes cobrem extração, limites de upload, PDFs inválidos/protegidos/vazios,
headers de segurança, referências de alertas, busca por trechos, datas, ausência
de respostas inventadas e escape de HTML. Não há hooks de pre-commit no projeto.
