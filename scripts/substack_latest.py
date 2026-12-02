"""Write map/data/substack-latest.json: the newest MTW Substack posts.
Run daily by .github/workflows/substack.yml so the homepage stays current.
Reads the public RSS feed (Substack blocks its JSON API from GitHub's servers)."""
import email.utils, json, os, urllib.parse, urllib.request
import xml.etree.ElementTree as ET

FEED = 'https://mainetheway.substack.com/feed'
req = urllib.request.Request(FEED, headers={'User-Agent': 'Mozilla/5.0 (compatible; mtw-site feed reader)'})
root = ET.fromstring(urllib.request.urlopen(req, timeout=30).read())

def cover_url(c):
    if not c:
        return ''
    raw = urllib.parse.unquote(c[c.index('/https') + 1:]) if 'substackcdn.com/image/fetch/' in c else c
    return 'https://substackcdn.com/image/fetch/w_1000,c_limit,f_auto,q_auto:good/' + urllib.parse.quote(raw, safe='')

out = []
for item in root.iter('item'):
    title = (item.findtext('title') or '').strip()
    link = (item.findtext('link') or '').strip()
    if not title or not link:
        continue
    date = item.findtext('pubDate') or ''
    try:
        date = email.utils.parsedate_to_datetime(date).date().isoformat()
    except (TypeError, ValueError):
        date = ''
    enc = item.find('enclosure')
    out.append({'t': title, 'u': link, 'd': date, 'im': cover_url(enc.get('url') if enc is not None else '')})
out = out[:12]
if not out:
    raise SystemExit('No posts in the feed; leaving the old file in place.')
path = os.path.join(os.path.dirname(__file__), '..', 'map', 'data', 'substack-latest.json')
json.dump(out, open(path, 'w'), ensure_ascii=False, indent=1)
print(f'Wrote {len(out)} posts; newest: {out[0]["t"]} ({out[0]["d"]})')
