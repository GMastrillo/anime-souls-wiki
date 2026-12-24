# Guia Privado — Nightmare Boss: The Storm-Sworn Sovereign

> Documento privado (fora da wiki pública). Baseado na gravação de gameplay de 19/12/2026 (90s, 45 quadros analisados).
> Luta não testada pelo assistente; os dados vêm do vídeo e do kit dos heróis em `data/heroes.js`.

## Ficha do chefe

- **Nome:** The Storm-Sworn Sovereign (Co-op Boss)
- **Dificuldade:** Nightmare
- **Abas de dificuldade:** Normal · Hard · Nightmare · Hell · Extreme
- **Poder de herói recomendado:** 40,54M (conta do usuário no vídeo: 966,10M)
- **Formas:** 2
  - **1ª forma — Sovereign on the Thunderwyrm:** assinatura **Storm Breath**, 2 batidas.
  - **2ª forma — Storm-Sworn Sovereign:** assinatura **Thunder Cleave**, 4 batidas, sendo a 4ª atrasada (veja a explicação do contador `1/4` abaixo).
- **Troca de forma:** em 50% de HP. HP e carga de ultimate continuam.
- **Enraged:** em 20% de HP. O chefe ataca mais rápido.
- **Tanque:** o jogo avisa "No tank selected: the signature hits everyone at full strength" — sem tanque, a assinatura atinge todos com força total.

## Mecânicas

1. **Guard / Perfect guard**
   - Aperte **Guard** quando o anel branco encostar no círculo roxo ao redor do alvo.
   - Guardar todas as batidas da assinatura rende **Perfect guard** (contador sobe: x6, x8, x12, x14...).
   - Dica do jogo: **escudo antes do Thunder Cleave, cura depois**.

2. **Abertura (Opening)**
   - Um guard limpo na assinatura abre o chefe: **Opened • +55% de dano recebido** por cerca de 5 segundos.
   - Banner: **"Opening! Clean guard - ultimates now, together"**.

3. **Corrente de ultimates (Chain)**
   - Ultimates usados durante a abertura encadeiam e ganham dano extra de ultimate:
     - **Chain x2 = +35%**
     - **Chain x4 = +105%**
     - **Chain x5 = +140%** (ou seja, +35% por elo depois do primeiro)
   - Banners: "Chained!", "Chain x4", "Chain of 5/6 ultimates!".
   - Guardar mal uma batida (ex.: a última atrasada do Thunder Cleave) derruba herói ("Down • back in 10s") e pode custar a abertura.

3b. **Thunder Cleave: contador `1/4` x texto "three beats, the last one comes late"**
   - O texto do jogo ("three beats, the last one comes late") descreve o **ritmo**, não um total diferente: são **3 batidas em intervalos normais + 1 batida final atrasada**.
   - O contador do círculo de guard (`1/4`, `2/4`, `3/4`, `4/4`) mostra o **total planejado de batidas** (4 bolinhas embaixo do anel) e **inclui a batida atrasada**.
   - Ou seja: o número que vale para o guard é **4 apertos de Guard**. O `1/4` não contradiz o texto: o jogo conta as 3 batidas normais mais a 4ª, que vem depois de uma pausa maior — é nessa que muita gente erra o timing e leva o golpe (ex.: derrubou o Helior no vídeo).

4. **Regras de dano/cura na prática**
   - Não gaste ultimate fora da abertura: o multiplicador de corrente só vale dentro dela.
   - A carga de ultimate passa da 1ª para a 2ª forma; segure as ultimates para a abertura seguinte.

5. **Controle do jogador (Co-op Boss)**
   - Você controla **apenas o seu herói** (`You` = Varek): Guard, skills e a **sua** ultimate.
   - Os outros 4 aliados são **IA (`AI`)**: usam skills e ultimates sozinhos. Não dá para mandar na ordem deles.
   - Com `Auto` ligado (como no vídeo), o próprio Varek também solta a ultimate sozinho; a corrente chegou a `Chain x5` e `Chain of 6 ultimates`.
   - No modo manual, guarde a ultimate do Varek para a abertura e aperte assim que o banner `Opening!` aparecer (ou ~0,5s depois), para ela entrar na corrente junto com as da IA.

