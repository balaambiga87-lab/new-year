Put your uploaded audio files in this folder (supported: .mp3, .wav, .ogg, .m4a).

Example:
  public/music/my-song.mp3

Then update config/personal.ts:
  music: {
    type: "audio",
    audioUrl: "/music/my-song.mp3",
    title: "Our Song",
    artist: "Optional Artist Name",
  },
