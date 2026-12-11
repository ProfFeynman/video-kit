// A music plan for ElevenLabs Music, built from a video's own sections so the
// track changes where the picture does. Each section runs from its `from`
// frame to the next one's (the last to `end`), and must last at least 3 s.
// `pnpm sound <video>` sends it. Read docs/SOUND.md first: the model has
// habits worth knowing (it ends early if you ask for an ending, and it makes
// every section about as loud as the last).
// No imports: Node runs this file directly.

const FPS = 60;

type Section = { name: string; from: number; positive: string[]; negative?: string[] };

export const musicPlan = ({ global, avoid, sections, end }: { global: string[]; avoid: string[]; sections: Section[]; end: number }) => ({
  model_id: "music_v1",
  composition_plan: {
    positive_global_styles: global,
    negative_global_styles: avoid,
    sections: sections.map((s, i) => ({
      section_name: s.name,
      positive_local_styles: s.positive,
      negative_local_styles: s.negative ?? [],
      duration_ms: Math.round((((sections[i + 1]?.from ?? end) - s.from) / FPS) * 1000),
      lines: [],
    })),
  },
});