## Time recomendado (conta do usuário — 133/151)

### Time do vídeo (venceu em ~52s: 7:56 → 7:04)

**Varek + Emperor Zheng + Ecrina + Helior + Irisel**

| Herói | Função | Papel na luta |
|---|---|---|
| Varek (You) | Ranged DPS · Ember | Carry. Ultimate 12×75% + 400% ATK; fez 87% do dano do time. |
| Emperor Zheng | Melee DPS · Light | +10% ATK para o time; a ultimate aplica +30% de dano recebido no chefe. |
| Ecrina | Mage DPS · Frost | Ultimate deixa as skills do time recarregando 2x mais rápido por 3 turnos; passivo acumula até +25% ATK. |
| Helior | Support · Light | Cura os 2 mais feridos (próximo golpe +40%); ultimate deixa as skills do time prontas na hora. |
| Irisel | Healer · Tide | Cura, escudo de -30% no próximo golpe; ultimate cura 30% do HP máximo e dá 20 de energia para os aliados. |

Dano no vídeo: Varek 87%, Ecrina 5%, Irisel 3%, Helior 2%, Emperor Zheng 2%. Defesas: **18 Perfect guards** (total de guards perfeitos na luta) e **14 em aberturas** (parte dos guards perfeitos feitos durante as janelas de abertura do chefe); 7 ultimates soltas em aberturas; 1 down breve (Helior).

### Como usar as ultimates (você só controla o seu herói)

- A ordem abaixo é só uma referência: **quem controla só decide a ultimate do Varek**. Os outros 4 (Helior, Ecrina, Emperor Zheng, Irisel) são IA e soltam as ultimates sozinhos.
- **Segure a ultimate do Varek para a abertura** e aperte assim que `Opening!` aparecer (ou ~0,5s depois), para ela entrar no fim da corrente com o maior bônus (`Chain x5` = +140%).
- **Alternativa:** deixar o `Auto` ligado, como no vídeo, também encadeia (`Chain x5` / `Chain of 6 ultimates`).
- Ordem teórica se todos fossem jogáveis: Helior → Ecrina → Irisel → Emperor Zheng → Varek (Zheng antes de Varek para o +30% de dano recebido valer no golpe final).

### Trocas opcionais

- **Dificuldade de sobreviver ao Thunder Cleave** (alguém caindo): troque **Ecrina por Hinae** (escudo inicial de 8% do HP para o time, cura grande e limpa debuffs) ou **Velune** (tanque; ultimate dá escudo de 12% do HP máximo para o time).
- **Falta de energia para alinhar 5 ultimates:** troque **Irisel por Lucan** (ultimate dá 25 de energia aos aliados; passivo +15% crit damage para o time; active cura e limpa debuffs).
- **Mais dano concentrado no chefe:** troque **Ecrina por Asena** (ultimate de 11×90% + cura de 100% ATK para o time).

## Checklist da luta

1. Entrar com a carga de ultimate cheia.
2. Guardar TODAS as batidas: 2 no Storm Breath; 4 no Thunder Cleave (`1/4` até `4/4`, com a 4ª atrasada — o texto "three beats, the last one comes late" é o ritmo: 3 normais + 1 atrasada).
3. Na abertura: soltar a ultimate do Varek na hora (ou ~0,5s depois) para entrar na corrente com as ultimates da IA.
4. Aos 50%: o chefe troca de forma; guardar de novo e repetir.
5. Aos 20% (Enraged): manter o guard e fechar com a corrente.
6. Fora da abertura: skills básicas, escudo antes do Thunder Cleave e cura depois.
