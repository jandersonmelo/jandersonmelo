(() => {
  const by = document.querySelector('article .by');
  const url = document.querySelector('link[rel="canonical"]')?.href;
  if (!by || !url || document.querySelector('.share-bar')) return;
  const title = document.querySelector('article h1').textContent.trim();
  const link = encodeURIComponent(url);
  const text = encodeURIComponent(title);
  const bar = document.createElement('div');
  bar.className = 'share-bar';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Compartilhar artigo');
  bar.innerHTML = '<span>Compartilhar</span>';
  function action(label, path, href) {
    const el = document.createElement(href ? 'a' : 'button');
    if (href) {
      el.href = href;
      el.target = '_blank';
      el.rel = 'noopener noreferrer';
    } else el.type = 'button';
    el.title = label;
    el.setAttribute('aria-label', label);
    el.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path fill-rule="evenodd" d="' + path + '"/></svg>';
    bar.append(el);
    return el;
  }
  action('Compartilhar no WhatsApp', 'M12 1a11 11 0 0 0-9.6 16.4L1 23l5.8-1.5A11 11 0 1 0 12 1Zm0 2a9 9 0 1 1-4.8 16.6l-3.4.9.8-3.4A9 9 0 0 1 12 3ZM8 7c-.5 0-1.6 1-1.6 2.6 0 2 3.1 6.5 7.5 7.6 1.8.5 3.7-.6 3.7-2.4 0-.4-2.6-1.6-2.9-1.6-.4 0-1.1 1.5-1.5 1.4-1.2-.3-3.3-2.1-3.7-3.2-.1-.4 1.1-1.1 1-1.5L9.3 7Z', 'https://wa.me/?text=' + text + '%20' + link);
  action('Compartilhar no Facebook', 'M14 23V13h3.4l.6-4h-4V6.5C14 5.4 14.5 5 16 5h2V1.4C17 1 15.8 1 15 1c-3.4 0-5.5 2-5.5 5.5V9H6v4h3.5v10Z', 'https://www.facebook.com/sharer/sharer.php?u=' + link);
  action('Compartilhar no X', 'M2 2h6.5l5 6.7L19.3 2H22l-7.2 8.3L23 22h-6.6L11 14.5 4.4 22H1.7l8-9.2ZM5.6 4l11.8 16h2L7.5 4Z', 'https://twitter.com/intent/tweet?text=' + text + '&url=' + link);
  action('Compartilhar no LinkedIn', 'M2 8h4v14H2ZM4 1.5a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 1 0 0-4.6ZM9 8h4v2c1-1.6 2.4-2.3 4.3-2.3 3.4 0 4.7 2 4.7 6V22h-4v-7.6c0-2-.5-3-2.3-3S13 12.6 13 15v7H9Z', 'https://www.linkedin.com/sharing/share-offsite/?url=' + link);
  action('Compartilhar no Telegram', 'M2 11 21 3c1-.4 1.8.1 1.5 1.6l-3.2 15c-.2 1-.9 1.4-1.9.7L12 16.2 9.2 19c-.4.3-.7.4-.7-.2l.5-5 9.6-8c.5-.4.1-.6-.4-.3L6.6 12.9 2 11.8c-.6-.2-.6-.6 0-.8Z', 'https://t.me/share/url?url=' + link + '&text=' + text);
  const copy = action('Copiar link', 'M9 2h11a2 2 0 0 1 2 2v12h-2V4H9ZM4 6h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Zm0 2v12h11V8Z');
  const status = document.createElement('small');
  status.setAttribute('role','status');
  let timer;
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = 'Link copiado!';
      clearTimeout(timer);
      timer = setTimeout(() => status.textContent = '', 2500);
    } catch {
      window.prompt('Copie o link do artigo', url);
    }
  };
  if (navigator.share) {
    action('Mais opções de compartilhamento', 'M6 10a3 3 0 1 0 0 4l9 5a3.5 3.5 0 1 0 1-2l-9-5 9-5a3.5 3.5 0 1 0-1-2Z').onclick = async () => {
      try { await navigator.share({title,url}); }
      catch (err) { if (err.name !== 'AbortError') copy.click(); }
    };
  }
  bar.append(status);
  by.after(bar);
})();
