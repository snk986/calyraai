import type { RelatedTool } from "@/components/seo/related-tools";
import { SEO_TOOL_PAGE_PATHS } from "@/config/seo-pages";

export const royaltyFreeHref =
  SEO_TOOL_PAGE_PATHS.royaltyFreeAiMusicGenerator;
export const aiLyricsGeneratorHref = SEO_TOOL_PAGE_PATHS.aiLyricsGenerator;
export const freeLyricsGeneratorHref = "/free-ai-lyrics-generator";
export const aiRapGeneratorHref = SEO_TOOL_PAGE_PATHS.aiRapGenerator;
export const aiParodyGeneratorHref = SEO_TOOL_PAGE_PATHS.aiParodySongGenerator;
export const aiBirthdayGeneratorHref =
  SEO_TOOL_PAGE_PATHS.aiBirthdaySongGenerator;
export const aiSongNameGeneratorHref = SEO_TOOL_PAGE_PATHS.aiSongNameGenerator;
export const albumNameGeneratorHref = SEO_TOOL_PAGE_PATHS.albumNameGenerator;
export const kpopGroupNameGeneratorHref =
  SEO_TOOL_PAGE_PATHS.kpopGroupNameGenerator;
export const rapNameGeneratorHref = SEO_TOOL_PAGE_PATHS.rapNameGenerator;
export const aiGameMusicGeneratorHref =
  SEO_TOOL_PAGE_PATHS.aiGameMusicGenerator;

export const relatedTools: RelatedTool[] = [
  {
    label: "AI Song Name Generator",
    href: aiSongNameGeneratorHref,
    description:
      "Generate original song title ideas from a theme, mood, and genre.",
  },
  {
    label: "Album Name Generator",
    href: albumNameGeneratorHref,
    description:
      "Generate original album title ideas for your next record or project.",
  },
  {
    label: "K-Pop Group Name Generator",
    href: kpopGroupNameGeneratorHref,
    description:
      "Generate original K-pop group name ideas that do not copy any real group.",
  },
  {
    label: "Rap Name Generator",
    href: rapNameGeneratorHref,
    description:
      "Generate original rap stage names that do not copy any real artist.",
  },
  {
    label: "AI Game Music Generator",
    href: aiGameMusicGeneratorHref,
    description:
      "Create original game soundtracks from a mood, scene, or genre.",
  },
  {
    label: "Royalty-Free AI Music Generator",
    href: royaltyFreeHref,
    description:
      "Create songs you can use in YouTube videos, podcasts, games, and ads according to your plan and terms.",
  },
  {
    label: "AI Lyrics Generator",
    href: aiLyricsGeneratorHref,
    description:
      "Write complete song lyrics from a topic, mood, or title, then turn them into a full song.",
  },
  {
    label: "Free Lyrics to Song Templates",
    href: freeLyricsGeneratorHref,
    description:
      "Browse ready-made lyrics with matched styles and turn them into a song without starting from scratch.",
  },
  {
    label: "AI Rap Generator",
    href: aiRapGeneratorHref,
    description:
      "Generate original rap songs with a topic, flow, beat, and vocal style you choose.",
  },
  {
    label: "AI Parody Song Generator",
    href: aiParodyGeneratorHref,
    description:
      "Create funny, original parody songs from your own idea without copying any existing song.",
  },
  {
    label: "AI Birthday Song Generator",
    href: aiBirthdayGeneratorHref,
    description:
      "Make a personalized birthday song with a name, a memory, and a music style.",
  },
];
