"""Render the standard, scrollable portfolio from the museum’s bilingual content."""
import re
from html import escape
from urllib.parse import quote

from content import COMPLETED_COURSES, EMAIL, EXPERIENCE, GITHUB, LINKEDIN, PHASES, RECOGNITION, WHATSAPP
from museum import BRANCHES, PROCESS_DISPLAYS
from project_gallery import EXHIBITS, RESOURCES, WALLS, asset_list, cover_for, local_asset

FEATURED = ("majarat-noor", "tamassak", "luqata")
ARABIC_DIGITS = str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩")
# Logos downloaded from each organization's own website, keyed by the English name used in content.py.
ORG_LOGOS = {"Naseej AI Lab": "naseej", "Arees": "arees", "King Saud University": "ksu", "KAUST Academy": "kaust"}
# Honors documented alongside a project in content.py.
HONOR_PROJECTS = {"Second place · AtharTech": "tamassak"}


def org_logo(page, organization):
    key = ORG_LOGOS.get(organization[1])
    if not key:
        return ""
    return (f'<span class="quick-org-logo quick-org-logo-{key}"><img src="{page.asset(f"orgs/{key}.webp")}" alt="" '
            f'loading="lazy" decoding="async"></span>')


def tags(items):
    return '<ul class="quick-tags">' + ''.join(f'<li>{item}</li>' for item in items) + '</ul>'


def project_media(page, slug):
    media = []
    for _, label, kind, pattern in RESOURCES.get(slug, ()):
        files = asset_list(slug, pattern)
        if not files:
            continue
        title = escape(label[page.en])
        if kind == "video":
            source = files[0]
            poster = source.with_name(source.stem + "-poster.webp")
            poster_attr = f' poster="{local_asset(page, poster)}"' if poster.is_file() else ""
            view = (f'<video controls playsinline preload="none"{poster_attr} '
                    f'src="{local_asset(page, source)}" aria-label="{title}"></video>')
        else:
            view = gallery(page, title, files)
        media.append(f'<section class="quick-inline-resource"><h6>{page.copy(label)}</h6>{view}</section>')
    return ''.join(media)


def gallery(page, title, files):
    """One photo at a time: a swipeable scroll-snap strip, with previous/next buttons added by quick.js."""
    t = page.t
    total = len(files)
    images = ''.join(f'<img src="{local_asset(page, path)}" alt="{title} · {index}" loading="lazy" decoding="async">'
                     for index, path in enumerate(files, 1))
    if total < 2:
        return f'<div class="quick-gallery quick-gallery-single">{images}</div>'
    controls = carousel_controls(page, t("الصورة السابقة", "Previous photo"), t("الصورة التالية", "Next photo"))
    return f"""<div class="quick-gallery" data-carousel role="group" aria-roledescription="{t('عرض صور', 'carousel')}" aria-label="{title}">
  <div class="quick-gallery-track" data-carousel-track tabindex="0" aria-label="{title}">{images}</div>
  {controls}
</div>"""


def carousel_controls(page, previous, following, count=True):
    back, forward = ("→", "←") if not page.en else ("←", "→")
    counter = '<p class="quick-gallery-count" data-carousel-count aria-live="polite"></p>' if count else '<span></span>'
    return f"""<div class="quick-gallery-controls" data-carousel-controls hidden>
    <button type="button" class="quick-gallery-step" data-carousel-step="-1" aria-label="{previous}"><span aria-hidden="true">{back}</span></button>
    {counter}
    <button type="button" class="quick-gallery-step" data-carousel-step="1" aria-label="{following}"><span aria-hidden="true">{forward}</span></button>
  </div>"""


