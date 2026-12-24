# AI-DLC state: SEO preview (review only)

**Branch:** `cursor/seo-preview-guides-2576`  
**Status:** Built and verified on this branch. **Not published.** Stop before launch (no merge to `main`, no live deploy).

## Intent

Give Salim Heyaime a reviewable SEO preview: short program-grounded guide pages, accurate JSON-LD, `llms.txt`, Instagram link for Coach Salim (`@coachsalimheyaime`), and sitemap entries. Live achallengetomove.com must stay unchanged until explicit launch approval and Attorney wording review.

## Units

| ID | Deliverable | Notes |
|----|-------------|-------|
| U1 | `/guides/` hub | Lists three guides; matches existing `page-simple` layout |
| U2 | `/guides/training-5k-to-half-marathon/` | Answers "5K to half marathon" style searches; links to 5K to Half Marathon app |
| U3 | `/guides/walking-to-your-first-5k/` | Grounded in Walk to 5K / 5K ladder app |
| U4 | `/guides/30-day-whole-food-plan-basics/` | Grounded in 30-Day Whole Food Plan app |
| U5 | JSON-LD | `Article` + `BreadcrumbList` on each guide; `ItemList` on hub; `Organization.sameAs` includes Instagram on home |
| U6 | `/llms.txt` | Site summary and links to public marketing URLs |
| U7 | Instagram | Footer link on home and guide pages to https://www.instagram.com/coachsalimheyaime/ |
| U8 | `sitemap.xml` | New guide URLs + `/llms.txt` not required in sitemap (not HTML); guides added |
| U9 | Internal links | Home footer "Guides"; one in-copy link from each related program page |
| U10 | Meta Pixel | Stays dormant (empty `PIXEL_ID`); `/guides/` paths added to allowlist for future only |

## Verification (completed on branch)

- [x] Guide pages render with shared site chrome (header, footer, styles)
- [x] No em dash or en dash in new copy (checked)
- [x] No new medical claims, testimonials, or workforcewellness.co links
- [x] Entity name "Coach Salim Heyaime LLC" in footers
- [x] Desktop and mobile screenshots of new pages (attached in PR / agent artifacts)
- [x] Internal links and back links resolve locally
- [x] `sitemap.xml` includes new guide paths
- [x] `main` not merged; live site not updated by this agent

## Out of scope (this preview)

- Attorney pre-launch copy review
- Google Search Console or sitemap resubmit
- Merge, production deploy, DNS, Meta Pixel activation

## GSC note

The mistyped submission `sitemap.xmlsitemap.xml` is a Search Console history item, not a repo file. Repository `sitemap.xml` is unchanged except for new guide URLs on this branch.