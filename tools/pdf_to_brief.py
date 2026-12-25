"""One-off: turns the brief PDF into BRIEF.md (headings, bullets, tables, one recipe per line)."""
import sys, re, pdfplumber
pdf = pdfplumber.open(sys.argv[1]); out = []
def clean(s): return s.replace('\u200b','').replace('\n',' ').strip()
def para(l): out.append(l)
last_table = None
for page in pdf.pages:
    tables = page.find_tables()
    items = [('t', t.bbox[1], t) for t in tables]
    rest = page
    for t in tables: rest = rest.outside_bbox(t.bbox) if False else rest.filter(lambda o, b=t.bbox: not (o['object_type']=='char' and b[1]<= (o['top']+o['bottom'])/2 <=b[3]))
    for ln in rest.extract_text_lines(return_chars=True):
        ch=[c for c in ln['chars'] if c['text'].strip() and c['text']!='\u200b' and c['text']!='●']
        if not ch: continue
        items.append(('l', ln['top'], (ln, max(c['size'] for c in ch), all('Bold' in c['fontname'] for c in ch))))
    for kind,_,o in sorted(items, key=lambda i:i[1]):
        if kind=='t':
            rows=[[clean(c or '') for c in r] for r in o.extract()]
            out.append(('table', rows)); continue
        ln,size,bold=o; txt=clean(ln['text'])
        out.append(('line', txt, round(size,1), bold))
md=[]; mode=None
start=re.compile(r'^[^|]+ \| ')
sec=''
i=0
buf=None
def flush():
    global buf
    if buf is not None: md.append(buf); buf=None
for e in out:
    if e[0]=='table':
        flush(); rows=e[1]
        cont = md and md[-1].startswith('| ')
        if not cont:
            md.append(''); md.append('| '+' | '.join(rows[0])+' |'); md.append('|'+'---|'*len(rows[0])); rows=rows[1:]
        for r in rows:
            if r[0]=='' and md[-1].startswith('| '):   # row split across two pages
                a=[c.strip() for c in md[-1].strip('|').split('|')]
                md[-1]='| '+' | '.join((x+' '+y).strip() for x,y in zip(a,r))+' |'
            else: md.append('| '+' | '.join(r)+' |')
        continue
    _,t,size,bold=e
    if size>=13.5:
        flush(); lvl = 1 if size>=24 else 2 if size>=18 else 3
        if md and md[-1]!='': md.append('')
        md.append('#'*lvl+' '+t); md.append(''); sec=t if lvl<3 else sec; continue
    if md and md[-1].startswith('| ') and buf is None: md.append('')
    m=re.match(r'^(●|\d+\.)\s*(.*)$',t)
    recsec = sec.startswith('16.') or sec.startswith('17.')
    new = bool(m)
    if recsec and not m:
        if sec.startswith('16.'): new = bool(re.match(r'^[^|]+ \| [\d.]+s \| ',t)) or t.startswith(('There are 276','Recipe name'))
        else: new = bool(re.match(r'^[^|]+ \| \d',t)) and not (buf or '').startswith('Four newer') or t.startswith(('Belts cost','Four newer'))
        # "Smokeless..| 5 x" lines always begin a new entry; anything else continues the previous line
    elif not m and buf is None: new=True
    elif not m and buf is not None and re.match(r'^(Starting recipe where|These are made only|Seeing the items move|Nuclear waste for)',t): new=True
    if new:
        flush()
        buf = ('- '+m.group(2) if m.group(1)=='●' else m.group(1)+' '+m.group(2)) if m else t
        if not m and not recsec and md and md[-1].startswith(('- ','1','2','3','4','5','6','7','8','9')): md.append('')
    else: buf = (buf or '')+(' ' if not (buf or '').endswith('-') or True else '')+t
flush()
text=re.sub(r'\n{3,}','\n\n','\n'.join(md)).strip()+'\n'
# keep each recipe / cost on its own rendered line
open(sys.argv[2],'w').write(text)
