# Builds air.json: for every airport, which airlines get you to an airport for Leeds (direct, one stop, or a feeder flight first).
# Run: python tools/make_air.py   (needs the internet; do it about twice a year, then raise ?v= on air.json and airports.json in flythere.js)
import json,math,sys,os,datetime,urllib.request
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','')
A=json.load(urllib.request.urlopen('https://raw.githubusercontent.com/Jonty/airline-route-data/main/airline_routes.json'))
IN={'LBA':45,'MAN':95,'LPL':140,'EMA':150,'LHR':250,'STN':270}
NORM={'RK':'FR','EC':'U2','DS':'U2','W9':'W6','W4':'W6','D8':'DY','VL':'LH','LO1':'LO'}
LCC={'FR','U2','LS','W6','TO','HV','BY','VY','DY','X3','EW','PC','V7','QS','6E','FZ','G9','AK','TR','D7','5J','F9','NK','B6','G8'}
ALONE={'FR','U2','LS','W6','TO','HV','BY','X3','V7'}   # don't sell connecting flights on one ticket
co={}          # airline code -> name
R={}           # R[a][b] = (min, km, {codes})
for a,v in A.items():
    for r in v['routes']:
        c={NORM.get(x['iata'],x['iata']) for x in r['carriers'] if x.get('iata')}
        for x in r['carriers']:
            if x['iata'] not in NORM: co[x['iata']]=x['name']
        if c and r['min']: R.setdefault(a,{})[r['iata']]=(r['min'],r['km'] or 0,c)
pos={a:(float(v['latitude']),float(v['longitude'])) for a,v in A.items() if v['latitude']}
def km(a,b):
    (x,y),(z,w)=pos[a],pos[b];p=math.pi/180;h=math.sin((z-x)*p/2)**2+math.cos(x*p)*math.cos(z*p)*math.sin((w-y)*p/2)**2;return 12742*math.asin(min(1,h**.5))
opt={}  # opt[o] = list of (total, [codes], [stops], into, flight minutes incl. changes)
CH=110
for o in R:
    if o in IN or o not in pos: continue
    best={}
    def put(k,e):
        if k not in best or e[0]<best[k][0]: best[k]=e
    for d,g in IN.items():
        if d in R[o]:
            for c in R[o][d][2]: put((c,d,0),(R[o][d][0]+g,[c],[],d,R[o][d][0]))
        for h,(m,_,cs) in R[o].items():
            if h in IN or h not in R or d not in R[h] or h not in pos: continue
            if km(o,h)+km(h,d)>1.7*km(o,d)+400: continue
            for c in (cs&R[h][d][2])-ALONE:
                t=m+CH+R[h][d][0]; put((c,'x' if d!='LHR' else d,1),(t+g+45,[c],[h],d,t))
    L=sorted(best.values(),key=lambda e:e[0])
    if L: opt[o]=L
base=set(opt)
# Feeders: airports without two choices of their own fly somewhere that has them.
for rnd in range(6):
    new={}
    for o in R:
        if o in IN or o not in pos or len({e[1][0] for e in opt.get(o,[])})>=3: continue
        c2={}
        for h,(m,_,cs) in R[o].items():
            for e in opt.get(h,[])[:6]:
                if o in e[2]: continue
                for c in sorted(cs):
                    t=m+CH+30; n=(e[0]+t,[c]+e[1],[h]+e[2],e[3],e[4]+t); k=(c,e[1][0],h)
                    if k not in c2 or n[0]<c2[k][0]: c2[k]=n
        if c2: 
            one={}
            for n in sorted(c2.values(),key=lambda e:e[0]):
                if n[1][0] not in {e[1][0] for e in opt.get(o,[])}: one.setdefault(n[1][0],n)
            new[o]=sorted(opt.get(o,[])+list(one.values()),key=lambda e:e[0])[:20]
    ch=0
    for o,l in new.items():
        if len(l)>len(opt.get(o,[])): opt[o]=l; ch+=1
    print('round',rnd,ch,len(opt))
    if not ch: break
