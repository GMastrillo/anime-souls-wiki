# Molduras — AvatarDecoration

Extração completa das molduras (avatar decorations) do site `avatardecoration.com`, da categoria **Discord** (topo) até **Snowsgiving** (fim), sem falta.

- **Fontes:** `https://avatardecoration.com/pt#features` e `https://img.avatardecoration.com/decorations/`
- **Origem dos arquivos:** repositório público `https://github.com/idealspark/avatar-images` (commit `7724c4d4e0a29709db1b495c5e13fa6a525f29a4`), que é a origem do domínio `img.avatardecoration.com`.
- **Data da extração:** 24/12/2026.

## Resumo

| Item | Quantidade |
| --- | ---: |
| Categorias | 42 |
| Entradas no catálogo do site | 372 |
| Arquivos únicos usados pelo catálogo | 327 |
| Extras do repositório (fora do catálogo do site) | 3 |
| **Arquivos totais na pasta `arquivos/`** | **330** |
| APNG animados | 316 |
| PNG estáticos | 14 |
| Tamanho total | 300.203.873 bytes (286,3 MB) |

As 372 entradas do catálogo usam 327 arquivos únicos: 45 entradas repetem uma moldura que já aparece em outra categoria (por exemplo, `sakura_gyoiko.png` aparece em Discord, The Vault e Spring '23). O arquivo é armazenado uma única vez em `arquivos/`.

Os 3 extras (`sakura_1.png`, `sakura_2.png`, `sakura_3.png`) existem no repositório oficial de imagens, mas não aparecem no catálogo atual do site. Eles foram incluídos para não faltar nada e ficam separados na opção **Extras do repositório** da galeria.

## Estrutura

```
molduras/
├─ index.html        Galeria offline: busca, filtro por categoria, preview ampliado e download
├─ dados.js          Metadados usados pela galeria (mesmo conteúdo de catalogo.json)
├─ catalogo.json     Catálogo completo com categorias, itens, medidas, quadros, duração, SHA-256 etc.
├─ catalogo.csv      Planilha (separada por ; e com BOM) para Excel / Google Sheets
├─ LEIA-ME.md        Este arquivo
└─ arquivos/         330 arquivos PNG/APNG originais (nomes originais do site)
```

## Como usar

1. Abra `index.html` no navegador (funciona direto do disco, sem servidor e sem internet).
2. Use a busca ou o seletor para navegar pelas 42 categorias, ou escolha **Catálogo completo** para ver tudo.
3. Clique em qualquer moldura para ampliar, ver os detalhes e baixar o arquivo original. O botão **Baixar** de cada card também funciona.
4. Os arquivos finais ficam em `arquivos/`. Para usar em outro lugar, basta copiar o PNG/APNG desejado — não precisa converter nem renomear.

## Integridade e animação

- Nenhum arquivo foi convertido, recortado ou recomprimido: os bytes originais foram copiados. As animações APNG são idênticas às do site.
- Foram validados os 330 arquivos: assinatura PNG, chunks `IHDR`/`IDAT`/`IEND`, estrutura APNG (`acTL`/`fcTL`) e contagem de quadros. Resultado: **0 arquivos faltando, 0 inválidos**.
- Exemplo de referência: `arquivos/ken.png` é idêntico byte a byte ao arquivo de `https://img.avatardecoration.com/decorations/ken.png` (288 × 288, 60 quadros, 5 s, 12 fps, 1.240.246 bytes).
- 320 arquivos têm 288 × 288 px. Exceções: `confetti_*`, `ice_cube` e `icicle_snowing` têm 144 × 144 px; `rift_butterfly` e `santa_cat_ears` têm 576 × 576 px.
- 14 arquivos são PNG estáticos (sem animação): `blanket_green`, `blanket_orange`, `blanket_pink`, `blanket_purple`, `bloodthirsty_gold`, `box_blue_yellow`, `box_green_red`, `box_red_white`, `box_red_white_blue`, `box_white_blue`, `teacup_blue`, `teacup_orange`, `teacup_pink`, `teacup_red`.
- Nomes e descrições no catálogo estão no idioma original do site (inglês). A interface da galeria está em português.

## Observações

- Os arquivos são de terceiros e pertencem aos criadores/Detentores originais (Discord e estúdios parceiros). Este pacote é apenas uma cópia local para uso pessoal, conforme solicitado.
- O domínio `img.avatardecoration.com` é servido via GitHub Pages a partir do repositório citado; por isso a cópia via repositório é equivalente à cópia via site e preserva os bytes originais.
