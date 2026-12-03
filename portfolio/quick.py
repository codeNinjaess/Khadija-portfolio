"""Render the standard, scrollable portfolio from the museum’s bilingual content."""
from html import escape

from content import COMPLETED_COURSES, EMAIL, GITHUB, LEARNING, LINKEDIN, PHASES, RECOGNITION, WHATSAPP
from museum import BRANCHES, PROCESS_DISPLAYS
from project_gallery import EXHIBITS, RESOURCES, WALLS, asset_list, cover_for, local_asset

FEATURED = ("majarat-noor", "tamassak", "luqata")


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
            images = ''.join(f'<img src="{local_asset(page, path)}" alt="{title} · {index}" loading="lazy" decoding="async">'
                             for index, path in enumerate(files, 1))
            view = f'<div class="quick-gallery" tabindex="0" role="region" aria-label="{title}">{images}</div>'
        media.append(f'<details class="quick-media"><summary>{page.copy(label)}</summary>{view}</details>')
    return ''.join(media)


def switcher(page, label, panels):
    controls = ''.join(f'<button type="button" aria-controls="{panel}">{page.copy(title)}</button>'
                       for panel, title, _ in panels)
    contents = ''.join(f'<div class="quick-panel" id="{panel}" data-panel>{body}</div>'
                       for panel, _, body in panels)
    return f"""<div class="quick-switcher" data-switcher>
  <div class="quick-tablist" data-switcher-controls aria-label="{escape(label)}" hidden>{controls}</div>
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
        visual = f'<img src="{local_asset(page, cover)}" alt="{escape(name[page.en])}" loading="lazy" decoding="async">' if cover else ""
        if media_kind == "video" and files:
            source = files[0]
            preview = source.with_name(source.stem + "-poster.webp")
            poster = f' poster="{local_asset(page, preview)}"' if preview.is_file() else ""
            visual = f'<video controls playsinline preload="none"{poster} src="{local_asset(page, source)}" aria-label="{escape(label[page.en])}"></video>'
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
        action = (f'<a class="quick-button" href="#study-{slug}">{t("استكشف دراسة الحالة", "Explore case study")}</a>'
                  if case else "")
        panels.append((f"preview-{slug}", name, f"""
<div class="quick-feature quick-feature-{slug}">
  <div class="quick-feature-visual">{visual}</div>
  <div class="quick-feature-copy"><p class="quick-label">{copy(kind)}</p><h3>{copy(name)}</h3><p>{copy(summary)}</p>{action}</div>
</div>"""))
    label = t("مشاريع مختارة", "Featured projects")
    return f'<div class="quick-showcase" id="featured"><h3>{label}</h3>{switcher(page, label, panels)}</div>'


def project_study(page, case):
    t, copy = page.t, page.copy
    slug = case["slug"]
    title = copy(case["name"])
    overview = ("نظرة عامة", "Overview")
    flow = ("مسار الاستخدام", "User flow") if slug == "luqata" else ("مسار اللعب", "Gameplay flow")
    media = ("الوسائط", "Media")
    steps = ''.join(f'<li>{copy(step)}</li>' for step in case["flow"])
    panels = (
        (f"study-{slug}-overview", overview, f'<h4 class="quick-panel-title">{copy(overview)}</h4>{page.case_fields(case)}'),
        (f"study-{slug}-flow", flow, f'<h4 class="quick-panel-title">{copy(flow)}</h4><ol class="quick-flow">{steps}</ol><p>{copy(case["details"][4])}</p>'),
        (f"study-{slug}-media", media, f'<h4 class="quick-panel-title">{copy(media)}</h4>{project_media(page, slug)}'),
    )
    return f"""<details class="quick-study" id="study-{slug}">
  <summary><strong>{title}</strong><span>{copy(case['tagline'])}</span></summary>
  <div class="quick-study-body">{switcher(page, t("أقسام دراسة الحالة", "Case study sections"), panels)}</div>
</details>"""


def project_card(page, slug):
    t, copy = page.t, page.copy
    if slug == "tamakkan":
        return f"""<article class="quick-card quick-project quick-locked" id="{slug}">
  <div class="quick-project-copy"><p class="quick-label">{t("قريبًا", "Coming soon")}</p><h3>{t("تمكّن", "Tamakkan")}</h3></div>
