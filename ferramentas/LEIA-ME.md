# Ferramentas

- `build_biblioteca.py` — gera `biblioteca/` a partir do acervo aberto [ctresb/leis](https://github.com/ctresb/leis) (licença MIT).
  Uso: `python3 -I build_biblioteca.py <pasta do acervo> biblioteca`
- `testes/` — **suíte completa** (servidor real simulado + site + painel). Veja `testes/LEIA-ME.md`.
- `test_painel_biblioteca.js` — teste rápido sem o código do servidor (servidor falso): todas as páginas do painel abrem sem erro + Biblioteca jurídica.
  Uso: `node test_painel_biblioteca.js <pasta do site> <pasta para prints>`

Nenhum destes arquivos contém senhas, chaves ou dados de clientes.
