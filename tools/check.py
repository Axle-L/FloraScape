"""Python 3.10+ 标准库，核验 v1.6.0 离线文件及字段许可边界。"""
import hashlib,json,csv,re,sys
from pathlib import Path
if not __debug__:raise SystemExit('请关闭 -O')
root=Path(__file__).resolve().parents[1]
def read(name):
 path=root/name
 assert path.resolve().is_relative_to(root) and path.is_file() and not path.is_symlink(),name
 return path.read_bytes()
def table(name):return list(csv.reader(read('data/'+name+'.csv').decode('utf-8-sig').splitlines()))[1:]
def digest(b):return hashlib.sha256(b).hexdigest()
manifest={}
for row in read('SHA256SUMS.txt').decode().splitlines():
 sha,name=row.split('  ',1)
 assert name not in manifest and digest(read(name))==sha,name
 manifest[name]=sha
actual={f.relative_to(root).as_posix() for f in root.rglob('*') if f.is_file() and '.git' not in f.relative_to(root).parts}
assert actual==set(manifest)|{'SHA256SUMS.txt'},'多出或缺少文件，请在干净目录检查'
d=json.loads(read('data.js').decode().removeprefix('window.FS_DATA=').removesuffix(';\n'))
assert all(len(s)==5 and s[1] and s[4] and 'yllhj.beijing.gov.cn' not in s[3] and (s[3].startswith('https://') or s[3]=='THIRD_PARTY_NOTICES.md' or (not s[3] and s[1].startswith('书目核查'))) for s in d['sources'])
assert sum(not s[3] for s in d['sources'])==17
assert d['terms']=={} and all(len(v)==14 for v in d['routes'].values())
photos=table('photos');taxa=table('taxa')
assert len(photos)==1262 and len(taxa)==310 and len(d['plants'])==310
allowed={'CC0 1.0':'publicdomain/zero/1.0/','CC BY 4.0':'licenses/by/4.0/','CC BY-SA 3.0':'licenses/by-sa/3.0/','CC BY-SA 4.0':'licenses/by-sa/4.0/'}
byfile={}
for file,sha,credit,lic,terms,page,url,change,scope in photos:
 assert re.fullmatch('images/[0-9a-f]{24}.jpg',file) and file not in byfile
 assert credit.strip() and change and scope and page.startswith('https://') and url.startswith('https://') and terms=='https://creativecommons.org/'+allowed[lic]
 assert digest(read(file))==sha and file=='images/'+sha[:24]+'.jpg'
 byfile[file]=(credit,lic,terms,page,scope)
ids=set();used=set();count=events=eu=pa=0
for p in d['plants']:
 i=p['mid']
 assert re.fullmatch('FM-R[0-9]{4}',i) and i not in ids
 ids.add(i)
 assert 'lock' not in p and 1<=int(i[-4:])<=310
 assert p['family'] and p['genus'] and p['latin'] and p['cn']
 assert not {'alias','old150','old151','local_use'}&p.keys() and p['names']==[]
 assert [b['month'] for b in p['bloom']]==[t['month'] for t in p['months']]==list(range(1,13))
 refs={d['sources'][r][0] for r in p['sources']}
 assert {'GBIF','WC16','FS'}<=refs
 eu+=int('EIVE' in refs);pa+=int('PA' in refs)
 for b in p['bloom']:
  assert b['state'] in ['京','类','参','待','无','竹','裸']
  if b['state']=='参':assert 'PA' in refs
  if b['event']:
   assert all(k in refs and k.startswith('OBS') or (k in refs and k=='FFD') for k in b['local_ids'].split('|'))
   events+=len(b['local_ids'].split('|'))
 for im in p['images']:
  credit,lic,terms,page,scope=byfile[im['src']]
  assert (credit,lic,terms,page)==tuple(im[k] for k in ('credit','license','terms','page'))
  assert i+' '+im['scope'] in scope
  used.add(im['src']);count+=1
assert (events,eu,pa,count)==(84,101,64,1336)
assert used==set(byfile)=={n for n in actual if n.startswith('images/')}
assert {r[0] for r in taxa}=={p['mid'] for p in d['plants']}
for f in ['index.html','design.html']:
 for dest in re.findall(r'(?:src|href)="([^"#]+)',read(f).decode()):assert dest in manifest,dest
for n in actual:
 assert not n.endswith(('.bak','.sqlite3','.xls','.zip'))
 if n.endswith(('.js','.csv','.html','.css')):
  assert not re.search(r'FM-(?!R\d{4})|web-atlas|微花园名录|\.sqlite3|\.\./|花园设计|\.xls\b|knowledge-v1|\.bak\b|[A-Za-z]:\\\\',read(n).decode()),n
