import { BookMarked, BookOpen, Calculator, Camera, Languages, PenLine, Check, ChevronLeft, ChevronRight, CircleHelp, Clapperboard, Compass,
         Dumbbell, Flame, GraduationCap, Highlighter, Layers, Library, Lightbulb, ListChecks, MessagesSquare, Mic, Network, Pause,
         Pin, Play, Plus, RotateCcw, Rocket, Settings, Smartphone, Sprout, Square, Star, Target, TriangleAlert, Trophy,
         Volume2, VolumeX, X } from "lucide-react";

// One line-icon set for the whole app; no emoji used as icons.
const ICONS = {
  answer: ListChecks, mindmap: Network, camera: Camera, myway: Languages, paper: PenLine, back: ChevronLeft, badge: Trophy, book: BookOpen, cards: Layers, check: Check, close: X, comic: MessagesSquare,
  example: Calculator, explorer: Compass, first: Library, flame: Flame, help: CircleHelp, idea: Lightbulb,
  interact: Target, master: Rocket, mic: Mic, mark: Highlighter, next: ChevronRight, pause: Pause, pin: Pin,
  play: Play, plus: Plus, reader: BookMarked, reel: Smartphone, replay: RotateCcw, scholar: GraduationCap, settings: Settings,
  sound: Volume2, mute: VolumeX, sprout: Sprout, star: Star, stop: Square, strong: Dumbbell, video: Clapperboard,
  warn: TriangleAlert,
};
const SOLID = new Set(["play", "pause", "stop"]);

export default function Icon({ name }) {
  const Shape = ICONS[name];
  return <Shape className={SOLID.has(name) ? "icon solid" : "icon"} strokeWidth={2.2} aria-hidden="true" />;
}
