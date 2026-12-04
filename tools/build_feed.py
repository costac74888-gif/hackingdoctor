#!/usr/bin/env python3
"""data.json -> feed.xml (RSS 2.0). 개인정보 없이 공개 사고 정보만 담는다."""
import json, sys, datetime as dt
from email.utils import format_datetime
from xml.sax.saxutils import escape

SITE = "https://hackingdoctor365.co.kr"
KST = dt.timezone(dt.timedelta(hours=9))

def when(x):
    for k in ("firstAt", "date"):
        v = x.get(k)
        if not v:
            continue
        try:
            d = dt.datetime.fromisoformat(v)
        except ValueError:
            continue
        if d.tzinfo is None:
            d = d.replace(tzinfo=KST)
        return d
    return dt.datetime(1970, 1, 1, tzinfo=KST)

def main(src="data.json", out="feed.xml", n=50):
    data = json.load(open(src, encoding="utf-8"))
    inc = sorted(data.get("incidents", []), key=when, reverse=True)[:n]
    items = []
    for x in inc:
        link = f"{SITE}/#room-{x['id']}"
        desc = (x.get("summary") or "").strip()
        extra = " / ".join(x.get("extras") or [])
        body = desc + ("\n\n해야 할 일: " + extra if extra else "") + f"\n\n모임방·해야 할 일 보기: {link}"
        cat = "".join(f"<category>{escape(c)}</category>" for c in (x.get("sector"), x.get("status")) if c)
        items.append(
            "<item>"
            f"<title>{escape('[새 사고] ' + (x.get('name') or x['id']))}</title>"
            f"<link>{escape(link)}</link>"
            f"<guid isPermaLink=\"true\">{escape(link)}</guid>"
            f"<pubDate>{format_datetime(when(x))}</pubDate>"
            f"{cat}<description>{escape(body)}</description>"
            "</item>"
        )
    now = format_datetime(dt.datetime.now(KST))
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>'
        "<title>해킹닥터 새 사고</title>"
        f"<link>{SITE}/</link>"
        f'<atom:link href="{SITE}/feed.xml" rel="self" type="application/rss+xml"/>'
        "<description>국내 해킹·개인정보 유출 사고 최신 소식과 해야 할 일</description>"
        "<language>ko</language>"
        f"<lastBuildDate>{now}</lastBuildDate>"
        + "".join(items) + "</channel></rss>\n"
    )
    open(out, "w", encoding="utf-8").write(xml)
    print(f"{len(items)} items -> {out}")

if __name__ == "__main__":
    main(*sys.argv[1:2])