out={}
# Main local operators in countries whose timetables aren't published as open data (names only, no times).
LOCAL={'KR':'Korail, SRT, Kobus','VN':'Vietnam Railways, FUTA Bus Lines','KZ':'Kazakhstan Temir Zholy','UZ':'Uzbekistan Railways','SA':'Saudi Arabia Railways, Haramain High Speed Railway','QA':'Doha Metro, Karwa','KW':'KPTC, CityBus','BH':'Bahrain Public Transport Company','JO':'JETT','BD':'Bangladesh Railway','NP':'Sajha Yatayat','LA':'Laos-China Railway','PH':'LRT, MRT, Victory Liner','MM':'Myanma Railways','MO':'TCM, Transmac','MN':'Ulaanbaatar Railway','DO':'Santo Domingo Metro, Caribe Tours','CU':'Viazul','JM':'Knutsford Express, JUTC','HN':'Hedman Alas','SV':'Ticabus','GT':'Ticabus','PA':'Metro de Panama, Ticabus','SN':'TER Dakar, Dakar Dem Dikk','MZ':'CFM','TZ':'Tanzania Railways','ZM':'Zambia Railways','NA':'Intercape, TransNamib','ZW':'Intercape','CI':'SOTRA','MU':'Metro Express','MT':'Malta Public Transport','GI':'Citibus','IM':'Bus Vannin','FO':'Strandfaraskip Landsins','RE':'Car Jaune','IQ':'Iraqi Republic Railways','MG':'','LK':'Sri Lanka Railways'}
LOCAL={k:v for k,v in LOCAL.items() if v}
for o,l in opt.items():
    fast=l[0][0]; seen={}; keep=[]
    for e in l:
        k=(tuple(e[1]),e[3]); n=seen.get(e[1][0],0)
        if e[0]>fast*1.9+360 or n>=(2 if not e[2] else 1): continue
        seen[e[1][0]]=n+1; keep.append(e)
    out[o]=keep[:40]
use=sorted({c for l in out.values() for e in l for c in e[1]}); ix={c:i for i,c in enumerate(use)}
apt={o:[A[o]['name'],round(pos[o][0],3),round(pos[o][1],3)] for o in set(out)|{h for l in out.values() for e in l for h in e[2]}|set(IN)}
def ent(e): return [e[4],e[3],'-'.join(str(ix[c]) for c in e[1]),'-'.join(e[2])]
J={'made':str(datetime.date.today()),'low':[i for i,c in enumerate(use) if c in LCC],'city':{h:A[h]['city_name'] for l in out.values() for e in l for h in e[2]},'airlines':[co[c] for c in use],'local':LOCAL,'land':{o:A[o]['country_code'] for o in sorted(out) if A[o]['country_code'] in LOCAL},'to':{o:[ent(e) for e in l] for o,l in sorted(out.items())}}
served=[a for a in A if A[a]['routes']];miss=[a for a in served if a not in out and a not in IN]
print('airports with flights',len(served),'covered',len(out),'missing',len(miss),miss[:40]);print('with 2+ options',sum(len(l)>1 for l in out.values()))
for o in sys.argv[1:]:print(o,[(e[4],e[3],[co[c] for c in e[1]],e[2]) for e in out.get(o,[])])

# airports.json: add airports that have flights here but weren't in the list
ap=json.load(open(P+'airports.json'));have={x[0] for x in ap}
ap+=[[o,A[o]['name']+('' if 'irport' in A[o]['name'] else ' Airport'),round(pos[o][0],3),round(pos[o][1],3),0] for o in sorted(set(out)|{h for l in out.values() for e in l for h in e[2]}) if o not in have]
json.dump(ap,open(P+'airports.json','w'),separators=(',',':'),ensure_ascii=False);json.dump(J,open(P+'air.json','w'),separators=(',',':'),ensure_ascii=False);print('airports.json',len(ap))
