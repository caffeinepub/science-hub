import {
  Activity,
  Atom,
  BookOpenCheck,
  Bookmark,
  ChevronLeft,
  Dna,
  Download,
  FileSignature,
  FileText,
  Filter,
  FlaskConical,
  HelpCircle,
  History,
  Home,
  Image as ImageIcon,
  Library,
  ListChecks,
  Loader2,
  MessageSquare,
  PenTool,
  Search,
  Share2,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useActor } from "./hooks/useActor";

// ---------------------------------------------------------------------------
// TYPES
// ---------------------------------------------------------------------------
interface Note {
  id: number;
  title: string;
  subject: string;
  classLevel: string;
  category: string;
  author: string;
  coverImage: string;
  content: string;
}

interface AiSearchState {
  loading: boolean;
  result: string | null;
  error: string | null;
  visible: boolean;
}

interface AiTutorData {
  loading: boolean;
  result: string;
  type: string | null;
  error: string | null;
}

// ---------------------------------------------------------------------------
// GEMINI
// ---------------------------------------------------------------------------
const GEMINI_API_KEY = (import.meta.env.VITE_GEMINI_API_KEY as string) || "";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;

async function fetchWithRetry(
  url: string,
  options: RequestInit,
  maxRetries = 3,
): Promise<Response> {
  let delay = 1000;
  for (let i = 0; i <= maxRetries; i++) {
    try {
      const response = await fetch(url, options);
      if (response.ok) return response;
      if (response.status !== 429 && response.status < 500) return response;
    } catch (e) {
      if (i === maxRetries) throw e;
    }
    if (i < maxRetries) {
      await new Promise((res) => setTimeout(res, delay));
      delay *= 2;
    }
  }
  throw new Error("Maximum retries reached.");
}

async function callGemini(prompt: string): Promise<string> {
  const response = await fetchWithRetry(GEMINI_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
    }),
  });
  if (!response.ok) throw new Error("API error");
  const data = await response.json();
  return (
    data.candidates?.[0]?.content?.parts?.[0]?.text || "No response generated."
  );
}

// ---------------------------------------------------------------------------
// CONSTANTS
// ---------------------------------------------------------------------------
const CLASSES = ["Class 6", "Class 7", "Class 8", "Class 9", "Class 10"];

const SUBJECTS = [
  {
    name: "Physics",
    icon: <Atom size={18} />,
    colorClass: "text-blue-700 bg-blue-50 border-blue-200",
  },
  {
    name: "Chemistry",
    icon: <FlaskConical size={18} />,
    colorClass: "text-orange-700 bg-orange-50 border-orange-200",
  },
  {
    name: "Biology",
    icon: <Dna size={18} />,
    colorClass: "text-emerald-700 bg-emerald-50 border-emerald-200",
  },
];

const CATEGORIES = [
  { name: "Handwritten Notes", icon: <PenTool size={20} /> },
  { name: "Printed Notes", icon: <FileText size={20} /> },
  { name: "Important Diagrams", icon: <ImageIcon size={20} /> },
  { name: "Important Activities", icon: <Activity size={20} /> },
  { name: "Important Questions", icon: <HelpCircle size={20} /> },
  { name: "Previous Year Questions", icon: <History size={20} /> },
  { name: "Sample Papers", icon: <FileSignature size={20} /> },
];

