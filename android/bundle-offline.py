"""Inline CSS, fonts and the JS bundle into one HTML file for the APK's offline fallback."""
import re, sys, base64
root, bundle, out = sys.argv[1:4]
h = open(f'{root}/index.html').read()
css = ''
for f in re.findall(r'<link rel="stylesheet" href="(css/[^"]+)">', h):
    c = open(f'{root}/{f}').read()
    c = re.sub(r"url\('\.\./assets/fonts/([^']+)'\)", lambda m: "url(data:font/woff2;base64,%s)" % base64.b64encode(open(f'{root}/assets/fonts/{m.group(1)}', 'rb').read()).decode(), c)
    css += c + '\n'
h = re.sub(r'<link rel="stylesheet" href="css/[^"]+">\n', '', h)
h = re.sub(r'<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n', '', h)
h = h.replace('<script src="js/boot.js"></script>', '<style>\n' + css + '</style>\n<script>' + open(f'{root}/js/boot.js').read() + '</script>')
h = re.sub(r'<script type="importmap">.*?</script>\n', '', h, flags=re.S)
b = open(bundle).read().replace('</script', '<\\/script')
h = h.replace('<script type="module" src="js/app.js"></script>', '<script>\n' + b + '\n</script>')
open(out, 'w').write(h)
