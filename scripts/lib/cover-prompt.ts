/**
 * Shared cover-image prompt + generation helper.
 *
 * Design intent: avoid the "all covers look the same" failure with a
 * two-pronged approach.
 *
 * (1) STYLE_VARIANTS is a curated pool of 18 visually-disjoint styles.
 *     Earlier iterations had several near-neighbors (editorial-flat /
 *     isometric-vector / risograph / paper-craft all collapsed into
 *     "flat illustration") which made covers look alike even when the
 *     STYLE id differed. The current set is intentionally one-per
 *     visual world (photoreal / oil / watercolor / pencil / B&W / paper
 *     / low-poly / risograph / collage / art-deco / ukiyo-e / stained
 *     glass / clay / pixel art / embroidery / ink wash / ligne claire /
 *     aerial photo), so even an accidental collision still produces
 *     obvious visual difference.
 *
 * (2) `pickStyle(recentStyles)` does sampling without replacement
 *     against a sliding window. Callers pass the styles used by the
 *     N most-recent neighbouring posts; pickStyle excludes those and
 *     picks from the remainder. With an 18-pool and N=12 there are
 *     always at least 6 styles to choose from.
 *
 * gpt-image-1 also gets an explicit "do not collapse to warm wooden
 * desk" instruction, since its prior was strong enough to override
 * STYLE direction in the previous iteration.
 */

import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import OpenAI from 'openai';
import sharp from 'sharp';

// gpt-image-1 was retired by OpenAI on 2026-10-23; the published replacement
// is gpt-image-2.5-sunburst (or gpt-image-2.5-flare). See OpenAI deprecations.
const IMAGE_MODEL = process.env.OPENAI_IMAGE_MODEL ?? 'gpt-image-2.5-sunburst';
const IMAGE_QUALITY = (process.env.OPENAI_IMAGE_QUALITY ?? 'medium') as
  | 'low'
  | 'medium'
  | 'high'
  | 'auto';

// og:image fallback spec, shared with scripts/generate-og-cover-fallback.ts.
export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;
export const OG_JPEG_QUALITY = 82;

export interface StyleVariant {
  id: string;
  desc: string;
}

export const STYLE_VARIANTS: StyleVariant[] = [
  {
    id: 'photoreal-3d',
    desc: 'photorealistic 3D render with soft cinematic lighting and shallow depth of field — premium editorial photo aesthetic',
  },
  {
    id: 'oil-chiaroscuro',
    desc: 'dramatic chiaroscuro oil painting with one strong directional light source carving deep shadows; visible brush texture, no photorealism',
  },
  {
    id: 'watercolor',
    desc: 'hand-painted watercolor on textured paper, soft pigment bleed and visible brush strokes, cream and dusty-blue palette — no photorealism',
  },
  {
    id: 'pencil-sketch',
    desc: 'detailed pencil sketch on toned paper with crosshatching and realistic graphite shading; monochrome',
  },
  {
    id: 'bw-grain',
    desc: 'high-contrast black-and-white photograph with deliberate film grain, deep shadows and stark whites — no warm tones, almost graphic-novel feel',
  },
  {
    id: 'paper-craft',
    desc: 'paper-craft diorama with layered cut paper, crisp shadow lines, and overhead studio lighting — sculptural three-dimensional feel, not photographic',
  },
  {
    id: 'low-poly-3d',
    desc: 'low-poly 3D render with faceted geometry, matte color blocks and simple ambient occlusion — stylized, no photorealism',
  },
  {
    id: 'risograph',
    desc: 'risograph print aesthetic with slightly misregistered two-color overprint, halftone dot pattern, grainy paper texture — analog feel',
  },
  {
    id: 'collage',
    desc: 'paper collage with cut-out magazine fragments, hand-torn edges, mixed-media texture — eclectic, intentionally imperfect',
  },
  {
    id: 'art-deco',
    desc: 'art deco poster style with strong bilateral symmetry, geometric ornament, and a tight palette of one metallic and one accent color',
  },
  {
    id: 'ukiyo-e',
    desc: 'Japanese ukiyo-e woodblock print style with flat color planes, bold outlines, and characteristic stylization — no photorealism',
  },
  {
    id: 'stained-glass',
    desc: 'stained-glass window with thick black lead lines, luminous jewel-toned panes and light streaming through the glass; the whole scene is built from glass pieces',
  },
  {
    id: 'claymation',
    desc: 'stop-motion clay animation still: hand-sculpted plasticine with visible fingerprints, set inside a fully built miniature environment with practical lighting',
  },
  {
    id: 'pixel-art',
    desc: 'detailed 16-bit pixel art of a busy environment, crisp visible pixels, limited palette and dithered shading, like a background from a classic adventure game',
  },
  {
    id: 'embroidery',
    desc: 'hand-stitched embroidery on linen, visible thread direction, satin stitch and French knots, with the weave of the fabric showing through',
  },
  {
    id: 'ink-wash',
    desc: 'East Asian ink-wash painting on rice paper, loose expressive brushwork, graded black ink with generous empty space and one restrained vermilion accent; no bold outlines',
  },
  {
    id: 'ligne-claire',
    desc: 'Franco-Belgian ligne-claire comic panel with uniform clean outlines, flat natural colors and a richly detailed real-world setting',
  },
  {
    id: 'aerial-photo',
    desc: 'aerial drone photograph looking straight down on a real landscape, with the metaphor told at landscape scale through roads, rivers, fields or harbours',
  },
];

