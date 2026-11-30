#!/usr/bin/env python3
"""Gera a Biblioteca jurídica do painel a partir do acervo ctresb/leis (MIT).
uso: python3 -I build_biblioteca.py <pasta do acervo> <pasta de saída>
Lê só os arquivos escolhidos e grava JSON compacto: um por lei, um por tribunal, e um índice."""
import sys, os, re, json, glob

SRC, OUT = sys.argv[1], sys.argv[2]

LEIS = [  # (id, arquivo, sigla, nome curto, áreas)
 ('cf', 'constituicao.md', 'CF', 'Constituição Federal', ['geral']),
 ('cpc', 'federal/leis-ordinarias/2015/lei-13105-2015-03-16.md', 'CPC', 'Código de Processo Civil', ['geral', 'civel']),
 ('cc', 'federal/leis-ordinarias/2002/lei-10406-2002-01-10.md', 'CC', 'Código Civil', ['geral', 'civel', 'familia', 'imobiliario']),
 ('cdc', 'federal/leis-ordinarias/1990/lei-8078-1990-09-11.md', 'CDC', 'Código de Defesa do Consumidor', ['consumidor']),
 ('lindb', 'federal/decretos-lei/1942/del-4657-1942-09-04.md', 'LINDB', 'Lei de Introdução às Normas do Direito Brasileiro', ['geral']),
 ('lbps', 'federal/leis-ordinarias/1991/lei-8213-1991-07-24.md', 'Lei 8.213/91', 'Lei de Benefícios da Previdência Social', ['previdenciario']),
 ('lcps', 'federal/leis-ordinarias/1991/lei-8212-1991-07-24.md', 'Lei 8.212/91', 'Lei de Custeio da Previdência Social', ['previdenciario']),
 ('loas', 'federal/leis-ordinarias/1993/lei-8742-1993-12-07.md', 'LOAS', 'Lei Orgânica da Assistência Social (BPC/LOAS)', ['previdenciario']),
 ('ec103', 'federal/emendas-constitucionais/2019/emc-103-2019-11-12.md', 'EC 103/2019', 'Reforma da Previdência', ['previdenciario']),
 ('jef', 'federal/leis-ordinarias/2001/lei-10259-2001-07-12.md', 'Lei 10.259/01', 'Juizados Especiais Federais', ['previdenciario', 'civel']),
 ('alimentos', 'federal/leis-ordinarias/1968/lei-5478-1968-07-25.md', 'Lei 5.478/68', 'Lei de Alimentos', ['familia']),
 ('cartorio', 'federal/leis-ordinarias/2007/lei-11441-2007-01-04.md', 'Lei 11.441/07', 'Inventário, partilha e divórcio em cartório', ['familia']),
 ('eca', 'federal/leis-ordinarias/1990/lei-8069-1990-07-13.md', 'ECA', 'Estatuto da Criança e do Adolescente', ['familia']),
 ('gravidicos', 'federal/leis-ordinarias/2008/lei-11804-2008-11-05.md', 'Lei 11.804/08', 'Alimentos Gravídicos', ['familia']),
 ('alienacao', 'federal/leis-ordinarias/2010/lei-12318-2010-08-26.md', 'Lei 12.318/10', 'Alienação Parental', ['familia']),
 ('mariadapenha', 'federal/leis-ordinarias/2006/lei-11340-2006-08-07.md', 'Lei 11.340/06', 'Lei Maria da Penha', ['familia']),
 ('uniaoestavel', 'federal/leis-ordinarias/1996/lei-9278-1996-05-10.md', 'Lei 9.278/96', 'União Estável', ['familia']),
 ('inquilinato', 'federal/leis-ordinarias/1991/lei-8245-1991-10-18.md', 'Lei 8.245/91', 'Lei do Inquilinato', ['imobiliario']),
 ('registros', 'federal/leis-ordinarias/1973/lei-6015-1973-12-31.md', 'Lei 6.015/73', 'Lei de Registros Públicos', ['imobiliario', 'familia']),
 ('condominio', 'federal/leis-ordinarias/1964/lei-4591-1964-12-16.md', 'Lei 4.591/64', 'Condomínio e Incorporações', ['imobiliario']),
 ('reurb', 'federal/leis-ordinarias/2017/lei-13465-2017-07-11.md', 'Lei 13.465/17', 'Regularização Fundiária (REURB)', ['imobiliario']),
 ('fiduciaria', 'federal/leis-ordinarias/1997/lei-9514-1997-11-20.md', 'Lei 9.514/97', 'Alienação Fiduciária de Imóvel', ['imobiliario']),
 ('parcelamento', 'federal/leis-ordinarias/1979/lei-6766-1979-12-19.md', 'Lei 6.766/79', 'Parcelamento do Solo Urbano', ['imobiliario']),
 ('bemdefamilia', 'federal/leis-ordinarias/1990/lei-8009-1990-03-29.md', 'Lei 8.009/90', 'Bem de Família', ['imobiliario', 'civel']),
 ('jec', 'federal/leis-ordinarias/1995/lei-9099-1995-09-26.md', 'Lei 9.099/95', 'Juizados Especiais Cíveis', ['civel', 'consumidor']),
 ('jefaz', 'federal/leis-ordinarias/2009/lei-12153-2009-12-22.md', 'Lei 12.153/09', 'Juizados da Fazenda Pública', ['civel']),
 ('lgpd', 'federal/leis-ordinarias/2018/lei-13709-2018-08-14.md', 'LGPD', 'Lei Geral de Proteção de Dados', ['consumidor', 'geral']),
 ('oab', 'federal/leis-ordinarias/1994/lei-8906-1994-07-04.md', 'EAOAB', 'Estatuto da Advocacia e da OAB', ['geral']),
 ('lpi', 'federal/leis-ordinarias/1996/lei-9279-1996-05-14.md', 'LPI', 'Lei de Propriedade Industrial (marcas e patentes)', ['civel']),
 ('pcd', 'federal/leis-ordinarias/2015/lei-13146-2015-07-06.md', 'Lei 13.146/15', 'Estatuto da Pessoa com Deficiência', ['previdenciario', 'familia']),
 ('idoso', 'federal/leis-ordinarias/2003/lei-10741-2003-10-01.md', 'Lei 10.741/03', 'Estatuto da Pessoa Idosa', ['previdenciario', 'familia']),
 ('arbitragem', 'federal/leis-ordinarias/1996/lei-9307-1996-09-23.md', 'Lei 9.307/96', 'Lei de Arbitragem', ['civel']),
]