def tool_uses(page, slug, tools, project_slugs):
    """Chips for each tool; a tool links to the projects whose own copy names it (enhanced into buttons by quick.js)."""
    chips, panels = [], []
    for index, tool in enumerate(tools):
        pattern = re.compile(r"(?<![\w#])" + re.escape(tool) + r"(?![\w#])", re.IGNORECASE)
        uses = []
        for project in project_slugs:
            if project not in EXHIBITS:
                continue
            name, kind, summary, case = EXHIBITS[project]
            text = " ".join((name[1], kind[1], summary[1], " ".join(case["tags"]) if case else ""))
            if pattern.search(text):
                cover = cover_for(project)
                thumb = f'<img src="{local_asset(page, cover)}" alt="" loading="lazy" decoding="async">' if cover else ""
                uses.append(f'<a href="#{project}">{thumb}<span>{page.copy(name)}</span></a>')
        label = f'<bdi lang="en" dir="ltr">{escape(tool)}</bdi>'
        if uses:
            panel = f"{slug}-tool-{index}"
            chips.append(f'<li data-tool-panel="{panel}">{label}</li>')
            panels.append(f'<p class="quick-tool-uses" id="{panel}" hidden><span class="quick-tool-uses-label">{page.t("استخدمتها في", "Used in")}</span>{"".join(uses)}</p>')
        else:
            chips.append(f'<li>{label}</li>')
    return f'<ul class="quick-tags">{"".join(chips)}</ul>{"".join(panels)}'


def timeline(page):
    t, copy = page.t, page.copy
    degree_name, degree_summary, _ = RECOGNITION[0]
    degree = tuple(text.rsplit(" · ", 1) for text in degree_summary)
    items = [(role, organization, date, summary) for organization, role, date, summary in EXPERIENCE]
    items.append(((degree[0][0], degree[1][0]), degree_name, (degree[0][1], degree[1][1]), None))
    entries = []
    for index, (role, organization, date, summary) in enumerate(items, 1):
        body = f'<div class="quick-timeline-body" id="timeline-{index}" data-timeline-body><p>{copy(summary)}</p></div>' if summary else ""
        entries.append(f"""<li class="quick-timeline-item">
  {org_logo(page, organization)}<p class="quick-job-date">{copy(date)}</p>
  <h4 data-timeline-heading><span class="quick-timeline-role">{copy(role)}</span><span class="quick-job-organization">{copy(organization)}</span></h4>{body}
</li>""")
    return f'<ol class="quick-timeline" data-timeline>{"".join(entries)}</ol>'


def honors(page):
    t, copy = page.t, page.copy
    cards = []
    for name, summary, url in RECOGNITION[1:-1]:
        project = HONOR_PROJECTS.get(name[1])
        cover = cover_for(project) if project else None
        thumb = f'<img class="quick-honor-thumb" src="{local_asset(page, cover)}" alt="" loading="lazy" decoding="async">' if cover else ""
        link = (f'<a href="{url}">{t("عن الفعالية", "Event details") if "hackathon" in url else t("عن البرنامج", "Program details")}'
                f'<span class="sr-only"> · {copy(name)}</span></a>') if url else ""
        cards.append(f'<li><details class="quick-honor"><summary>{thumb}<h4>{copy(name)}</h4><span class="quick-honor-icon" aria-hidden="true"></span></summary>'
                     f'<div class="quick-honor-body"><p>{copy(summary)}</p>{link}</div></details></li>')
    return f'<ul class="quick-honors">{"".join(cards)}</ul>'



def switcher(page, label, panels, *, heading=""):
    controls = ''.join(f'<button type="button" aria-controls="{panel}">{page.copy(title)}</button>'
                       for panel, title, _ in panels)
    contents = ''.join(f'<div class="quick-panel" id="{panel}" data-panel>{body}</div>'
                       for panel, _, body in panels)
    return f"""<div class="quick-switcher" data-switcher>
  <div class="quick-switcher-heading">
    {heading}<div class="quick-tablist" data-switcher-controls aria-label="{escape(label)}" hidden>{controls}</div>
  </div>
  {contents}
</div>"""