from collections import Counter
from datetime import date
P={p['mid']:p for p in d['plants']}
E=table('evidence')
assert len(E)==618 and len(set(map(tuple,E)))==618
assert Counter(r[8] for r in E)=={'CC BY 4.0':608,'CC0 1.0':10}
assert Counter(r[2] for r in E)=={'EIVE T':101,'EIVE R':91,'EIVE N':93,'花部色词':101,'株高 m → cm':83,'北京站始花均值':23,'北京见花日期':61,'北京持续天数':1,'英爱参考':64}
dates=set(); obs=set()
for mid,latin,key,val,ref,title,loc,url,lic,terms in E:
 p=P[mid]
 assert latin==p['latin'] and [ref,title,loc,url,lic] in [d['sources'][i] for i in p['sources']]
 assert url.startswith('https://') and terms=='https://creativecommons.org/'+allowed[lic]
 if key.startswith('EIVE'):
  assert val in p['ecology']
 else:
  assert p['level'] in ['种级','仅按学名'] and '×' not in latin
 if ref.startswith('OBS') or ref=='FFD':
  if ref=='FFD':
   m,day=map(int,val.split('/'));date(2000,m,day);s=f'{m}月{day}日'
  else:
   m=date.fromisoformat(val).month;s=val
   assert url=='https://www.inaturalist.org/observations/'+ref[3:] and ref not in obs
   obs.add(ref)
  b=p['bloom'][m-1]
  assert ref in b['local_ids'].split('|') and s in b['event'] and s in p['traits']['bj']
  dates.add((mid,m,ref))
 if ref=='PA':assert val==p['traits']['other']
 if key.startswith('株高'):assert val.split(' → ')[1] in p['traits']['height']
assert len(dates)==84 and len({i for i,m,k in dates})==47
assert len({i for i,m,k in dates if k!='FFD'})==28
for i,p in P.items():
 refs={d['sources'][n][0] for n in p['sources']}
 assert {'FS2','BJ1'}<=refs and all(p[k] for k in ['vegetative','reproductive','habitat','ecology'])
 assert all(p['care'][k] for k in ['exposure','water','food','winter','prune','signs','texture'])
 assert sum(bool(m['focus']) for m in p['months'])==2
 for b,m in zip(p['bloom'],p['months']):
  a=m['month']
  assert m['action']==b['climate'] and set(m['ids'].split('|'))<=refs
  assert bool(b['event'])==bool(b['local_ids'])==(b['state']=='京' or (b['state']=='参' and bool(b['event'])))
  assert {k for j,n,k in dates if j==i and n==a}==set(filter(None,b['local_ids'].split('|')))
  assert (b['state']=='参')==(b['other_ids']=='PA')==(a in map(int,re.findall(r'[0-9]+',p['traits']['other'])))
Z=table("names")
assert len(Z)==310 and {r[0] for r in Z}==ids
def revision(s):return re.fullmatch(r'https://www\.wikidata\.org/wiki/Special:EntityData/Q[0-9]+\.json\?revision=[0-9]+',s)
assert sum(bool(revision(r[6])) for r in Z)==308
assert sum(bool(r[8]) for r in Z)==6 and sum(bool(r[12])for r in Z)==307
for mid,cn,scope,term,latin,title,url,lic,syn,fc,fu,gc,gu in Z:
 p=P[mid]
 assert (cn,fc,gc)==(p['cn'],p['family_cn'],p['genus_cn'])
 assert term==cn or term in p['hints']
 assert revision(fu) and (revision(gu) if gu else gc==p['genus'])
 assert (lic=="CC0 1.0" if revision(url) else lic=="仅链接，权利归原作者")
 assert any(s[0]=='ZH' and s[1]==title and s[3]==url and s[4]==lic and term in s[2] and latin in s[2] for s in (d['sources'][i] for i in p['sources']))
 if syn:assert any(d['sources'][i][3]==syn for i in p['sources'])
 else:assert latin==p['latin']
 assert p['images'] and p['care']['planting']
 assert all(m['caution']==p['care']['caution'] for m in p['months'])
assert len({p['care']['planting']for p in P.values()})==310
assert sum(im['scope']=='馆藏标本'for p in P.values() for im in p['images'])==5
for row in taxa:
 assert row[1]==P[row[0]]['cn'] and int(row[-1])==len(P[row[0]]['images'])
assert Counter(r[3]for r in photos)=={'CC0 1.0':591,'CC BY 4.0':649,'CC BY-SA 3.0':11,'CC BY-SA 4.0':11}
assert set(range(len(d['sources'])))=={i for p in P.values() for i in p['sources']}
print("PASS 310 name scopes and care notes, 305 live references and 5 voucher-only")
print('PASS 618 field records, 47 Beijing cards, 61 dates, 23 averages, 64 UK/IE ranges')

# The clean release includes the docs, previews and source acknowledgments.
assert 'version: "1.6.0"' in read('CITATION.cff').decode()
assert 'v1.6.0 · 开放字段版' in read('index.html').decode()
credits=read('docs/CREDITS.md').decode()
linked=set()
for n in actual:
 if not n.endswith('.md'):continue
 for url in re.findall(r'\]\(([^)]+)\)',read(n).decode()):
  if url.startswith(('https://','#')):continue
  rel=(root/n).parent.joinpath(url.split('#')[0]).resolve().relative_to(root).as_posix()
  assert rel in actual,(n,url)
  linked.add(rel)
demos={n for n in actual if n.startswith('docs/preview/')}
assert len(demos)==8 and demos<=linked
for n in demos:
 buf=read(n)
 assert buf[:8]==b'\x89PNG\r\n\x1a\n' and buf[12:16]==b'IHDR'
 if n.endswith('cover.png'):assert int.from_bytes(buf[16:20],'big')==1280 and int.from_bytes(buf[20:24],'big')==640
links=re.findall(r'\[收录图\]\(\.\./(images/[^)]+)\)',credits)
assert len(links)==15
for name in links:
 author,lic,terms,page,scope=byfile[name]
 assert all(v in credits for v in [author,lic,terms,page])
print('PASS docs, 8 previews, 15 credit links, release metadata')

print('PASS v1.6.0',len(actual),'files, 310 cards, 310 profiles, 1262 JPEG, 1336 links, 3720 calendar pairs')