const MOCK_NOTES: Note[] = [
  {
    id: 1,
    title: "Light: Reflection and Refraction — Complete Chapter",
    subject: "Physics",
    classLevel: "Class 10",
    category: "Printed Notes",
    author: "Science Hub Team",
    coverImage:
      "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&q=80&w=800",
    content:
      "Reflection of Light\nThe bouncing back of light rays from a highly polished surface like a mirror is called reflection of light.\n\nLaws of Reflection:\n1. The angle of incidence is equal to the angle of reflection.\n2. The incident ray, the reflected ray, and the normal at the point of incidence, all lie in the same plane.\n\nSpherical Mirrors\nMirrors whose reflecting surface is curved are called spherical mirrors.\n- Concave Mirror: Reflecting surface is curved inwards.\n- Convex Mirror: Reflecting surface is curved outwards.\n\nRefraction of Light\nThe bending of light when it passes from one medium to another is called refraction. It happens because the speed of light changes in different media.",
  },
  {
    id: 2,
    title: "The Fundamental Unit of Life: Cell Structure Diagrams",
    subject: "Biology",
    classLevel: "Class 9",
    category: "Important Diagrams",
    author: "Prof. Sharma",
    coverImage:
      "https://images.unsplash.com/photo-1530026405186-ed1f139313f8?auto=format&fit=crop&q=80&w=800",
    content:
      "This document contains the critical diagrams needed for Class 9 Biology Chapter 5.\n\n1. Plant Cell Diagram\nKey labels required: Cell wall, Cell membrane, Chloroplast, Large central vacuole, Nucleus, Mitochondria, Cytoplasm.\n\n2. Animal Cell Diagram\nKey labels required: Cell membrane, Nucleus, Mitochondria, Endoplasmic Reticulum (Rough and Smooth), Golgi apparatus, Lysosomes.\n\n3. Prokaryotic vs Eukaryotic Cell\nA comparative diagram showing the absence of a defined nuclear region (nucleoid) in prokaryotes versus the well-defined nucleus in eukaryotes.",
  },
  {
    id: 3,
    title: "Chemical Reactions and Equations — Topper's Copy",
    subject: "Chemistry",
    classLevel: "Class 10",
    category: "Handwritten Notes",
    author: "Topper's Archive",
    coverImage:
      "https://images.unsplash.com/photo-1603126859595-8e28f11d13f5?auto=format&fit=crop&q=80&w=800",
    content:
      "What is a Chemical Reaction?\nThe process in which new substances with new properties are formed from one or more substances is called a Chemical Reaction.\nExample: Digestion of food, Rusting of iron.\n\nChemical Equation\nThe symbolic representation of a chemical reaction using symbols and formulae is known as a chemical equation.\nExample: Mg + O2 → MgO\n\nBalancing Chemical Equations\nLaw of Conservation of Mass: Mass can neither be created nor destroyed in a chemical reaction.\nTherefore, the number of atoms of each element must be equal on both sides of the equation.\nBalanced: 2Mg + O2 → 2MgO",
  },
  {
    id: 4,
    title: "Force and Laws of Motion — Last 5 Years PYQ",
    subject: "Physics",
    classLevel: "Class 9",
    category: "Previous Year Questions",
    author: "Exam Prep Team",
    coverImage:
      "https://images.unsplash.com/photo-1636466497217-26a8cbeaf0aa?auto=format&fit=crop&q=80&w=800",
    content: `Compilation of questions asked in previous years' examinations.\n\nQ1. State Newton's second law of motion. (2019)\nAnswer: The rate of change of momentum of an object is directly proportional to the applied unbalanced force in the direction of the force.\n\nQ2. Distinguish between mass and weight. (2020)\nAnswer: Mass is the amount of matter in an object (constant everywhere). Weight is the force of gravity acting on an object (changes with location).\n\nQ3. Explain why a passenger is pushed backward when a bus starts suddenly. (2021)\nAnswer: This happens due to the inertia of rest. The lower part of the body comes in motion with the bus, but the upper part tends to remain at rest.`,
  },
  {
    id: 5,
    title: "Acids, Bases and Salts — Lab Activities",
    subject: "Chemistry",
    classLevel: "Class 10",
    category: "Important Activities",
    author: "Lab Manual",
    coverImage:
      "https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?auto=format&fit=crop&q=80&w=800",
    content: `Activity 2.1: Indicators and their color changes.\nObjective: To observe the color change of different indicators with acids and bases.\nMaterials: HCl, NaOH, Litmus solution (red and blue), Phenolphthalein, Methyl orange.\nObservation: Acids turn blue litmus red. Bases turn red litmus blue. Phenolphthalein remains colorless in acid but turns pink in base.\n\nActivity 2.3: Reaction of Acids with Metals\nObjective: To show that acids react with active metals to produce hydrogen gas.\nMaterials: Zinc granules, dilute Sulphuric acid, test tube, delivery tube, soap solution.\nProcedure: Add zinc to acid. Pass the gas through soap solution. Bring a burning candle near the bubbles.\nObservation: The gas burns with a "pop" sound, confirming it is Hydrogen gas.`,
  },
  {
    id: 6,
    title: "Life Processes — Sample Paper 2024",
    subject: "Biology",
    classLevel: "Class 10",
    category: "Sample Papers",
    author: "CBSE Guidelines",
    coverImage:
      "https://images.unsplash.com/photo-1614935151651-0bea6508ab6b?auto=format&fit=crop&q=80&w=800",
    content:
      "Section A: Multiple Choice Questions\n1. The autotrophic mode of nutrition requires:\n(a) Carbon dioxide and water\n(b) Chlorophyll\n(c) Sunlight\n(d) All of the above\nAnswer: (d)\n\nSection B: Short Answer Type\nQ: What are the differences between aerobic and anaerobic respiration?\nAnswer:\nAerobic: Occurs in presence of oxygen, completely breaks down glucose, produces 38 ATP, end products are CO2 and H2O.\nAnaerobic: Occurs in absence of oxygen, partially breaks down glucose, produces 2 ATP, end products are Lactic acid (in muscles) or Ethanol & CO2 (in yeast).",
  },
];

// ---------------------------------------------------------------------------
// HELPERS
// ---------------------------------------------------------------------------
function getSubjectColor(name: string) {
  return (
    SUBJECTS.find((s) => s.name === name)?.colorClass ??
    "text-slate-600 bg-slate-100 border-slate-200"
  );
}

function getCategoryIcon(name: string) {
  return CATEGORIES.find((c) => c.name === name)?.icon ?? null;
}

// ---------------------------------------------------------------------------
// SUB-COMPONENTS
// ---------------------------------------------------------------------------
function NavButton({
  icon,
  label,
  isActive,
  onClick,
  badge,
  ocid,
}: {
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  onClick: () => void;
  badge?: number;
  ocid?: string;
}) {
  return (
    <button
      type="button"
      data-ocid={ocid}
      onClick={onClick}
      className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all font-semibold text-sm ${
        isActive
          ? "bg-accent text-accent-foreground shadow-lg"
          : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
      }`}
    >
      <div className="flex items-center gap-3">
        {icon}
        <span>{label}</span>
      </div>
      {badge !== undefined && badge > 0 && (
        <span
          className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
            isActive
              ? "bg-white text-accent"
              : "bg-accent text-accent-foreground"
          }`}
        >
          {badge}
        </span>
      )}
    </button>
  );
}

