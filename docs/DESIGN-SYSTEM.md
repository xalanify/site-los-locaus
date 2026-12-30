# Locaus — Design System "Studio"

Documento de referência do sistema visual e de componentes do tema **Studio**, o tema único do site, aplicado globalmente através de `client/src/studio.css` (carregado por último em `client/src/main.jsx`).

- **Âmbito:** `body.kova.editorial.studio` — tema único do site; o antigo estilo Clássico e o botão de comparação foram removidos.
- **Princípio:** superfícies calmas, dourado champanhe, tipografia editorial, zero animações contínuas, acessibilidade por defeito e componentes reutilizáveis.
- **Ficheiros-chave:**
  - `client/src/studio.css` — tokens + camada de componentes e overrides do tema.
  - `client/src/components/ui/Field.jsx` — campos de formulário acessíveis.
  - `client/src/components/ui/Modal.jsx` — diálogo acessível com foco preso e Escape.
  - `client/src/lib/motion-lite.jsx` — substitui o `framer-motion` sem animações JavaScript.
  - O tema Studio é aplicado sempre em `main.jsx` (`body.classList.add('studio')`).

---

## 1. Tokens

Os tokens vivem no bloco `body.kova.editorial.studio { ... }` no início de `studio.css` e são a única fonte de verdade para novos componentes. Não usar valores mágicos quando existir token equivalente.

### Cor

| Token | Valor | Uso |
|---|---|---|
| `--st-bg` | `#090a0e` | Fundo base da página |
| `--st-bg-2` | `#0d0f15` | Fundo secundário |
| `--st-surface` | `#11131a` | Cartões, painéis, modais |
| `--st-surface-2` | `#161922` | Superfícies elevadas / células |
| `--st-surface-3` | `#1c202b` | Hover / estado ativo |
| `--st-line` | `rgba(244,238,226,.09)` | Separadores e contornos discretos |
| `--st-line-strong` | `rgba(244,238,226,.18)` | Contornos de campos e cartões em hover |
| `--st-text` | `#f4f0e8` | Texto principal |
| `--st-muted` | `#b9b4ac` | Texto secundário (contraste ~8:1) |
| `--st-dim` | `#928e88` | Metainformação (contraste ~5.4:1) |
| `--st-gold` | `#d9b674` | Acento, kickers, ícones ativos |
| `--st-gold-2` | `#f0ddb7` | Acento em destaque |
| `--st-gold-soft` | `rgba(217,182,116,.13)` | Fundo de chips/estados ativos |
| `--st-gold-line` | `rgba(217,182,116,.36)` | Contorno de destaque |
| `--st-ok` | `#8adbb2` | Sucesso / online |
| `--st-danger` | `#f2a393` | Erro / perigo |
| `--st-danger-soft` | `rgba(242,163,147,.12)` | Fundo de erro |
| `--st-focus` | `#f3ddb0` | Contorno de foco visível |

> Os tokens semânticos antigos (`--nv-*`, `--k-*`, `--aj-*`) são mapeados para os tokens Studio no mesmo bloco para manter compatibilidade com CSS legado.

### Tipografia

| Token | Valor | Uso |
|---|---|---|
| `--st-display` | Instrument Serif | Títulos, nomes, números editoriais |
| `--st-body` | Manrope / Inter Tight | Corpo, botões, labels |
| `--st-mono` | JetBrains Mono | Kickers, metadados, contadores |
| `--st-text-2xs` | 12px | **Mínimo absoluto** para texto de interface |
| `--st-text-xs` | 13px | Texto auxiliar |
| `--st-text-sm` | 14px | Inputs e corpo pequeno |
| `--st-text-md` | 15px | Corpo base |
| `--st-text-lg` | 18px | Subtítulos |

Regras:
- Títulos usam `var(--st-display)` com `font-weight: 400`, `letter-spacing: -0.02em`.
- Kickers/metadados usam `var(--st-mono)`, maiúsculas, `letter-spacing: .08em–.14em`.
- No Studio não existe texto de interface abaixo de 12px; a camada de auditoria em `studio.css` força o piso para classes legadas (`text-[8px]`…`text-[11px]`).

### Espaçamento, raio, sombra e movimento

| Token | Valor |
|---|---|
| `--st-space-1` … `--st-space-7` | 4, 8, 12, 16, 20, 28, 40 px |
| `--st-radius-sm` / `--st-radius` / `--st-radius-lg` | 12 / 20 / 24 px |
| `--st-radius-pill` | 999px |
| `--st-shadow-sm` / `--st-shadow` / `--st-shadow-lg` | elevação crescente |
| `--st-focus-ring` | `0 0 0 3px rgba(243,221,176,.28)` |
| `--st-ease` | `180ms ease` |