</article>"""
    name, kind, summary, case = EXHIBITS[slug]
    cover = cover_for(slug)
    image = f'<div class="quick-project-cover"><img src="{local_asset(page, cover)}" alt="" loading="lazy" decoding="async"></div>' if cover else ""
    action = ""
    if case:
        action = f'<a class="quick-text-action" href="#study-{slug}">{t("دراسة الحالة", "Case study")}</a>'
    elif slug in FEATURED:
        action = f'<a class="quick-text-action" href="#preview-{slug}">{t("عرض اللعبة", "View gameplay")}</a>'
    else:
        media = project_media(page, slug)
        if media:
            action = f'<details class="quick-project-previews"><summary>{t("عرض الوسائط", "View media")}</summary>{media}</details>'
    return f"""<article class="quick-card quick-project quick-project-{slug}" id="{slug}">
  {image}<div class="quick-project-copy">
    <p class="quick-label">{copy(kind)}</p><h3>{copy(name)}</h3><p>{copy(summary)}</p>{page.tags(case) if case else ""}{action}
  </div>
</article>"""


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
    courses = ''.join(f'<li><h3>{copy(course)}</h3></li>' for course in COMPLETED_COURSES)
    projects = ''.join(project_card(page, slug) for _, _, slugs in WALLS for slug in slugs)
    studies = ''.join(project_study(page, EXHIBITS[slug][3]) for slug in FEATURED if EXHIBITS[slug][3])
    skills = ''.join(f'<article class="quick-card" id="{slug}"><h3>{copy(title)}</h3><p>{copy(summary)}</p>' +
                     tags(f'<bdi lang="en" dir="ltr">{escape(tool)}</bdi>' for tool in tools) + '</article>'
                     for slug, title, summary, tools, *_ in BRANCHES)
    process = ''.join(f'<article class="quick-card"><h3>{copy(title)}</h3><p>{copy(example)}</p>' +
                      tags(copy(line) for line in lines) + '</article>'
                      for (title, example), (lines, _) in zip(PHASES, PROCESS_DISPLAYS, strict=True))
    education = (RECOGNITION[0], RECOGNITION[-1])
    channels = f'<a href="{LINKEDIN}" lang="en">LinkedIn</a><a href="{GITHUB}" lang="en">GitHub</a>'
    return f"""