def showcase(page):
    t, copy = page.t, page.copy
    panels = []
    for slug in FEATURED:
        name, kind, summary, case = EXHIBITS[slug]
        cover = cover_for(slug)
        _, label, media_kind, pattern = RESOURCES[slug][0]
        files = asset_list(slug, pattern)
        layers = ""
        visual = f'<img src="{local_asset(page, cover)}" alt="{escape(name[page.en])}" loading="lazy" decoding="async">' if cover else ""
        if media_kind == "video" and files:
            source = files[0]
            preview = source.with_name(source.stem + "-poster.webp")
            poster = f' poster="{local_asset(page, preview)}"' if preview.is_file() else ""
            visual = f'<video controls playsinline preload="none"{poster} src="{local_asset(page, source)}" aria-label="{escape(label[page.en])}"></video>'
            alternate = asset_list(slug, "part-2-poster.webp")
            backing = alternate[0] if alternate else cover
            if backing:
                layers = f'<img class="quick-feature-backdrop" src="{local_asset(page, backing)}" alt="" loading="lazy" decoding="async">'
        elif slug == "luqata":
            samples = (
                ("screen-07.webp", ("بلاغ فقد في تطبيق لُقَطة", "Lost item report in Luqata")),
                ("screen-09.webp", ("المطابقات المقترحة في تطبيق لُقَطة", "Suggested matches in Luqata")),
            )
            screens = ''.join(
                f'<img src="{local_asset(page, path)}" alt="{escape(description[page.en])}" loading="lazy" decoding="async">'
                for filename, description in samples for path in asset_list(slug, filename)
            )
            if screens:
                visual = f'<div class="quick-feature-screens">{screens}</div>'
        action = ""
        if case:
            action = f'<a class="quick-button" href="#study-{slug}">{t("استكشف دراسة الحالة", "Explore case study")}<span class="quick-direction" aria-hidden="true">→</span></a>'
        elif media_kind == "video" and files:
            action = f'<button class="quick-button quick-play" type="button" data-play-feature hidden>{t("شغّل لقطات اللعبة", "Play gameplay")}</button>'
        panels.append((f"preview-{slug}", name, f"""
<div class="quick-feature quick-feature-{slug}">
  <div class="quick-feature-art">{layers}<div class="quick-feature-visual">{visual}</div></div>
  <div class="quick-feature-copy"><p class="quick-label">{copy(kind)}</p><h4>{copy(name)}</h4><p>{copy(summary)}</p>{action}</div>
</div>"""))
    label = t("مشاريع مختارة", "Featured projects")
    return f'<div class="quick-showcase" id="featured">{switcher(page, label, panels, heading=f"<h3>{label}</h3>")}</div>'


def study_flow(page, case):
    label = ("مسار الاستخدام", "User flow") if case["slug"] == "luqata" else ("مسار اللعب", "Gameplay flow")
    steps = ''.join(f'<li>{page.copy(step)}</li>' for step in case["flow"])
    body = f'<ol class="quick-flow">{steps}</ol><p class="quick-flow-note">{page.copy(case["details"][4])}</p>'
    return label, body


def project_details(page, slug, case):
    t, copy = page.t, page.copy
    study = f"study-{slug}"
    content = []
    if case:
        flow, flow_body = study_flow(page, case)
        content.append(f"""<p class="quick-inline-tagline" id="{study}" data-project-route>{copy(case["tagline"])}</p>
<section class="quick-inline-section" id="{study}-overview" data-project-route><h5>{t("نظرة عامة", "Overview")}</h5>{page.case_fields(case)}</section>
<section class="quick-inline-section" id="{study}-flow" data-project-route><h5>{copy(flow)}</h5>{flow_body}</section>""")
    media = project_media(page, slug)
    if media:
        route = f' id="{study}-media" data-project-route' if case else ""
        content.append(f'<section class="quick-inline-section"{route}><h5>{t("الوسائط", "Media")}</h5>{media}</section>')
    return f'<div class="quick-inline-details">{"".join(content)}</div>' if content else ""


