"""Generate the Arabic and English static pages into dist."""
from html import escape
from os import environ
from pathlib import Path
from posixpath import relpath
import re

from content import DISPLAY_NAME, EXPERIENCE, GITHUB, LINKEDIN, NASEEJ_EVENTS, PAPER, PROJECTS, RECOGNITION
from museum import render_museum
from quick import case_fields as shared_case_fields, render_quick

OUT = Path(__file__).resolve().parent / "dist"
BASE_URL = environ.get("PORTFOLIO_BASE_URL", "").rstrip("/")
NAV = [
    ("work", ("الأعمال", "Work")), ("experience", ("الخبرة", "Experience")),
    ("about", ("عني", "About")), ("contact", ("تواصل", "Contact"))
]


# Runs in <head> so the start screen is in place before first paint. Deep links and Quick view count as a choice.
ENTRY_FLAG = "portfolio-entry-chosen"
ENTRY_HEAD_SCRIPT = ("<script>try{var k='" + ENTRY_FLAG + "',s=localStorage;"
                     "if(location.hash)s.setItem(k,'1');"
                     "else if(s.getItem(k)===null)document.documentElement.classList.add('entry-open')}catch(e){}</script>")
QUICK_HEAD_SCRIPT = "<script>try{localStorage.setItem('" + ENTRY_FLAG + "','1')}catch(e){}</script>"