<a class="skip" href="#main">{t("انتقل إلى المحتوى", "Skip to content")}</a>
<div class="quick-page">
  <header class="quick-header">
    <div class="quick-wrap quick-header-inner">
      <a class="quick-brand" href="#home">{page.logo(cream=False)}</a>
      {nav}
      <div class="quick-header-actions">
        <a class="quick-switch" href="{page.home}">{t("وضع التنقل في المعرض", "Gallery navigation mode")}</a>
        <a class="quick-language" data-quick-language href="{switch}" lang="{other}" hreflang="{other}" dir="auto">{"العربية" if page.en else "English"}</a>
        <details class="quick-menu" data-quick-menu>
          <summary><span class="quick-menu-icon" aria-hidden="true"></span><span class="sr-only">{t("القائمة الرئيسية", "Main menu")}</span></summary>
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
            <h1 id="quick-title">{name}</h1>
            <p>{t("أطوّر حلولًا برمجية توظّف الذكاء الاصطناعي، وأصمّم تطبيقات وتجارب تفاعلية.", "I build software with AI and design applications and interactive experiences.")}</p>
          </div>
          <div class="quick-hero-links"><a class="quick-button" href="#work">{t("استعرض المشاريع", "Explore projects")}</a>{channels}</div>
        </div>
        <div class="quick-portrait">
          <img src="{page.asset('hero-mobile-560.webp')}" srcset="{page.asset('hero-mobile-560.webp')} 560w, {page.asset('hero-mobile-1122.webp')} 1122w" sizes="(max-width: 44rem) min(96vw, 512px), min(53vw, 608px)" width="560" height="700" fetchpriority="high" alt="{t('صورة مولّدة لخديجة الأنصاري تعمل على حاسوبها', 'Generated portrait of Khadija Al-Ansari working on her laptop')}">
        </div>
      </div>
    </section>
    <nav class="quick-strip" aria-label="{t('مجالات العمل', 'Areas of work')}"><div class="quick-wrap">
      {''.join(f'<a href="#{slug}">{copy(title)}</a>' for slug, title, *_ in BRANCHES)}
    </div></nav>
    <section class="quick-section" id="about" aria-labelledby="quick-about">
      <div class="quick-wrap quick-about">
        <div><h2 id="quick-about">{t("عنّي", "About me")}</h2>
          <p>{t("أنا خديجة الأنصاري، مهندسة برمجيات في الرياض. أعمل على تطبيقات الذكاء الاصطناعي وتطوير البرمجيات وتجربة المستخدم.", "I’m Khadija Al-Ansari, a software engineer in Riyadh working across AI applications, software development, and user experience.")}</p></div>
        <div class="quick-about-notes">{''.join(f'<article><h3>{copy(title)}</h3><p>{copy(summary)}</p></article>' for _, title, summary, *_ in (BRANCHES[0], BRANCHES[2]))}</div>
      </div>
    </section>
    <section class="quick-section quick-tint" id="training" aria-labelledby="quick-training">
      <div class="quick-wrap">
        <h2 id="quick-training">{t("الدورات والتكريمات", "Courses & honors")}</h2>
        <ul class="quick-credentials quick-grid">{courses}{page.recognition(RECOGNITION[1:-1], heading="h3")}</ul>
      </div>
    </section>
    <section class="quick-section" id="experience" aria-labelledby="quick-experience">
      <div class="quick-wrap">
        <h2 id="quick-experience">{t("التعليم والخبرات", "Education & experience")}</h2>
        <div class="quick-experience-grid">
          <div class="quick-jobs">{page.jobs()}</div>
          <div>
            <ul class="quick-credentials quick-education">{page.recognition(education, heading="h3")}</ul>{page.research()}
          </div>
        </div>
      </div>
    </section>
    <section class="quick-section quick-tint" id="work" aria-labelledby="quick-work">
      <div class="quick-wrap">
        <h2 id="quick-work">{t("المشاريع", "Projects")}</h2>
        {showcase(page)}
        <h3 class="quick-subheading">{t("جميع المشاريع", "All projects")}</h3>
        <div class="quick-grid quick-projects">{projects}</div>
        <h3 class="quick-subheading">{t("دراسات الحالة", "Case studies")}</h3>
        <div class="quick-studies">{studies}</div>
      </div>
    </section>
    <section class="quick-section" id="skills" aria-labelledby="quick-skills">
      <div class="quick-wrap">
        <h2 id="quick-skills">{t("المهارات والأدوات", "Skills & tools")}</h2>
        <div class="quick-grid">{skills}</div>
        <details class="quick-learning"><summary>{t("ما أتعلمه", "What I’m learning")}</summary><p>{copy(LEARNING)}</p></details>
        <h3 class="quick-process-title">{t("كيف أعمل", "How I work")}</h3>
        <div class="quick-process">{process}</div>
      </div>
    </section>
    <section class="quick-section quick-tint" id="contact" aria-labelledby="quick-contact">
      <div class="quick-wrap">
        <h2 id="quick-contact">{t("تواصل معي", "Contact me")}</h2>
        <div class="quick-contact-grid">
          <div class="quick-contact-info">
            <p>{t("للفرص المهنية والتعاون، يسعدني التواصل معك.", "I’d love to hear from you about opportunities and collaborations.")}</p>
            <p>{t("الرياض، السعودية", "Riyadh, Saudi Arabia")}</p>
            <a href="mailto:{EMAIL}" lang="en" dir="ltr">{EMAIL}</a>
            <div class="quick-contact-links"><a href="{WHATSAPP}" lang="en">WhatsApp</a>{channels}</div>
          </div>
          <form class="quick-form" data-contact-form data-email="{EMAIL}" hidden>
            <label>{t("الاسم", "Name")}<input name="name" autocomplete="name" required></label>
            <label>{t("البريد الإلكتروني", "Email")}<input name="email" type="email" autocomplete="email" dir="ltr" required></label>
            <label>{t("الرسالة", "Message")}<textarea name="message" rows="4" required></textarea></label>
            <button class="quick-button" type="submit">{t("فتح الرسالة في تطبيق البريد", "Open message in email app")}</button>
          </form>
        </div>
      </div>
    </section>
  </main>
  <footer class="quick-footer"><div class="quick-wrap"><a href="#home">{page.logo(cream=False)}</a><p>{name}</p></div></footer>
</div>"""
