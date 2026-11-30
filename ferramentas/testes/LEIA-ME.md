# Suíte de testes — site e painel

Roda o **código real do servidor** (Code.gs) num Google simulado (`lib/harness.js`) e testa o site e o painel
num navegador de verdade (Playwright), no computador e no celular.

## Rodar

```bash
cd ferramentas/testes
npm install          # uma vez (clasp e axe-core)
node run.js          # tudo
node run.js p0       # só os testes do painel (filtro no nome)
```

O que falha roda de novo uma vez; se passar na segunda, aparece como "instável" para investigar.

## O código do servidor (privado)

O Code.gs **não fica neste repositório** (ele é público). Os testes procuram em `privado/servidor/Código.js`
(pasta ignorada pelo git) ou no caminho de `CODE_GS`. Para baixar a versão publicada:

```bash
node clasp_login.mjs inicio          # abre o link, autorize, copie o endereço localhost
node clasp_login.mjs fim '<endereço>'
mkdir -p privado/servidor && cd privado/servidor
echo '{"scriptId":"<ID do script>","rootDir":"."}' > .clasp.json
NODE_USE_ENV_PROXY=1 npx --no-install clasp pull
cd ../.. && node clasp_login.mjs sair   # apaga as credenciais
```

## Arquivos

| Arquivo | O que testa |
| --- | --- |
| `testes/s01_login` | senha, código por e-mail, reenvio, limites, lembrar aparelho |
| `testes/s02_sync` | sincronização, versão mais nova vence, exclusão, clientes |
| `testes/s03_colaboradora` | o que a parceira vê e pode alterar |
| `testes/s04_agendamento` | horários livres, pedido pelo site, e-mails, confirmação |
| `testes/s05_rotinas` | setup, backup diário (30 cópias), resumo diário |
| `testes/p01_painel_base` | login pela tela, todas as páginas, celular sem vazar, colaboradora |
| `testes/p02_clientes_financeiro` | cadastro de cliente, lançamento, pago/desfazer |
| `testes/p03_busca_repeticao` | Ctrl+K, tarefas e compromissos que se repetem |
| `testes/p04_parceria` | acerto, adiantamento, repasse, o que a parceira recebe |
| `testes/p05_resultado` | lucro, caixinha, retiradas |
| `testes/p06_agenda` | "Ver" de evento da Google Agenda e do painel |
| `testes/p07_biblioteca` | biblioteca jurídica |
| `testes/w01_site` | site, foto, agendamento pelo assistente, celular, acessibilidade |

Prints ficam em `privado/prints/`.