**Movimento:** o Studio não usa animações contínuas nem bibliotecas de animação. São permitidas apenas microtransições de cor/borda/opacidade até ~200ms em hover/focus. `prefers-reduced-motion` desliga tudo.

---

## 2. Componentes

### 2.1 Botões

- **Primário:** `.ui-btn.ui-btn-primary` — gradiente champanhe, texto escuro, altura mínima 44px.
- **Secundário:** `.ui-btn.ui-btn-ghost` — contorno subtil, texto claro.
- **Pequeno:** `.ui-btn.ui-btn-sm` — altura mínima 40px.
- **Ícone:** `.ui-btn.ui-btn-icon` — quadrado, alvo 44px.
- **Estados:** `disabled`, `aria-disabled="true"`, `aria-pressed` para filtros.

```jsx
<button type="button" className="ui-btn ui-btn-primary">Guardar</button>
<button type="button" className="ui-btn ui-btn-ghost">Cancelar</button>
```

### 2.2 Superfícies e cartões

- `.glass` / `.ui-card` / `.st-card` → superfície `--st-surface`, raio 20–22px, contorno `--st-line`, sombra `--st-shadow`.
- `.st-empty` → estado vazio centrado com título, explicação e ação.
- Chips: `.pf-album-chip`, `.cartas-filtro`, `.page-badge`.

### 2.3 Formulários

Usar sempre `Field` / `CheckboxField` (`components/ui/Field.jsx`) para garantir:
1. `<label>` visível ligada ao controlo (`htmlFor`/`id`);
2. ajuda contextual (`help`) ligada por `aria-describedby`;
3. erro **junto ao campo** (`error`) com `role="alert"`, `aria-invalid` e `aria-describedby`;
4. obrigatoriedade indicada visualmente (`*`) e semanticamente (`aria-required`).

```jsx
import { Field } from './ui/Field'

<Field
  id="perfil-dpi"
  label="DPI"
  optional
  help="Sensibilidade do rato, entre 100 e 50000."
  error={erroDpi}
>
  <input type="number" min="100" max="50000" />
</Field>
```

Classes base: `.st-field`, `.st-label`, `.st-req`, `.st-opcional`, `.st-help`, `.st-error`, `.st-check`, `.st-check-field`, `.st-password-wrap`, `.st-password-toggle`, `.st-input--error`.

Campos com ícone/ações (ex.: pesquisa) usam `.st-field` + um wrapper relativo; o `input` mantém `id` e `aria-describedby` próprios.

### 2.4 Tabelas e classificações

Estrutura obrigatória:

```jsx
<div className="st-table-wrap">
  <table className="st-table">
    <thead>
      <tr>
        <th scope="col">Jogador</th>
        <th scope="col" className="num">Kills</th>
      </tr>
    </thead>
    <tbody>…</tbody>
  </table>
</div>
```

- Números: classe `.num` (alinhamento à direita + `tabular-nums` + `nowrap`).
- Centros: `.center`.
- Ordenação: botão `.st-sort` dentro do `<th>` com `aria-sort` no `<th>`.
- Alvos clicáveis em linhas (ex.: PcsPage): `tabIndex={0}`, `aria-expanded`, Enter/Espaço.
- Em mobile, o wrapper faz scroll horizontal com sombra/contorno limpos.

### 2.5 Modais

Usar `Modal` (`components/ui/Modal.jsx`):
- portal para `document.body`;
- `role="dialog"`, `aria-modal="true"`, `aria-labelledby` ou `aria-label`;
- fecha com Escape, botão de fecho e clique no fundo;
- foco inicial no fecho, `Tab`/`Shift+Tab` presos ao diálogo e foco devolvido ao elemento anterior;
- bloqueio de scroll do `body`.

```jsx
<Modal open={aberto} onClose={() => setAberto(false)} labelledBy="titulo-modal">
  <h2 id="titulo-modal">Título</h2>
  …
</Modal>
```

Base visual: `.st-modal`, `.st-modal-box`, `.st-modal-close`; para cartas: `.carta-modal-box`, `.carta-modal-conteudo`, `.carta-modal-info`, `.carta-modal-dados`, `.carta-modal-acoes`.

### 2.6 Catálogo e álbum de cartas

