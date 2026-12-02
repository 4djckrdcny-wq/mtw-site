"""Write map/data/substack-latest.json: the newest public MTW Substack posts.
Run daily by .github/workflows/substack.yml so the homepage stays current."""
import json, os, urllib.parse, urllib.request

API = 'https://mainetheway.substack.com/api/v1/posts?limit=12'
req = urllib.request.Request(API, headers={'User-Agent': 'Mozilla/5.0 (mtw-site refresh)'})
posts = json.load(urllib.request.urlopen(req, timeout=30))
if isinstance(posts, dict):
    posts = posts.get('posts', [])

def cover_url(c):
    if not c:
        return ''
    raw = c
    if 'substackcdn.com/image/fetch/' in c:
        raw = urllib.parse.unquote(c[c.index('/https') + 1:])
    return 'https://substackcdn.com/image/fetch/w_1000,c_limit,f_auto,q_auto:good/' + urllib.parse.quote(raw, safe='')

out = [{'t': p.get('title', ''),
        'u': p.get('canonical_url') or 'https://mainetheway.substack.com/p/' + p.get('slug', ''),
        'd': (p.get('post_date') or '')[:10],
        'im': cover_url(p.get('cover_image')),
        'paid': p.get('audience') == 'only_paid'} for p in posts if p.get('title')]
if not out:
    raise SystemExit('No posts returned; leaving the old file in place.')
path = os.path.join(os.path.dirname(__file__), '..', 'map', 'data', 'substack-latest.json')
json.dump(out, open(path, 'w'), ensure_ascii=False, indent=1)
print(f'Wrote {len(out)} posts')
