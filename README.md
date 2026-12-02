# PartyBox Forge

**Editor estático de infoboxes de partidos políticos**, com a aparência das caixas clássicas de uma enciclopédia colaborativa. Inspirado pelo [PartyBox](https://theameliamay.github.io/PartyBox/), mas construído do zero para personalização extensiva, funcionamento local e exportação sem serviços de terceiros.

> **Projeto independente:** não é afiliado, licenciado ou endossado pela Wikipédia ou pela Wikimedia Foundation. O projeto não utiliza logotipos, marcas ou código desses serviços. Os exemplos pré-instalados são **fictícios**.

## Inicialização em 10 segundos

1. Baixe este repositório como ZIP ou clone com `git clone`.
2. Extraia os arquivos, se necessário.
3. Abra **`index.html`** no navegador (Chrome, Edge ou Firefox moderno). **Não é necessário instalar nada.**
4. Edite os campos à esquerda e observe a infobox à direita.
5. Clique em **Exportar PNG (3×)** para obter um arquivo PNG de alta resolução.

> A interface, os dados, os presets, a exportação e a importação não exigem conexão. Apenas imagens fornecidas por URL externa exigem rede. Logotipos enviados como arquivos locais são incorporados como Data URLs e também funcionam offline.

## Publicar gratuitamente via GitHub Pages

1. No [GitHub](https://github.com), crie um repositório, por exemplo `partybox-forge`.
2. Faça upload do conteúdo desta pasta diretamente **na raiz do repositório**: `index.html`, `style.css`, `script.js` e `README.md`.
3. Abra **Settings → Pages**.
4. Em **Build and deployment**, escolha **Deploy from a branch**.
5. Selecione a branch `main` e a pasta `/ (root)`, depois **Save**.
6. Acesse `https://SEU_USUARIO.github.io/partybox-forge/` quando a publicação terminar.

Não são necessários Actions personalizados, Node.js, API, banco de dados, dependências npm ou servidor próprio.

## Funcionalidades

- **Live preview:** a infobox é redesenhada instantaneamente ao editar qualquer campo.
- **Layout responsivo:** formulário e pré-visualização em duas colunas no desktop, uma coluna no celular.
- **Estilo enciclopédico:** bordas `#a2a9b1`, fundo `#ffffff` e `#f8f9fa`, cabeçalho da cor principal, rótulos em negrito, tabelas compactas e tipografia sans-serif.
- **Identidade:** nome, nome nativo, sigla, país, slogan, datas de fundação/dissolução, logotipo por arquivo/URL, tamanho e largura total.
- **Cores:** cores oficiais e de facto ilimitadas, seletor de cor, nome e hexadecimal. O primeiro tom oficial colore automaticamente o cabeçalho; uma cor manual pode substituí-lo. O texto do cabeçalho adapta seu contraste.
- **Pessoas e trajetória:** cargos e líderes dinâmicos; antecessores, sucessores, fusões e cisões.
- **Ideologia:** lista editável, posição textual, espectro simples opcional e campos social/fiscal.
- **Estrutura:** filiações, alas, sede, jornal, think tank, membros/ano, religião e site.
- **Legislativo:** quantas câmaras forem necessárias, mostrando fração, percentual e barra proporcional de assentos.
- **Dados livres:** campos extras com rótulos personalizados e tabela de resultados eleitorais.
- **Organização:** grupos reordenáveis pelas setas e ocultáveis individualmente; cabeçalhos de grupos opcionais; campos vazios ocultos/exibidos.
- **Presets:** Partido da Aurora, União Federal, Aliança Verde, em branco (todos exemplos fictícios).
- **Histórico:** desfazer, refazer e limpar.
- **Exportação:** PNG **3×**, HTML com estilos embutidos, JSON e URL compactada/compartilhável.
- **Autosave local:** estado salvo automaticamente no `localStorage` quando disponível.
- **Segurança básica:** textos escapados antes da inserção no HTML, links restritos a HTTP/HTTPS e sem envio de dados a servidores do projeto.

## PNG: como funciona

A exportação faz um clone da infobox **já renderizada**, copia os estilos computados e serializa o resultado em um SVG com `foreignObject`. Esse SVG é convertido por um Canvas local em **PNG 3×**, com fundo branco e sem bordas extras. Quando o navegador bloqueia a exportação de um SVG `foreignObject`, o sistema ativa automaticamente um **renderizador Canvas alternativo**, que utiliza as dimensões e os estilos reais dos elementos na tela. Não há dependência de `html2canvas`, CDN ou chamadas a serviço externo.

**Compatibilidade:** teste preferencialmente em versões atuais de Chrome ou Edge. Outros navegadores podem apresentar pequenas diferenças de rasterização, especialmente na implementação de SVG `foreignObject` ou na tipografia. A aparência foi feita para se aproximar visualmente das infoboxes clássicas, não para representar uma captura oficial do site Wikipedia.

**Logotipos e CORS:** URLs de imagens em domínios que não permitem leitura por CORS podem aparecer no preview, porém o navegador bloqueia a incorporação no PNG por segurança. A solução recomendada é fazer download da imagem e usar **Selecionar arquivo**, dentro do editor. A imagem passa a funcionar offline e no PNG. O aplicativo explica a situação se ocorrer bloqueio.

**Links compartilháveis:** os dados são compactados no fragmento `#p=...` da URL, sem servidor. Imagens locais grandes são omitidas do link para evitar URLs excessivas; o **JSON** preserva o projeto completo, inclusive imagens embutidas. Em ambiente local (`file://`), use exportação JSON para portar projetos entre computadores.

## Estrutura do repositório

```text
partybox-forge/
├── index.html      # Layout e acessibilidade
├── style.css       # Interface + estilos clássicos da infobox
├── script.js       # Estado, preview, editor e exportações
├── README.md       # Manual de uso e publicação
└── LICENSE         # Licença MIT
```

## Uso prático

**Adicionar um líder:** abra *Liderança*, clique em `+ Adicionar linha` e preencha cargo e nome. **Criar uma nova câmara:** abra *Representação*, clique em `+ Adicionar câmara` e informe nome, assentos e total. **Mudar a ordem:** abra *Exibição e organização* e use as setas para alterar a sequência dos grupos.

**Exportar HTML:** copie o trecho com os estilos computados e cole-o em um editor compatível com HTML. **Importar JSON:** abra um projeto exportado anteriormente. **Desfazer/refazer:** use os botões na barra superior; atalhos Ctrl+Z / Ctrl+Y estão disponíveis fora de campos de texto (dentro deles o navegador mantém a edição nativa).

## Limitações conhecidas

- A imagem PNG é uma rasterização local da infobox. Não inclui a página ou a marca da Wikipédia. A captura Canvas de reserva pode apresentar diferenças sutis de rasterização ou antialiasing.
- O mecanismo de SVG `foreignObject` depende de suporte do navegador; imagens externas sem CORS precisam de upload local.
- O histórico existe durante a sessão; o estado final salvo no navegador pode ser restaurado depois.
- O botão de link não transforma uma imagem de vários megabytes em uma URL prática. Para arquivamento completo use JSON.
- Os dados exibidos são inseridos pelo usuário. Os presets são ilustrativos e não representam partidos reais.

## Créditos

- Inspiração funcional: [PartyBox, de theameliamay](https://theameliamay.github.io/PartyBox/).
- Referência visual: padrão clássico de infoboxes enciclopédicas, sem uso de marcas de terceiros.
- Implementação original: **Patheon Team**.

## Licença

[MIT](LICENSE) — livre para usar, modificar e distribuir, respeitados os termos da licença e créditos aplicáveis.

---

**Powered by Patheon Team**