- **Página `/cartas` (`CartasPage`):** resumo (`.cartas-resumo`), ferramentas (`.cartas-ferramentas`, `.cartas-linha`, `.cartas-filtros`, `.cartas-filtro`, `.cartas-resultado`), grelha responsiva (`CartasGaleria` → `.cartas-grade--mobile` / `.cartas-grade--desktop`).
- **Cartão de catálogo:** `.carta-catalogo`, `.carta-catalogo-btn`, `.carta-catalogo-meta`, `.carta-catalogo-ident`, `.carta-catalogo-ver`.
- **Álbum no perfil (`AlbumCartas`):** `.pf-album-head`, `.pf-album-progresso`, `.pf-album-barra`, `.pf-album-resumo`, `.pf-album-grade`, `.pf-album-carta`, `.pf-album-slot`, `.pf-album-completo`.
- **Miniaturas:** usa-se escala fixa (`.pf-album-carta-escala` / `.carta-thumb-escala`) para manter o `ProfileCard` a 380px e evitar distorção.
- Nos cartões de catálogo/álbum, `ProfileCard` recebe `interativo={false}`: desliga botões internos de música e áudio em hover, evitando botões aninhados.
- Metadados de estilo vêm de `estiloCarta()` exportado por `ProfileCard.jsx`.

### 2.7 Navegação e estados

- `.ui-tabs` / `.ui-tab` (com `data-active="true"`), `.m-tabbar`, `.m-tab`, `.lv-bar`, `.mode-link`.
- Loaders: ícones estáticos (`Loader2` sem rotação) acompanhados de texto; proibidos `animate-spin/ping/pulse/bounce`.
- Badges de estado: dot estático + texto (`online`, `offline`, `ao vivo`).

---

## 3. Acessibilidade

Checklist aplicado no Studio:

- **Foco:** contorno `2px solid var(--st-focus)` com offset 2–3px em links, botões, inputs, selects, textareas, `summary` e elementos com `tabindex`. Nunca `outline: none` sem substituto visível.
- **Contraste:** texto normal ≥ 4.5:1; metadados usam `--st-muted`/`--st-dim` (não `#6b7280`). No modo `prefers-contrast: more` os tokens de texto e linha são reforçados.
- **Tamanhos:** inputs com 16px em mobile (evita zoom iOS); texto de interface ≥ 12px; botões e alvos de toque ≥ 40–44px.
- **Formulários:** todos os controlos têm label visível; erros junto ao campo; ajuda contextual; estados `aria-invalid`/`aria-describedby`/`role="alert"`.
- **Diálogos:** foco preso, Escape, foco devolvido, `aria-modal`, scroll bloqueado.
- **Tabelas:** `scope="col"`, cabeçalhos legíveis, ordenação por botão com `aria-sort`.
- **Imagens:** `alt` descritivo ou `alt=""` quando decorativas; `loading="lazy"` e `decoding="async"` fora do first paint.
- **Movimento:** zero animações contínuas; `prefers-reduced-motion` respeitado.
- **Idioma:** `<html lang="pt">`.

---

## 4. Desempenho

- **Imagens:** formatos WebP para fundos/cartões/badges; JPEGs grandes redimensionados para ≤1200px e recompressionados; PNGs de skins convertidos para WebP (≤900px).
- **Arranque:** sem ecrã de splash/sequência de letras; fonte essencial pré-ligada e tipografia decorativa carregada em diferido (`media="print"` + `onload`).
- **Terceiros:** `framer-motion` removido das dependências e substituído por `motion-lite` (elementos nativos, sem animações).
- **3D/modelos:** `Logo3D`, `GLBLogo` e `Panorama360` não fazem parte do first paint; não usar `useGLTF.preload()` nem WebGL em componentes acima da dobra.
- **Lazy loading:** imagens de cartas, banners, fundos, Skins e stickers usam `loading="lazy"`; áudio usa `preload="none"`; vídeos de banner usam `preload="metadata"`.

---

## 5. Boas práticas para novos componentes

1. Começar pelos tokens existentes; só criar token novo se representar uma decisão semântica reutilizável.
2. Não usar `!important` fora da camada de override do Studio; dentro dela é aceitável para vencer CSS legado.
3. Não criar animações contínuas; para transições usar `var(--st-ease)` em propriedades baratas (cor, borda, opacidade).
4. Formulário novo → `Field`/`CheckboxField`; nunca placeholder como substituto de label.
5. Tabela nova → `.st-table-wrap` + `.st-table` com `scope="col"` e `.num`.
6. Modal novo → `Modal`; confirmar Escape, foco inicial, foco devolvido e `aria-labelledby`.
7. Texto novo → ≥12px, contraste mínimo, `aria-live`/`role="status"` em resultados dinâmicos.
