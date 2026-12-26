# Como publicar um artigo

Para os guias por ocupação, mantenha `MEI por atividade` em `articleSection` e o formato `Cabeleireiro · CNAE 9602-5/01` em `data-resumo`. Inclua a ocupação nas cinco cidades. O script usa `atividades.modelo` para recriar as páginas de consulta por cidade e inserir os artigos diretamente na capa. Publique essas páginas e o índice junto com os artigos e o sitemap.

1. Dentro de blog, copie o index.html de um artigo da mesma cidade para uma pasta nova. Use letras minúsculas, sem acentos e com hífens. Termine o nome com o município, como em `assessoria-contabil-em-castanhal-pa`.
2. A capa e a miniatura de cada cidade ficam na pasta do guia de abertura de CNPJ. Os demais artigos usam esses mesmos arquivos. Preserve as referências e os créditos ou substitua por imagens próprias ou com permissão de uso. Os nomes das imagens são capa.webp (1200 × 750) e thumb.webp (640 × 400).
3. Atualize título, descrição, texto, resumo, data, links, contato e dados de compartilhamento. No JSON-LD, confira também headline, articleSection, contentLocation, image, datePublished, dateModified e BreadcrumbList. O índice usa o assunto de articleSection e o texto de p.summary. A URL da pasta deve terminar em barra e ser a mesma na página, no link canônico e nos metadados.
   Inicie o texto com uma apresentação de Janderson Melo, contador, e explique como ele ajuda naquele serviço. Use o atributo `data-resumo` do parágrafo de abertura para o texto do cartão no índice. O único link externo permitido é o WhatsApp de Janderson (`https://wa.me/5591984938236`). Personalize a mensagem do botão com o serviço e a cidade do artigo. Os créditos das fotos estão em `creditos.html`.
4. Na raiz do projeto, execute no PowerShell:

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\blog\atualizar.ps1
```

5. O programa verifica títulos e descrições duplicados, H1, URLs, imagens e dados estruturados antes de gerar o índice por município e o sitemap. Corrija eventuais avisos e confira o resultado. Publique a nova pasta, o índice e o sitemap juntos. Não edite os blocos gerados entre os comentários INICIO e FIM.

## Fotos dos artigos iniciais

As capas e miniaturas são recortes WebP locais. Cada artigo identifica o fotógrafo e a fonte na legenda. As licenças indicadas se aplicam também às miniaturas.

- Capanema — Memorial Frei Hermes, Guilherme J. Corrêa, CC BY-SA 3.0.
- Castanhal — Portal de entrada, Jcornelius, CC BY-SA 4.0.
- Salinópolis — Praia do Atalaia, Luiz Pantoja, CC BY 2.0.
- Santarém Novo — Letreiro da cidade, Rodrigo Pinheiro / Agência Pará.
- São João de Pirabas — Orla, Guilherme J. Corrêa, CC BY-SA 3.0.
