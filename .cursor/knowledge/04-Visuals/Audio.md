---
tags: [visuals, audio]
---

# Audio

Live booth audio under `client/public/assets/audio/`:

| ID | File | Behavior |
|----|------|----------|
| `audio-bgm` | `background_audio.mp3` | Looping BGM (`GameAudio.startBgm`), volume ~0.38 |
| `audio-bullet` | `bullet.wav` | One-shot on each `Bullet` spawn, volume ~0.08 + light detune |

Wired via `client/src/audio/GameAudio.ts`. Preload on Menu/Game. First pointer/key unlocks WebAudio (autoplay policy), then BGM starts and keeps looping across scenes.

Booth floor is loud — keep defaults moderate; add a mute control later if needed.

## Related

- [[Asset-Registry]]
- [[Art-Direction]]