class Page:
    def __init__(self, language, project=None, *, quick=False):
        self.language = language
        self.en = int(language == "en")
        self.project = project
        self.stem = "en/" if self.en else ""
        self.quick = quick
        self.path = self.stem + ("quick/" if quick else f"work/{project['slug']}/" if project else "")
        self.home = self.url(self.stem)

    def t(self, arabic, english):
        return self.copy((arabic, english))

    def copy(self, pair):
        value = escape(pair[self.en])
        if self.en:
            return value
        # The first group keeps entities such as &amp; whole: their letters are not Latin copy.
        return re.sub(r"(&#?\w+;)|[A-Za-z][A-Za-z0-9#+'-]*(?:[ .-][A-Za-z][A-Za-z0-9#+'-]*)*",
                      lambda match: match[1] or f'<bdi lang="en" dir="ltr">{match[0]}</bdi>', value)

    def url(self, path):
        target = path + "index.html" if not path or path.endswith("/") else path
        return relpath(target, self.path or ".")

    def asset(self, name):
        return self.url("assets/" + name)

    def project_url(self, project):
        return self.url(self.stem + "work/" + project["slug"] + "/")

    def logo(self, cream=True):
        color = "cream" if cream else "burgundy"
        return f'<img src="{self.asset(f"logo-{color}-300.webp")}" alt="{self.t("خديجة الأنصاري", "Khadija Al-Ansari")}" width="300" height="111">'

    def header(self):
        switch = ("en/" if not self.en else "") + self.path.removeprefix(self.stem)
        label = "العربية" if self.en else "English"
        other = "ar" if self.en else "en"
        nav = "".join(f'<a href="{self.home}#{anchor}">{self.copy(label)}</a>' for anchor, label in NAV)
        return f"""
<a class="skip" href="#main">{self.t("انتقل إلى المحتوى", "Skip to content")}</a>
<header class="masthead dark">
  <div class="wrap masthead-inner">
    <a class="brand" href="{self.home}">{self.logo()}</a>
    <nav aria-label="{self.t("التنقل الرئيسي", "Main navigation")}">{nav}</nav>
    <a class="language" data-language href="{self.url(switch)}" lang="{other}" hreflang="{other}" dir="auto">{label}</a>
  </div>
</header>"""

    def footer(self):
        return f"""
<footer class="contact dark" id="contact">
  <div class="wrap contact-inner">
    <div>
      <p class="eyebrow">{self.t("تواصل", "Contact")}</p>
      <h2>{self.t("لنبنِ شيئًا معًا.", "Let’s build something.")}</h2>
      <p>{self.t("للفرص المهنية والتعاون، يسعدني التواصل عبر لينكدإن.", "For roles and collaborations, reach out on LinkedIn.")}</p>
      <div class="contact-links">
        <a class="button" href="{LINKEDIN}" lang="en" dir="ltr">LinkedIn</a>
        <a class="button outline" href="{GITHUB}" lang="en" dir="ltr">GitHub</a>
      </div>
    </div>
    <a class="footer-logo" href="{self.home}">{self.logo()}</a>
  </div>
  <div class="wrap footer-line"><span>{self.t("خديجة الأنصاري", "Khadija Al-Ansari")}</span><span>{self.t("الرياض، السعودية", "Riyadh, Saudi Arabia")}</span></div>
</footer>"""

    def diagram(self, project):
        slug = project["slug"]
        flow = "".join(f'<li>{self.copy(item)}</li>' for item in project["flow"])
        motif = {
            "majarat-noor": '<div class="orbit"><i></i><i></i><i></i></div>',
            "luqata": '<div class="match"><i></i><i></i><i></i></div>'
        }[slug]
        return f"""
<figure class="diagram {slug}">
  <div class="motif" aria-hidden="true">{motif}</div>
  <figcaption>{self.t("مخطط مفاهيمي", "Concept diagram")}</figcaption>
  <ol>{flow}</ol>
</figure>"""

    def tags(self, project):
        items = "".join(f'<li lang="en" dir="ltr">{escape(tag)}</li>' for tag in project["tags"])
        return f'<ul class="tags">{items}</ul>'

    def events(self):
        items = "".join(
            f'<li><strong>{self.copy(name)}</strong>' + (f' <span>{self.copy(note)}</span>' if note else "") +
            (f' <a class="text-link" href="{url}">{self.t("عن الفعالية", "Event details")}<span class="sr-only"> · {self.copy(name)}</span></a>' if url else "") + '</li>'
            for name, note, url in NASEEJ_EVENTS)
        return f'<ul class="job-events" aria-label="{self.t("فعاليات مثلت فيها نسيج", "Events representing Naseej")}">{items}</ul>'

    def jobs(self):
        return "".join(f"""
<article class="job">
  <div><p class="eyebrow">{self.copy(date)}</p><h3>{self.copy(name)}</h3><p class="job-role">{self.copy(role)}</p></div>
  <div><p>{self.copy(summary)}</p>{self.events() if name[1] == "Naseej AI Lab" else ""}</div>
</article>""" for name, role, date, summary in EXPERIENCE)

    def recognition(self, records, heading="h4"):
        return "".join(f'<li><{heading}>{self.copy(name)}</{heading}><p>{self.copy(summary)}</p>' +
                       (f'<a class="text-link" href="{url}">{self.t("عن الفعالية", "Event details") if "hackathon" in url else self.t("عن البرنامج", "Program details")}<span class="sr-only"> · {self.copy(name)}</span></a>' if url else "") +
                       '</li>' for name, summary, url in records)

    def research(self):
        return f"""
    <div class="research">
      <p class="eyebrow">{self.t("بحث · نسخة أولية على arXiv", "Research · arXiv preprint")}</p>
      <h3 lang="en" dir="ltr">{escape(PAPER)}</h3>
      <p>{self.t("مؤلفة مشاركة في دراسة تقارن أنظمة التعرف الضوئي على الحروف في الوثائق العربية والإنجليزية والفرنسية. ساهمت في كتابة المسودة ودمج نتائج التجارب.", "I co-authored a study comparing OCR systems for Arabic, English, and French documents. I contributed to drafting and incorporating experimental results.")}</p>
      <a class="text-link" href="https://arxiv.org/abs/2610.25235">{self.t("قراءة البحث على arXiv", "Read the preprint")}</a>
    </div>"""

    def experience(self):
        return f"""
<section class="section experience">
  <div class="wrap">
    <div class="section-title"><h2>{self.t("الخبرة", "Experience")}</h2></div>
    <div class="jobs">{self.jobs()}</div>{self.research()}
    <div class="recognition"><h3>{self.t("التعليم والتكريم", "Education & recognition")}</h3><ul>{self.recognition(RECOGNITION)}</ul></div>
  </div>
</section>"""

    def case_fields(self, project):
        return shared_case_fields(self, project)

    def case_study(self):
        project = self.project
        alternate = "".join(f'<a class="text-link" href="{self.project_url(other)}">{self.copy(other["name"])}</a>'
                            for other in PROJECTS if other is not project)
        return f"""
<article class="wrap section case-study">
  <div class="case-intro">
    <a class="case-back text-link" href="{self.home}#work">{self.t("جميع الأعمال", "All work")}</a>
    <p class="eyebrow">{self.copy(project["type"])}</p>
    <h1>{self.copy(project["name"])}</h1>
    <p class="case-tagline">{self.copy(project["tagline"])}</p>
    {self.tags(project)}
  </div>
  {self.diagram(project)}
  {self.case_fields(project)}
  <div class="related"><h2>{self.t("دراسات حالة أخرى", "More case studies")}</h2>{alternate}</div>
  <div class="case-signature">{self.logo(cream=False)}</div>
</article>"""

    def render(self):
        name = DISPLAY_NAME[self.en]
        title = f"{self.project['name'][self.en]} · {name}" if self.project else name
        description = (self.project["summary"] if self.project else (
            "خديجة الأنصاري، مهندسة برمجيات في الرياض تعمل على تطبيقات الذكاء الاصطناعي وتطوير البرمجيات وتجربة المستخدم.",
            "Khadija Al-Ansari is a software engineer in Riyadh working across AI applications, software development, and user experience."
        ))[self.en]
        if self.quick:
            title += " · " + self.t("العرض السريع", "Quick view")
            body = render_quick(self)
            theme_color = "#fffaf7"
            enhancements = (
                QUICK_HEAD_SCRIPT +
                f'<link rel="stylesheet" href="{self.asset("quick.css")}?v=13">'
                f'<script defer src="{self.asset("quick.js")}?v=5"></script>'
            )
        elif self.project:
            theme_color = "#180006"
            body = f'{self.header()}<main id="main" tabindex="-1">{self.case_study()}</main>{self.footer()}'
            enhancements = f'<script defer src="{self.asset("site.js")}"></script>'
        else:
            theme_color = "#180006"
            body = render_museum(self)
            enhancements = (
                ENTRY_HEAD_SCRIPT +
                f'<link rel="stylesheet" href="{self.asset("museum.css")}?v=10">'
                f'<link rel="stylesheet" href="{self.asset("project-gallery.css")}?v=5">'
                f'<script defer src="{self.asset("museum.js")}?v=10"></script>'
                f'<script defer src="{self.asset("project-exhibit.js")}"></script>'
                f'<script defer src="{self.asset("museum-scene.js")}?v=6"></script>'
            )
        social_image = f"{BASE_URL}/assets/social-preview.jpg" if BASE_URL else self.asset("social-preview.jpg")
        return f"""<!doctype html>
<html lang="{self.language}" dir="{"ltr" if self.en else "rtl"}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="{theme_color}">
  <meta name="description" content="{escape(description)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="{escape(title)}">
  <meta property="og:description" content="{escape(description)}">
  <meta property="og:image" content="{escape(social_image)}">
  <meta property="og:image:width" content="1000">
  <meta property="og:image:height" content="525">
  <meta name="twitter:card" content="summary_large_image">
  <title>{escape(title)}</title>
  <link rel="icon" href="{self.asset("logo-burgundy-300.webp")}" type="image/webp">
  <link rel="stylesheet" href="{self.asset("site.css")}?v=4">
  {enhancements}
</head>
<body>
{body}
</body>
</html>
"""

    def save(self):
        target = OUT / self.path / "index.html"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(self.render(), encoding="utf-8")


if __name__ == "__main__":
    for language in ("ar", "en"):
        for project in (None, *PROJECTS):
            Page(language, project).save()
        Page(language, quick=True).save()

