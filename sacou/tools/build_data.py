#!/usr/bin/env python3
"""Gera web/data/deck.json a partir de:
- curated/*.tsv (gírias, expressões, idioms, phrasal verbs, abreviações) escritos à mão;
- @langle/en-pt (Wiktionary PT + traduções do Wiktionary EN, CC BY-SA 4.0);
- wordfreq (frequência de uso do inglês) para ordenar e definir níveis.
Uso: npm pack @langle/en-pt em tools/.cache e depois python3 build_data.py
"""
import json, re, os, glob
from wordfreq import zipf_frequency

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, '.cache', 'package')
OUT = os.path.join(HERE, '..', 'web', 'data', 'deck.json')

POS = {'noun':'subst.','verb':'verbo','adjective':'adj.','adverb':'adv.','phrase':'expr.','pronoun':'pron.',
       'preposition':'prep.','conjunction':'conj.','interjection':'interj.','determiner':'det.','article':'art.',
       'numeral':'num.','number':'num.','particle':'part.','abbreviation':'abrev.','contraction':'contr.',
       'idiom':'expr.','proverb':'provérbio','prepositional phrase':'expr.','suffix':'sufixo','prefix':'prefixo'}
PARTICLES = set('up down out off in on away back over around through along about into by after for with across apart ahead together forward behind upon onto'.split())
CAT_ORDER = ['expr','giria','colloc','phrasal','idiom','abrev']

def clean(s):
    s = re.sub(r'\s+', ' ', s or '').strip()
    s = re.sub(r'[:;,]\s*$', '', s).strip()
    return s

items, seen = [], set()
# 1) curadoria
for cat in CAT_ORDER:
    for i, line in enumerate(open(os.path.join(HERE, 'curated', cat + '.tsv'), encoding='utf8')):
        p = line.rstrip('\n').split('\t')
        if len(p) < 2 or not p[0].strip(): continue
        term = p[0].strip(); key = term.lower()
        if key in seen: continue
        seen.add(key)
        items.append({'t': term, 'c': cat, 'm': p[1].strip(), 'e': (p[2] if len(p) > 2 else '').strip(),
                      'x': (p[3] if len(p) > 3 else '').strip(), 'k': 1, 'o': i})

# 2) dicionário
d = {}
for f in ('dict-1.json', 'dict-2.json'):
    d.update(json.load(open(os.path.join(CACHE, f), encoding='utf8')))
dict_items = []
for term, val in d.items():
    if term.lower() in seen: continue
    if not re.fullmatch(r"[a-z][a-z' .-]*[a-z.]", term) or term.startswith('-') or term.endswith('-'): continue
    senses, outs = val[0], []
    for s in senses:
        pos, pt = s[0], clean(s[1] if len(s) > 1 else '')
        if not pt or len(pt) > 160: continue
        en = clean(s[2]) if len(s) > 2 and isinstance(s[2], str) else ''
        if any(o[1] == pt for o in outs): continue
        outs.append([POS.get(pos, pos[:6]), pt, en[:120]])
        if len(outs) >= 4: break
    if not outs: continue
    toks = term.split()
    if len(toks) == 1: cat = 'word'
    elif 2 <= len(toks) <= 3 and toks[-1] in PARTICLES and any(x[0] == 'verb' for x in d.get(toks[0], [[]])[0]): cat = 'phrasal'
    else: cat = 'idiom'
    z = zipf_frequency(term, 'en')
    if cat != 'word' and z < 1.5 and len(toks) > 4: continue
    dict_items.append({'t': term, 'c': cat, 's': outs, 'z': round(z, 2)})

ov = {}
for line in open(os.path.join(HERE, 'curated', 'override.tsv'), encoding='utf8'):
    a = line.rstrip('\n').split('\t')
    if len(a) == 2: ov[a[0]] = a[1]
for it in dict_items:
    if '-' in it['t'] or ("'" in it['t'] and it['c'] != 'word'): it['z'] = round(it['z'] - 2, 2)
    if it['t'] in ov:
        it['s'] = [['', ov[it['t']], '']] + [x for x in it['s'] if x[1] != ov[it['t']]][:2]