def front(txt):
    m = re.match(r'^---\n(.*?)\n---\n', txt, re.S)
    meta = {}
    if m:
        for ln in m.group(1).splitlines():
            k, _, v = ln.partition(':')
            meta[k.strip()] = v.strip().strip('"')
        txt = txt[m.end():]
    return meta, txt

def clean(s):
    s = re.sub(r'\*\*(.+?)\*\*', r'\1', s)
    s = re.sub(r'(?<!\w)_(.+?)_(?!\w)', r'\1', s)
    s = re.sub(r'(?<![*\w])\*(?!\*)(.+?)(?<!\*)\*(?![*\w])', r'\1', s)
    s = re.sub(r'\[([^\]]+)\]\([^)]+\)', r'\1', s)
    s = s.replace('\\', '')
    return re.sub(r'[ \t]+', ' ', s).strip()

RANKS = ['PARTE', 'LIVRO', 'TITULO', 'SUBTITULO', 'CAPITULO', 'SECAO', 'SUBSECAO']
def rank(t):
    w = re.sub(r'[^A-Z]', '', (t.split() or [''])[0].upper().replace('Í', 'I').replace('Ç', 'C').replace('Ã', 'A'))
    return RANKS.index(w) if w in RANKS else 99
PH = re.compile(r'^(PARTE|LIVRO|T[IÍ]TULO|SUBT[IÍ]TULO|CAP[IÍ]TULO|SE[CÇ][AÃ]O|SUBSE[CÇ][AÃ]O)\b')
ART = re.compile(r'^\*\*Art\.\s*([^*]+?)\*\*\s*(.*)$')
ART2 = re.compile(r'^(?:\*\*)?Art(?:\*\*)?\.\s*(\d[\d.]*\s*[º°]?(?:-[A-Z]+)?)\.?\s+(.*)$')  # artigo sem negrito
def artnum(raw):
    n = raw.strip().rstrip('.').replace('º', '').replace('°', '').replace('o.', '').strip()
    n = re.sub(r'(?<=\d)\.(?=\d{3})', '', n)  # 1.694 -> 1694
    n = re.sub(r'(?<=\d)o$', '', n.replace(' ', ''))  # 2o -> 2
    return n

