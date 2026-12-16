import { SEO_TOOL_PAGE_PATHS } from "@/config/seo-pages";

export type ToolDirectoryItem = {
  /** 翻译 key 的稳定标识，对应 home.toolsDirectory.<id>.* 与 footer 文案。 */
  id: string;
  href: string;
};

export type ToolDirectoryGroup = {
  /** 分组翻译 key（home.toolsDirectory.groups.<key> 与 footer.<key>）。 */
  key: string;
  items: ToolDirectoryItem[];
};

/**
 * 全站工具目录（结构化数据）。首页工具卡片区与页脚目录共用，
 * 保证内链与分组一致。每个工具的文案（标题/一句话/要点）走翻译文件
 * home.toolsDirectory.items.<id>，避免硬编码英文。所有条目只链接真实存在、
 * 可索引的英文页面。
 */
export const TOOL_DIRECTORY_GROUPS: ToolDirectoryGroup[] = [
  {
    key: "musicTools",
    items: [
      { id: "aiSongMaker", href: SEO_TOOL_PAGE_PATHS.aiSongMaker },
      { id: "aiTextToSong", href: SEO_TOOL_PAGE_PATHS.aiTextToSong },
      { id: "aiLyricsToSong", href: SEO_TOOL_PAGE_PATHS.aiLyricsToSong },
      {
        id: "royaltyFreeAiMusic",
        href: SEO_TOOL_PAGE_PATHS.royaltyFreeAiMusicGenerator,
      },
      {
        id: "aiGameMusicGenerator",
        href: SEO_TOOL_PAGE_PATHS.aiGameMusicGenerator,
      },
    ],
  },
  {
    key: "lyricsAndNames",
    items: [
      { id: "aiLyricsGenerator", href: SEO_TOOL_PAGE_PATHS.aiLyricsGenerator },
      { id: "rapLyricsGenerator", href: SEO_TOOL_PAGE_PATHS.rapLyricsGenerator },
      { id: "aiRapGenerator", href: SEO_TOOL_PAGE_PATHS.aiRapGenerator },
      {
        id: "aiSongNameGenerator",
        href: SEO_TOOL_PAGE_PATHS.aiSongNameGenerator,
      },
      { id: "albumNameGenerator", href: SEO_TOOL_PAGE_PATHS.albumNameGenerator },
      {
        id: "kpopGroupNameGenerator",
        href: SEO_TOOL_PAGE_PATHS.kpopGroupNameGenerator,
      },
      { id: "rapNameGenerator", href: SEO_TOOL_PAGE_PATHS.rapNameGenerator },
      {
        id: "aiBirthdaySongGenerator",
        href: SEO_TOOL_PAGE_PATHS.aiBirthdaySongGenerator,
      },
      {
        id: "christmasSongGenerator",
        href: SEO_TOOL_PAGE_PATHS.christmasSongGenerator,
      },
      {
        id: "aiParodySongGenerator",
        href: SEO_TOOL_PAGE_PATHS.aiParodySongGenerator,
      },
      { id: "freeLyricsTemplates", href: "/free-ai-lyrics-generator" },
      {
        id: "worldCupSongGenerator",
        href: SEO_TOOL_PAGE_PATHS.worldCupSongGenerator,
      },
    ],
  },
];
