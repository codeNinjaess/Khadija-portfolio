# Design brief · التصفح السريع / Quick Browse

This brief is the shared specification for the developer and `design_reviewer` agents. It covers the Arabic RTL page at `/quick/` and the English LTR page at `/en/quick/`, including their in-page project previews, case studies, and contact controls. The mode switch is in scope as a Quick Browse control. The 3D museum and standalone case-study pages are outside this brief.

Quick Browse uses `portfolio/quick.py`, `portfolio/dist/assets/quick.css`, and `portfolio/dist/assets/quick.js`. Prefer Quick Browse selectors for visual changes. Regenerate both pages with `python -B portfolio/build.py` after editing the template or bilingual content.

## 1. Who this is for

- **Khadija Al-Ansari** is a software engineer in Riyadh who builds AI-enabled software and designs applications and interactive experiences. Games, prototypes, and research show the breadth of that work.
- **Primary audience** is recruiters and hiring managers scanning for roughly 30 seconds. Technical interviewers and potential collaborators can then inspect the work in more depth.
- **Visitor goal** is to identify Khadija and her focus on the first screen, reach Projects directly from the hero, and quickly find the two documented case studies and a way to get in touch (by clicking an email me button that opens a draft gmail message to Khadija's email). The work should answer what was built, who it served, and what Khadija contributed.

## 2. Personality and tone

**Cinematic, precise, playful.** Use the lighting and crop of one strong image to set the mood. Let the typography, spacing, and copy make the technical work easy to scan. Show playfulness through gameplay, interface details, and the occasional offset image. Write in direct, natural Arabic and English. Name the problem, decision, or outcome in plain language and credit team work accurately.

Avoid agency sales copy, generic startup visuals, and effects-heavy gaming menus.

## 3. References

Read these descriptions before designing or reviewing. In a local checkout, the filenames link to images in the ignored [`info source/local inspirations/`](info%20source/local%20inspirations/) folder. The descriptions carry the design intent when the images are unavailable. The palette reference governs color, Reload governs how it is distributed across the page, and the remaining images inform specific components. Use the portfolio’s own imagery in the site. If you need other images, search and download free ones from the web.

| Local image | What it shows | Apply to Quick Browse | Leave out |
|---|---|---|---|
| [the exact color balance and palette I want.jpg](info%20source/local%20inspirations/the%20exact%20color%20balance%20and%20palette%20I%20want.jpg) | Nailtastic Studio app mockups sit against a grayscale room. Red-lit shelving and wine-red manicure photos concentrate the color inside black, gray, and white frames. | Let near-black and light neutrals set the balance. Make deep wine and vivid crimson feel concentrated in the hero portrait, selected details, and actions. | Cosmetic booking controls, photo collages behind copy, tiny labels. |
| [similar overall color tones & distributions.jpg](info%20source/local%20inspirations/similar%20overall%20color%20tones%20%26%20distributions.jpg) | A Reload branding page opens with a red-lit editorial portrait, then switches to a broad off-white body with dark red type and small clusters of red-toned photography. | Open with a strong portrait, give reading sections warm light surfaces, and use the featured work panel as a deliberate return to dark. | Agency slogans, decorative metrics, centered statement after centered statement. |
| [Mobile-first elemnts decsion (no cluttered screens).jpg](info%20source/local%20inspirations/Mobile-first%20elemnts%20decsion%20%28no%20cluttered%20screens%29.jpg) | The `lab.` fashion concept adapts a wide portrait and red block to narrow phone crops. Large type and plenty of white space survive the change. | Recompose the hero for mobile. Keep one focal image, a short introduction, the project action, and a discoverable menu and language switch. | Rotated text, tiny annotation clusters, and unlabeled arrow-only navigation. |
| [projects section UI.jpg](info%20source/local%20inspirations/projects%20section%20UI.jpg) | Three offset folder objects use frosted fronts, visible image layers, and soft cast shadows on a pale dotted background. | Let a project screenshot peek out from a restrained frame or overlap in a featured composition. Keep the project title and action on a stable alignment line. | A file-manager metaphor across the entire grid, decorative folder buttons, and blurred text surfaces. |
| [projects section UI 2.jpg](info%20source/local%20inspirations/projects%20section%20UI%202.jpg) | A compact “My scans” screen shows two columns of translucent folders, each with visible photo edges, a label, and a count. A row of filter chips sits above. | Make the project picker compact and easy to scan. Give each project one recognizable preview and a short, visible label. | Rainbow glows, stock category icons, invented counts, and filters without a real browsing purpose. |
| [projects section horizontal scroll animation.jpg](info%20source/local%20inspirations/projects%20section%20horizontal%20scroll%20animation.jpg) | Playscape centers a large, lit image in a row of angled, partially visible neighbors, with a clear active position on a dark stage. | Let the selected project dominate, keep other project names reachable, and give explicit switches a small directional transition. Keep sideways browsing inside a media strip if used. | Scroll hijacking, a 3D carousel, drag-only navigation, and neon blue or purple as interface colors. |
| [lights and shadows on elements.jpg](info%20source/local%20inspirations/lights%20and%20shadows%20on%20elements.jpg) | Two brick-red lamp-shop screens use soft shadows, darker inset panels, and directional light on the pendant to separate layers. | Use soft, warm shadows where a featured frame or floating menu genuinely sits above another surface. Let imagery supply most of the lighting. | Heavy shadows on every card and low-contrast text over red-on-red surfaces. |
| [angled & disarrayed cards and elments with slight animations.jpg](info%20source/local%20inspirations/angled%20%26%20disarrayed%20cards%20and%20elments%20with%20slight%20animations.jpg) | A Tinkoff ALLGAMES page staggers and tilts floating bank cards against dark panels and bright purple ring shapes. | Try a slight offset or tilt on a secondary screenshot or cover inside a featured panel. Keep the text, reading order, and controls steady. | Neon purple, floating shapes unrelated to the work, and tilted text or hit areas. |
| [use of lively cinametic images throughout sections and smooth transitions.jpg](info%20source/local%20inspirations/use%20of%20lively%20cinametic%20images%20throughout%20sections%20and%20smooth%20transitions.jpg) | Two Douro wine screens pair a close-up crimson pour with a quieter, light product view. The crop and scale shift while the subject and color carry across. | Vary crops and scale from portrait to gameplay to app screens. Keep visual continuity through the same palette and short user-triggered transitions. | Storefront controls, persistent effects, and swipe-only progression. |

## 4. Hard constraints

- **Typography.** Use the existing local Readex Pro for headings, body, and controls in both languages, with existing system fallbacks. Use the available 400–700 weights. Target 14 px for secondary labels, 16–18 px for body, 20–26 px for subheadings, 32–64 px for section titles, and 36–48 px mobile or 64–112 px desktop for the name. Respect user text scaling. Keep English prose around 45–75 characters per line where space allows. Give Arabic generous leading and natural word wrapping. Keep Arabic tracking normal and isolate mixed-direction names, tools, and URLs.
- No section should rely on plain text to portray info. Any text must be within a card, a button, or any design element that breaks the plain text vibe.
- **Palette.** Use these as Quick Browse design tokens. Brand red is the sole interface accent family. Preserve actual colors inside the portrait, gameplay, and product screenshots.

  | Role | Color |
  |---|---|
  | Warm paper / quiet tint / card surface | `#FFFAF7` / `#FAEFF0` / `#FFFDFB` |
  | Main text / secondary text / subtle divider on light | `#261321` / `#685461` / `#E8D8DF` |
  | Dark wine surface / main text / secondary text on dark | `#27091D` / `#FFF8FC` / `#EAD2DF` |
  | Crimson action on light / hover / light red for links and focus on dark | `#B0002A` / `#870020` / `#FF9DAE` |

- **Contrast and states.** Meet WCAG AA for text and essential UI indicators. Use white on solid crimson actions and dark wine text on light red actions. Use the divider color on decorative lines only. Give controls visible hover, focus, selected, and expanded states as applicable. Use a visible focus ring on both surface types. Indicate active state with a positional or visual cue in addition to color.
- **Layout.** Keep the content wrap at `72rem` max with fluid gutters of roughly 16–64 px. Use 8, 16, 24, 32, 48, 64, and 96 px as main spacing steps, with smaller adjustments inside controls. Let content drive columns. Use a two-column hero where it fits, a single-column project index at phone widths, and larger feature media beside supporting copy when space allows. Leave full-width color bands available for section rhythm.
- **Responsive and bilingual.** Verify both languages at 390, 768, and 1440 CSS px wide. No page-level horizontal scrolling, clipped text, or anchor headings hidden behind the sticky header. Keep essential controls reachable by touch and keyboard, with a 44 × 44 CSS px target for primary buttons, menu controls, and tabs. Mirror directional affordances for Arabic and preserve the current hash on language switches. Keep the approved forms **لُقَطة** and **يوني بايتس**.
- **Motion and media.** Keep interface transitions at 160–240 ms, with a 300 ms ceiling. Use color, opacity, or small translations. Any optional hero light cue runs once, stays on the image, and leaves text and controls steady. Honor `prefers-reduced-motion` for effects and scrolling. Media plays on request, with controls, and pauses when its panel is hidden. Keep media usable without WebGL and keep essential content and direct contact links available without JavaScript.

## 5. Auto-fail conditions

- A generic purple or blue gradient drives the hero or UI, or glow washes over text and controls.
- Every section uses the same three-column rounded cards, or repeated centered sections erase the reading hierarchy.
- Decorative stock icons, filler badges, placeholders, fake metrics, or unsupported project claims appear.
- Clipped Arabic, page-level horizontal overflow, or overlapping controls appear at a review width.
- A primary action, menu, project tab, case-study link, language switch, or contact path is broken or inaccessible by keyboard.
- Scroll trapping, required drag gestures, autoplay, or decorative motion persists with reduced motion enabled.

## 6. Page and section requirements

Keep the bilingual single-page structure and stable anchors. Prioritize a direct path to the work from the first screen.

| Order and section | Purpose and requirements |
|---|---|
| 1. Header and hero (`#home`) | Show Khadija’s name, Software Engineer role, one sentence about AI-enabled software and interactive experiences, and one primary **استعرض المشاريع / Explore projects** link to `#work`. Use the existing generated portrait of Khadija at her laptop as the focal artwork, with readable text on a solid surface. Keep LinkedIn and GitHub secondary. Keep the language and mode switches discoverable and the narrow menu compact. |
| 2. Areas of work and About (`#about`) | Give visitors short links to the relevant skill areas. Introduce Khadija, Riyadh, and the work she wants to be recognized for in a short paragraph. Use specific examples where supporting notes add context. |
| 3. Courses & honors (`#training`) | Make course names, awards, and their context scannable in a compact list or aligned rows. |
| 4. Education & experience (`#experience`) | Lead with roles, organizations, and dates, then summarize documented contributions. Keep degree, training, and research easy to find. |
| 5. Projects (`#work`) | Start with the interactive feature, then show the full project index and expandable case studies. Keep the study links distinguishable from the media actions. |
| 6. Skills & tools (`#skills`) | Group AI, software development, and UX skills by what Khadija uses them to do. Keep current learning and the requirements → design → development → testing examples available. |
| 7. Contact and footer (`#contact`) | Give email a clear place beside WhatsApp, LinkedIn, and GitHub. If the form is shown, label the submit action **Open message in email app** in English and use the localized equivalent in Arabic. Keep direct email available. |

**Featured projects.** Keep Majarat Noor, Tamassak, and Luqata. Give the active project one dominant preview and a plainly labeled way to choose the other two. Use real gameplay for Majarat Noor and Tamassak, and meaningful app screens for Luqata. Keep Majarat Noor and Luqata’s case-study actions prominent. Give Tamassak a gameplay action grounded in the existing media.

**Project index.** Each available project needs its name, type, a short description of what it does, and the strongest available evidence or next action. Use actual covers, demos, or project links where they exist. Make ownership and team attribution legible where documented. A project with limited evidence can use a text entry. Show Tamakkan as **قريبًا / Coming soon** with no dead control.

**Case studies.** Preserve direct links to `#study-majarat-noor` and `#study-luqata`. Each study should show the problem, audience, solution, documented contribution, outcome, and credits where available. Include a short flow and real media. Put the strongest evidence near the claim it supports. Keep project status, awards, and outcome claims tied to the bilingual source content.

## 7. Review rubric

Start the local preview from the repository root with `python -m http.server 8000 --directory portfolio/dist`. Capture both Quick Browse routes at 390, 768, and 1440 CSS px. Include the first viewport and the rest of each page. Capture open or selected states where they matter. Test the hero action, mobile menu and Escape behavior, language switching from a deep link, all featured tabs, both case-study links and their overview, flow, and media panels, and the direct contact links. Check keyboard focus and reduced motion separately from screenshots.

| Criterion | A score of 8 or higher means |
|---|---|
| Hierarchy | Within three seconds the first screen communicates name, role, and next action. Every section has an obvious starting point and Projects has clear routes to both case studies. |
| Spacing and rhythm | Section and component spacing follow a repeatable scale. Alignments survive changes in language and viewport. Content has enough separation to scan quickly. |
| Typography | Readex Pro, scale, and weight are consistent. Arabic wraps naturally and mixed-direction text is legible. Labels stay clear at narrow widths. |
| Color | Light surfaces dominate reading sections. Wine and crimson are concentrated where they guide attention. Text and essential states meet the contrast requirements above. |
| Responsiveness | Both languages work at all three widths. The menu, media, text, and controls fit with no page overflow. Touch, keyboard, anchors, and RTL behavior work. |
| Polish | Focus, hover, selection, expansion, and video controls behave predictably. Crops, corners, and shadows feel consistent. Reduced motion and link behavior are verified. |
| Originality | The portrait, project media, and editorial composition make the page recognizable as Khadija’s portfolio and give the visual system a clear point of view. |

**PASS requires all seven scores to be 8 or higher, no auto-fail conditions, and completion of the required checks. Otherwise issue REVISE.** Mark any unverified checks explicitly and include evidence for failures.

## 8. Reviewer output

1. **Scores table** with criterion, score from 1–10, and concise evidence. Identify language, viewport width, and section or state where a finding is visible.
2. **Up to five prioritized fixes.** For each, name the route and section, element, observed issue, and exact change or measurable acceptance check. Report any additional auto-fails that affect the verdict.
3. **Verdict** as `PASS` or `REVISE`, with the decisive issue or any required check that could not be completed. Review the running page and leave implementation edits to the developer.

## 9. Lessons learned

- The local design rationale identifies a useful division of labor. Cinematic lighting belongs in the opening image and project media, while light, warm surfaces make detailed work easier to read.
- Strong Latin letter spacing does not carry over to Arabic. Use scale, weight, and line breaks to give both scripts equal emphasis.
- After each review, append confirmed lessons with the route, language, width or state, and the change that resolved the issue.
- Round 1, `/en/quick/` at 768 and 1440 px. Keep “Al-Ansari” together when the name spans two lines. The full name still fits on one line at 390 px.
- Round 1, `/quick/` at 390 px. Reduce the mode switch’s horizontal padding so the Arabic label stays on one line with a 44 px target.
- Round 1, `/quick/#contact` and `/en/quick/#contact`. The labeled Gmail compose action pre-fills the same recipient as the adjacent direct email link.
- Round 2, both languages at 390 px. Escape returns keyboard focus to the menu toggle. Keyboard activation of the Gmail action opens the addressed compose URL in a new tab.