def project_card(page, slug):
    t, copy = page.t, page.copy
    if slug == "tamakkan":
        return f"""<article class="quick-project quick-locked" id="{slug}">
  <div class="quick-project-copy"><h4 id="quick-project-title-{slug}">{t("تمكّن", "Tamakkan")}</h4><p class="quick-label">{t("قريبًا", "Coming soon")}</p></div>
</article>"""
    name, kind, summary, case = EXHIBITS[slug]
    cover = cover_for(slug)
    image = f'<div class="quick-project-cover"><img src="{local_asset(page, cover)}" alt="" loading="lazy" decoding="async"></div>' if cover else ""
    action = ""
    if case:
        action = f'<a class="quick-text-action" href="#study-{slug}">{t("دراسة الحالة", "Case study")}</a>'
    elif slug in FEATURED:
        action = f'<a class="quick-text-action" href="#preview-{slug}">{t("عرض اللعبة", "View gameplay")}</a>'
    actions = f'\n  <div class="quick-project-actions">{action}</div>' if action else ""
    return f"""<article class="quick-project quick-project-{slug}" id="{slug}">
  <div class="quick-project-entry{" quick-project-with-cover" if cover else ""}">{image}
    <div class="quick-project-heading"><h4 id="quick-project-title-{slug}">{copy(name)}</h4><p class="quick-label">{copy(kind)}</p></div>
    <div class="quick-project-copy"><p>{copy(summary)}</p>{page.tags(case) if case else ""}</div>
  </div>{actions}{project_details(page, slug, case)}
</article>"""


def project_folders(page, slugs):
    folders = []
    for slug in slugs:
        coming_soon = slug == "tamakkan"
        if coming_soon:
            name = ("تمكّن", "Tamakkan")
            kind = ("قريبًا", "Coming soon")
        else:
            name, kind, *_ = EXHIBITS[slug]
        cover = None if coming_soon else cover_for(slug)
        artwork = f'<img src="{local_asset(page, cover)}" alt="" loading="lazy" decoding="async">' if cover else ""
        folders.append(f"""<a class="quick-folder" href="#{slug}">
    <span class="quick-folder-art" aria-hidden="true">{artwork}</span>
    <span class="quick-folder-front"><strong>{page.copy(name)}</strong><span>{page.copy(kind)}</span></span>
  </a>""")
    label = page.t("تصفّح المشاريع", "Browse projects")
    return f"""<nav class="quick-project-organizer" aria-label="{label}">
  <h3 class="quick-wrap">{label}</h3>
  <div class="quick-folders" tabindex="0">{''.join(folders)}</div>
</nav>"""