# 3) palavras extras do FreeDict eng-por (meses, países, nacionalidades, plurais, etc.)
tei = os.path.join(CACHE, '..', 'eng-por.tei')
if os.path.exists(tei):
    have = {it['t'].lower() for it in dict_items} | seen
    FPOS = {'n': 'subst.', 'v': 'verbo', 'vt': 'verbo', 'vi': 'verbo', 'adj': 'adj.', 'adv': 'adv.', 'prep': 'prep.', 'pron': 'pron.', 'conj': 'conj.', 'interj': 'interj.', 'num': 'num.'}
    for e in re.findall(r'<entry.*?</entry>', open(tei, encoding='utf8').read(), re.S):
        o = re.search(r'<orth>(.*?)</orth>', e)
        if not o: continue
        w = o.group(1).strip(); k = w.lower()
        if k in have or not re.fullmatch(r'[a-z]{2,}', k): continue
        z = zipf_frequency(k, 'en')
        if z < 2.5: continue
        pos = re.search(r'<pos>(.*?)</pos>', e)
        tr = []
        for q in re.findall(r'<quote>(.*?)</quote>', e):
            q = clean(q)
            if q and q not in tr and len(q) < 80: tr.append(q)
        if not tr or all(t.lower() == k for t in tr): continue
        if all(t[:1].isupper() for t in tr): w = k.capitalize()  # nomes próprios: English, June, Brazil
        else: w = k
        have.add(k)
        dict_items.append({'t': w, 'c': 'word', 's': [[FPOS.get(pos.group(1) if pos else '', ''), ', '.join(tr[:3]), '']], 'z': round(z, 2)})
# 4) formas irregulares e especiais escritas à mão (curated/irregular.tsv)
byterm = {it['t'].lower(): it for it in dict_items}
for line in open(os.path.join(HERE, 'curated', 'irregular.tsv'), encoding='utf8'):
    a = line.rstrip('\n').split('\t')
    if len(a) != 2: continue
    k = a[0].lower()
    if k in seen: continue
    if k in byterm:
        it = byterm[k]; it['s'] = [['', a[1], '']] + [x for x in it['s'] if x[1] != a[1]][:2]
    else:
        it = {'t': a[0], 'c': 'word', 's': [['', a[1], '']], 'z': round(zipf_frequency(k, 'en'), 2)}
        dict_items.append(it); byterm[k] = it

# 5) flexões regulares frequentes (plural, -ing, -ed, 3ª pessoa) ligadas à palavra base
from wordfreq import top_n_list
def base_of(w):
    c = []
    if w.endswith('ies') and len(w) > 4: c.append((w[:-3] + 'y', 's'))
    if w.endswith('es') and len(w) > 3: c.append((w[:-2], 's'))
    if w.endswith('s') and not w.endswith('ss') and len(w) > 3: c.append((w[:-1], 's'))
    if w.endswith('ied') and len(w) > 4: c.append((w[:-3] + 'y', 'ed'))
    if w.endswith('ed') and len(w) > 4:
        c += [(w[:-2], 'ed'), (w[:-1], 'ed')]
        if len(w) > 5 and w[-3] == w[-4]: c.append((w[:-3], 'ed'))
    if w.endswith('ing') and len(w) > 4:
        c += [(w[:-3], 'ing'), (w[:-3] + 'e', 'ing')]
        if w[-4] == w[-5]: c.append((w[:-4], 'ing'))
    return c
def is_verb(it): return any(s[0] == 'verbo' for s in it['s'])
added = 0
for w in top_n_list('en', 40000):
    if not w.isalpha() or len(w) < 3 or w in byterm or w in seen: continue
    for b, kind in base_of(w):
        it = byterm.get(b)
        if not it or it['c'] != 'word' or b == w: continue
        def m(pos=None):
            for x in it['s']:
                if pos is None or x[0] == pos: return x[1].split(';')[0].split(',')[0].split('(')[0].strip()
            return None
        verb, noun, first = m('verbo'), m('subst.'), m()
        if kind == 's':
            if verb and noun: label = f'plural de “{b}” ({noun}) · ou: he/she {w} = ele/ela ({verb})'
            elif verb or (it['s'][0][0] == '' and not noun and is_verb(it)): label = f'he/she {w} = ele/ela… (3ª pessoa de “{b}”: {verb or first})'
            else: label = f'plural de “{b}” ({noun or first})'
        elif kind == 'ed': label = f'passado/particípio de “{b}” ({verb or first})'
        else: label = f'forma -ing de “{b}” ({verb or first}) · ex.: I\'m {w} = estou …ndo'
        z = zipf_frequency(w, 'en')
        if z < 2.8: break
        new = {'t': w, 'c': 'form', 's': [['', label, '']], 'z': round(z, 2)}
        dict_items.append(new); byterm[w] = new; added += 1
        break
print('flexões adicionadas:', added)
dict_items.sort(key=lambda x: -x['z'])
# curadoria: frequência para ordenar dentro da categoria
for it in items: it['z'] = round(zipf_frequency(it['t'], 'en'), 2)

# formato compacto: [termo, cat, z, significados, exemplo, tradução_exemplo]
cards = []
for it in items:
    cards.append([it['t'], it['c'], it['z'], [['', it['m'], '']], it['e'], it['x']])
for it in dict_items:
    cards.append([it['t'], it['c'], it['z'], it['s'], '', ''])
json.dump({'v': 1, 'src': 'Wiktionary (CC BY-SA 4.0) via @langle/en-pt; wordfreq; curadoria Sacou', 'cards': cards},
          open(OUT, 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
from collections import Counter
print(len(cards), Counter(c[1] for c in cards), os.path.getsize(OUT) // 1024, 'KB')
