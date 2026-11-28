// Fase C — Pustaka musik latar bawaan untuk undangan.
// Pemilik undangan memilih preset dari daftar ini (URL tersimpan ke
// content.musicUrl) atau mengisi URL MP3 sendiri. File contoh memakai
// SoundHelix (bebas dipakai untuk demonstrasi).
export interface MusicPreset {
  id: string;
  label: string;
  url: string;
}

export const MUSIC_LIBRARY: MusicPreset[] = [
  { id: "piano-romantis", label: "Piano Romantis", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3" },
  { id: "akustik-hangat", label: "Akustik Hangat", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3" },
  { id: "orkestra-lembut", label: "Orkestra Lembut", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3" },
  { id: "gitar-senja", label: "Gitar Senja", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3" },
  { id: "biola-syahdu", label: "Biola Syahdu", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3" },
  { id: "melodi-ceria", label: "Melodi Ceria", url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3" },
];