function MobileNavButton({
  icon,
  label,
  isActive,
  onClick,
  badge,
  ocid,
}: {
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  onClick: () => void;
  badge?: number;
  ocid?: string;
}) {
  return (
    <button
      type="button"
      data-ocid={ocid}
      onClick={onClick}
      className={`flex flex-col items-center justify-center gap-0.5 w-full relative py-1 transition-colors ${
        isActive ? "text-accent" : "text-foreground/40"
      }`}
    >
      <div className="relative">
        {icon}
        {badge !== undefined && badge > 0 && (
          <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[9px] font-black px-1 py-0.5 rounded-full min-w-[16px] text-center border-2 border-white">
            {badge}
          </span>
        )}
      </div>
      <span className="text-[10px] font-bold">{label}</span>
    </button>
  );
}

function NoteCard({
  note,
  onClick,
  isBookmarked,
  onBookmark,
  ocid,
}: {
  note: Note;
  onClick: () => void;
  isBookmarked: boolean;
  onBookmark: (e: React.MouseEvent) => void;
  ocid?: string;
}) {
  return (
    <motion.div
      data-ocid={ocid}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      onClick={onClick}
      className="bg-card rounded-2xl border border-border overflow-hidden hover:shadow-xl hover:border-accent/40 transition-shadow duration-300 cursor-pointer flex flex-col h-full group"
    >
      <div className="h-44 overflow-hidden relative bg-muted">
        <img
          src={note.coverImage}
          alt={note.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-primary/80 via-transparent to-transparent" />
        <div className="absolute top-3 left-3">
          <span className="bg-white/90 backdrop-blur-md text-primary text-[10px] font-black px-2.5 py-1 rounded-lg shadow-sm">
            {note.classLevel}
          </span>
        </div>
        <button
          type="button"
          onClick={onBookmark}
          className="absolute top-3 right-3 p-1.5 rounded-full bg-white/20 backdrop-blur-md hover:bg-white/40 transition-colors"
        >
          <Bookmark
            size={16}
            className={isBookmarked ? "fill-white text-white" : "text-white"}
          />
        </button>
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex flex-wrap items-center gap-1.5 mb-3">
          <span
            className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wide border ${getSubjectColor(
              note.subject,
            )}`}
          >
            {note.subject}
          </span>
          <span className="text-[10px] font-semibold text-muted-foreground bg-muted px-2 py-0.5 rounded-md truncate max-w-[140px]">
            {note.category}
          </span>
        </div>

        <h3 className="font-display font-bold text-lg text-foreground mb-2 leading-snug line-clamp-2 group-hover:text-accent transition-colors">
          {note.title}
        </h3>
        <p className="text-sm text-muted-foreground mb-4 line-clamp-2 flex-1">
          {note.content.substring(0, 110)}...
        </p>

        <div className="pt-3 border-t border-border mt-auto flex items-center gap-2 text-muted-foreground">
          <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center">
            <User size={12} />
          </div>
          <span className="text-xs font-semibold">{note.author}</span>
        </div>
      </div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// MAIN APP
// ---------------------------------------------------------------------------
export default function App() {
  const { actor } = useActor();

  const [activeTab, setActiveTab] = useState<"home" | "browse" | "bookmarks">(
    "home",
  );
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [filterClass, setFilterClass] = useState("All");
  const [filterSubject, setFilterSubject] = useState("All");
  const [filterCategory, setFilterCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [aiSearchState, setAiSearchState] = useState<AiSearchState>({
    loading: false,
    result: null,
    error: null,
    visible: false,
  });
  const [aiTutorData, setAiTutorData] = useState<AiTutorData>({
    loading: false,
    result: "",
    type: null,
    error: null,
  });
  const [bookmarks, setBookmarks] = useState<Set<number>>(new Set([1, 3, 5]));

  // Load bookmarks from backend on mount
  useEffect(() => {
    if (!actor) return;
    actor
      .getBookmarks()
      .then((ids) => {
        if (ids.length > 0) {
          setBookmarks(new Set(ids.map(Number)));
        }
      })
      .catch(() => {
        /* ignore */
      });
  }, [actor]);

  // -------------------------------------------------------------------------
  // HANDLERS
  // -------------------------------------------------------------------------
  const toggleBookmark = useCallback(
    async (id: number, e?: React.MouseEvent) => {
      if (e) e.stopPropagation();
      setBookmarks((prev) => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
          actor?.removeBookmark(BigInt(id)).catch(() => {});
        } else {
          next.add(id);
          actor?.addBookmark(BigInt(id)).catch(() => {});
        }
        return next;
      });
    },
    [actor],
  );

  const openNote = (note: Note) => {
    setSelectedNote(note);
    setAiTutorData({ loading: false, result: "", type: null, error: null });
    window.scrollTo(0, 0);
  };

  const closeNote = () => {
    setSelectedNote(null);
    setAiTutorData({ loading: false, result: "", type: null, error: null });
  };

  const navigate = (tab: "home" | "browse" | "bookmarks") => {
    setActiveTab(tab);
    setSelectedNote(null);
  };

  // -------------------------------------------------------------------------
  // AI SEARCH
  // -------------------------------------------------------------------------
  const handleAiSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setAiSearchState({
      loading: true,
      result: null,
      error: null,
      visible: true,
    });
    try {
      const prompt = `You are an expert Science Teacher for students in Class 6 to 10 in India (CBSE/ICSE syllabus). A student has asked: "${searchQuery}". Provide a clear, accurate, and easy-to-understand answer. Use simple language suitable for a middle/high school student. Use bullet points for clarity where possible. Keep it concise but highly educational.`;
      const text = await callGemini(prompt);
      setAiSearchState({
        loading: false,
        result: text,
        error: null,
        visible: true,
      });
    } catch {
      setAiSearchState({
        loading: false,
        result: null,
        error:
          "Unable to reach the AI Assistant right now. Please try again later.",
        visible: true,
      });
    }
  };

  // -------------------------------------------------------------------------
  // AI TUTOR
  // -------------------------------------------------------------------------
  const handleAiTutorAction = async (actionType: string, note: Note) => {
    setAiTutorData({
      loading: true,
      result: "",
      type: actionType,
      error: null,
    });
    try {
      let prompt = "";
      if (actionType === "summary") {
        prompt = `Provide a concise, 3-bullet point summary of this study note titled "${note.title}":\n\n${note.content}`;
      } else if (actionType === "explain") {
        prompt = `Explain the main concepts of this note titled "${note.title}" in very simple terms, as if explaining to a 6th grader.\n\n${note.content}`;
      } else if (actionType === "quiz") {
        prompt = `Create a short, 3-question multiple-choice quiz based on this note titled "${note.title}". Provide the correct answers clearly at the bottom.\n\n${note.content}`;
      }
      const text = await callGemini(prompt);
      setAiTutorData({
        loading: false,
        result: text,
        type: actionType,
        error: null,
      });
    } catch {
      setAiTutorData({
        loading: false,
        result: "",
        type: actionType,
        error: "AI tutor is unavailable right now.",
      });
    }
  };

  // -------------------------------------------------------------------------
  // DERIVED DATA
  // -------------------------------------------------------------------------
  const filteredNotes = useMemo(() => {
    return MOCK_NOTES.filter((note) => {
      const matchClass =
        filterClass === "All" || note.classLevel === filterClass;
      const matchSubject =
        filterSubject === "All" || note.subject === filterSubject;
      const matchCategory =
        filterCategory === "All" || note.category === filterCategory;
      return matchClass && matchSubject && matchCategory;
    });
  }, [filterClass, filterSubject, filterCategory]);

  const bookmarkedNotes = useMemo(
    () => MOCK_NOTES.filter((n) => bookmarks.has(n.id)),
    [bookmarks],
  );

  // -------------------------------------------------------------------------
  // RENDER
  // -------------------------------------------------------------------------
  return (
    <div className="flex h-screen bg-background text-foreground font-body overflow-hidden">
      {/* SIDEBAR */}
      <aside
        className="hidden md:flex flex-col w-68 bg-sidebar text-sidebar-foreground shadow-2xl z-20 flex-shrink-0"
        style={{ width: "17rem" }}
      >
        {/* Logo */}
        <div className="p-5 flex items-center gap-3 border-b border-sidebar-border">
          <img
            src="/assets/generated/science-hub-logo-transparent.dim_200x200.png"
            alt="Science Hub Logo"
            className="w-12 h-12 rounded-xl object-contain bg-white/10 p-1"
          />
          <div>
            <h1 className="font-display font-bold text-lg tracking-wide text-sidebar-foreground leading-tight">
              SCIENCE HUB
            </h1>
            <p className="text-[10px] text-accent uppercase tracking-widest font-bold mt-0.5">
              Class 6 to 10
            </p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto custom-scrollbar">
          <p className="px-3 text-[10px] font-bold text-sidebar-foreground/40 uppercase tracking-widest mb-2">
            Menu
          </p>
          <NavButton
            ocid="nav.home.link"
            icon={<Home size={18} />}
            label="Dashboard"
            isActive={activeTab === "home" && !selectedNote}
            onClick={() => navigate("home")}
          />
          <NavButton
            ocid="nav.browse.link"
            icon={<Library size={18} />}
            label="Browse Library"
            isActive={activeTab === "browse" && !selectedNote}
            onClick={() => navigate("browse")}
          />
          <NavButton
            ocid="nav.bookmarks.link"
            icon={<Bookmark size={18} />}
            label="Saved Materials"
            isActive={activeTab === "bookmarks" && !selectedNote}
            onClick={() => navigate("bookmarks")}
            badge={bookmarks.size}
          />

          <div className="my-5 border-t border-sidebar-border" />

          <p className="px-3 text-[10px] font-bold text-sidebar-foreground/40 uppercase tracking-widest mb-2">
            Subjects
          </p>
          {SUBJECTS.map((subj) => (
            <button
              type="button"
              key={subj.name}
              onClick={() => {
                setFilterSubject(subj.name);
                navigate("browse");
              }}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                filterSubject === subj.name &&
                activeTab === "browse" &&
                !selectedNote
                  ? "bg-accent text-accent-foreground shadow-md"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
              }`}
            >
              {subj.icon} {subj.name}
            </button>
          ))}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-sidebar-border">
          <p className="text-[10px] text-sidebar-foreground/30 text-center">
            © {new Date().getFullYear()}. Built with ♥ using{" "}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-sidebar-foreground/60"
            >
              caffeine.ai
            </a>
          </p>
        </div>
      </aside>

      {/* MAIN */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* HEADER */}
        {!selectedNote && (
          <header className="bg-card border-b border-border px-4 py-3 sm:px-6 z-10 shadow-sm flex-shrink-0">
            <div className="flex items-center gap-3">
              {/* Mobile logo */}
              <div className="md:hidden flex items-center gap-2 flex-shrink-0">
                <img
                  src="/assets/generated/science-hub-logo-transparent.dim_200x200.png"
                  alt="Logo"
                  className="w-9 h-9 rounded-lg object-contain bg-primary p-0.5"
                />
                <div>
                  <h1 className="font-display font-bold text-base text-primary leading-tight">
                    SCIENCE HUB
                  </h1>
                  <p className="text-[9px] text-accent font-bold uppercase tracking-wider">
                    Class 6-10
                  </p>
                </div>
              </div>

              {/* Search */}
              <form
                onSubmit={handleAiSearch}
                className="flex-1 max-w-2xl relative group"
              >
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Sparkles className="h-4 w-4 text-accent" />
                </div>
                <input
                  data-ocid="search.input"
                  type="text"
                  placeholder="Ask AI Science Assistant or search topics..."
                  className="block w-full pl-10 pr-12 py-2.5 border border-border rounded-xl bg-muted text-foreground placeholder-muted-foreground focus:outline-none focus:bg-card focus:ring-2 focus:ring-accent/40 focus:border-accent transition-all text-sm"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <button
                  data-ocid="search.submit_button"
                  type="submit"
                  className="absolute inset-y-0 right-1.5 flex items-center"
                >
                  <div className="bg-accent p-1.5 rounded-lg text-accent-foreground hover:opacity-90 transition-opacity">
                    <Search size={15} />
                  </div>
                </button>
              </form>

              <div className="hidden md:flex items-center">
                <div className="w-9 h-9 bg-muted rounded-full flex items-center justify-center">
                  <User size={18} className="text-muted-foreground" />
                </div>
              </div>
            </div>
          </header>
        )}

        {/* SCROLLABLE AREA */}
        <div className="flex-1 overflow-y-auto">
          {/* AI SEARCH RESULT */}
          <AnimatePresence>
            {aiSearchState.visible && !selectedNote && (
              <motion.div
                data-ocid="ai_result.panel"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mx-4 mt-4 md:mx-8 md:mt-6 max-w-3xl bg-card rounded-2xl border border-border shadow-xl p-5 relative"
              >
                <button
                  type="button"
                  data-ocid="ai_result.close_button"
                  onClick={() =>
                    setAiSearchState((s) => ({ ...s, visible: false }))
                  }
                  className="absolute top-3 right-3 p-1.5 bg-muted rounded-full text-muted-foreground hover:text-foreground transition-colors"
                >
                  <X size={16} />
                </button>

                <div className="flex items-center gap-2 mb-4 text-accent border-b border-border pb-3">
                  <div className="p-1.5 bg-accent/10 rounded-lg">
                    <Sparkles size={20} className="fill-accent text-accent" />
                  </div>
                  <h3 className="font-display font-bold text-lg">
                    AI Science Assistant
                  </h3>
                </div>

                {aiSearchState.loading ? (
                  <div
                    data-ocid="ai_result.loading_state"
                    className="flex flex-col items-center justify-center py-8 text-accent"
                  >
                    <Loader2 size={28} className="animate-spin mb-3" />
                    <span className="font-semibold animate-pulse">
                      Analyzing your question...
                    </span>
                  </div>
                ) : aiSearchState.error ? (
                  <div
                    data-ocid="ai_result.error_state"
                    className="bg-destructive/10 text-destructive p-4 rounded-xl font-medium border border-destructive/20 text-center"
                  >
                    {aiSearchState.error}
                  </div>
                ) : (
                  <div className="prose prose-sm max-w-none text-foreground leading-relaxed">
                    {aiSearchState.result?.split("\n").map((line) => (
                      <p
                        key={line.substring(0, 40)}
                        className={
                          line.trim().startsWith("-") ||
                          line.trim().startsWith("*")
                            ? "ml-4 mb-1"
                            : "mb-2"
                        }
                      >
                        {line.replace(/\*\*/g, "").replace(/\*/g, "")}
                      </p>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {selectedNote ? (
            /* NOTE DETAIL VIEW */
            <NoteDetailView
              note={selectedNote}
              isBookmarked={bookmarks.has(selectedNote.id)}
              onClose={closeNote}
              onBookmark={(e) => toggleBookmark(selectedNote.id, e)}
              aiTutorData={aiTutorData}
              onAiTutorAction={handleAiTutorAction}
            />
          ) : (
            /* MAIN VIEWS */
            <div className="p-4 md:p-6 max-w-7xl mx-auto w-full pb-24 md:pb-10">
              <AnimatePresence mode="wait">
                {activeTab === "home" && (
                  <motion.div
                    key="home"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="space-y-8"
                  >
                    <HomeTab
                      notes={MOCK_NOTES.slice(0, 3)}
                      bookmarks={bookmarks}
                      onExplore={() => navigate("browse")}
                      onFilterCategory={(cat) => {
                        setFilterCategory(cat);
                        navigate("browse");
                      }}
                      onOpenNote={openNote}
                      onBookmark={toggleBookmark}
                    />
                  </motion.div>
                )}

                {activeTab === "browse" && (
                  <motion.div
                    key="browse"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="space-y-5"
                  >
                    <h2 className="font-display font-bold text-2xl text-foreground">
                      Resource Library
                    </h2>

                    {/* Filters */}
                    <div className="bg-card p-4 rounded-2xl border border-border shadow-sm flex flex-col md:flex-row gap-3">
                      <div className="flex-1">
                        <label
                          htmlFor="filter-class"
                          className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider"
                        >
                          Class Level
                        </label>
                        <select
                          id="filter-class"
                          data-ocid="browse.class.select"
                          value={filterClass}
                          onChange={(e) => setFilterClass(e.target.value)}
                          className="w-full bg-muted border border-border rounded-xl px-3 py-2.5 outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 text-sm font-semibold text-foreground transition-all"
                        >
                          <option value="All">All Classes</option>
                          {CLASSES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex-1">
                        <label
                          htmlFor="filter-subject"
                          className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider"
                        >
                          Subject
                        </label>
                        <select
                          id="filter-subject"
                          data-ocid="browse.subject.select"
                          value={filterSubject}
                          onChange={(e) => setFilterSubject(e.target.value)}
                          className="w-full bg-muted border border-border rounded-xl px-3 py-2.5 outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 text-sm font-semibold text-foreground transition-all"
                        >
                          <option value="All">All Subjects</option>
                          {SUBJECTS.map((s) => (
                            <option key={s.name} value={s.name}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex-1">
                        <label
                          htmlFor="filter-category"
                          className="block text-xs font-bold text-muted-foreground mb-1.5 uppercase tracking-wider"
                        >
                          Category
                        </label>
                        <select
                          id="filter-category"
                          data-ocid="browse.category.select"
                          value={filterCategory}
                          onChange={(e) => setFilterCategory(e.target.value)}
                          className="w-full bg-muted border border-border rounded-xl px-3 py-2.5 outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 text-sm font-semibold text-foreground transition-all"
                        >
                          <option value="All">All Categories</option>
                          {CATEGORIES.map((c) => (
                            <option key={c.name} value={c.name}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {filteredNotes.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {filteredNotes.map((note, idx) => (
                          <NoteCard
                            key={note.id}
                            ocid={`note.card.${idx + 1}`}
                            note={note}
                            onClick={() => openNote(note)}
                            isBookmarked={bookmarks.has(note.id)}
                            onBookmark={(e) => toggleBookmark(note.id, e)}
                          />
                        ))}
                      </div>
                    ) : (
                      <div
                        data-ocid="browse.empty_state"
                        className="text-center py-16 bg-card rounded-2xl border border-dashed border-border"
                      >
                        <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                          <Search size={28} className="text-muted-foreground" />
                        </div>
                        <h3 className="font-display font-bold text-lg text-foreground">
                          No resources found
                        </h3>
                        <p className="text-muted-foreground mt-2 max-w-sm mx-auto text-sm">
                          Try adjusting your filters.
                        </p>
                        <button
                          type="button"
                          data-ocid="browse.clear_filters.button"
                          onClick={() => {
                            setFilterClass("All");
                            setFilterSubject("All");
                            setFilterCategory("All");
                          }}
                          className="mt-5 bg-accent/10 text-accent font-bold px-5 py-2 rounded-lg hover:bg-accent/20 transition-colors text-sm"
                        >
                          Clear all filters
                        </button>
                      </div>
                    )}
                  </motion.div>
                )}

                {activeTab === "bookmarks" && (
                  <motion.div
                    key="bookmarks"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="space-y-5"
                  >
                    <h2 className="font-display font-bold text-2xl text-foreground flex items-center gap-2">
                      <Bookmark className="text-accent fill-accent" size={26} />{" "}
                      Saved Resources
                    </h2>
                    {bookmarkedNotes.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {bookmarkedNotes.map((note, idx) => (
                          <NoteCard
                            key={note.id}
                            ocid={`note.card.${idx + 1}`}
                            note={note}
                            onClick={() => openNote(note)}
                            isBookmarked={true}
                            onBookmark={(e) => toggleBookmark(note.id, e)}
                          />
                        ))}
                      </div>
                    ) : (
                      <div
                        data-ocid="bookmarks.empty_state"
                        className="text-center py-16 bg-card rounded-2xl border border-border"
                      >
                        <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-4">
                          <Bookmark size={28} className="text-accent" />
                        </div>
                        <h3 className="font-display font-bold text-lg text-foreground">
                          Your library is empty
                        </h3>
                        <p className="text-muted-foreground mt-2 max-w-sm mx-auto text-sm">
                          Click the bookmark icon on any note to save it here.
                        </p>
                        <button
                          type="button"
                          onClick={() => navigate("browse")}
                          className="mt-5 bg-accent text-accent-foreground font-bold px-5 py-2 rounded-lg hover:opacity-90 transition-opacity text-sm"
                        >
                          Go to Browse
                        </button>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </main>

      {/* MOBILE BOTTOM NAV */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border flex justify-around p-3 z-40 shadow-lg">
        <MobileNavButton
          ocid="nav.home.link"
          icon={<Home size={22} />}
          label="Home"
          isActive={activeTab === "home" && !selectedNote}
          onClick={() => navigate("home")}
        />
        <MobileNavButton
          ocid="nav.browse.link"
          icon={<Library size={22} />}
          label="Browse"
          isActive={activeTab === "browse" && !selectedNote}
          onClick={() => navigate("browse")}
        />
        <MobileNavButton
          ocid="nav.bookmarks.link"
          icon={<Bookmark size={22} />}
          label="Saved"
          isActive={activeTab === "bookmarks" && !selectedNote}
          onClick={() => navigate("bookmarks")}
          badge={bookmarks.size}
        />
      </nav>
    </div>
  );
}

// ---------------------------------------------------------------------------
// HOME TAB
// ---------------------------------------------------------------------------
function HomeTab({
  notes,
  bookmarks,
  onExplore,
  onFilterCategory,
  onOpenNote,
  onBookmark,
}: {
  notes: Note[];
  bookmarks: Set<number>;
  onExplore: () => void;
  onFilterCategory: (cat: string) => void;
  onOpenNote: (note: Note) => void;
  onBookmark: (id: number, e: React.MouseEvent) => void;
}) {
  return (
    <>
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="bg-primary rounded-3xl p-8 md:p-12 text-primary-foreground shadow-xl relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary to-accent/30" />
        <div className="absolute top-0 right-0 w-72 h-72 opacity-5">
          <Atom size={288} className="animate-spin-slow" />
        </div>
        <div className="relative z-10 max-w-xl">
          <span className="inline-block px-3 py-1 bg-accent text-accent-foreground text-xs font-black uppercase tracking-wider rounded-full mb-4">
            Welcome to Science Hub
          </span>
          <h2 className="font-display font-bold text-3xl md:text-5xl mb-4 leading-tight text-primary-foreground">
            Master Science with <span className="text-accent">Confidence.</span>
          </h2>
          <p className="text-primary-foreground/80 text-base md:text-lg mb-8 font-medium">
            Premium notes, diagrams, activities & PYQs curated for CBSE/ICSE
            Classes 6–10.
          </p>
          <button
            type="button"
            data-ocid="home.explore.primary_button"
            onClick={onExplore}
            className="bg-white text-primary font-bold px-7 py-3.5 rounded-xl hover:bg-accent hover:text-accent-foreground transition-all shadow-lg flex items-center gap-2 text-sm"
          >
            <Library size={18} /> Explore Resources
          </button>
        </div>
      </motion.div>

      {/* Categories Grid */}
      <section>
        <div className="flex items-center gap-2 mb-5">
          <Filter size={20} className="text-accent" />
          <h3 className="font-display font-bold text-xl text-foreground">
            Browse by Category
          </h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          {CATEGORIES.map((cat, i) => (
            <motion.button
              key={cat.name}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => onFilterCategory(cat.name)}
              className="bg-card border border-border p-4 md:p-5 rounded-2xl hover:border-accent/50 hover:shadow-md transition-all text-left group flex flex-col gap-3"
            >
              <div className="w-10 h-10 rounded-xl bg-muted text-accent flex items-center justify-center group-hover:bg-accent group-hover:text-accent-foreground transition-colors">
                {cat.icon}
              </div>
              <span className="font-semibold text-foreground text-sm leading-tight">
                {cat.name}
              </span>
            </motion.button>
          ))}
        </div>
      </section>

      {/* Recommended */}
      <section>
        <div className="flex items-center gap-2 mb-5">
          <Sparkles size={20} className="text-accent" />
          <h3 className="font-display font-bold text-xl text-foreground">
            Recommended for You
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {notes.map((note, idx) => (
            <NoteCard
              key={note.id}
              ocid={`note.card.${idx + 1}`}
              note={note}
              onClick={() => onOpenNote(note)}
              isBookmarked={bookmarks.has(note.id)}
              onBookmark={(e) => onBookmark(note.id, e)}
            />
          ))}
        </div>
      </section>
    </>
  );
}

// ---------------------------------------------------------------------------
// NOTE DETAIL VIEW
// ---------------------------------------------------------------------------
function NoteDetailView({
  note,
  isBookmarked,
  onClose,
  onBookmark,
  aiTutorData,
  onAiTutorAction,
}: {
  note: Note;
  isBookmarked: boolean;
  onClose: () => void;
  onBookmark: (e: React.MouseEvent) => void;
  aiTutorData: AiTutorData;
  onAiTutorAction: (actionType: string, note: Note) => void;
}) {
  return (
    <div className="bg-background min-h-full pb-24 md:pb-10">
      {/* Sticky Top Bar */}
      <div className="sticky top-0 bg-card/95 backdrop-blur-xl border-b border-border px-4 py-3 md:px-6 flex items-center justify-between z-30 shadow-sm">
        <button
          type="button"
          data-ocid="note.back.button"
          onClick={onClose}
          className="flex items-center gap-2 text-muted-foreground hover:text-accent font-semibold bg-muted px-4 py-2 rounded-full transition-colors text-sm"
        >
          <ChevronLeft size={18} /> Back
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-ocid="note.bookmark.toggle"
            onClick={onBookmark}
            className="p-2 bg-muted rounded-full hover:bg-accent/10 transition-colors"
          >
            <Bookmark
              size={20}
              className={
                isBookmarked
                  ? "fill-accent text-accent"
                  : "text-muted-foreground"
              }
            />
          </button>
          <button
            type="button"
            className="p-2 bg-muted rounded-full hover:bg-muted/80 text-muted-foreground hidden sm:block"
          >
            <Share2 size={18} />
          </button>
          <button
            type="button"
            data-ocid="note.download.button"
            className="p-2 bg-muted rounded-full hover:bg-muted/80 text-muted-foreground"
          >
            <Download size={18} />
          </button>
        </div>
      </div>

      <article className="max-w-3xl mx-auto px-4 py-8 md:px-6 md:py-10">
        {/* Tags */}
        <div className="flex flex-wrap items-center gap-2 mb-5">
          <span className="px-3 py-1 bg-primary text-primary-foreground rounded-lg text-xs font-black tracking-wide">
            {note.classLevel}
          </span>
          <span
            className={`px-3 py-1 rounded-lg text-xs font-black border ${getSubjectColor(note.subject)}`}
          >
            {note.subject}
          </span>
          <span className="px-3 py-1 bg-muted text-muted-foreground rounded-lg text-xs font-semibold border border-border flex items-center gap-1">
            {getCategoryIcon(note.category)}
            {note.category}
          </span>
        </div>

        <h1 className="font-display font-bold text-2xl md:text-4xl text-foreground mb-4 leading-tight">
          {note.title}
        </h1>

        <div className="flex items-center gap-3 mb-6 text-muted-foreground">
          <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center">
            <User size={18} />
          </div>
          <div>
            <p className="text-sm font-bold text-foreground">{note.author}</p>
            <p className="text-xs">Verified Educator</p>
          </div>
        </div>

        <img
          src={note.coverImage}
          alt={note.title}
          className="w-full h-56 md:h-80 object-cover rounded-2xl mb-8 shadow-md border border-border"
        />

        <div className="prose prose-slate max-w-none text-foreground leading-relaxed whitespace-pre-line font-body">
          {note.content}
        </div>

        {/* AI TUTOR PANEL */}
        <div className="mt-12 bg-primary rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden text-primary-foreground">
          <div className="absolute top-0 right-0 opacity-5 pointer-events-none">
            <Atom size={200} className="animate-spin-slow" />
          </div>

          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-white/10 rounded-2xl">
                <Sparkles size={24} className="text-accent fill-accent" />
              </div>
              <div>
                <h3 className="font-display font-bold text-xl text-primary-foreground">
                  Document AI Tutor
                </h3>
                <p className="text-primary-foreground/60 text-xs mt-0.5">
                  Powered by Gemini AI
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 mb-6">
              <button
                type="button"
                data-ocid="ai_tutor.summary.button"
                onClick={() => onAiTutorAction("summary", note)}
                disabled={aiTutorData.loading}
                className="flex-1 min-w-[140px] flex justify-center items-center gap-2 bg-white text-primary hover:bg-accent hover:text-accent-foreground px-4 py-3 rounded-xl font-bold transition-all shadow-md disabled:opacity-60 text-sm"
              >
                <ListChecks size={18} /> Quick Summary
              </button>
              <button
                type="button"
                data-ocid="ai_tutor.explain.button"
                onClick={() => onAiTutorAction("explain", note)}
                disabled={aiTutorData.loading}
                className="flex-1 min-w-[140px] flex justify-center items-center gap-2 bg-accent text-accent-foreground hover:opacity-90 px-4 py-3 rounded-xl font-bold transition-all shadow-md disabled:opacity-60 text-sm border border-white/20"
              >
                <MessageSquare size={18} /> Explain Simply
              </button>
              <button
                type="button"
                data-ocid="ai_tutor.quiz.button"
                onClick={() => onAiTutorAction("quiz", note)}
                disabled={aiTutorData.loading}
                className="flex-1 min-w-[140px] flex justify-center items-center gap-2 bg-emerald-500 text-white hover:bg-emerald-400 px-4 py-3 rounded-xl font-bold transition-all shadow-md disabled:opacity-60 text-sm"
              >
                <BookOpenCheck size={18} /> Generate Quiz
              </button>
            </div>

            <AnimatePresence>
              {(aiTutorData.loading ||
                aiTutorData.result ||
                aiTutorData.error) && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="bg-white rounded-2xl p-5 md:p-6 text-foreground shadow-inner"
                >
                  {aiTutorData.loading ? (
                    <div
                      data-ocid="ai_tutor.loading_state"
                      className="flex flex-col items-center justify-center py-8 text-accent"
                    >
                      <Loader2 size={32} className="animate-spin mb-3" />
                      <p className="font-semibold animate-pulse">
                        AI is reading the document...
                      </p>
                    </div>
                  ) : aiTutorData.error ? (
                    <div
                      data-ocid="ai_tutor.error_state"
                      className="text-destructive font-bold text-center py-4"
                    >
                      {aiTutorData.error}
                    </div>
                  ) : (
                    <div>
                      <h4 className="font-display font-bold text-lg text-foreground mb-4 capitalize border-b border-border pb-3 flex items-center gap-2">
                        <Sparkles size={18} className="text-accent" />
                        {aiTutorData.type === "explain"
                          ? "Simplified Explanation"
                          : aiTutorData.type === "summary"
                            ? "Key Takeaways"
                            : "Practice Quiz"}
                      </h4>
                      <div className="whitespace-pre-line text-foreground/80 leading-relaxed text-sm">
                        {aiTutorData.result
                          .replace(/\*\*/g, "")
                          .replace(/\*/g, "")}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </article>
    </div>
  );
}