const STYLE_BY_ID: Record<string, StyleVariant> = Object.fromEntries(
  STYLE_VARIANTS.map((s) => [s.id, s])
);

/**
 * Pick a style id, excluding any that appear in `recentStyleIds`.
 * Falls back to the full pool only if every style has been used recently
 * (with N < 18 that should never actually happen).
 */
export function pickStyle(
  recentStyleIds: string[] = [],
  preferredStyleId?: string
): StyleVariant {
  // If the caller pins a specific style (e.g. via frontmatter
  // coverStyle that's been left explicit), honour it — no sampling.
  if (preferredStyleId) {
    const preferred = STYLE_VARIANTS.find((s) => s.id === preferredStyleId);
    if (preferred) return preferred;
  }
  const excluded = new Set(recentStyleIds);
  const available = STYLE_VARIANTS.filter((s) => !excluded.has(s.id));
  const pool = available.length > 0 ? available : STYLE_VARIANTS;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function buildCoverPrompt(
  title: string,
  primaryTag: string,
  recentStyleIds: string[] = [],
  preferredStyleId?: string
): { prompt: string; styleId: string } {
  const style = pickStyle(recentStyleIds, preferredStyleId);
  const prompt = `Create a cover image for an editorial tech blog post.

Article subject: "${title}"
Primary tag: ${primaryTag}

Your job: imagine ONE cohesive scene that is a visual metaphor for THIS
specific subject. Great editorial covers show a concrete moment or
arrangement that surprises the reader. Be specific. Pick a scene that
ONLY makes sense for this subject — if the same image could illustrate
any tech article, it is too generic and you must try again.

Examples of strong editorial scene-thinking (use the IDEA, not the
materials — never echo "wooden / brass / oak / leather / desk lamp"
unless the chosen STYLE for this cover happens to call for that):
- "Query language" → a lighthouse beam picking out one boat in a
  crowded night harbour.
- "Sort/categorise results" → marbles flowing through a tilted tray
  into separated channels.
- "Data migration" → a nautical chart spread out with a sextant,
  compass, and a half-rolled scroll.
- "Security / authentication" → a chained ledger and a row of keys
  hanging on hooks.
- "AI integration" → one teapot pouring into many small cups arranged
  in perfect symmetry.
- "Release notes / changelog" → a row of weathered front doors, one of
  them freshly painted and still wet.
- "Performance / benchmarking" → a stopwatch next to a precision
  balance scale weighing weights.

STYLE for this specific cover: ${style.desc}.
Landscape composition that fills the frame. Treat the STYLE as binding —
do not collapse back into "warm wooden desk with brass props" unless the
chosen style explicitly calls for that.

ABSOLUTE bans (must NOT appear):
- Sheets or stacks of paper, documents, filing cabinets, drawers, index
  cards, folders, funnels, conveyor belts. These already appear on most of
  this site's covers; find a different scene.
- Text, words, letters, numbers, logos, brand marks
- Visible UI / screens / code listings / terminal output
- Vintage CRT monitors
- Domino tiles (unless the article is literally about the domino game)
- Generic "workshop with gears, cables, robot figurine, miniature figure"
- Orange ethernet cables piled on a desk
- Real human faces
- Fruit, vegetables, food, or any edible object (a tech cover is never
  about food)
- A literal object chosen as a pun or homophone of a word in the TITLE
  (e.g. a "date" fruit for a calendar date, a computer mouse for the
  animal, a physical key for a database key). Render the technical IDEA,
  never the wordplay.

The scene must look like a deliberately art-directed cover for one
specific story, not a stock image of "tech stuff".`;
  return { prompt, styleId: style.id };
}

export interface GeneratedCover {
  coverPath: string;
  styleId: string;
}

export async function generateCoverImage(
  client: OpenAI,
  title: string,
  primaryTag: string,
  slug: string,
  coversDir: string,
  recentStyleIds: string[] = [],
  preferredStyleId?: string
): Promise<GeneratedCover | null> {
  const { prompt, styleId } = buildCoverPrompt(title, primaryTag, recentStyleIds, preferredStyleId);
  // Minimal fallback prompt for the last retry: the full editorial prompt is
  // ~2200 chars of meta-instructions, which gpt-image-1 sometimes can't finish
  // ("Premature close"). A short prompt generates reliably.
  const shortStyle = styleDescById(styleId) ?? styleId;
  const shortPrompt = `A ${shortStyle} editorial cover illustration for a technical article titled "${title}". One clear visual metaphor, no text, no letters, no words. Do not show paper documents, filing drawers, funnels or conveyor belts.`;
  console.log(
    `[cover] Calling ${IMAGE_MODEL} (quality=${IMAGE_QUALITY}, style=${styleId}) for "${slug}"`
  );
  try {
    // Retry the image-generation call: gpt-image-1 frequently drops the
    // connection mid-response ("FetchError: Premature close" /
    // ERR_STREAM_PREMATURE_CLOSE), which used to silently leave a post on
    // the fallback gradient cover. Empirically (see the removed
    // scripts/gen-one-cover.ts one-off that salvaged the 2026-06-26 cover)
    // the reliable recipe is: try the full editorial prompt ONCE for best
    // quality when the API is healthy, then fall back fast to the short
    // prompt at 'low' quality and keep retrying — a handful of attempts
    // gets through even when most requests are being cut.
    //
    // Two failure modes are conflated under "Premature close": (a) slow
    // generations from the long ~2200-char prompt getting cut, fixed by the
    // short prompt; (b) transient transport-level resets, fixed only by
    // persistence. Hence: short prompt early + many backed-off attempts.
    const MAX_ATTEMPTS = Number(process.env.COVER_MAX_ATTEMPTS ?? 8);
    const BACKOFF_MS = Number(process.env.COVER_BACKOFF_MS ?? 8000);
    // openai@6's images.generate is overloaded (stream true/false), so
    // ReturnType resolves to the streaming|non-streaming union. We always
    // call with stream:false, so pin the non-streaming response type.
    let result: OpenAI.Images.ImagesResponse | undefined;
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      // Attempt 1: full editorial prompt at the configured quality (best
      // result when the API cooperates). Attempt 2+: short prompt at 'low'
      // quality — smaller generation, smaller b64 body, far less likely to
      // be cut mid-stream, and the recipe the one-off proved out.
      const useShort = attempt >= 2;
      const attemptQuality = attempt === 1 ? IMAGE_QUALITY : 'low';
      const attemptPrompt = useShort ? shortPrompt : prompt;
      try {
        if (attempt > 1) {
          console.log(
            `[cover]   attempt ${attempt}/${MAX_ATTEMPTS} at quality=${attemptQuality}, short prompt`
          );
        }
        result = await client.images.generate({
          model: IMAGE_MODEL,
          prompt: attemptPrompt,
          size: '1536x1024',
          quality: attemptQuality,
          n: 1,
          // openai@6 made images.generate return a union of
          // ImagesResponse | Stream<ImageGenStreamEvent>; pinning stream:false
          // narrows it back to ImagesResponse so result.data is typed.
          stream: false,
        });
        break;
      } catch (genErr) {
        console.warn(
          `[cover]   generate attempt ${attempt}/${MAX_ATTEMPTS} failed for ${slug}:`,
          genErr instanceof Error ? genErr.message : genErr
        );
        if (attempt === MAX_ATTEMPTS) throw genErr;
        console.warn(`[cover]   retrying in ${BACKOFF_MS / 1000}s...`);
        await new Promise((r) => setTimeout(r, BACKOFF_MS));
      }
    }
    const b64 = result!.data?.[0]?.b64_json;
    if (!b64) {
      console.warn(`[cover] No b64_json returned for ${slug}`);
      return null;
    }
    await mkdir(coversDir, { recursive: true });
    // gpt-image-1 returns PNG. We emit two artifacts from the same buffer:
    //   - {slug}.webp (quality 85) — used for actual page rendering; ~10% the
    //     size of an unconverted PNG on the smooth-gradient illustrative
    //     styles this prompt produces.
    //   - {slug}.jpg  — fallback for og:image / twitter:image, since some
    //     social-share preview generators (LinkedIn in particular) don't
    //     handle WebP reliably. Cropped to 1200x630 (the size share cards
    //     render at) and JPEG-encoded — the previous lossless PNG fallback
    //     was ~3 MB per cover and dominated the Pages artifact size.
    // See scripts/convert-covers-to-webp.ts and
    // scripts/generate-og-cover-fallback.ts for the one-time backfills
    // that established this two-artifact pattern.
    const buffer = Buffer.from(b64, 'base64');
    const webpName = `${slug}.webp`;
    const ogName = `${slug}.jpg`;
    await sharp(buffer).webp({ quality: 85 }).toFile(join(coversDir, webpName));
    await sharp(buffer)
      .resize(OG_WIDTH, OG_HEIGHT, { fit: 'cover', position: 'attention' })
      .jpeg({ quality: OG_JPEG_QUALITY, mozjpeg: true })
      .toFile(join(coversDir, ogName));
    console.log(`[cover]   saved -> ${webpName} + ${ogName} (style=${styleId})`);
    return { coverPath: `/covers/${webpName}`, styleId };
  } catch (err) {
    console.warn(`[cover] Generation FAILED for ${slug}:`, err);
    return null;
  }
}

export function styleDescById(id: string): string | undefined {
  return STYLE_BY_ID[id]?.desc;
}
