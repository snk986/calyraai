export const SEO_TOOL_PAGE_PATHS = {
  aiSongMaker: "/ai-song-maker",
  aiTextToSong: "/ai-text-to-song",
  aiLyricsToSong: "/ai-lyrics-to-song",
  aiLyricsGenerator: "/ai-lyrics-generator",
  aiBirthdaySongGenerator: "/ai-birthday-song-generator",
  royaltyFreeAiMusicGenerator: "/royalty-free-ai-music-generator",
  worldCupSongGenerator: "/world-cup-song-generator",
  christmasSongGenerator: "/christmas-song-generator",
  aiRapGenerator: "/ai-rap-generator",
  rapLyricsGenerator: "/rap-lyrics-generator",
  aiParodySongGenerator: "/ai-parody-song-generator",
  aiSongNameGenerator: "/ai-song-name-generator",
  albumNameGenerator: "/album-name-generator",
  kpopGroupNameGenerator: "/kpop-group-name-generator",
  rapNameGenerator: "/rap-name-generator",
  aiGameMusicGenerator: "/ai-game-music-generator",
} as const;

export type SeoToolPageKey = keyof typeof SEO_TOOL_PAGE_PATHS;

export const SEO_TOOL_PAGE_KEYS = Object.keys(
  SEO_TOOL_PAGE_PATHS,
) as SeoToolPageKey[];
