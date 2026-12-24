# Anime Souls — AI Memory Context (Updated 2026-12-19)

Leia este arquivo no início de novas conversas para continuar sem perder contexto.

## 1. Repositórios e Pastas
- **Wiki Pública (GitHub + Vercel):** `C:\Users\User\Desktop\WIKI`
  - Repo: `https://github.com/GMastrillo/anime-souls-wiki` (`branch: main`, deploy automático em `anime-souls-wiki.vercel.app`)
  - Stack: HTML/JS/CSS estático + GSAP (`EN` principal / `PT` / `ES`), layout obsidian-slate estilo Prydwen.gg, mobile-first (`bottom nav`).
  - **Regra absoluta:** NUNCA colocar dados pessoais da conta do usuário nem comps prontas de endgame na `WIKI` pública (só Beginner Guide até `Stage 20-50`, Tier Lists por Classe/Modo, Custom Tier Maker, Team Builder, Combat Math, Runes & Pets, Patch Notes).
  - Links oficiais: Roblox `https://www.roblox.com/games/128754285377283/Anime-Souls` · Discord `https://discord.com/invite/dznpyrXAVv`.
- **Lab Privado (local, fora do Git):** `C:\Users\User\Desktop\WIKI_PRIVADO`
  - `data/heroes.js`: todos os `151` heróis (`133` marcados `owned: true`).
- **Scripts de teste/simulação:** `C:\Users\User\.gemini\antigravity\brain\d2e464d9-9595-41b5-962a-2dba7e156f43\scratch\`
  - `test_public_logic.mjs` (valida `logic.js`, `i18n.js`, `151` heróis).
  - `discovery_v2.mjs` (simulador `0.2s` original `1..131`) e `discovery_v3_151.mjs` (modelo analítico `151` heróis).
  - `crop_new_20.mjs` (recorte `ffmpeg` das `20` novas artes).

## 2. Regras Oficiais do Dev (Confirmadas 17–18/12/2026)
- **DEF:** `HP / (HP + 20 * DEF)`.
- **Rune Boss (`Lost Forest Hunt`):** luta normal com **DEF real e elementos reais**. Só **Raid Boss** e **World Boss** têm `0 DEF` e ignoram elementos.
- **Vulnerabilidade e DR multiplicam:** `Exposed` (`1` ativo; mais fraco substitui mais forte e reseta timer) × `Freeze shatter (+25%)` × `Stacking Curses` (`Megira`, até `+20%`). DR e Tank Aura (`-20%` não-Tanks) também multiplicam.
- **Cap de HP por hit (`Zaindros`: `8%` / `2%` Arena / `20%` Boss):** ordem dentro de 1 hit = `Tank Aura → DR → Exposed/shatter → Cap → Shields`. Limita **cada hit individual** (inclusive ticks de DoT) — multi-hit (`Varek`, `Kazen`, `Asena`) fura melhor.
- **`2x` Cooldown (`Ecrina`) & `Speed`:** cooldowns correm em segundos reais. O `2x` corta pela metade cooldown de skills **usadas enquanto ativo** (não acelera cooldown já rodando). `Speed` não reduz cooldown, apenas dá mais ações.
- **DoTs & Boss:** regra de `1 DoT` por alvo só cobre `Wound / Burn / Poison`. `ATK/DEF down` por turno e `Curses` (`Megira`) são separados e **funcionam no Raid Boss**. Só `% HP`, `HP swap` e `"healing hurts"` são desligados em Boss.
- **Progressão:** `Maharoth` só libera no **Andar 100 da Torre**; Elemental Tower exige `2` heróis `Light` fortes.

## 3. Conta do Usuário (Estado Atual — 143/151, atualizado 20/12/2026)
- **Coleção (print do Hero Index):** `Unusual 2/9` (`Daimonar`, `Seraphel`), `Secret 6/7`, `Limited 1/1`, `Divine 57/57`, `Mythic 48/48`, `Legendary 20/20`, `Epic 4/4`, `Rare 5/5`. Tem `Kolgrim`, `Pyrra`, `Tessai`, `Gerhardt`, `Haswald`, `Megira` e `Rodrigo`.
- **Faltam só `8` (todos `???` no Index):** Unusuals `Eschael`, `Kageo`, `Kairo & Lumi`, `Lirith & Naema`, `Sorin`, `Yujin`, `Zaindros` + Secret `Bernhard`. `WIKI_PRIVADO/data/heroes.js` já reflete isso (`owned` = 143).
- **Relic Picks (conferir no jogo, podem ter mudado):** Unusual = `Zaindros` + `Lirith & Naema` (`42%`); Secret = `Bernhard` (único Secret que falta, chance de pity/pick ~`33%`+).
- **2 Times Fixos (`1-2-2`, Full Blue Stars):**
  - **Time 1 (`Varek` Carry):** `Velune` (`4 Ward + 3 Vigor`) · `Varek` (`4 Fury + 3 Prec`) · `Lucan` (`7 Vigor`) · `Hoshimi` (`7 Fury`) · `Irisel` (`7 Fury`).
  - **Time 2 (`Shoro` Carry):** `Jehanne` (`4 Ward + 3 Vigor`) · `Haswald` (`4 Vigor + 3 Fury`) · `Shoro` (`4 Fury + 3 Prec`) · `Megira` (`7 Vigor`) · `Helior` (`7 Vigor`).
  - **2 Slots Extras Full Blue:** `Moshan` (anti-revive) + `Emperor Zheng` (Boss `+30%` Exposed) ou `Elvira`.
- **Prioridade Estrela Rosa / Equipamentos:** `Varek` → `Shoro` → `Velune` / `Jehanne` → `Irisel` / `Helior` / `Lucan`.
- **Co-op / Raid Boss (`Varek` MVP):** `Varek + Emperor Zheng + Ecrina + Helior (Vigor) + Asena/Megira/Irisel`.

## 4. Pendências Atuais
1. **Padronizar `Lv 1 Base` puro na Wiki Pública (`WIKI/data/heroes.js`):** apenas `3` heróis ainda estão em `Lv 262`: `#57 Varek`, `#60 Akari`, `#111 Irisel`. Atualizar esses `3` para Lv 1 base e zerar `bonus`/`stars`.
2. **Tradução PT/ES:** rótulos estáticos das abas novas (`Home`, `Beginner Guide`, `Patch Notes`, `Dev Clarifications`, `Custom Tier Maker`) estão em inglês; traduzir se o usuário pedir.

