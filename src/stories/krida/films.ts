// Blender Studio's open films, all CC BY. They stand in for a real library in
// every picture of Krida on this page.
import type { ImageMetadata } from "astro";
import charge from "./img/charge.jpg";
import coffee from "./img/coffee.jpg";
import cosmos from "./img/cosmos.jpg";
import hero from "./img/hero.jpg";
import llama from "./img/llama.jpg";
import sintel from "./img/sintel.jpg";
import spring from "./img/spring.jpg";
import sprite from "./img/sprite.jpg";
import wing from "./img/wing.jpg";

export type Film = {
  id: string;
  title: string;
  year: number;
  genres: string;
  line: string;
  words: string;
  art: ImageMetadata;
  /** Where the face or the subject is, so a crop keeps it. */
  focus: string;
};

export const films: Film[] = [
  { id: "spring", title: "Spring", year: 2019, genres: "Animation, Fantasy", line: "A shepherd girl and her dog have to wake the spring.", words: "dog forest shepherd", art: spring, focus: "60% 40%" },
  { id: "sprite", title: "Sprite Fright", year: 2021, genres: "Animation, Horror, Comedy", line: "Teenagers find the mushroom people. The mushroom people have had enough.", words: "mushroom 80s", art: sprite, focus: "50% 40%" },
  { id: "sintel", title: "Sintel", year: 2010, genres: "Animation, Fantasy", line: "A girl crosses the world for the dragon she raised.", words: "dragon scales girl", art: sintel, focus: "50% 40%" },
  { id: "cosmos", title: "Cosmos Laundromat", year: 2015, genres: "Animation, Sci-fi", line: "A sheep with nothing left to lose takes an odd offer.", words: "sheep franck", art: cosmos, focus: "50% 40%" },
  { id: "charge", title: "Charge", year: 2022, genres: "Animation, Action, Sci-fi", line: "An old man, a frozen factory and one battery.", words: "robot battery", art: charge, focus: "50% 40%" },
  { id: "coffee", title: "Coffee Run", year: 2020, genres: "Animation, Comedy", line: "One coffee, and a whole relationship to run through.", words: "short running", art: coffee, focus: "50% 40%" },
  { id: "llama", title: "Caminandes: Llamigos", year: 2016, genres: "Animation, Comedy", line: "Koro the llama meets a penguin who wants the same berry.", words: "llama penguin koro", art: llama, focus: "50% 40%" },
  { id: "wing", title: "Wing It!", year: 2023, genres: "Animation, Comedy", line: "A cat, a dog and a spaceship that shouldn't fly.", words: "cat dog rocket", art: wing, focus: "50% 40%" },
];