def parse_law(txt):
    heads, arts, cur, seen1, ph = {}, [], None, False, False
    for ln in txt.splitlines():
        h = re.match(r'^(#{1,6})\s+(.*)$', ln)
        if h and len(h.group(1)) == 1 and not seen1:
            seen1 = True; continue  # título da lei
        if h:
            lvl = len(h.group(1)); heads = {k: v for k, v in heads.items() if k < lvl}; heads[lvl] = clean(h.group(2))
            if cur: arts.append(cur); cur = None
            continue
        st = clean(ln)
        if st and st == st.upper() and len(st) < 90 and (PH.match(st) or (ph and not ART.match(ln) and not ART2.match(ln) and re.search(r'[A-ZÁÉÍÓÚÇ]{3}', st))):
            # título em linha comum (ex.: 'SUBTÍTULO III' + 'DOS ALIMENTOS'): vira contexto, não texto do artigo
            if cur: arts.append(cur); cur = None
            if ph: heads[9] = heads[9] + ' — ' + st
            else:
                r = rank(st); heads = {k: v for k, v in heads.items() if k != 9 and rank(v) < r}; heads[9] = st
            ph = True
            continue
        if not st: continue
        ph = False
        a = ART.match(ln) or ART2.match(ln)
        if a:
            if cur: arts.append(cur)
            ctx = ' › '.join(heads[k] for k in sorted(heads))
            adct = any('DISPOSIÇÕES CONSTITUCIONAIS TRANSITÓRIAS' in v.upper() for v in heads.values())
            cur = {'n': ('ADCT-' if adct else '') + artnum(a.group(1)), 'r': re.sub(r'(?<=\d)o$', 'º', clean(a.group(1)).rstrip('.').strip()), 'c': ctx, 't': [clean(a.group(2))]}
            continue
        if cur is not None and ln.strip():
            cur['t'].append(clean(ln))
    if cur: arts.append(cur)
    for a in arts:
        a['t'] = '\n'.join(x for x in a['t'] if x)
    # mesmo número duas vezes na fonte (ex.: nota 'Vide Lei…'): junta no primeiro
    seen, merged = {}, []
    for a in arts:
        if a['n'] in seen: seen[a['n']]['t'] += '\n' + a['t']; continue
        seen[a['n']] = a; merged.append(a)
    arts = merged
    # repete o contexto só quando muda (economiza espaço)
    last = None
    for a in arts:
        if a['c'] == last: a.pop('c')
        else: last = a['c']
    return arts

def sec(txt, name):
    m = re.search(r'^## ' + name + r'\s*\n(.*?)(?=^## |\Z)', txt, re.S | re.M)
    return clean(' '.join(m.group(1).split())) if m else ''

def field(txt, name):
    m = re.search(r'^### ' + name + r'\s*\n(.*?)(?=^### |\Z)', txt, re.S | re.M)
    return clean(' '.join(m.group(1).split())) if m else ''

def body_after_title(txt):
    t = re.sub(r'^# .*\n', '', txt, count=1, flags=re.M)
    return t

