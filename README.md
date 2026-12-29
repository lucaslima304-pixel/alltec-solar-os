# Alltec Solar OS

Sistema interno da Alltec Agro Energia Solar (CRM, propostas, OS, pós-venda, preventiva com laudo, placar).

- **Página:** arquivos estáticos nesta pasta (`index.html`, `shim.js`, `config.js`, `logo.png`). Publicação pela Vercel, ligada a este repositório.
- **Banco, login e arquivos:** Supabase, projeto `xmaknjiwweymxovytjoy` (São Paulo). Uma tabela por coleção (`id`, `data` jsonb), regras de acesso por e-mail da equipe (Ajustes → Equipe), arquivos no bucket privado `arquivos`.
- `shim.js` faz a ponte entre o app e o Supabase. `config.js` tem só a chave pública do Supabase; nenhuma chave secreta fica neste repositório.
- Acesso: a pessoa precisa estar em Ajustes → Equipe com o e-mail de login e marcada como ativa.
