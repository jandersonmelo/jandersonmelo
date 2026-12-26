# Rebuild static city listings and sitemap from the article folders.
$ErrorActionPreference = 'Stop'
$utf8 = [Text.UTF8Encoding]::new($false, $true)
$base = 'https://www.jandersonmelo.com.br/blog/'
function Encode-Text($value) { [Net.WebUtility]::HtmlEncode($value) }
function Set-Block($source, $name, $body) {
    $start = "<!-- INICIO $name -->"
    $end = "<!-- FIM $name -->"
    $pos = $source.IndexOf($start)
    if ($pos -lt 0 -or $source.IndexOf($end) -lt $pos) { throw "Bloco ausente: $name" }
    $source.Substring(0,$pos+$start.Length) + [Environment]::NewLine + $body + [Environment]::NewLine + $source.Substring($source.IndexOf($end))
}
$posts = @(foreach ($folder in Get-ChildItem -LiteralPath $PSScriptRoot -Directory) {
    $file = Join-Path $folder.FullName 'index.html'
    if (!(Test-Path -LiteralPath $file)) { continue }
    $html = [IO.File]::ReadAllText($file, $utf8)
    $schema = [regex]::Match($html,'(?s)<script type="application/ld\+json">(.+?)</script>').Groups[1].Value | ConvertFrom-Json
    $post = $schema.'@graph' | Where-Object { $_.'@type' -eq 'BlogPosting' }
    if (!$post) { $post = $schema }
    $city = $post.contentLocation.name -replace ',.*$',''
    $id = ($folder.Name -split '-em-')[-1]
    if ($id -notmatch '^[a-z0-9-]+-pa$') { $id = 'outros' }
    if (!$city) { $city = 'Outros guias' }
    if (!$id) { $id = 'outros' }
    $slug = $folder.Name + '/'
    if (!$post.headline -or $post.url -ne ($base + $slug)) { throw "Confira o titulo e a URL de $slug" }
    $title = [regex]::Match($html,'<title>([^<]+)</title>').Groups[1].Value
    $description = [regex]::Match($html,'<meta name="description" content="([^"]+)"').Groups[1].Value
    if (!$title -or !$description -or [regex]::Matches($html,'<h1(?:>|\s)').Count -ne 1) { throw "Confira title, description e h1 de $slug" }
    if (!$html.Contains('rel="canonical" href="' + $post.url + '"') -or !$html.Contains('property="og:url" content="' + $post.url + '"')) { throw "URL divergente em $slug" }
    if ([Net.WebUtility]::HtmlDecode($description) -ne $post.description) { throw "Descricao divergente no JSON-LD de $slug" }
    if (!$post.image.StartsWith($base) -or !(Test-Path -LiteralPath (Join-Path $PSScriptRoot $post.image.Substring($base.Length)))) { throw "Capa ausente: $slug" }
    $thumb = $post.image.Substring($base.Length) -replace 'capa.webp$','thumb.webp'
    if (!(Test-Path -LiteralPath (Join-Path $PSScriptRoot $thumb))) { throw "Miniatura ausente: $thumb" }
    if ($html -match '<a\b[^>]*\bhref\s*=\s*["'']\s*(?!https://wa\.me/5591984938236(?:\?text=[^"''\s]+)?["''])(?:[a-z]+:|//)') { throw "Use apenas links internos ou o WhatsApp de Janderson em $slug" }
    $subtitle = [regex]::Match($html,'<p class="summary" data-resumo="([^"]+)"').Groups[1].Value
    if (!$subtitle) { $subtitle = [regex]::Match($html,'<p class="summary">([^<]+)</p>').Groups[1].Value }
    if (!$subtitle) { $subtitle = Encode-Text $post.description }
    [pscustomobject]@{City=$city; Id=$id; Title=$post.headline; Slug=$slug; Tag=$post.articleSection; Thumb=$thumb; Text=$subtitle; Date=$post.dateModified; SeoTitle=$title; Description=$description}
})
if (!$posts.Count) { throw 'Nenhum artigo encontrado' }
foreach ($field in 'SeoTitle','Description') {
    $duplicate = $posts | Group-Object $field | Where-Object Count -gt 1
    if ($duplicate) { throw "SEO duplicado em $field - $($duplicate.Name)" }
}
$groups = $posts | Where-Object Tag -ne 'MEI por atividade' | Group-Object Id | Sort-Object Name
$directories = @{}
$template = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'atividades.modelo'),$utf8)
foreach ($g in ($posts | Where-Object Tag -eq 'MEI por atividade' | Group-Object Id)) {
    $fileName = 'atividades-mei-' + $g.Name + '.html'
    $cityName = Encode-Text $g.Group[0].City
    $links = foreach ($entry in ($g.Group | Sort-Object Text)) {
        $parts = $entry.Text -split ' \u00b7 CNAE '
        if ($parts.Count -ne 2) { throw $entry.Slug }
        '<a href="' + $entry.Slug + '"><h3>' + $parts[0] + '</h3><p>CNAE ' + $parts[1] + '</p></a>'
    }
    $hub = $template.Replace('{{city}}',$cityName).Replace('{{id}}',$g.Name).Replace('{{count}}',[string]$g.Count).Replace('{{links}}',($links -join [Environment]::NewLine))
    [IO.File]::WriteAllText((Join-Path $PSScriptRoot $fileName),$hub,$utf8)
    $directories[$g.Name] = $fileName
}
$menu = foreach ($group in $groups) {
    '<a href="#' + $group.Name + '">' + (Encode-Text $group.Group[0].City) + '</a>'
}
$blocks = foreach ($group in $groups) {
    $first = $group.Group[0]
    $name = Encode-Text $first.City
    $id = $group.Name
    '<section class="city" id="' + $id + '" aria-labelledby="name-' + $id + '">'
    '  <div class="city-header"><img src="' + $first.Thumb + '" width="640" height="400" alt=""><div><span>Par&aacute; &middot; ' + $group.Count + ' guias</span><h2 id="name-' + $id + '">' + $name + '</h2></div></div>'
    if ($directories[$id]) {
        $jobs = $posts | Where-Object { $_.Id -eq $id -and $_.Tag -eq 'MEI por atividade' } | Sort-Object @{Expression={if ($_.Slug -match '^mei-(viveirista|cabeleireiro|pedreiro)-') {0} else {1}}},Text
        '  <div class="mei-section"><div class="guide-list">'
        foreach ($job in $jobs) {
            $parts = $job.Text -split ' \u00b7 CNAE '
            '<a data-guia data-topic="MEI por atividade" href="' + $job.Slug + '"><h3>Como abrir MEI para ' + $parts[0] + '</h3><p>CNAE ' + $parts[1] + ' &middot; ' + $name + '</p></a>'
        }
        '  </div><div class="cities"><button type="button" hidden>Mostrar mais atividades</button><a href="' + $directories[$id] + '">Ver todas as atividades em ' + $name + ' &rarr;</a></div></div>'
    }
    '  <div class="guide-list">'
    foreach ($item in $group.Group | Sort-Object @{Expression='Date';Descending=$true},Tag) {
        $label = $item.Title.Replace((' em ' + $item.City + ' (PA)'), '')
        '    <a data-guia href="' + $item.Slug + '" aria-label="' + (Encode-Text $item.Title) + '" data-topic="' + (Encode-Text $item.Tag) + '"><h3>' + (Encode-Text $label) + '</h3><p>' + $item.Text + '</p></a>'
    }
    '  </div><a class="back" href="#guias">Escolher outra cidade &uarr;</a>'
    '</section>'
}
$indexPath = Join-Path $PSScriptRoot 'index.html'
$page = [IO.File]::ReadAllText($indexPath, $utf8)
$page = Set-Block $page 'CIDADES' ($menu -join [Environment]::NewLine)
$page = Set-Block $page 'LISTA' ($blocks -join [Environment]::NewLine)
$entries = foreach ($item in $posts | Sort-Object Slug) {
    $modified = if ($item.Date) { '<lastmod>' + ([datetime]$item.Date).ToString('yyyy-MM-dd') + '</lastmod>' } else { '' }
    '  <url><loc>' + $base + $item.Slug + '</loc>' + $modified + '</url>'
}
$extra = foreach ($dir in ($directories.Values | Sort-Object)) { '  <url><loc>' + $base + $dir + '</loc></url>' }
$xml = @('<?xml version="1.0" encoding="UTF-8"?>','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',('  <url><loc>' + $base + '</loc></url>')) + $extra + $entries + @('</urlset>')
[IO.File]::WriteAllText($indexPath, $page, $utf8)
[IO.File]::WriteAllLines((Join-Path $PSScriptRoot 'sitemap.xml'), [string[]]$xml, $utf8)
Write-Output "$($posts.Count) artigos no indice local."