## 4b. Feedback dos Top Players sobre a Tier List (18/12/2026)
- Top 3 (`ALEEEEE`) e Top 4 (`Shiro`) disseram que a tier list está ruim: "Madoka" (= `Hoshimi`) e `Tessai` altos demais; `Bernhard` (tank sem DR/sobrevivência/escudo/taunt) alto demais; `Noctra` não é mais meta (outros assassinos/heróis têm atributos base melhores); Unusuals têm habilidades e atributos muito altos; `Hajun` (nome não confirmado, talvez `Haru Jin`) parece forte no texto mas na prática não.
- A tier list original era **modelo analítico** (stats base Lv 1 + texto das habilidades), **não teste in-game**. Tratar feedback dos tops como evidência de campo.
- **Aplicado (commit `ee93461`):** `Tessai` SSS→S, `Hoshimi` SS→A, `Bernhard` S→B, `Noctra` S→B em `WIKI/data/meta.js` (`tiersByHero`).
- **Pendente:** perguntar quais outros heróis os tops acham altos demais, quem é `Hajun`, e se os Unusuals (`Kageo`, `Seraphel`, `Sorin`, `Daimonar`, `Eschael`) devem subir para SSS.

## 4c. Atenção: outra ferramenta (Codebuff) edita o mesmo repo `WIKI`
- Há commits do autor `Gabriel` feitos via Codebuff (ex.: `e2a045b`, `3c91cc2`: export PNG/JPG, i18n, codes/events). Sempre rodar `git status -sb` e `git log -3` antes de editar; commitar só os arquivos que alterei (`git add <arquivo>`), nunca `git add .`.

## 4d. Nightmare Boss — The Storm-Sworn Sovereign (19/12/2026)
- **Guia privado:** `WIKI_PRIVADO/guias/Nightmare_Boss_The_Storm-Sworn_Sovereign.md`.
- **Wiki pública:** aba `Nightmare Boss` (`data-view="boss"`, view `view-boss`, `renderNightmareBoss` em `assets/app.js`; textos `boss*` em `assets/i18n.js` EN/PT/ES). Versão pública sem dados da conta e sem comp fixa (só mecânicas e orientação de papéis).
- **Co-op Boss / Nightmare.** Poder recomendado `40,54M`. 2 formas: `Sovereign on the Thunderwyrm` (`Storm Breath`, 2 batidas) e `Storm-Sworn Sovereign` (`Thunder Cleave`, 4 batidas, a última atrasada). Troca de forma em `50%` (HP e carga de ultimate continuam); `Enraged` em `20%` (ataca mais rápido).
- **Mecânica:** Guard quando o anel encontra o círculo → `Perfect guard`; guard limpo abre o chefe (`+55%` dano recebido por ~5s). Ultimates na abertura encadeiam: `Chain x2 +35%`, `x4 +105%`, `x5 +140%` (+35% por elo após o primeiro). Sem tanque, a assinatura atinge todos com força total.
- **Time do vídeo (venceu em ~52s: 7:56→7:04):** `Varek (87% dano) + Emperor Zheng + Ecrina + Helior + Irisel`.
- **Controle:** no Co-op Boss o jogador controla só o próprio herói (`You` = Varek); os outros 4 são IA e usam ultimates sozinhos. Guardar a ultimate do Varek para a abertura e soltar logo que `Opening!` aparecer (ou manter `Auto`, como no vídeo, que também deu `Chain x5` / `Chain of 6 ultimates`). Ordem teórica (se todos fossem jogáveis): `Helior → Ecrina → Irisel → Emperor Zheng → Varek`.
- **Trocas:** `Hinae` ou `Velune` por `Ecrina` (sobrevivência); `Lucan` por `Irisel` (energia); `Asena` por `Ecrina` (dano no chefe).
- Fonte: vídeo `C:/Users/User/Videos/NVIDIA/Desktop/Desktop 2026.12.19 - 02.03.55.06.mp4` (45 quadros extraídos). Não testado em jogo.

## 5. Preferências de Comunicação
- Responder em **PT-BR direto e enxuto** (sem enrolação), sempre validando código com `node --check` e `test_public_logic.mjs` antes de dar `git push`.
- Nunca inventar mecânicas ou citar testes que não foram executados.
