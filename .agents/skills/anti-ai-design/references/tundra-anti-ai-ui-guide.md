# Anti-AI UI Guide (Tundra AI Labs)

> Source: `https://tundraailabs.com/ui-guide`

A checklist for user interfaces that look like a person made them, not a language model. It's the visual companion to the Anti-AI Writing Style Guide, which covers the copy. Every item is a pattern that gives away generated work, paired with the fix. Use it as a design review, or hand it to the agent building your site so it has decisions to make instead of defaults to fall back on.

The one idea behind the whole list: **make decisions.** Generated sites look generated because nobody chose anything, and every default left standing is another tell. A pattern in its stock form (default palette, default geometry, dropped in with no system around it) reads as generated. The same pattern with a real choice behind it (an off-default palette, a custom treatment, coherence with the rest of the page) reads as craft. That's the test when you're unsure whether something is a problem.

---

## Layout

- **No feature-tile grids.** The most recognizable generated block is 3 or 4 identical cards in a row, each with a small icon, a bold subheader, and two lines of blurb. If features need listing, use a ledger, a table, prose, or an honest asymmetric layout. A logo marquee or a plain row of text badges is fine; the tell is the repeated icon-plus-subheader-plus-blurb card.
- **No pill tags scattered around.** Fully rounded badge chips (`"New"`, `"Beta"`, `"AI-Powered"`, category tags) sprinkled across a page. One is a design choice; a page full of them is a pattern.
- **No announcement pill above the hero.** The `"Now in public beta ->"` capsule floating over the `h1` is the canonical generated hero opener. Drop it.
- **No tiny all-caps mini headers either.** A small uppercase word or phrase with a leading dot and a thin trailing rule, sitting above a heading (`"· FOR EARLY-STAGE FOUNDERS"`), is the pill's close cousin. Repeating it above every section (`FOR OPERATORS`, `WHY ARIES`, `THE PROBLEM`) is worse. Use an actual heading, normal prose, or nothing.
- **No template skeleton.** The stock sequence is hero, logo strip, Features, How It Works (three numbered steps), Testimonials, Pricing (three tiers, middle one highlighted), FAQ accordion, `"Ready to get started?"` banner, footer. Reorder or drop sections and name them for your actual product instead of stamping out the template.
- **No redundant sections.** If deleting a section changes nothing, it was written to fill a template slot. Cut it.
- **Don't repeat the kicker-headline-blurb pattern section after section.** Tiny label, oversized headline, two-line paragraph, repeat. Even without cards, that stacked rhythm reads as generated as the feature grid.
- **Don't turn every thought into its own section.** Not every idea needs a headline, card, banner, or stat block built around it. Some things should just be prose.
- **Make the hero match the body.** When the headline promises something the sections never deliver, each part was generated without knowledge of the others.
- **No stock CTA pair.** `"Get Started"` next to `"Learn More"` (or Start Free, Book a Demo, Try It Now, Join the Waitlist). Name the actual action.

## UI copy tells

Visual design and copy rhythm compound each other. A custom layout can still feel generated if it's full of clipped fragments, fake profundity, generic slogans, or repeated kicker/headline/blurb structures.

- **Don't use choppy prose as a design device.** A page of 3-to-6-word headlines and sentence fragments feels generated even with custom CSS.
- **Skip isolated slogan fragments.** `"Built differently."` `"Work smarter."` A standalone fragment dropped between sections is the UI version of the one-word punch sentence.
- **Don't lean on rhetorical questions in a hero.** `"What if your software actually understood your business?"` State the answer instead of asking it.
- **No faux-insight hero copy.** `"The future of X is already here,"` `"A quieter shift is underway."` Lines that manufacture profundity instead of explaining anything.
- **Watch AI-favored vocabulary in UI copy too.** *Shape, reshape, quietly, silently, real* (as an intensifier), *friction, clarity, momentum, unlock, seamless.* Say what the thing actually does.
- **More slogans than explanation is a tell.** Fewer headlines and more specific prose usually reads more human.
- **Use specific section titles.** `"Built for you"` and `"Everything you need"` tell the reader nothing; say what's actually in the section.
- **Apply the writing guide's reframe ban to UI copy too.** No `"It's not X. It's Y."`, `"X, not Y."`, or `"More than just X."` in headlines, cards, or CTAs.
- **Don't over-explain an obvious point.** Make it and move on.
- **Watch for copy/layout symmetry.** Three equally long blurbs, three stats, three testimonials, all with the same cadence, is as mechanical as the feature grid.

## Styling

- **No gradient washes.** Large blue-to-purple gradient backgrounds and gradient-clipped headline text are the default decoration of generated UI. If you want a gradient, make it a real choice, not the two-stop indigo-to-purple default.
- **Skip the indigo/violet accent range.** It's the statistical center of AI color taste. Watch the fallbacks too: teams that avoid indigo tend to drift to emerald green or a warm amber/cream palette, which are becoming defaults of their own. Pick a color for a reason.
- **Go easy on neon glow and glassmorphism.** Unmotivated glowing shadows or blur halos around buttons and cards (especially on dark backgrounds) and frosted-glass backdrop-blur panels are both common generated tells. Use them deliberately or not at all.
- **Don't ship default typography.** Inter, Geist, and Space Grotesk are the overused generated font trio. Same goes for untouched shadcn defaults: lucide icons, `text-muted-foreground` tokens, the signature shadcn button classes. And watch the `"warmth"` reflex of dropping an italic Instrument Serif word into a sans-serif headline, as in `"Ship *beautiful* products faster."`
- **No colored borders on cards.** A colored left or top border on an otherwise plain white card, repeated across a grid or pricing table, is one of the most recognizable tells.
- **No emoji as icons, nav items, or bullets.** Emoji standing in for real icons anywhere on the page reads as generated. Use an icon set, or nothing.
- **No decorative 1-2-3 step numbers.** A numbered `01 / 02 / 03` sequence stamped on something that isn't actually an ordered process. Numbers earn their place only when the section is a genuine sequence.
- **Don't hide the page behind scroll animations.** If every section is invisible until a scroll-triggered reveal, the page is a blank sheet in any static capture. Animate deliberately.
- **No `"Built with ❤️"` footer.** It ships with every template. Write your own.

## Imagery

- **No AI-rendered illustration.** The waxy plastic-smooth look, oversaturated dreamlike lighting, and isometric 3D renders with the telltale sheen.
- **No garbled text in images.** Illustrations with almost-words and mangled letterforms are a dead giveaway; image generators can't render text.
- **No unfinished edges.** Objects melting into each other, wrong-geometry hands and devices, decoration trailing off into noise.
- **Keep illustration style consistent.** Clashing styles across one page read as separate prompts, not art direction.
- **Write real alt text.** Content images labeled `"hero image"`, `"screenshot"`, or nothing at all suggest images a generator slotted in.
- **No fake product screenshots.** Mocked-up UI with placeholder data, impossible metrics, or charts whose numbers don't add up.
- **No stock persona testimonials.** The too-tidy trio of three five-star quotes, initial-only avatars, one persona per continent.
- **No invented social proof.** A five-logo press strip and a `"Loved by 240,000+ users"` badge on a site with nothing to back it up.

## Scaffolding and provenance

- **Don't ship on a builder's deploy domain.**
- **Strip builder artifacts from the HTML.**
- **Remove `lovable-tagger` from the build.**
- **Replace the scaffold favicon.** A favicon still pointing at `/vite.svg`, or a builder's own icon, proves nobody touched the defaults.
- **Have real legal pages** when shipping commercial flows, with zero `[Company Name]` placeholders.