def juris():
    out = {'STF': [], 'STJ': [], 'TNU': [], 'TRF4': []}
    J = os.path.join(SRC, 'jurisprudencia')
    def num(meta, f):
        return meta.get('numero') or re.sub(r'\D', '', os.path.basename(f))
    # STF súmulas
    for f in glob.glob(J + '/stf/sumulas/*.md'):
        meta, t = front(open(f, encoding='utf-8').read()); t = body_after_title(t)
        m = re.search(r'SÚMULA\s+\d+\s*\n(.*?)(?=\n\s*\n|Data de Aprovação)', t, re.S)
        out['STF'].append({'k': 'S', 'n': num(meta, f), 'x': clean(' '.join((m.group(1) if m else t[:600]).split())), 'd': meta.get('data', ''), 'rv': meta.get('revogada') == 'true', 'f': meta.get('fonte', '')})
    for f in glob.glob(J + '/stf/sumulas-vinculantes/*.md'):
        meta, t = front(open(f, encoding='utf-8').read())
        tese = sec(t, 'Tese'); q = sec(t, 'Questão')
        out['STF'].append({'k': 'SV', 'n': num(meta, f), 'x': tese if tese and tese.lower() != 'não informado' else q, 's': meta.get('situacao', ''), 'f': meta.get('fonte', '')})
    for f in glob.glob(J + '/stf/repercussao-geral/*.md'):
        meta, t = front(open(f, encoding='utf-8').read())
        tese = sec(t, 'Tese')
        out['STF'].append({'k': 'RG', 'n': num(meta, f), 'q': sec(t, 'Questão'), 'x': '' if tese.lower() == 'não informado' else tese, 's': meta.get('situacao', ''), 'f': 'https://portal.stf.jus.br/jurisprudenciaRepercussao/'})
    # STJ
    for f in glob.glob(J + '/stj/sumulas/*.md'):
        meta, t = front(open(f, encoding='utf-8').read()); t = body_after_title(t)
        m = re.search(r'\nEnunciado\s*\n(.*?)(?=\n\s*\n|\nÓrgão Julgador)', t, re.S)
        ramo = re.search(r'Súmula\s+\d+\s*\n\s*\n([^\n]+)\n', t)
        out['STJ'].append({'k': 'S', 'n': num(meta, f), 'a': clean(ramo.group(1)) if ramo else '', 'x': clean(' '.join((m.group(1) if m else '').split())), 'd': meta.get('data', ''), 'rv': meta.get('revogada') == 'true' or bool(re.search(r'CANCELAD', t[:400])), 'f': meta.get('fonte', '')})
    for f in glob.glob(J + '/stj/repetitivos/*.md'):
        meta, t = front(open(f, encoding='utf-8').read())
        out['STJ'].append({'k': 'REP', 'n': num(meta, f), 'q': field(t, 'questaoSubmetidaAJulgamento'), 'x': field(t, 'teseFirmada'), 's': field(t, 'situacao') or meta.get('situacao', ''), 'a': re.sub(r'\d+- ', '', field(t, 'Assuntos'))[:160], 'f': 'https://processo.stj.jus.br/repetitivos/temas_repetitivos/'})
    # TNU
    for f in glob.glob(J + '/tnu/sumulas/*.md'):
        meta, t = front(open(f, encoding='utf-8').read()); t = body_after_title(t)
        out['TNU'].append({'k': 'S', 'n': num(meta, f), 'x': clean(' '.join(t.split('\n## ')[0].split())), 'aviso': 'texto histórico (2016): confira se a súmula segue válida', 'f': 'https://www.cjf.jus.br/cjf/corregedoria-da-justica-federal/turma-nacional-de-uniformizacao/sumulas-da-tnu'})
    for f in glob.glob(J + '/tnu/uniformizacao/*.md'):
        meta, t = front(open(f, encoding='utf-8').read())
        tese = sec(t, 'Tese')
        out['TNU'].append({'k': 'PUIL', 'n': num(meta, f), 'q': sec(t, 'Questão'), 'x': '' if tese.lower() == 'não informado' else tese, 's': meta.get('situacao', ''), 'f': 'https://www.cjf.jus.br/cjf/corregedoria-da-justica-federal/turma-nacional-de-uniformizacao/temas-representativos'})
    # TRF4
    for f in glob.glob(J + '/trf4/sumulas/*.md'):
        meta, t = front(open(f, encoding='utf-8').read()); t = body_after_title(t)
        out['TRF4'].append({'k': 'S', 'n': num(meta, f), 'x': clean(' '.join(t.split('\n## ')[0].split())), 'f': meta.get('fonte', '')})
    for k in out:
        out[k].sort(key=lambda r: (r['k'], int(re.sub(r'\D', '', r['n']) or 0)))
        out[k] = [{kk: vv for kk, vv in r.items() if vv not in ('', False, None)} for r in out[k]]
    return out

os.makedirs(OUT + '/leis', exist_ok=True); os.makedirs(OUT + '/juris', exist_ok=True)
index = {'fonte': 'https://github.com/ctresb/leis', 'licenca': 'MIT — Copyright (c) 2026 João Davi', 'leis': [], 'juris': []}
for (i, path, sig, nome, areas) in LEIS:
    meta, txt = front(open(os.path.join(SRC, path), encoding='utf-8').read())
    arts = parse_law(txt)
    assert len(arts) > 0, path
    doc = {'id': i, 'sigla': sig, 'nome': nome, 'titulo': meta.get('titulo', ''), 'ementa': meta.get('ementa', ''), 'data': meta.get('data', ''), 'fonte': meta.get('fonte', ''), 'revogada': meta.get('revogada') == 'true', 'arts': arts}
    json.dump(doc, open(f'{OUT}/leis/{i}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    index['leis'].append({'id': i, 'sigla': sig, 'nome': nome, 'titulo': doc['titulo'], 'ementa': doc['ementa'], 'areas': areas, 'fonte': doc['fonte'], 'arts': len(arts), 'revogada': doc['revogada']})
    print(f'{sig:14} {len(arts):5} artigos  {os.path.getsize(f"{OUT}/leis/{i}.json")//1024} KB')
J = juris()
for k, rows in J.items():
    json.dump(rows, open(f'{OUT}/juris/{k.lower()}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    index['juris'].append({'id': k.lower(), 'tribunal': k, 'total': len(rows), 'tipos': sorted(set(r['k'] for r in rows))})
    print(f'{k:6} {len(rows):5} itens  {os.path.getsize(f"{OUT}/juris/{k.lower()}.json")//1024} KB')
json.dump(index, open(f'{OUT}/index.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