def render_quick(page):
    t, copy = page.t, page.copy
    sections = (
        ("about", ("عنّي", "About")), ("training", ("الدورات والتكريمات", "Courses & honors")),
        ("experience", ("التعليم والخبرات", "Education & experience")), ("work", ("المشاريع", "Projects")),
        ("skills", ("المهارات", "Skills")), ("contact", ("تواصل", "Contact")),
    )
    nav_links = ''.join(f'<a href="#{slug}">{copy(label)}</a>' for slug, label in sections)
    nav = f'<nav data-section-nav aria-label="{t("التنقّل الرئيسي", "Main navigation")}">{nav_links}</nav>'
    other = "ar" if page.en else "en"
    switch = page.url("quick/" if page.en else "en/quick/")
    name = t("خديجة الأنصاري", "Khadija Al-Ansari")
    hero_name = 'Khadija <span class="quick-surname">Al-Ansari</span>' if page.en else name
    courses = ''.join(f'<li><span class="quick-course-index" aria-hidden="true">{t(str(index).translate(ARABIC_DIGITS), str(index))}</span><h4>{copy(course)}</h4></li>'
                      for index, course in enumerate(COMPLETED_COURSES, 1))
    project_slugs = sorted((slug for _, _, slugs in WALLS for slug in slugs), key=lambda slug: slug == "tamakkan")
    projects = ''.join(project_card(page, slug) for slug in project_slugs)
    skills = ''.join(f'<article class="quick-skill" id="{slug}"><div><h3>{copy(title)}</h3><p>{copy(summary)}</p></div>'
                     f'<div class="quick-skill-tools">{tool_uses(page, slug, tools, project_slugs)}</div></article>'
                     for slug, title, summary, tools, *_ in BRANCHES)
    steps = ''.join(f'<button type="button" data-carousel-goto="{index}"><span aria-hidden="true">{page.t(str(index + 1).translate(ARABIC_DIGITS), str(index + 1))}</span>{copy(title)}</button>'
                    for index, (title, _) in enumerate(PHASES))
    process = ''.join(f'<li><h4>{copy(title)}</h4><p>{copy(example)}</p>' +
                      tags(copy(line) for line in lines) + '</li>'
                      for (title, example), (lines, _) in zip(PHASES, PROCESS_DISPLAYS, strict=True))
    channels = f'<a href="{LINKEDIN}" lang="en" dir="ltr">LinkedIn</a><a href="{GITHUB}" lang="en" dir="ltr">GitHub</a>'
    return f"""
<a class="skip" href="#main">{t("انتقل إلى المحتوى", "Skip to content")}</a>
<div class="quick-page">
  <header class="quick-header" data-on-hero>
    <div class="quick-wrap quick-header-inner">
      <a class="quick-brand" href="#home">{page.logo(cream=False)}<img class="quick-brand-on-dark" src="{page.asset('logo-cream-300.webp')}" alt="" width="300" height="111"></a>
      {nav}
      <div class="quick-header-actions">
        <a class="quick-switch" href="{page.home}">{t("المعرض ثلاثي الأبعاد", "3D Museum")}</a>
        <a class="quick-language" data-quick-language href="{switch}" lang="{other}" hreflang="{other}" dir="auto">{"العربية" if page.en else "English"}</a>
        <details class="quick-menu" data-quick-menu>
          <summary><span class="quick-menu-icon" aria-hidden="true"></span><span class="quick-menu-label">{t("القائمة", "Menu")}</span></summary>
          {nav}
        </details>
      </div>
    </div>
  </header>
  <main id="main" tabindex="-1">
    <section class="quick-hero" id="home" aria-labelledby="quick-title">
      <div class="quick-wrap quick-hero-inner">
        <div class="quick-hero-copy">
          <div class="quick-intro">
            <p class="quick-role">{t("مهندسة برمجيات", "Software engineer")}</p>
            <h1 id="quick-title">{hero_name}</h1>
            <p>{t("أطوّر حلولًا برمجية توظّف الذكاء الاصطناعي، وأصمّم تطبيقات وتجارب تفاعلية.", "I build software with AI and design applications and interactive experiences.")}</p>
          </div>
          <div class="quick-hero-links">
            <a class="quick-button" href="#work">{t("استعرض المشاريع", "Explore projects")}<span class="quick-hero-arrow" aria-hidden="true">→</span></a>
            <div class="quick-hero-socials">{channels}</div>
          </div>
        </div>
        <picture class="quick-portrait">
          <source media="(min-width: 65rem)" srcset="{page.asset('hero-desktop-960.webp')} 960w, {page.asset('hero-desktop-1672.webp')} 1672w" sizes="min(72vw, 54rem)" width="960" height="540">
          <img src="{page.asset('hero-mobile-560.webp')}" srcset="{page.asset('hero-mobile-560.webp')} 560w, {page.asset('hero-mobile-1122.webp')} 1122w" sizes="(max-width: 44rem) 91vw, 47vw" width="560" height="700" fetchpriority="high" alt="{t('صورة مولّدة لخديجة الأنصاري تعمل على حاسوبها', 'Generated portrait of Khadija Al-Ansari working on her laptop')}">
        </picture>
      </div>
    </section>
    <section class="quick-section" id="about" aria-labelledby="quick-about">
      <div class="quick-wrap">
        <nav class="quick-areas" aria-label="{t('مجالات العمل', 'Areas of work')}">
          {''.join(f'<a href="#{slug}" data-area="{slug}">{copy(title)}<span class="quick-direction" aria-hidden="true">→</span></a>' for slug, title, *_ in BRANCHES)}
        </nav>
        <div class="quick-about">
          <div class="quick-about-intro">
            <div class="quick-about-visual" aria-hidden="true"><img src="{page.asset('hero-desktop-960.webp')}" alt="" width="960" height="540" loading="lazy" decoding="async"></div>
            <h2 id="quick-about">{t("عنّي", "About me")}</h2>
            <p>{t("أنا خديجة الأنصاري، مهندسة برمجيات في الرياض. أعمل على تطبيقات الذكاء الاصطناعي وتطوير البرمجيات وتجربة المستخدم.", "I’m Khadija Al-Ansari, a software engineer in Riyadh working across AI applications, software development, and user experience.")}</p>
          </div>
          <div class="quick-about-notes">{''.join(f'<article data-area="{slug}"><h3>{copy(title)}</h3><p>{copy(summary)}</p></article>' for slug, title, summary, *_ in BRANCHES)}</div>
        </div>
      </div>
    </section>
    <section class="quick-section quick-tint" id="training" aria-labelledby="quick-training">
      <div class="quick-wrap">
        <h2 id="quick-training">{t("الدورات والتكريمات", "Courses & honors")}</h2>
        <div class="quick-training">{switcher(page, t("الدورات والتكريمات", "Courses & honors"), (
            ("training-courses", ("الدورات", "Courses"), f'<ul class="quick-courses">{courses}</ul>'),
            ("training-honors", ("التكريمات", "Honors"), honors(page)),
        ))}</div>
      </div>
    </section>
    <section class="quick-section" id="experience" aria-labelledby="quick-experience">
      <div class="quick-wrap">
        <h2 id="quick-experience">{t("التعليم والخبرات", "Education & experience")}</h2>
        <div class="quick-jobs">
          <h3>{t("المسيرة", "Timeline")}</h3>
          {timeline(page)}
        </div>
        <div class="quick-experience-grid">
          <div class="quick-education">
            <h3>{t("التدريب", "Training")}</h3>
            {org_logo(page, RECOGNITION[-1][0])}
            <ul class="quick-credentials">{page.recognition(RECOGNITION[-1:])}</ul>
          </div>
          {page.research().strip()}
        </div>
      </div>
    </section>
    <section class="quick-section quick-tint" id="work" aria-labelledby="quick-work">
      <div class="quick-wrap">
        <h2 id="quick-work">{t("المشاريع", "Projects")}</h2>
        {showcase(page)}
      </div>
      {project_folders(page, project_slugs)}
      <div class="quick-wrap">
        <h3 class="quick-subheading" data-project-index-heading>{t("جميع المشاريع", "All projects")}</h3>
        <div class="quick-projects">{projects}</div>
        <dialog class="quick-project-dialog" data-project-dialog>
          <div class="quick-project-dialog-toolbar">
            <button type="button" class="quick-project-close" data-project-close autofocus>{t("إغلاق", "Close")}<span aria-hidden="true">×</span></button>
          </div>
          <div class="quick-project-dialog-content" data-project-dialog-content></div>
        </dialog>
      </div>
    </section>
    <section class="quick-section" id="skills" aria-labelledby="quick-skills">
      <div class="quick-wrap">
        <h2 id="quick-skills">{t("المهارات والأدوات", "Skills & tools")}</h2>
        <p class="quick-skill-hint" data-skill-hint hidden>{t("اختر أداة لترى المشاريع التي استخدمتها فيها.", "Select a tool to see the projects where I used it.")}</p>
        <div class="quick-skills">{skills}</div>
        <div class="quick-workflow">
          <h3>{t("كيف أعمل", "How I work")}</h3>
          <div class="quick-stepper" data-carousel role="group" aria-roledescription="{t('خطوات', 'stepper')}" aria-label="{t('كيف أعمل', 'How I work')}">
            <div class="quick-stepper-steps" data-carousel-gotos hidden>{steps}</div>
            <ol class="quick-process" role="list" data-carousel-track tabindex="0">{process}</ol>
            {carousel_controls(page, t("الخطوة السابقة", "Previous step"), t("الخطوة التالية", "Next step"), count=False)}
          </div>
        </div>
      </div>
    </section>
    <section class="quick-section quick-tint" id="contact" aria-labelledby="quick-contact">
      <div class="quick-wrap">
        <div class="quick-contact-grid">
          <div class="quick-contact-info">
            <h2 id="quick-contact">{t("تواصل معي", "Contact me")}</h2>
            <p>{t("للفرص المهنية والتعاون، يسعدني التواصل معك.", "I’d love to hear from you about opportunities and collaborations.")}</p>
            <p class="quick-contact-location">{t("الرياض، السعودية", "Riyadh, Saudi Arabia")}</p>
            <div class="quick-email-links">
              <a class="quick-button" data-send-email href="https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to={quote(EMAIL, safe='')}" target="_blank" rel="noopener noreferrer">{t("راسلني عبر Gmail", "Email me via Gmail")}</a>
              <div class="quick-email-row"><a href="mailto:{EMAIL}" lang="en" dir="ltr">{EMAIL}</a><button type="button" class="quick-copy" data-copy-email="{EMAIL}" data-copied="{t("تم النسخ", "Copied")}" hidden>{t("نسخ البريد", "Copy email")}</button></div>
            </div>
            <div class="quick-contact-links"><a href="{WHATSAPP}" lang="en" dir="ltr">WhatsApp</a>{channels}</div>
          </div>
          <div class="quick-contact-visual" aria-hidden="true">
            <div class="quick-envelope">
              <div class="quick-letter">
                <img src="{page.asset('logo-burgundy-300.webp')}" alt="" width="300" height="111" loading="lazy" decoding="async">
                <span></span><span></span><span></span>
              </div>
              <div class="quick-envelope-pocket"></div>
              <span class="quick-seal"><img src="{page.asset('logo-cream-300.webp')}" alt="" width="300" height="111" loading="lazy" decoding="async"></span>
            </div>
          </div>
        </div>
      </div>
    </section>
  </main>
  <footer class="quick-footer">
    <div class="quick-wrap quick-footer-grid">
      <div class="quick-footer-identity">
        <span aria-hidden="true">{page.logo(cream=True)}</span>
        <p class="quick-footer-name">{name}</p>
        <p>{t("مهندسة برمجيات · الرياض", "Software engineer · Riyadh")}</p>
      </div>
      <nav class="quick-footer-nav" aria-label="{t("أقسام الصفحة", "Page sections")}">{nav_links}</nav>
      <div class="quick-footer-links">
        <a href="mailto:{EMAIL}" lang="en" dir="ltr">{EMAIL}</a>
        <a href="{LINKEDIN}" lang="en" dir="ltr">LinkedIn</a>
        <a href="{GITHUB}" lang="en" dir="ltr">GitHub</a>
        <a href="{WHATSAPP}" lang="en" dir="ltr">WhatsApp</a>
        <a href="{page.home}">{t("المعرض ثلاثي الأبعاد", "3D Museum")}</a>
      </div>
    </div>
    <div class="quick-wrap quick-footer-bottom">
      <a href="#home">{t("العودة إلى الأعلى", "Back to top")}<span aria-hidden="true">↑</span></a>
    </div>
  </footer>
</div>"""
