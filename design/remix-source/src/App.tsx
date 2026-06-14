import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Activity, 
  Layers, 
  PlusCircle, 
  Plus,
  Compass, 
  Sparkles, 
  BarChart3, 
  Play, 
  ArrowLeft, 
  ShieldCheck, 
  CloudLightning, 
  Layers2, 
  Flame, 
  Database, 
  Award, 
  CheckCircle,
  Clock,
  ChevronDown,
  Users,
  Trophy,
  Lock,
  Settings,
  Check,
  Search,
  Trash2,
  Edit,
  Filter
} from "lucide-react";
import { Deck, Card, UserProfile, Achievement, StudyGroup } from "./types";
import CardRenderer from "./components/CardRenderer";

// Initial default decks showcasing the 5 design-specification templates
const DEFAULT_DECKS: Deck[] = [
  {
    id: "deck-docker-multi-stage",
    title: "Docker & Container Orchestration",
    description: "Сложные конфигурации, оптимизация образов и лучшие практики DevOps.",
    level: "Middle / Senior",
    topic: "Docker Multi-stage & Optimizations",
    cards: [
      {
        id: "card-1",
        type: "FLASHCARD",
        imageUrl: "https://images.unsplash.com/photo-1607799279861-4dd421887fb3?q=80&w=600&auto=format&fit=crop",
        imageStatus: "READY",
        imagePrompt: "minimalist glowing server nodes, dark vector background, green neon accents",
        content: {
          question: "Что такое Docker Multi-stage builds и в чём его ключевая польза?",
          answer: "Это метод создания Dockerfile, разделенный на несколько этапов (stages), где тяжелые артефакты компиляции собираются в одном (сборочном) контейнере, а затем готовый бинарный файл копируется в финальный минималистичный образ (например, alpine), что радикально уменьшает размер итогового образа и закрывает уязвимости среды сборки."
        },
        repetitions: 1,
        interval: 1,
        easeFactor: 2.5,
        nextReviewDate: new Date().toISOString()
      },
      {
        id: "card-2",
        type: "TERMINAL_PUZZLE",
        imageUrl: "https://images.unsplash.com/photo-1629654297299-c8506221ca97?q=80&w=600&auto=format&fit=crop",
        imageStatus: "READY",
        imagePrompt: "neon dark terminal glowing cursor green lines UI design",
        content: {
          instruction: "Запустите контейнер с Redis в фоновом режиме на порту 6379, дав ему имя 'cache_redis'.",
          puzzle_blocks: ["docker run", "-d", "-p 6379:6379", "--name cache_redis", "redis"],
          correct_regex: "^docker run (-d -p 6379:6379|-p 6379:6379 -d) --name cache_redis redis$"
        },
        repetitions: 0,
        interval: 0,
        easeFactor: 2.5,
        nextReviewDate: new Date().toISOString()
      },
      {
        id: "card-3",
        type: "FILL_BLANKS",
        imageUrl: "https://images.unsplash.com/photo-1544383835-bda2bc66a55d?q=80&w=600&auto=format&fit=crop",
        imageStatus: "READY",
        imagePrompt: "minimalist vector of paper documents with checkmarks and code brackets, green theme",
        content: {
          code_template: "FROM node:18\nWORKDIR /app\nCOPY package*.json ./\nRUN [ 1 ]\nCOPY . .\nEXPOSE [ 2 ]\nCMD [ \"node\", \"index.js\" ]",
          answers: {
            "1": "npm install",
            "2": "3000"
          },
          explanation: "Сначала мы устанавливаем зависимости через npm install, а затем открываем порт 3000, на котором работает наше Node.js приложение."
        },
        repetitions: 2,
        interval: 6,
        easeFactor: 2.6,
        nextReviewDate: new Date().toISOString()
      }
    ]
  },
  {
    id: "deck-cybersecurity",
    title: "Cybersecurity & Code Flaws",
    description: "Поиск уязвимостей, SQL инъекции и безопасные паттерны программирования.",
    level: "Senior",
    topic: "Web Application Security",
    cards: [
      {
        id: "card-4",
        type: "SPOT_FLAW",
        imageUrl: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?q=80&w=600&auto=format&fit=crop",
        imageStatus: "READY",
        imagePrompt: "glitch tech binary code cyber security error green, matrix style minimalist",
        content: {
          code_lines: [
            "const express = require('express');",
            "const app = express();",
            "app.get('/user', (req, res) => {",
            "  const query = 'SELECT * FROM users WHERE id = ' + req.query.id;",
            "  db.query(query, (err, result) => { res.send(result); });",
            "});"
          ],
          flawed_line_index: 3,
          vulnerability_name: "SQL Injection",
          explanation: "Прямая конкатенация req.query.id в строку SQL-запроса уязвима к SQL-инъекциям. Злоумышленник может передать '1 OR 1=1' и получить доступ ко всей базе. Необходимо использовать параметризованные запросы или ORM."
        },
        repetitions: 4,
        interval: 12,
        easeFactor: 2.7,
        nextReviewDate: new Date().toISOString()
      },
      {
        id: "card-5",
        type: "QUIZ",
        imageUrl: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?q=80&w=600&auto=format&fit=crop",
        imageStatus: "READY",
        imagePrompt: "stylized question mark in dark green tech grid vector illustration",
        content: {
          question: "Какой HTTP-код ответа должен возвращать API, если запрос синтаксически неверен (например, некорректный JSON в теле)?",
          options: ["400 Bad Request", "401 Unauthorized", "422 Unprocessable Entity", "500 Internal Server Error"],
          correct_index: 0,
          explanation: "Код 400 Bad Request указывает, что сервер не может обработать запрос из-за воспринимаемой ошибки клиента (нарушение синтаксиса запроса)."
        },
        repetitions: 0,
        interval: 0,
        easeFactor: 2.5,
        nextReviewDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // For tomorrow index demo
      }
    ]
  }
];

// SuperMemo-2 Spaced Repetition Core Algorithm
function calculateSM2(quality: number, repetitions: number, interval: number, easeFactor: number) {
  let nextRepetitions = repetitions;
  let nextInterval = interval;
  let nextEaseFactor = easeFactor;

  if (quality < 3) {
    nextRepetitions = 0;
    nextInterval = 1; 
  } else {
    if (nextRepetitions === 0) {
      nextInterval = 1;
    } else if (nextRepetitions === 1) {
      nextInterval = 6;
    } else {
      nextInterval = Math.round(interval * easeFactor);
    }
    nextRepetitions += 1;
  }

  nextEaseFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  if (nextEaseFactor < 1.3) {
    nextEaseFactor = 1.3;
  }

  const nextReviewDate = new Date();
  nextReviewDate.setDate(nextReviewDate.getDate() + nextInterval);

  return {
    repetitions: nextRepetitions,
    interval: nextInterval,
    easeFactor: parseFloat(nextEaseFactor.toFixed(2)),
    nextReviewDate: nextReviewDate.toISOString()
  };
}

export default function App() {
  const [decks, setDecks] = useState<Deck[]>(() => {
    const local = localStorage.getItem("learnflow_decks_db");
    return local ? JSON.parse(local) : DEFAULT_DECKS;
  });

  const [activeTab, setActiveTab] = useState<"decks" | "upload" | "study" | "stats" | "groups" | "profile">("decks");
  const [currentDeckId, setCurrentDeckId] = useState<string | null>(null);
  const [studySessionCards, setStudySessionCards] = useState<Card[]>([]);

  // Gamification & Social states
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [studyGroups, setStudyGroups] = useState<StudyGroup[]>([]);
  const [unlockedAlert, setUnlockedAlert] = useState<Achievement | null>(null);

  // Group learning states
  const [selectedGroupId, setSelectedGroupId] = useState<string>("group-devops");
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupTopic, setNewGroupTopic] = useState("");
  const [newGroupDesc, setNewGroupDesc] = useState("");
  
  // Profile editor states
  const [editUsername, setEditUsername] = useState("");
  const [editAvatarColor, setEditAvatarColor] = useState("");

  const fetchUserProfile = async () => {
    try {
      const res = await fetch(`/api/user-profile?email=gumarschool@gmail.com`);
      if (res.ok) {
        const data = await res.json();
        setUserProfile(data.profile);
        setAchievements(data.achievements);
      }
    } catch (e) {
      console.error("Failed to fetch user profile", e);
    }
  };

  useEffect(() => {
    if (userProfile && !editUsername) {
      setEditUsername(userProfile.username);
      setEditAvatarColor(userProfile.avatarColor);
    }
  }, [userProfile, editUsername]);

  const fetchStudyGroups = async () => {
    try {
      const res = await fetch("/api/groups");
      if (res.ok) {
        const data = await res.json();
        setStudyGroups(data);
      }
    } catch (e) {
      console.error("Failed to fetch study groups", e);
    }
  };

  const handleSaveProfile = async () => {
    if (!editUsername.trim()) {
      showToast("Имя пользователя не может быть пустым!");
      return;
    }
    try {
      const res = await fetch("/api/user-profile/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "gumarschool@gmail.com",
          username: editUsername,
          avatarColor: editAvatarColor
        })
      });
      if (res.ok) {
        const data = await res.json();
        setUserProfile(data.profile);
        showToast("Успешно: Ваш профиль обновлен!");
        fetchStudyGroups();
      }
    } catch (e) {
      console.error("Failed to update profile", e);
      showToast("Ошибка при сохранении профиля.");
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim() || !newGroupTopic.trim()) {
      showToast("Пожалуйста, заполните название группы и тему!");
      return;
    }
    try {
      const res = await fetch("/api/groups/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newGroupName,
          topic: newGroupTopic,
          description: newGroupDesc,
          creatorEmail: "gumarschool@gmail.com"
        })
      });
      if (res.ok) {
        const data = await res.json();
        showToast(`Успешно создана группа "${data.group.name}"!`);
        setNewGroupName("");
        setNewGroupTopic("");
        setNewGroupDesc("");
        setSelectedGroupId(data.group.id);
        fetchStudyGroups();
        fetchUserProfile();
      }
    } catch (e) {
      console.error("Failed to create study group", e);
      showToast("Ошибка при создании группы.");
    }
  };

  const handleJoinGroup = async (groupId: string) => {
    try {
      const res = await fetch("/api/groups/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "gumarschool@gmail.com",
          groupId
        })
      });
      if (res.ok) {
        const data = await res.json();
        showToast(`Успешно: Вы присоединились к группе "${data.group.name}"!`);
        fetchStudyGroups();
        fetchUserProfile();
      }
    } catch (e) {
      console.error("Failed to join study group", e);
      showToast("Ошибка при вступлении в группу.");
    }
  };

  const logUserAction = async (metric: string) => {
    try {
      const res = await fetch("/api/user-profile/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "gumarschool@gmail.com",
          metric
        })
      });
      if (res.ok) {
        const data = await res.json();
        setUserProfile(data.profile);
        if (data.newlyUnlocked && data.newlyUnlocked.length > 0) {
          data.newlyUnlocked.forEach((ach: Achievement) => {
            setUnlockedAlert(ach);
            showToast(`🏆 Достижение разблокировано: "${ach.title}"!`);
          });
        }
        fetchStudyGroups();
      }
    } catch (e) {
      console.error("Failed to log user action in server", e);
    }
  };

  // Run on first load to synchronize profile parameters
  useEffect(() => {
    fetchUserProfile();
    fetchStudyGroups();
  }, []);
  const [currentCardIndex, setCurrentCardIndex] = useState<number>(0);
  const [showResolution, setShowResolution] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // AI Generation configuration states
  const [payloadText, setPayloadText] = useState("");
  const [payloadPrompt, setPayloadPrompt] = useState("");
  const [aiLevel, setAiLevel] = useState("Middle");
  const [selectedGenTemplate, setSelectedGenTemplate] = useState<"ALL" | "FLASHCARD" | "QUIZ" | "TERMINAL_PUZZLE" | "FILL_BLANKS" | "SPOT_FLAW">("ALL");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState(0); 
  const [metaResult, setMetaResult] = useState<{ topic: string; level: string; expertPrompt: string } | null>(null);

  // Drag and drop states
  const [dragActive, setDragActive] = useState(false);

  // Search & Filtering states in Decks tab
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLevel, setSelectedLevel] = useState("all");
  const [selectedTopic, setSelectedTopic] = useState("all");

  // Deck / Card Editor states
  const [pendingDeck, setPendingDeck] = useState<Deck | null>(null);

  // Dynamic self-populating topic set
  const uniqueTopics = useMemo(() => {
    const topics = new Set<string>();
    decks.forEach((deck) => {
      if (deck.topic) {
        topics.add(deck.topic.trim());
      }
    });
    return Array.from(topics);
  }, [decks]);

  // Combined filtered decks
  const filteredDecks = useMemo(() => {
    return decks.filter((deck) => {
      const titleLower = deck.title.toLowerCase();
      const descLower = deck.description.toLowerCase();
      const topicLower = deck.topic.toLowerCase();
      const queryLower = searchQuery.toLowerCase();

      const matchesQuery = 
        titleLower.includes(queryLower) || 
        descLower.includes(queryLower) || 
        topicLower.includes(queryLower);

      let matchesLevel = true;
      if (selectedLevel !== "all") {
        matchesLevel = deck.level.toLowerCase().includes(selectedLevel.toLowerCase());
      }

      const matchesTopic = selectedTopic === "all" || deck.topic.trim() === selectedTopic;

      return matchesQuery && matchesLevel && matchesTopic;
    });
  }, [decks, searchQuery, selectedLevel, selectedTopic]);

  // Helper models for manual deck edits & creation templates
  const handleCreateManualDeck = () => {
    setPendingDeck({
      id: `deck-${Date.now()}`,
      title: "Новая учебная колода",
      description: "Индивидуальный набор для адаптивного интервального обучения.",
      level: "Middle",
      topic: "Новая тема",
      cards: []
    });
    setActiveTab("editor");
    showToast("Создайте карточки вручную, выбирая нужные интерактивные шаблоны!");
  };

  const updatePendingDeckMeta = (key: keyof Deck, value: any) => {
    if (!pendingDeck) return;
    setPendingDeck({
      ...pendingDeck,
      [key]: value
    });
  };

  const updatePendingCard = (cardId: string, updatedFields: Partial<Card>) => {
    if (!pendingDeck) return;
    setPendingDeck({
      ...pendingDeck,
      cards: pendingDeck.cards.map((card) => {
        if (card.id === cardId) {
          return {
            ...card,
            ...updatedFields
          };
        }
        return card;
      })
    } as Deck);
  };

  const updatePendingCardContent = (cardId: string, contentUpdates: Record<string, any>) => {
    if (!pendingDeck) return;
    setPendingDeck({
      ...pendingDeck,
      cards: pendingDeck.cards.map((card) => {
        if (card.id === cardId) {
          return {
            ...card,
            content: {
              ...card.content,
              ...contentUpdates
            }
          };
        }
        return card;
      })
    } as Deck);
  };

  const handlePendingCardTypeChange = (cardId: string, newType: Card["type"]) => {
    if (!pendingDeck) return;
    
    let newContent: any = {};
    if (newType === "FLASHCARD") {
      newContent = { question: "Новый вопрос", answer: "Формулировка ответа" };
    } else if (newType === "QUIZ") {
      newContent = { 
        question: "Какая технология используется для...?", 
        options: ["Вариант A", "Вариант B", "Вариант C", "Вариант D"], 
        correct_index: 0, 
        explanation: "Подробное объяснение правильного ответа." 
      };
    } else if (newType === "TERMINAL_PUZZLE") {
      newContent = { 
        instruction: "Запустите команду...", 
        puzzle_blocks: ["command", "arg1", "arg2"], 
        correct_regex: "^command" 
      };
    } else if (newType === "FILL_BLANKS") {
      newContent = { 
        code_template: "docker run [ 1 ] [ 2 ]", 
        answers: { "1": "-d", "2": "nginx" }, 
        explanation: "Запуск nginx сервера в фоновом режиме." 
      };
    } else if (newType === "SPOT_FLAW") {
      newContent = { 
        code_lines: ["const token = '123';", "db.auth(token);"], 
        flawed_line_index: 0, 
        vulnerability_name: "Hardcoded Secret", 
        explanation: "Пароли или ключи доступа не должны храниться в открытом виде в коде." 
      };
    }

    setPendingDeck({
      ...pendingDeck,
      cards: pendingDeck.cards.map((card) => {
        if (card.id === cardId) {
          return {
            ...card,
            type: newType,
            content: newContent
          } as Card;
        }
        return card;
      })
    });
  };

  const handleAddCardToPending = (type: Card["type"]) => {
    if (!pendingDeck) return;

    let defaultContent: any = {};
    let defaultPrompt = "minimalist neon tech concept vector, emerald glowing strokes, deep black background";

    if (type === "FLASHCARD") {
      defaultContent = { question: "Новый теоретический вопрос?", answer: "Подробный ответ." };
      defaultPrompt = "minimalist glowing server nodes, dark vector background, green neon accents";
    } else if (type === "QUIZ") {
      defaultContent = { 
        question: "Новый вопрос викторины?", 
        options: ["Вариант ответа один", "Вариант ответа два", "Вариант ответа три", "Вариант ответа четыре"], 
        correct_index: 0, 
        explanation: "Пояснение, почему Вариант 1 является правильным выбором." 
      };
      defaultPrompt = "stylized question mark in dark green tech grid vector illustration";
    } else if (type === "TERMINAL_PUZZLE") {
      defaultContent = { 
        instruction: "Запустите докер-контейнер командой docker run -d nginx", 
        puzzle_blocks: ["docker", "run", "-d", "nginx"], 
        correct_regex: "^docker run -d nginx$" 
      };
      defaultPrompt = "neon dark terminal glowing cursor green lines UI design";
    } else if (type === "FILL_BLANKS") {
      defaultContent = { 
        code_template: "docker run [ 1 ] -p 80:80 [ 2 ]", 
        answers: { "1": "-d", "2": "nginx" }, 
        explanation: "Сначала указываем флаг фонового режима, а в конце — название образа." 
      };
      defaultPrompt = "minimalist vector of paper documents with checkmarks and code brackets, green theme";
    } else if (type === "SPOT_FLAW") {
      defaultContent = { 
        code_lines: ["const password = 'root';", "connect(password);"], 
        flawed_line_index: 0, 
        vulnerability_name: "Hardcoded Credentials", 
        explanation: "Использование захардкоженных логинов и паролей создает критическую уязвимость." 
      };
      defaultPrompt = "glitch tech binary code cyber security error green, matrix style minimalist";
    }

    const newCard: Card = {
      id: `card-man-${Date.now()}-${pendingDeck.cards.length}`,
      type: type,
      imagePrompt: defaultPrompt,
      imageStatus: "PENDING",
      imageUrl: null,
      repetitions: 0,
      interval: 0,
      easeFactor: 2.5,
      nextReviewDate: new Date().toISOString(),
      content: defaultContent
    } as any;

    setPendingDeck({
      ...pendingDeck,
      cards: [...pendingDeck.cards, newCard]
    });

    showToast(`Добавлена карточка по шаблону ${type}!`);
  };

  const handleDeletePendingCard = (cardId: string) => {
    if (!pendingDeck) return;
    setPendingDeck({
      ...pendingDeck,
      cards: pendingDeck.cards.filter((c) => c.id !== cardId)
    });
    showToast("Карточка удалена из колоды.");
  };

  const handleSavePendingDeck = () => {
    if (!pendingDeck) return;

    if (!pendingDeck.title.trim()) {
      showToast("Заполните название колоды!");
      return;
    }
    if (!pendingDeck.topic.trim()) {
      showToast("Заполните тему колоды!");
      return;
    }

    const exists = decks.some((d) => d.id === pendingDeck.id);

    let updatedDecks: Deck[];
    if (exists) {
      updatedDecks = decks.map((d) => d.id === pendingDeck.id ? pendingDeck : d);
      showToast(`Колода "${pendingDeck.title}" успешно обновлена!`);
    } else {
      updatedDecks = [pendingDeck, ...decks];
      showToast(`Новая колода "${pendingDeck.title}" успешно зарегистрирована!`);
    }

    setDecks(updatedDecks);
    setPendingDeck(null);
    setActiveTab("decks");
  };

  const handleCancelPendingDeck = () => {
    setPendingDeck(null);
    setActiveTab("decks");
    showToast("Изменения отменены.");
  };

  // Save to locale
  useEffect(() => {
    localStorage.setItem("learnflow_decks_db", JSON.stringify(decks));
  }, [decks]);

  const showToast = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => {
      setFeedbackMsg(null);
    }, 4000);
  };

  const currentDeck = useMemo(() => {
    return decks.find((d) => d.id === currentDeckId);
  }, [decks, currentDeckId]);

  // SM-2 dashboard statistics
  const totalCards = useMemo(() => decks.reduce((acc, d) => acc + d.cards.length, 0), [decks]);
  
  const dueTodayCards = useMemo(() => {
    const now = new Date();
    return decks.reduce((acc, d) => 
      acc + d.cards.filter((c) => new Date(c.nextReviewDate) <= now).length, 0
    );
  }, [decks]);

  const masteredCards = useMemo(() => {
    return decks.reduce((acc, d) => 
      acc + d.cards.filter((c) => c.repetitions >= 4).length, 0
    );
  }, [decks]);

  const avgEaseFactor = useMemo(() => {
    const totalCount = decks.reduce((acc, d) => acc + d.cards.length, 0);
    if (totalCount === 0) return 2.5;
    const totalSum = decks.reduce((acc, d) => 
      acc + d.cards.reduce((s, c) => s + c.easeFactor, 0), 0
    );
    return parseFloat((totalSum / totalCount).toFixed(2));
  }, [decks]);

  const handleStartSession = (deckId: string) => {
    const targetDeck = decks.find((d) => d.id === deckId);
    if (!targetDeck || targetDeck.cards.length === 0) {
      showToast("В этой колоде нет тренировочных карточек!");
      return;
    }

    const now = new Date();
    // Filter cards scheduled for review today, or load all options if none are due (for immediate practice)
    const dueCards = targetDeck.cards.filter((c) => new Date(c.nextReviewDate) <= now);
    const sessionCards = dueCards.length > 0 ? dueCards : targetDeck.cards;

    setStudySessionCards(sessionCards);
    setCurrentDeckId(deckId);
    setCurrentCardIndex(0);
    setShowResolution(false);
    setActiveTab("study");
  };

  const handleSM2Rating = (quality: number) => {
    const currentCard = studySessionCards[currentCardIndex];
    const update = calculateSM2(
      quality, 
      currentCard.repetitions, 
      currentCard.interval, 
      currentCard.easeFactor
    );

    // Update state & persistence
    const updatedDecks = decks.map((d) => {
      if (d.id === currentDeckId) {
        return {
          ...d,
          cards: d.cards.map((c) => {
            if (c.id === currentCard.id) {
              return { ...c, ...update };
            }
            return c;
          }),
        };
      }
      return d;
    });

    setDecks(updatedDecks);
    
    // Asynchronously log action points and unlock achievements on the server
    logUserAction("cards_rated");
    if (quality >= 3) {
      if (currentCard.type === "QUIZ") {
        logUserAction("quizzes_solved");
      } else if (currentCard.type === "SPOT_FLAW") {
        logUserAction("flaws_found");
      } else if (currentCard.type === "TERMINAL_PUZZLE") {
        logUserAction("terminals_solved");
      } else if (currentCard.type === "FILL_BLANKS") {
        logUserAction("blanks_filled");
      }
    }

    showToast(`Интервалы повторений обновлены: ${update.interval} дн.`);

    if (currentCardIndex + 1 < studySessionCards.length) {
      setCurrentCardIndex((prev) => prev + 1);
      setShowResolution(false);
    } else {
      showToast("Поздравляем! Тренировочная сессия полностью пройдена.");
      setActiveTab("decks");
      setCurrentDeckId(null);
    }
  };

  const handleImageLoaded = (cardId: string, imageUrl: string) => {
    setDecks((prevDecks) => {
      return prevDecks.map((d) => ({
        ...d,
        cards: d.cards.map((c) => {
          if (c.id === cardId) {
            return {
              ...c,
              imageUrl,
              imageStatus: "READY" as const,
            };
          }
          return c;
        }),
      }));
    });
  };

  // Drag and drop parsing helpers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target && typeof event.target.result === "string") {
          setPayloadText(event.target.result);
          showToast(`Импортирован файл: ${file.name}`);
        }
      };
      reader.readAsText(file);
    }
  };

  const handleManualFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target && typeof event.target.result === "string") {
          setPayloadText(event.target.result);
          showToast(`Загружен файл: ${file.name}`);
        }
      };
      reader.readAsText(file);
    }
  };

  // AI Generation Pipeline using actual `/api/generate-deck` route with progress triggers
  const executeGeneration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payloadPrompt.trim() && !payloadText.trim()) {
      showToast("Укажите тему или загрузите технические логи!");
      return;
    }

    setIsGenerating(true);
    // Dynamic loading metrics progress
    setGenerationStep(1); // Metadata analysis (Profiling)
    
    // Simulate progressive disclosure steps
    setTimeout(() => {
      setGenerationStep(2); // Expert Persona Generation
      setMetaResult({
        topic: payloadPrompt ? payloadPrompt : "IT Infrastructure Analysis",
        level: aiLevel,
        expertPrompt: `ИИ автоматически откалиброван под роль: Senior DevOps & Systems Methodology Architect.`,
      });
    }, 1500);

    setTimeout(() => {
      setGenerationStep(3); // Interactive generator & FLUX cues
    }, 3200);

    try {
      const resp = await fetch("/api/generate-deck", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          textInput: payloadText,
          promptInput: payloadPrompt,
          selectedGenTemplate: selectedGenTemplate,
          aiLevel: aiLevel,
        }),
      });

      if (!resp.ok) {
        throw new Error("Не удалось связаться с сервером AI-генерации");
      }

      const data = await resp.json();
      if (data.deck) {
        setPendingDeck(data.deck);
        setActiveTab("editor");
        showToast(`Gemini сгенерировал колоду! Отредактируйте квизы и карточки перед добавлением.`);
      } else {
        throw new Error(data.error || "Ошибка генерации");
      }
    } catch (err: any) {
      console.error(err);
      showToast(`Проблема при генерации: ${err.message || "Неизвестная ошибка"}`);
    } finally {
      setIsGenerating(false);
      setGenerationStep(0);
      setMetaResult(null);
      setPayloadPrompt("");
      setPayloadText("");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-dark-950 font-sans text-gray-200">
      
      {/* Toast Alert Feedback */}
      <AnimatePresence>
        {feedbackMsg && (
          <motion.div 
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            id="toast-notification"
            className="fixed top-6 right-6 z-50 flex items-center gap-3 bg-brand-950 border border-brand-500/30 text-brand-300 px-5 py-4 rounded-xl shadow-2xl"
          >
            <Activity className="w-4 h-4 text-brand-400 animate-pulse" />
            <span className="text-xs font-semibold font-sans">{feedbackMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dynamic Achievement Unlocked Alert Overlay */}
      <AnimatePresence>
        {unlockedAlert && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-6">
            <motion.div 
              initial={{ scale: 0.9, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 20, opacity: 0 }}
              id="achievement-alert-box"
              className="bg-[#0b0f12] border-2 border-[#16a34a] rounded-xl p-8 max-w-sm text-center relative shadow-2xl space-y-4"
            >
              <div className="w-16 h-16 rounded-full bg-[#052e16]/30 border border-[#16a34a] mx-auto flex items-center justify-center text-[#4ade80] text-3xl shrink-0 shadow-inner">
                🏆
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#4ade80]">Достижение разблокировано!</span>
                <h3 className="text-xl font-bold text-white mt-1 leading-tight">{unlockedAlert.title}</h3>
                <p className="text-xs text-[#9ca3af] leading-relaxed mt-2">{unlockedAlert.description}</p>
              </div>
              <div className="bg-[#052e16]/20 border border-[#052e16] text-[11px] font-mono rounded-lg py-1.5 text-[#4ade80] text-center">
                +200 XP Бонус
              </div>
              <button 
                onClick={() => setUnlockedAlert(null)}
                className="w-full py-2.5 bg-[#16a34a] hover:bg-[#16a34a]/90 text-white rounded-lg text-xs font-bold tracking-wide transition-all active:scale-95 cursor-pointer"
              >
                Отлично!
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modern High-End Top Navigation (Height 72px) */}
      <header className="h-[72px] border-b border-[#052e16] bg-[#06080a]/85 backdrop-blur-md sticky top-0 z-40 px-6 sm:px-10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-[#16a34a] rounded-lg flex items-center justify-center shrink-0">
            <div className="w-4 h-4 border-2 border-white rounded-sm"></div>
          </div>
          <span className="text-[20px] sm:text-[24px] font-bold tracking-tighter text-white select-none">
            LearnFlow <span className="text-[#16a34a]">Engine</span>
          </span>
        </div>

        {/* Tab Selection Navigation Bar */}
        <nav className="flex gap-1 p-1 bg-[#0b0f12] rounded-full border border-[#052e16] overflow-x-auto max-w-[50%] sm:max-w-none scrollbar-none">
          <button 
            id="tab-btn-decks"
            onClick={() => { setActiveTab("decks"); setCurrentDeckId(null); }}
            className={`px-3 sm:px-4 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === "decks" 
                ? "bg-[#052e16] text-[#4ade80]" 
                : "text-[#9ca3af] hover:text-[#f4f5f6]"
            }`}
          >
            Колоды
          </button>
          
          <button 
            id="tab-btn-upload"
            onClick={() => setActiveTab("upload")}
            className={`px-3 sm:px-4 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === "upload" 
                ? "bg-[#052e16] text-[#4ade80]" 
                : "text-[#9ca3af] hover:text-[#f4f5f6]"
            }`}
          >
            Создать
          </button>

          <button 
            id="tab-btn-groups"
            onClick={() => setActiveTab("groups")}
            className={`px-3 sm:px-4 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === "groups" 
                ? "bg-[#052e16] text-[#4ade80]" 
                : "text-[#9ca3af] hover:text-[#f4f5f6]"
            }`}
          >
            Группы
          </button>
          
          <button 
            id="tab-btn-stats"
            onClick={() => setActiveTab("stats")}
            className={`px-3 sm:px-4 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === "stats" 
                ? "bg-[#052e16] text-[#4ade80]" 
                : "text-[#9ca3af] hover:text-[#f4f5f6]"
            }`}
          >
            Аналитика
          </button>

          <button 
            id="tab-btn-profile"
            onClick={() => setActiveTab("profile")}
            className={`px-3 sm:px-4 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === "profile" 
                ? "bg-[#052e16] text-[#4ade80]" 
                : "text-[#9ca3af] hover:text-[#f4f5f6]"
            }`}
          >
            Профиль
          </button>
        </nav>

        <div className="flex items-center gap-4 shrink-0">
          <div className="text-right hidden sm:block">
            <div className="text-[10px] font-mono uppercase tracking-[0.1em] text-[#9ca3af]">Опыт (EXP)</div>
            <div className="text-sm font-bold text-[#4ade80]">{userProfile?.points || 0} XP</div>
          </div>
          <button 
            id="header-profile-avatar"
            onClick={() => setActiveTab("profile")}
            className="w-10 h-10 rounded-full border flex items-center justify-center text-white font-bold text-xs cursor-pointer shadow-lg hover:brightness-110 active:scale-95 transition-all outline-none"
            style={{ 
              backgroundColor: userProfile?.avatarColor || "#16a34a",
              borderColor: userProfile?.avatarColor ? `${userProfile.avatarColor}80` : "#052e16" 
            }}
          >
            {(userProfile?.username || "LF").substring(0, 2).toUpperCase()}
          </button>
        </div>
      </header>

      {/* App Workspace Entry Column Constraint */}
      <main className="flex-grow w-full max-w-[768px] mx-auto pt-12 px-6 pb-20 flex flex-col justify-start">
        
        {/* VIEW 1: DECKS INDEX */}
        {activeTab === "decks" && (
          <div className="space-y-8 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
              <div>
                <h2 className="text-[28px] font-bold tracking-tight text-white leading-tight font-sans">Обучающие колоды</h2>
                <p className="text-[#9ca3af] text-[15px] mt-1 font-sans">Управляйте интервальным повторением для уменьшения когнитивной нагрузки.</p>
              </div>
              
              <button
                id="btn-create-floating"
                onClick={() => setActiveTab("upload")}
                className="self-start sm:self-auto px-5 py-3 bg-[#16a34a] hover:bg-[#16a34a]/90 text-white rounded-xl text-xs font-semibold tracking-wide transition-all select-none flex items-center gap-2 shadow-xl shadow-black/40"
              >
                <Sparkles className="w-4 h-4 text-[#4ade80]" />
                Создать
              </button>
            </div>

            {/* Search and Filters Segment */}
            <div className="bg-[#0b0f12] border border-[#052e16] rounded-xl p-4 flex flex-col md:flex-row gap-4 items-center justify-between shadow-lg">
              {/* Search text input */}
              <div className="relative w-full md:flex-1">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-gray-500">
                  <Search className="w-4 h-4" />
                </span>
                <input
                  id="deck-search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Поиск по названию, теме или описанию..."
                  className="w-full pl-10 pr-4 py-2.5 bg-[#06080a] border border-[#052e16] rounded-lg text-xs text-gray-200 placeholder-gray-500 focus:border-[#16a34a] focus:outline-none focus:ring-1 focus:ring-[#16a34a]/30 transition-all font-sans"
                />
              </div>

              {/* Filtering dropdowns */}
              <div className="flex gap-3.5 w-full md:w-auto">
                {/* Level selection filter */}
                <div className="relative flex-1 md:flex-none">
                  <select
                    id="deck-filter-level"
                    value={selectedLevel}
                    onChange={(e) => setSelectedLevel(e.target.value)}
                    className="w-full md:w-[155px] bg-[#06080a] border border-[#052e16] rounded-lg px-3 py-2.5 text-xs text-gray-300 focus:border-[#16a34a] focus:outline-none"
                  >
                    <option value="all">Все уровни</option>
                    <option value="beginner">Beginner</option>
                    <option value="middle">Middle</option>
                    <option value="senior">Senior</option>
                    <option value="expert">Expert</option>
                  </select>
                </div>

                {/* Topic selection filter */}
                <div className="relative flex-1 md:flex-none">
                  <select
                    id="deck-filter-topic"
                    value={selectedTopic}
                    onChange={(e) => setSelectedTopic(e.target.value)}
                    className="w-full md:w-[160px] bg-[#06080a] border border-[#052e16] rounded-lg px-3 py-2.5 text-xs text-[#9ca3af] focus:border-[#16a34a] focus:outline-none animate-none"
                  >
                    <option value="all">Все разделы</option>
                    {uniqueTopics.map((topic) => (
                      <option key={topic} value={topic}>{topic}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {decks.length === 0 ? (
              <div id="empty-state" className="border border-[#052e16] bg-[#0b0f12] rounded-xl p-12 text-center space-y-4 shadow-2xl">
                <Layers2 className="w-10 h-10 text-[#16a34a] mx-auto" />
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-gray-300">Колоды пусты</h3>
                  <p className="text-xs text-[#9ca3af]">Загрузите или сгенерируйте новые учебные карточки.</p>
                </div>
              </div>
            ) : filteredDecks.length === 0 ? (
              <div id="no-search-results" className="border border-[#052e16] bg-[#0b0f12]/30 rounded-xl p-12 text-center space-y-3 shadow-inner">
                <Filter className="w-8 h-8 text-amber-500/60 mx-auto animate-pulse" />
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-gray-300">Ничего не найдено</h3>
                  <p className="text-xs text-[#9ca3af]">Попробуйте скорректировать поисковый запрос или фильтры.</p>
                </div>
                <button 
                  onClick={() => { setSearchQuery(""); setSelectedLevel("all"); setSelectedTopic("all"); }} 
                  className="px-5 py-2.5 bg-[#052e16] hover:bg-[#16a34a]/20 border border-[#16a34a]/30 rounded-xl text-xs text-[#4ade80] transition-all cursor-pointer"
                >
                  Сбросить фильтры
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredDecks.map((deck) => {
                  const now = new Date();
                  const targetDueCount = deck.cards.filter((c) => new Date(c.nextReviewDate) <= now).length;

                  return (
                    <div 
                      id={`deck-card-${deck.id}`}
                      key={deck.id} 
                      className="bg-[#0b0f12] border border-[#052e16] rounded-xl p-6 transition-all duration-300 flex flex-col justify-between hover:border-[#16a34a] shadow-2xl group"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-[10px] font-mono uppercase tracking-widest text-[#4ade80] bg-[#052e16]/30 px-3 py-1 rounded-full border border-[#16a34a]/20">
                            {deck.level}
                          </span>
                          
                          {targetDueCount > 0 ? (
                            <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-[10px] text-amber-500 font-semibold uppercase tracking-wider animate-pulse">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                              Повторить сегодня: {targetDueCount}
                            </span>
                          ) : (
                            <span className="px-3 py-1 rounded-full bg-[#052e16]/30 border border-[#16a34a]/10 text-[10px] text-[#4ade80] font-semibold uppercase tracking-wider">
                              Актуально
                            </span>
                          )}
                        </div>

                        <h3 className="text-lg font-bold text-gray-100 group-hover:text-[#4ade80] transition-colors duration-200">
                          {deck.title}
                        </h3>
                        <p className="text-xs text-[#9ca3af] mt-2 line-clamp-3 leading-relaxed">
                          {deck.description}
                        </p>

                        <div className="flex items-center gap-4 mt-5 text-[10px] font-mono text-[#9ca3af] border-t border-[#052e16] pt-4">
                          <span className="flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5 text-[#16a34a] shrink-0" />
                            Карточек: {deck.cards.length}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-[#16a34a] shrink-0" />
                            Раздел: {deck.topic}
                          </span>
                        </div>
                      </div>

                      <div className="flex gap-2.5 mt-6">
                        <button
                          id={`btn-deck-study-${deck.id}`}
                          onClick={() => handleStartSession(deck.id)}
                          className="flex-grow py-3 bg-[#052e16]/30 hover:bg-[#052e16] border border-[#052e16] text-[#4ade80] hover:text-white rounded-xl text-xs font-bold tracking-wider uppercase transition-all duration-200 flex items-center justify-center gap-2 shadow-inner active:scale-[0.98] cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current text-[#4ade80]" />
                          Изучать
                        </button>
                        <button
                          id={`btn-deck-edit-${deck.id}`}
                          onClick={() => {
                            setPendingDeck(JSON.parse(JSON.stringify(deck))); // deep copy
                            setActiveTab("editor");
                          }}
                          className="px-4 py-3 border border-[#052e16] bg-[#0b0f12] text-gray-400 hover:text-white hover:border-[#16a34a] rounded-xl text-xs font-bold transition-all duration-200 flex items-center justify-center gap-1.5 active:scale-[0.98] cursor-pointer"
                          title="Редактировать колоду и карточки"
                        >
                          <Edit className="w-3.5 h-3.5 text-[#16a34a]" />
                          Правка
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* VIEW 2: AI GENERATION TERMINAL PORTFOLIO */}
        {activeTab === "upload" && (
          <div className="max-w-2xl mx-auto w-full animate-fadeIn space-y-8">
            <div className="text-center space-y-2">
              <div className="inline-flex p-3 rounded-2xl bg-[#052e16]/30 border border-[#16a34a]/20 text-[#4ade80] mb-2 shadow-inner">
                <PlusCircle className="w-6 h-6" />
              </div>
              <h2 className="text-[28px] font-bold tracking-tight text-white leading-tight font-sans">Создание учебной среды</h2>
              <p className="text-xs text-[#9ca3af] max-w-md mx-auto leading-relaxed font-sans">
                Введите интересующую вас тему или скопируйте файл конфигурации/логов. Наш ИИ-методолог соберет уникальный адаптивный курс.
              </p>
            </div>

            {!isGenerating ? (
              <form onSubmit={executeGeneration} className="space-y-6">
                
                {/* Drag and drop module */}
                <div 
                  id="drop-zone-frame"
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300 cursor-pointer relative group ${
                    dragActive 
                      ? "border-[#16a34a] bg-[#052e16]/20" 
                      : "border-[#052e16] hover:border-[#16a34a]/40 bg-[#0b0f12]/40 hover:bg-[#0b0f12]/80"
                  }`}
                >
                  <input 
                    id="manual-file-input"
                    type="file" 
                    onChange={handleManualFileSelect}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                  />
                  <div className="flex flex-col items-center pointer-events-none">
                    <CloudLightning className="w-9 h-9 text-[#16a34a] group-hover:text-[#4ade80] transition-colors mb-3 animate-pulse" />
                    <p className="text-xs font-semibold text-gray-200">Перетащите PDF, TXT или конфиг-файлы сюда</p>
                    <p className="text-[10px] text-[#9ca3af] mt-1">Или кликните, чтобы выбрать файл вручную</p>
                  </div>
                </div>

                {/* Optional copy paste container */}
                <div className="space-y-2">
                  <label className="block text-[10px] font-mono tracking-widest uppercase text-[#4ade80]">
                    Содержимое файлов (Логи / Выдержки из гайдов)
                  </label>
                  <textarea
                    id="payload-text-area"
                    value={payloadText}
                    onChange={(e) => setPayloadText(e.target.value)}
                    rows={4}
                    placeholder="Вставьте сюда любой объем исходного материала..."
                    className="w-full bg-[#0b0f12] border border-[#052e16] rounded-xl px-4 py-3 text-xs text-gray-300 placeholder-gray-650 focus:border-[#16a34a] focus:outline-none focus:ring-1 focus:ring-[#16a34a]/30 font-mono"
                  />
                </div>

                {/* Theme Prompt */}
                <div className="space-y-2">
                  <label className="block text-[10px] font-mono tracking-widest uppercase text-[#4ade80]">
                    Тема обучения или ИИ-инструкция (Опционально, если добавлен текст выше)
                  </label>
                  <input
                    id="payload-prompt-input"
                    type="text"
                    value={payloadPrompt}
                    onChange={(e) => setPayloadPrompt(e.target.value)}
                    placeholder="например: Способы оптимизации образов Docker, PostgreSQL Шардинг"
                    className="w-full bg-[#0b0f12] border border-[#052e16] rounded-xl px-4 py-3 text-xs text-gray-200 placeholder-gray-650 focus:border-[#16a34a] focus:outline-none focus:ring-1 focus:ring-[#16a34a]/30"
                  />
                </div>

                {/* Choice of template targeting */}
                <div className="space-y-3">
                  <label className="block text-[10px] font-mono tracking-widest uppercase text-[#4ade80]">
                    Выберите шаблон интерактивной карточки
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {[
                      { id: "ALL", label: "Все шаблоны (смешанный)", icon: "🌀" },
                      { id: "FLASHCARD", label: "Теория (флеш-карта)", icon: "🎴" },
                      { id: "QUIZ", label: "Викторина (тест)", icon: "📊" },
                      { id: "TERMINAL_PUZZLE", label: "Командный пазл", icon: "📟" },
                      { id: "FILL_BLANKS", label: "Пропуски в коде", icon: "✍️" },
                      { id: "SPOT_FLAW", label: "Поиск уязвимостей (Bug)", icon: "🐞" }
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        id={`btn-ai-template-sel-${item.id}`}
                        onClick={() => setSelectedGenTemplate(item.id as any)}
                        className={`p-3 rounded-xl border text-left transition-all duration-200 cursor-pointer flex items-center gap-2 px-3.5 py-3 ${
                          selectedGenTemplate === item.id
                            ? "border-[#16a34a] bg-[#052e16]/20 text-[#4ade80] shadow-sm shadow-[#16a34a]/10 font-bold"
                            : "border-[#052e16] bg-[#0b0f12]/30 text-gray-400 hover:border-gray-700 hover:text-gray-200"
                        }`}
                      >
                        <span className="text-sm select-none">{item.icon}</span>
                        <span className="text-[10px] font-semibold leading-tight font-sans">{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Adaptive properties under details block (Progressive Disclosure) */}
                <details className="bg-[#0b0f12]/40 border border-[#052e16] rounded-xl px-5 py-4 group">
                  <summary className="text-[11px] font-semibold text-gray-400 cursor-pointer flex items-center justify-between list-none">
                    <span>Параметры интеллектуальной адаптации</span>
                    <ChevronDown className="w-4 h-4 text-gray-500 group-open:rotate-180 transition-transform" />
                  </summary>
                  <div className="mt-4 space-y-4">
                    <div>
                      <label className="block text-[10px] font-mono uppercase tracking-wider text-[#4ade80] mb-2 font-semibold">Глубина и сложность</label>
                      <select 
                        value={aiLevel}
                        onChange={(e) => setAiLevel(e.target.value)}
                        className="w-full bg-[#0b0f12] border border-[#052e16] rounded-lg px-3 py-2.5 text-xs text-gray-300 focus:border-[#16a34a] focus:outline-none focus:ring-1 focus:ring-[#16a34a]/30"
                      >
                        <option value="Middle">Middle — Упор на практические навыки и решение багов</option>
                        <option value="Senior">Senior — Высокий уровень абстракции, уязвимостей сети и архитектура</option>
                        <option value="Expert">Extreme Expert — Поиск критических багов безопасности ядра (Spot the flaws)</option>
                      </select>
                    </div>
                  </div>
                </details>

                <button
                  id="btn-trigger-ai-run"
                  type="submit"
                  className="w-full py-4 bg-[#16a34a] hover:bg-[#16a34a]/90 text-white rounded-xl text-xs font-bold tracking-wider uppercase transition-all duration-300 shadow-xl shadow-black/40 select-none active:scale-[0.98] cursor-pointer"
                >
                  Сформировать эксп-модель в Gemini
                </button>

                <div className="flex items-center gap-3 my-4">
                  <div className="flex-grow h-px bg-[#052e16]/40"></div>
                  <span className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">или</span>
                  <div className="flex-grow h-px bg-[#052e16]/40"></div>
                </div>

                <button
                  id="btn-trigger-manual"
                  type="button"
                  onClick={handleCreateManualDeck}
                  className="w-full py-4 bg-[#0b0f12] hover:bg-[#052e16]/20 border border-[#052e16] hover:border-[#16a34a] text-gray-300 hover:text-white rounded-xl text-xs font-bold tracking-wider uppercase transition-all duration-300 shadow-xl select-none active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#16a34a]" />
                  Создать колоду вручную (по шаблонам)
                </button>
              </form>
            ) : (
              /* PROGRESS STAGE METRO LOGS */
              <div className="bg-dark-900 border border-emerald-950/20 rounded-2xl p-8 space-y-8 animate-fadeIn">
                <div className="text-center space-y-2">
                  <div className="relative inline-block">
                    <div className="w-14 h-14 rounded-full border-[3px] border-emerald-950 border-t-brand-500 animate-spin"></div>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Sparkles className="w-5 h-5 text-brand-400" />
                    </div>
                  </div>
                  <h3 className="text-sm font-bold text-white font-sans">Сборка учебного фрейма</h3>
                  <p className="text-[10px] text-gray-500">Пожалуйста, не перезагружайте страницу. Идет синхронизация методологии.</p>
                </div>

                <div className="space-y-5 border-t border-emerald-950/20 pt-6">
                  {/* Step 1 */}
                  <div className="flex items-start gap-3.5">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-mono ${
                      generationStep >= 1 ? "bg-brand-950 border border-brand-500 text-brand-300" : "bg-dark-950 text-gray-650 border border-emerald-950/20"
                    }`}>
                      1
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-200">Парсинг и мета-профилирование содержимого</p>
                      <p className="text-[10px] text-gray-500 mt-0.5">Исследование токенов документов и утилит.</p>
                    </div>
                  </div>

                  {/* Step 2 */}
                  <div className="flex items-start gap-3.5">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-mono ${
                      generationStep >= 2 ? "bg-brand-950 border border-brand-500 text-brand-300" : "bg-dark-950 text-gray-650 border border-emerald-950/20"
                    }`}>
                      2
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-semibold text-gray-200">Meta-Prompting: Формулирование Expert Persona</p>
                      <p className="text-[10px] text-gray-500 mt-0.5">Внедрение системной экспертной роли для детальных задач.</p>
                      {metaResult && (
                        <div className="mt-3 bg-dark-950 border border-emerald-950/30 rounded-xl p-3.5 text-[10px] font-mono space-y-1">
                          <div className="text-brand-400"><strong className="text-gray-400">Сложность:</strong> {metaResult.level}</div>
                          <div className="text-brand-400"><strong className="text-gray-400">Песочница:</strong> {metaResult.topic}</div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Step 3 */}
                  <div className="flex items-start gap-3.5">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-mono ${
                      generationStep >= 3 ? "bg-brand-950 border border-brand-500 text-brand-300" : "bg-dark-950 text-gray-650 border border-emerald-950/20"
                    }`}>
                      3
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-200">Генерация глубоких интерактивов & Промпты для FLUX</p>
                      <p className="text-[10px] text-gray-500 mt-0.5">Случайная подборка разных интерактивных шаблонов по ИТ-темам.</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VIEW 3: ACTIVE STUDY SESSION FRAME (Single-view focused) */}
        {activeTab === "study" && studySessionCards.length > 0 && (
          <div className="max-w-2xl mx-auto w-full animate-fadeIn space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-emerald-950/10 pb-4">
              <div className="flex items-center gap-3">
                <button
                  id="btn-back-to-decks"
                  onClick={() => { setActiveTab("decks"); setCurrentDeckId(null); }}
                  className="p-2.5 rounded-xl bg-dark-900 text-gray-400 hover:text-white transition-all active:scale-95"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <h3 className="text-sm font-bold text-gray-100">{currentDeck?.title}</h3>
                  <p className="text-[9px] text-brand-400 font-mono uppercase tracking-wider">Тема: {currentDeck?.topic}</p>
                </div>
              </div>

              {/* Progress visual indicators */}
              <div className="text-right">
                <span className="text-xs font-mono font-medium text-brand-400">
                  Карточка {currentCardIndex + 1} из {studySessionCards.length}
                </span>
                <div className="w-36 h-1 bg-dark-900 rounded-full mt-2.5 overflow-hidden">
                  <div 
                    className="h-full bg-brand-500 transition-all duration-300"
                    style={{ width: `${((currentCardIndex + 1) / studySessionCards.length) * 100}%` }}
                  ></div>
                </div>
              </div>
            </div>

            {/* Rendering matching templates */}
            <CardRenderer 
              card={studySessionCards[currentCardIndex]} 
              showResolution={showResolution}
              setShowResolution={setShowResolution}
              onRateSM2={handleSM2Rating}
              onImageLoaded={handleImageLoaded}
            />
          </div>
        )}

        {/* VIEW 4: SM-2 METRICS & COMPILATION DUMP STATUS */}
        {activeTab === "stats" && (
          <div className="space-y-8 animate-fadeIn">
            <div>
              <h2 className="text-[28px] font-bold tracking-tight text-white leading-tight font-sans">Метрики интервальных повторений</h2>
              <p className="text-xs text-[#9ca3af] mt-1">Отслеживайте состояние памяти и оптимизируйте кривую забывания Эббингауза.</p>
            </div>

            {/* Bento Grid layout */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-[#0b0f12] border border-[#052e16] rounded-xl p-5 flex items-center gap-4.5 shadow-2xl">
                <div className="w-10 h-10 rounded-xl bg-[#052e16]/30 border border-[#16a34a]/20 text-[#4ade80] flex items-center justify-center shrink-0 shadow-inner">
                  <Database className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <p className="text-[9px] font-mono uppercase tracking-wider text-[#9ca3af]">Всего карточек</p>
                  <h4 id="stat-total-cards" className="text-lg font-bold text-white mt-1">{totalCards}</h4>
                </div>
              </div>

              <div className="bg-[#0b0f12] border border-[#052e16] rounded-xl p-5 flex items-center gap-4.5 shadow-2xl">
                <div className="w-10 h-10 rounded-xl bg-[#052e16]/30 border border-amber-500/10 text-amber-500 flex items-center justify-center shrink-0 shadow-inner">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[9px] font-mono uppercase tracking-wider text-[#9ca3af] font-sans">Требует повторения</p>
                  <h4 id="stat-due-today" className="text-lg font-bold text-white mt-1">{dueTodayCards}</h4>
                </div>
              </div>

              <div className="bg-[#0b0f12] border border-[#052e16] rounded-xl p-5 flex items-center gap-4.5 shadow-2xl">
                <div className="w-10 h-10 rounded-xl bg-[#052e16]/30 border border-blue-500/15 text-blue-400 flex items-center justify-center shrink-0 shadow-inner">
                  <Award className="w-5 h-5 flex shrink-0" />
                </div>
                <div>
                  <p className="text-[9px] font-mono uppercase tracking-wider text-[#9ca3af]">Усвоено (rep ≥ 4)</p>
                  <h4 id="stat-mastered" className="text-lg font-bold text-white mt-1">{masteredCards}</h4>
                </div>
              </div>

              <div className="bg-[#0b0f12] border border-[#052e16] rounded-xl p-5 flex items-center gap-4.5 shadow-2xl">
                <div className="w-10 h-10 rounded-xl bg-[#052e16]/30 border border-[#16a34a]/20 text-emerald-400 flex items-center justify-center shrink-0 shadow-inner">
                  <Flame className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[9px] font-mono uppercase tracking-wider text-[#9ca3af]">Средний Ease Factor</p>
                  <h4 id="stat-avg-ef" className="text-lg font-bold text-white mt-1">{avgEaseFactor}</h4>
                </div>
              </div>
            </div>

            {/* Direct Memory Database table representing technical layout */}
            <div className="bg-[#0b0f12] border border-[#052e16] rounded-xl p-6 shadow-2xl">
              <h3 className="text-sm font-bold text-gray-100 mb-5 flex items-center gap-2">
                <Database className="w-4.5 h-4.5 text-[#16a34a]" />
                Системный дамп параметров обучения
              </h3>
              
              <div className="overflow-x-auto border border-[#052e16] rounded-lg">
                <table className="w-full text-left text-xs font-mono border-collapse">
                  <thead>
                    <tr className="border-b border-[#052e16] bg-[#052e16]/10 text-[#9ca3af] select-none">
                      <th className="py-3 px-4 font-mono text-[10px] text-gray-400 uppercase tracking-wider">Типинтерактива</th>
                      <th className="py-3 px-4 font-mono text-[10px] text-gray-400 uppercase tracking-wider">Итераций (rep)</th>
                      <th className="py-3 px-4 font-mono text-[10px] text-gray-400 uppercase tracking-wider">Интервал (дн.)</th>
                      <th className="py-3 px-4 font-mono text-[10px] text-gray-400 uppercase tracking-wider">Ease Factor</th>
                      <th className="py-3 px-4 font-mono text-[10px] text-gray-400 uppercase tracking-wider">Дата показа</th>
                    </tr>
                  </thead>
                  <tbody>
                    {decks.flatMap((d) => d.cards).map((card) => (
                      <tr key={card.id} className="border-b border-[#052e16]/30 text-gray-300 hover:bg-[#052e16]/10 transition-colors">
                        <td className="py-3.5 px-4 font-semibold text-[#4ade80]">{card.type}</td>
                        <td className="py-3.5 px-4">{card.repetitions}</td>
                        <td className="py-3.5 px-4">{card.interval}</td>
                        <td className="py-3.5 px-4">{card.easeFactor}</td>
                        <td className="py-3.5 px-4 text-gray-500 text-[10px]">
                          {new Date(card.nextReviewDate).toLocaleDateString()} {new Date(card.nextReviewDate).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 5: SOCIAL STUDY GROUPS & REAL-TIME LEADERBOARDS */}
        {activeTab === "groups" && (
          <div className="space-y-8 animate-fadeIn">
            <div>
              <h2 className="text-[28px] font-bold tracking-tight text-white leading-tight font-sans">
                Учебные Группы & Соревнование
              </h2>
              <p className="text-xs text-[#9ca3af] mt-1">
                Объединяйтесь с единомышленниками, обменивайтесь опытом и соревнуйтесь в реальном времени.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
              
              {/* Left Column: Group List & Create Form */}
              <div className="lg:col-span-1 space-y-6">
                
                {/* 1. Group List Card */}
                <div className="bg-[#0b0f12] border border-[#052e16] rounded-xl p-5 space-y-4 shadow-2xl">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-[#4ade80] font-bold">
                    Доступные Группы ({studyGroups.length})
                  </h3>
                  
                  <div className="space-y-3">
                    {studyGroups.map((group) => {
                      const isMember = group.members.some((m) => m.email === "gumarschool@gmail.com");
                      const isSelected = selectedGroupId === group.id;
                      
                      return (
                        <div 
                          key={group.id}
                          onClick={() => setSelectedGroupId(group.id)}
                          className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
                            isSelected 
                              ? "bg-[#052e16]/20 border-[#16a34a]" 
                              : "bg-[#06080a] border-[#052e16] hover:border-[#16a34a]/40"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-sm font-bold text-white transition-colors">{group.name}</h4>
                            {isMember && (
                              <span className="text-[9px] font-mono px-2 py-0.5 bg-[#052e16] text-[#4ade80] rounded border border-[#16a34a]/20">
                                Участник
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-gray-400 font-mono mt-0.5">Тема: {group.topic}</p>
                          <div className="flex items-center justify-between text-[10px] text-gray-500 mt-2 pt-2 border-t border-[#052e16]/40">
                            <span>{group.members.length} участников</span>
                            <span className="text-[#16a34a] hover:underline">Подробнее →</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Create Group Card */}
                <div className="bg-[#0b0f12] border border-[#052e16] rounded-xl p-5 space-y-4 shadow-2xl">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-white font-bold flex items-center gap-2">
                    <PlusCircle className="w-4 h-4 text-[#16a34a]" />
                    Создать новую учебную группу
                  </h3>
                  
                  <form onSubmit={handleCreateGroup} className="space-y-3">
                    <div>
                      <label className="block text-[10px] font-mono text-[#9ca3af] uppercase tracking-wider mb-1">
                        Название группы *
                      </label>
                      <input 
                        type="text" 
                        value={newGroupName}
                        onChange={(e) => setNewGroupName(e.target.value)}
                        placeholder="Например: DevOps Elite"
                        className="w-full text-xs font-sans text-white bg-[#06080a] border border-[#052e16] rounded-lg p-2.5 outline-none focus:border-[#16a34a] transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-[#9ca3af] uppercase tracking-wider mb-1">
                        Тематика обучения *
                      </label>
                      <input 
                        type="text" 
                        value={newGroupTopic}
                        onChange={(e) => setNewGroupTopic(e.target.value)}
                        placeholder="Например: Kubernetes & CI/CD"
                        className="w-full text-xs font-sans text-white bg-[#06080a] border border-[#052e16] rounded-lg p-2.5 outline-none focus:border-[#16a34a] transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-[#9ca3af] uppercase tracking-wider mb-1">
                        Краткое описание
                      </label>
                      <textarea 
                        value={newGroupDesc}
                        onChange={(e) => setNewGroupDesc(e.target.value)}
                        placeholder="Опишите цели группы..."
                        rows={2}
                        className="w-full text-xs font-sans text-white bg-[#06080a] border border-[#052e16] rounded-lg p-2.5 outline-none focus:border-[#16a34a] transition-all resize-none"
                      />
                    </div>
                    <button 
                      type="submit"
                      className="w-full text-xs font-bold font-mono py-2 bg-[#16a34a] hover:bg-[#16a34a]/85 text-white rounded-lg cursor-pointer transition-all active:scale-95 text-center mt-2.5"
                    >
                      Создать & Присоединиться
                    </button>
                  </form>
                </div>

              </div>

              {/* Right Column: Group Leaderboard & Interaction */}
              <div className="lg:col-span-2 space-y-6">
                {studyGroups.find(g => g.id === selectedGroupId) ? (
                  (() => {
                    const group = studyGroups.find(g => g.id === selectedGroupId)!;
                    const isMember = group.members.some((m) => m.email === "gumarschool@gmail.com");
                    
                    // Sort members by points descending
                    const sortedMembers = [...group.members].sort((a, b) => b.points - a.points);
                    
                    return (
                      <div className="bg-[#0b0f12] border border-[#052e16] rounded-xl p-6 space-y-6 shadow-2xl">
                        
                        {/* Header Details */}
                        <div className="space-y-2 border-b border-[#052e16] pb-5">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div>
                              <h3 className="text-xl font-bold text-white">{group.name}</h3>
                              <p className="text-xs font-mono text-[#16a34a] mt-0.5">Тематика: {group.topic}</p>
                            </div>
                            
                            {!isMember ? (
                              <button 
                                onClick={() => handleJoinGroup(group.id)}
                                className="px-4 py-2 bg-[#16a34a] hover:bg-[#16a34a]/85 text-white text-xs font-bold font-mono rounded-lg transition-all active:scale-95 cursor-pointer"
                              >
                                Вступить в группу
                              </button>
                            ) : (
                              <span className="px-3 py-1 bg-[#16a34a]/10 border border-[#16a34a]/20 text-[#4ade80] text-xs font-mono rounded-lg">
                                Вы являетесь участником
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#9ca3af] leading-relaxed pt-2">
                            {group.description}
                          </p>
                        </div>

                        {/* Leaderboard Section */}
                        <div className="space-y-4">
                          <h4 className="text-xs font-mono uppercase tracking-wider text-[#9ca3af] font-bold flex items-center gap-2">
                            <Trophy className="w-4 h-4 text-amber-500" />
                            Официальный Рейтинг Участников (Real-time Leaderboard)
                          </h4>
                          
                          <div className="border border-[#052e16] rounded-lg overflow-hidden">
                            <table className="col-span-1 border-collapse w-full text-left text-xs font-sans">
                              <thead>
                                <tr className="border-b border-[#052e16] bg-[#052e16]/10 text-[#9ca3af] select-none text-[10px] font-mono uppercase tracking-wider">
                                  <th className="py-3 px-4 text-center w-12">Ранг</th>
                                  <th className="py-3 px-4">Пользователь</th>
                                  <th className="py-3 px-4 text-center">Всего опыта (XP)</th>
                                  <th className="py-3 px-4 text-center">Карт изучено</th>
                                </tr>
                              </thead>
                              <tbody>
                                {sortedMembers.map((member, index) => {
                                  const isSelf = member.email === "gumarschool@gmail.com";
                                  const rankEmoji = index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : `#${index + 1}`;
                                  
                                  return (
                                    <tr 
                                      key={member.email} 
                                      className={`border-b border-[#052e16]/30 hover:bg-[#052e16]/5 transition-colors ${
                                        isSelf ? "bg-[#16a34a]/5 font-bold" : ""
                                      }`}
                                    >
                                      <td className="py-4 px-4 text-center font-mono text-[#9ca3af]">
                                        {rankEmoji === "🥇" || rankEmoji === "🥈" || rankEmoji === "🥉" ? (
                                          <span className="text-lg">{rankEmoji}</span>
                                        ) : (
                                          <span className="text-[11px] font-mono">{rankEmoji}</span>
                                        )}
                                      </td>
                                      <td className="py-4 px-4">
                                        <div className="flex items-center gap-2.5">
                                          <div 
                                            className="w-7 h-7 rounded-full text-white text-[10px] font-bold uppercase flex items-center justify-center shadow-md shrink-0 border border-white/10"
                                            style={{ backgroundColor: member.avatarColor }}
                                          >
                                            {member.username.substring(0, 2).toUpperCase()}
                                          </div>
                                          <div className="flex flex-col">
                                            <span className={isSelf ? "text-[#4ade80]" : "text-gray-200"}>
                                              {member.username} {isSelf && " (Вы)"}
                                            </span>
                                            <span className="text-[9px] font-mono text-gray-500">{member.email}</span>
                                          </div>
                                        </div>
                                      </td>
                                      <td className="py-4 px-4 text-center text-[#4ade80] font-mono font-bold leading-none">
                                        {member.points} XP
                                      </td>
                                      <td className="py-4 px-4 text-center text-gray-400 font-mono">
                                        {member.cardsStudied}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>

                      </div>
                    );
                  })()
                ) : (
                  <div className="bg-[#0b0f12] border border-[#052e16] rounded-xl p-8 text-center text-gray-400">
                    <Trophy className="w-8 h-8 text-[#052e16] mx-auto mb-2" />
                    Пожалуйста, выберите учебную группу из списка слева.
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

        {/* VIEW 6: USER PROFILE & LIFETIME ACHIEVEMENTS */}
        {activeTab === "profile" && (
          <div className="space-y-8 animate-fadeIn">
            <div>
              <h2 className="text-[28px] font-bold tracking-tight text-white leading-tight font-sans">
                Профиль & Достижения
              </h2>
              <p className="text-xs text-[#9ca3af] mt-1">
                Персонализируйте свое сетевое имя, настраивайте цветовую палитру и изучайте личную коллекцию наград.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
              
              {/* Left Column: Personal Settings */}
              <div className="lg:col-span-1 space-y-6">
                
                <div className="bg-[#0b0f12] border border-[#052e16] rounded-xl p-6 space-y-5 shadow-2xl">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-white font-bold flex items-center gap-2">
                    <Settings className="w-4.5 h-4.5 text-[#16a34a]" />
                    Настройки Профиля
                  </h3>

                  <div className="space-y-4">
                    
                    {/* Username input */}
                    <div>
                      <label className="block text-[10px] font-mono text-[#9ca3af] uppercase tracking-wider mb-1.5">
                        Ваше имя (Callsign)
                      </label>
                      <input 
                        type="text"
                        value={editUsername}
                        onChange={(e) => setEditUsername(e.target.value)}
                        placeholder="Введите имя..."
                        className="w-full text-xs font-sans text-white bg-[#06080a] border border-[#052e16] rounded-lg p-2.5 outline-none focus:border-[#16a34a] transition-all"
                      />
                    </div>

                    {/* Avatar Color selector */}
                    <div>
                      <label className="block text-[10px] font-mono text-[#9ca3af] uppercase tracking-wider mb-2">
                        Цвет аватара
                      </label>
                      <div className="flex gap-2.5">
                        {["#16a34a", "#a855f7", "#3b82f6", "#eab308", "#ec4899"].map((color) => {
                          const isSelected = editAvatarColor === color;
                          return (
                            <button
                              key={color}
                              type="button"
                              onClick={() => setEditAvatarColor(color)}
                              className="w-8 h-8 rounded-full border border-white/10 relative transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                              style={{ backgroundColor: color }}
                            >
                              {isSelected && (
                                <span className="absolute inset-0 flex items-center justify-center text-white text-xs">
                                  ✓
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#052e16]/50">
                      <div className="flex justify-between items-center text-[10px] text-gray-500 font-mono mb-2">
                        <span>Email:</span>
                        <span>gumarschool@gmail.com</span>
                      </div>
                      <div className="flex justify-between items-center text-[10px] text-gray-500 font-mono">
                        <span>Базовые Очки:</span>
                        <span className="text-[#4ade80] font-bold">{userProfile?.points || 0} XP</span>
                      </div>
                    </div>

                    <button 
                      onClick={handleSaveProfile}
                      className="w-full py-2.5 bg-[#16a34a] hover:bg-[#16a34a]/90 text-white rounded-lg text-xs font-bold leading-none font-mono tracking-wider cursor-pointer transition-all active:scale-95 text-center mt-2"
                    >
                      Сохранить профиль
                    </button>
                  </div>
                </div>

                {/* Stat Summary Panel */}
                <div className="bg-[#0b0f12] border border-[#052e16] rounded-xl p-6 shadow-2xl space-y-4">
                  <h4 className="text-xs font-mono uppercase tracking-wider text-[#9ca3af] font-bold">
                    Сводная Статистика Шаблонов
                  </h4>
                  <div className="space-y-3 font-mono text-xs">
                    <div className="flex justify-between py-1.5 border-b border-[#052e16]/30">
                      <span className="text-gray-400">Изучено карточек:</span>
                      <span className="text-white font-bold">{userProfile?.stats.cards_rated || 0}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-[#052e16]/30">
                      <span className="text-gray-400">Решено викторин:</span>
                      <span className="text-white font-bold">{userProfile?.stats.quizzes_solved || 0}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-[#052e16]/30">
                      <span className="text-gray-400">Ошибок в коде найдено:</span>
                      <span className="text-white font-bold">{userProfile?.stats.flaws_found || 0}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-[#052e16]/30">
                      <span className="text-gray-400">Решено пазлов:</span>
                      <span className="text-white font-bold">{userProfile?.stats.terminals_solved || 0}</span>
                    </div>
                    <div className="flex justify-between py-1.5">
                      <span className="text-gray-400">Заполнено пробелов:</span>
                      <span className="text-white font-bold">{userProfile?.stats.blanks_filled || 0}</span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Right Column: Achievements Collection Shelf */}
              <div className="lg:col-span-2 space-y-5">
                <div className="bg-[#0b0f12] border border-[#052e16] rounded-xl p-6 shadow-2xl space-y-6">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-white font-bold flex items-center gap-2">
                    <Trophy className="w-4.5 h-4.5 text-amber-500" />
                    Книга Достижений (Achievements Shelf)
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {achievements.map((ach) => {
                      const isUnlocked = userProfile?.unlockedAchievements.includes(ach.id);
                      const currentProgress = userProfile ? userProfile.stats[ach.metric] : 0;
                      const progressPercentage = Math.min(100, Math.round((currentProgress / ach.targetCount) * 100));
                      
                      return (
                        <div 
                          key={ach.id} 
                          className={`p-4 rounded-xl border relative overflow-hidden transition-all flex flex-col justify-between min-h-[140px] ${
                            isUnlocked 
                              ? "bg-[#052e16]/10 border-[#16a34a]/50" 
                              : "bg-[#06080a] border-[#052e16]/60 text-gray-400/80"
                          }`}
                        >
                          <div className="flex items-start gap-3.5">
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-xl shrink-0 shadow-inner ${
                              isUnlocked ? "bg-[#052e16]/30 text-[#4ade80] border border-[#16a34a]/30" : "bg-[#0b0f12] text-gray-500 border border-[#052e16]"
                            }`}>
                              {isUnlocked ? "🏆" : "🔒"}
                            </div>
                            
                            <div className="space-y-0.5">
                              <h4 className={`text-sm font-bold ${isUnlocked ? "text-white" : "text-gray-400"}`}>
                                {ach.title}
                              </h4>
                              <p className="text-[11px] leading-relaxed text-[#9ca3af]">
                                {ach.description}
                              </p>
                            </div>
                          </div>

                          <div className="space-y-1.5 mt-4 pt-3 border-t border-[#052e16]/30">
                            <div className="flex items-center justify-between text-[10px] font-mono">
                              <span>Прогресс: {currentProgress} / {ach.targetCount}</span>
                              <span className={isUnlocked ? "text-[#4ade80] font-bold" : "text-gray-500"}>
                                {progressPercentage}%
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-[#06080a] rounded-full border border-[#052e16]/50 overflow-hidden">
                              <div 
                                className={`h-full transition-all duration-300 ${isUnlocked ? "bg-[#16a34a]" : "bg-gray-700"}`}
                                style={{ width: `${progressPercentage}%` }}
                              ></div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* VIEW 7: PLAY/PREVIEW AND COMPLEX QUIZ/CARD EDITOR */}
        {activeTab === "editor" && pendingDeck && (
          <div className="space-y-8 animate-fadeIn text-gray-200">
            {/* Editor Action Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-[#052e16] pb-5 gap-4">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-brand-400 bg-brand-950 px-2.5 py-1 rounded border border-brand-500/20">
                  Режим редактирования колоды
                </span>
                <h2 className="text-2xl font-bold tracking-tight text-white mt-2 leading-none font-sans">
                  Настройка перед публикацией
                </h2>
              </div>
              
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleCancelPendingDeck}
                  className="px-4.5 py-2.5 bg-dark-900 hover:bg-[#0b0f12] border border-[#052e16] rounded-xl text-xs font-semibold text-gray-400 hover:text-white transition-all cursor-pointer active:scale-95 text-center"
                >
                  Отмена
                </button>
                <button
                  type="button"
                  onClick={handleSavePendingDeck}
                  className="px-6 py-2.5 bg-[#16a34a] hover:bg-[#16a34a]/90 text-white border border-[#16a34a] rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xl active:scale-95 text-center flex items-center gap-2"
                >
                  <Check className="w-4 h-4 text-emerald-300" />
                  Сохранить колоду
                </button>
              </div>
            </div>

            {/* Part 1: Deck Metadata Configuration */}
            <div className="bg-[#0b0f12] border border-[#052e16] rounded-xl p-6 space-y-4 shadow-xl">
              <h3 className="text-xs font-mono uppercase tracking-widest text-[#4ade80] font-bold">
                1. Свойства Мета-модели колоды
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-mono text-[#9ca3af] uppercase tracking-wider">
                    Название изучаемой темы / колоды *
                  </label>
                  <input
                    type="text"
                    value={pendingDeck.title}
                    onChange={(e) => updatePendingDeckMeta("title", e.target.value)}
                    placeholder="Название изучаемой темы..."
                    className="w-full bg-[#06080a] border border-[#052e16] rounded-lg p-2.5 text-xs text-white focus:border-[#16a34a] focus:outline-none focus:ring-1 focus:ring-[#16a34a]/30"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] font-mono text-[#9ca3af] uppercase tracking-wider">
                    Раздел / Технология *
                  </label>
                  <input
                    type="text"
                    value={pendingDeck.topic}
                    onChange={(e) => updatePendingDeckMeta("topic", e.target.value)}
                    placeholder="Например: Docker Enterprise, React 19..."
                    className="w-full bg-[#06080a] border border-[#052e16] rounded-lg p-2.5 text-xs text-white focus:border-[#16a34a] focus:outline-none focus:ring-1 focus:ring-[#16a34a]/30"
                  />
                </div>

                <div className="space-y-1.5 md:col-span-2">
                  <label className="block text-[10px] font-mono text-[#9ca3af] uppercase tracking-wider">
                    Развернутый методический обзор колоды
                  </label>
                  <input
                    type="text"
                    value={pendingDeck.description}
                    onChange={(e) => updatePendingDeckMeta("description", e.target.value)}
                    placeholder="Чему учит данная колода..."
                    className="w-full bg-[#06080a] border border-[#052e16] rounded-lg p-2.5 text-xs text-white focus:border-[#16a34a] focus:outline-none focus:ring-1 focus:ring-[#16a34a]/30"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[10px] font-mono text-[#9ca3af] uppercase tracking-wider">
                    Сложность
                  </label>
                  <select
                    value={pendingDeck.level}
                    onChange={(e) => updatePendingDeckMeta("level", e.target.value)}
                    className="w-full bg-[#06080a] border border-[#052e16] rounded-lg p-2.5 text-xs text-gray-300 focus:border-[#16a34a] focus:outline-none focus:ring-1 focus:ring-[#16a34a]/30"
                  >
                    <option value="Beginner">Beginner — Новичок</option>
                    <option value="Middle">Middle — Специалист</option>
                    <option value="Senior">Senior — Высокий уровень</option>
                    <option value="Expert">Extreme Expert — Эксперт</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Part 2: Interactive templates templates palette */}
            <div className="bg-[#0b0f12] border border-[#052e16] rounded-xl p-5 space-y-4 shadow-xl">
              <div className="space-y-1">
                <h3 className="text-xs font-mono uppercase tracking-widest text-[#4ade80] font-bold">
                  2. Добавить карточку по готовому шаблону
                </h3>
                <p className="text-[10px] text-gray-500 leading-relaxed">
                  Используйте шаблоны LearnFlow для заполнения пробелов знаний, решения викторин или поиска уязвимостей.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleAddCardToPending("FLASHCARD")}
                  className="p-3 bg-[#06080a] hover:bg-[#052e16]/20 border border-[#052e16] hover:border-[#16a34a] rounded-xl text-center flex flex-col items-center justify-center gap-1.5 transition-all text-xs cursor-pointer group active:scale-95"
                >
                  <span className="text-xl">🎴</span>
                  <span className="text-[10px] font-semibold text-gray-300 group-hover:text-[#4ade80]">Флеш-карта</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAddCardToPending("QUIZ")}
                  className="p-3 bg-[#06080a] hover:bg-[#052e16]/20 border border-[#052e16] hover:border-[#16a34a] rounded-xl text-center flex flex-col items-center justify-center gap-1.5 transition-all text-xs cursor-pointer group active:scale-95"
                >
                  <span className="text-xl">📊</span>
                  <span className="text-[10px] font-semibold text-gray-300 group-hover:text-[#4ade80]">Викторина</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAddCardToPending("TERMINAL_PUZZLE")}
                  className="p-3 bg-[#06080a] hover:bg-[#052e16]/20 border border-[#052e16] hover:border-[#16a34a] rounded-xl text-center flex flex-col items-center justify-center gap-1.5 transition-all text-xs cursor-pointer group active:scale-95"
                >
                  <span className="text-xl">📟</span>
                  <span className="text-[10px] font-semibold text-gray-300 group-hover:text-[#4ade80]">Командный пазл</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAddCardToPending("FILL_BLANKS")}
                  className="p-3 bg-[#06080a] hover:bg-[#052e16]/20 border border-[#052e16] hover:border-[#16a34a] rounded-xl text-center flex flex-col items-center justify-center gap-1.5 transition-all text-xs cursor-pointer group active:scale-95"
                >
                  <span className="text-xl">✍️</span>
                  <span className="text-[10px] font-semibold text-gray-300 group-hover:text-[#4ade80]">Пропуски кода</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAddCardToPending("SPOT_FLAW")}
                  className="p-3 bg-[#06080a] hover:bg-[#052e16]/20 border border-[#052e16] hover:border-[#16a34a] rounded-xl text-center flex flex-col items-center justify-center gap-1.5 transition-all text-xs cursor-pointer group active:scale-95"
                >
                  <span className="text-xl">🐞</span>
                  <span className="text-[10px] font-semibold text-gray-300 group-hover:text-[#4ade80]">Поиск уязвимости</span>
                </button>
              </div>
            </div>

            {/* Part 3: Card List with individual details editor */}
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-[#052e16]/40 pb-3">
                <h3 className="text-xs font-mono uppercase tracking-widest text-[#4ade80] font-bold">
                  3. Редактор карточек ({pendingDeck.cards.length})
                </h3>
              </div>

              {pendingDeck.cards.length === 0 ? (
                <div className="bg-[#0b0f12]/30 border border-dashed border-[#052e16] rounded-xl p-12 text-center text-gray-500">
                  <p className="text-xs font-sans">В колоде пока нет карточек.</p>
                  <p className="text-[10px] text-gray-650 mt-1">Добавьте карточки по готовым шаблонам выше.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {pendingDeck.cards.map((card, cIdx) => {
                    return (
                      <div 
                        key={card.id} 
                        className="bg-[#0b0f12] border border-[#052e16] rounded-xl p-5 space-y-4 hover:border-brand-500/30 transition-all shadow-md relative"
                      >
                        {/* Card header with toggle / type and deletion */}
                        <div className="flex items-center justify-between border-b border-[#052e16]/60 pb-3 gap-4">
                          <div className="flex items-center gap-3">
                            <span className="text-[10px] font-mono font-bold text-gray-500 bg-[#06080a] px-2 py-1 rounded border border-[#052e16]">
                              Карточка {cIdx + 1}
                            </span>

                            {/* Dropdown to change Interactive category */}
                            <select
                              value={card.type}
                              onChange={(e) => handlePendingCardTypeChange(card.id, e.target.value as any)}
                              className="bg-[#06080a] border border-[#052e16] text-[10px] text-brand-300 font-mono focus:outline-none focus:border-[#16a34a] rounded px-2.5 py-1 font-bold tracking-wider"
                            >
                              <option value="FLASHCARD">🎴 Теоретическая флеш-карта</option>
                              <option value="QUIZ">📊 Викторина (Multiple Choice)</option>
                              <option value="TERMINAL_PUZZLE">📟 Командный пазл терминала</option>
                              <option value="FILL_BLANKS">✍️ Заполнение пропусков кода</option>
                              <option value="SPOT_FLAW">🐞 Поиск скрытой уязвимости</option>
                            </select>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDeletePendingCard(card.id)}
                            className="p-1 px-2 hover:bg-red-950/20 text-gray-400 hover:text-red-400 rounded-lg text-[10px] font-sans transition-all flex items-center gap-1 border border-transparent hover:border-red-950/50 cursor-pointer"
                            title="Удалить карточку"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Удалить</span>
                          </button>
                        </div>

                        {/* Image generator configurations */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#06080a]/40 p-3 rounded-lg border border-[#052e16]/40">
                          <div className="space-y-1">
                            <label className="text-[9px] font-mono text-gray-500 uppercase tracking-wider block">Промпт для FLUX иллюстрации</label>
                            <input
                              type="text"
                              value={card.imagePrompt}
                              onChange={(e) => updatePendingCard(card.id, { imagePrompt: e.target.value })}
                              placeholder="Тематическое описание для генерации изображения..."
                              className="w-full bg-[#06080a] border border-[#052e16] rounded-md px-2.5 py-1.5 text-xs text-gray-300 focus:border-[#16a34a] focus:outline-none"
                            />
                          </div>
                          
                          <div className="space-y-1">
                            <label className="text-[9px] font-mono text-gray-500 uppercase tracking-wider block">Ссылка на изображение</label>
                            <input
                              type="text"
                              value={card.imageUrl || ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                updatePendingCard(card.id, { 
                                  imageUrl: val || null,
                                  imageStatus: val ? "READY" : "PENDING"
                                });
                              }}
                              placeholder="Загрузится автоматически через FLUX/Unsplash или вставьте доп-ссылку..."
                              className="w-full bg-[#06080a] border border-[#052e16] rounded-md px-2.5 py-1.5 text-xs text-gray-400 focus:border-[#16a34a] focus:outline-none font-mono"
                            />
                          </div>
                        </div>

                        {/* Card Contents editing blocks based on type */}
                        <div className="space-y-4 pt-1">
                          
                          {/* 1. FLASHCARD EDITOR */}
                          {card.type === "FLASHCARD" && (
                            <div className="space-y-3">
                              <div className="space-y-1">
                                <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-wider">Теоретический вопрос *</label>
                                <input
                                  type="text"
                                  value={card.content.question || ""}
                                  onChange={(e) => updatePendingCardContent(card.id, { question: e.target.value })}
                                  placeholder="Например: Каковы преимущества использования JWT?"
                                  className="w-full bg-[#06080a] border border-[#052e16] rounded-lg p-2.5 text-xs text-white focus:border-[#16a34a] focus:outline-none"
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-wider">Развернутый подробный ответ *</label>
                                <textarea
                                  value={card.content.answer || ""}
                                  onChange={(e) => updatePendingCardContent(card.id, { answer: e.target.value })}
                                  placeholder="Инструкции, детальный ответ на вопрос..."
                                  rows={3}
                                  className="w-full bg-[#06080a] border border-[#052e16] rounded-lg p-2.5 text-xs text-white focus:border-[#16a34a] focus:outline-none"
                                />
                              </div>
                            </div>
                          )}

                          {/* 2. QUIZ EDITOR */}
                          {card.type === "QUIZ" && (() => {
                            const { question = "", options = ["", "", "", ""], correct_index = 0, explanation = "" } = card.content;
                            return (
                              <div className="space-y-4">
                                <div className="space-y-1">
                                  <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-wider">Категория вопроса викторины *</label>
                                  <input
                                    type="text"
                                    value={question}
                                    onChange={(e) => updatePendingCardContent(card.id, { question: e.target.value })}
                                    placeholder="Например: Какой протокол использует SSH?"
                                    className="w-full bg-[#06080a] border border-[#052e16] rounded-lg p-2.5 text-xs text-white focus:border-[#16a34a] focus:outline-none"
                                  />
                                </div>

                                <div className="space-y-2">
                                  <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-wider">Варианты ответа (Отметьте правильный выбор) *</label>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {[0, 1, 2, 3].map((oIdx) => {
                                      const optVal = options[oIdx] !== undefined ? options[oIdx] : "";
                                      return (
                                        <div key={oIdx} className="flex items-center gap-3 bg-[#06080a] border border-[#052e16] rounded-lg px-3 py-1.5 focus-within:border-[#16a34a] transition-all">
                                          <input
                                            type="radio"
                                            name={`man-quiz-${card.id}`}
                                            checked={correct_index === oIdx}
                                            onChange={() => {
                                              updatePendingCardContent(card.id, { correct_index: oIdx });
                                            }}
                                            className="w-4.5 h-4.5 text-[#16a34a] accent-[#16a34a] bg-black border-[#052e16] cursor-pointer"
                                            title="Отметить как правильный"
                                          />
                                          <span className="text-[11px] font-mono text-gray-500 font-bold">{oIdx + 1}.</span>
                                          <input
                                            type="text"
                                            value={optVal}
                                            onChange={(e) => {
                                              const newOpts = [...options];
                                              newOpts[oIdx] = e.target.value;
                                              updatePendingCardContent(card.id, { options: newOpts });
                                            }}
                                            placeholder={`Вариант ${oIdx + 1}`}
                                            className="flex-grow bg-transparent text-xs text-gray-200 focus:outline-none p-1.5"
                                          />
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>

                                <div className="space-y-1">
                                  <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-wider">Развернутое методическое пояснение (explanation) *</label>
                                  <textarea
                                    value={explanation}
                                    onChange={(e) => updatePendingCardContent(card.id, { explanation: e.target.value })}
                                    placeholder="Информативное объяснение, раскрывающее суть правильного выбора для пользователя..."
                                    rows={2.5}
                                    className="w-full bg-[#06080a] border border-[#052e16] rounded-lg p-2.5 text-xs text-white focus:border-[#16a34a] focus:outline-none"
                                  />
                                </div>
                              </div>
                            );
                          })()}

                          {/* 3. TERMINAL PUZZLE EDITOR */}
                          {card.type === "TERMINAL_PUZZLE" && (() => {
                            const { instruction = "", puzzle_blocks = [], correct_regex = "" } = card.content;
                            const blocksStr = Array.isArray(puzzle_blocks) ? puzzle_blocks.join(", ") : "";
                            return (
                              <div className="space-y-3">
                                <div className="space-y-1">
                                  <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-wider">Задание терминального пазла *</label>
                                  <input
                                    type="text"
                                    value={instruction}
                                    onChange={(e) => updatePendingCardContent(card.id, { instruction: e.target.value })}
                                    placeholder="Например: Запустите фоновый контейнер с Redis на порту 6379..."
                                    className="w-full bg-[#06080a] border border-[#052e16] rounded-lg p-2.5 text-xs text-white focus:border-[#16a34a] focus:outline-none"
                                  />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div className="space-y-1">
                                    <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-wider">Перетаскиваемые плашки (через запятую) *</label>
                                    <input
                                      type="text"
                                      value={blocksStr}
                                      onChange={(e) => {
                                        const splitted = e.target.value.split(",").map((s) => s.trim()).filter(Boolean);
                                        updatePendingCardContent(card.id, { puzzle_blocks: splitted });
                                      }}
                                      placeholder="docker run, -d, -p, 6379:6379, redis"
                                      className="w-full bg-[#06080a] border border-[#052e16] rounded-lg p-2.5 text-xs text-white font-mono focus:border-[#16a34a] focus:outline-none"
                                    />
                                    <span className="text-[9px] text-[#9ca3af] block">Программа автоматически разобьет строку на плашки.</span>
                                  </div>

                                  <div className="space-y-1">
                                    <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-wider">Регулярное выражение проверки *</label>
                                    <input
                                      type="text"
                                      value={correct_regex}
                                      onChange={(e) => updatePendingCardContent(card.id, { correct_regex: e.target.value })}
                                      className="w-full bg-[#06080a] border border-[#052e16] rounded-lg p-2.5 text-xs text-white font-mono focus:border-[#16a34a] focus:outline-none"
                                    />
                                    <span className="text-[9px] text-[#9ca3af] block">Например: ^docker run -d -p 6379:6379 redis$</span>
                                  </div>
                                </div>
                              </div>
                            );
                          })()}

                          {/* 4. FILL BLANKS EDITOR */}
                          {card.type === "FILL_BLANKS" && (() => {
                            const { code_template = "", answers = {}, explanation = "" } = card.content;
                            const ansStr = Object.entries(answers).map(([key, val]) => `${key}:${val}`).join(", ");
                            return (
                              <div className="space-y-3">
                                <div className="space-y-1">
                                  <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-wider">Шаблон программы (С метками [ 1 ], [ 2 ]) *</label>
                                  <textarea
                                    value={code_template}
                                    onChange={(e) => updatePendingCardContent(card.id, { code_template: e.target.value })}
                                    placeholder={`FROM node:18\nWORKDIR /app\n[ 1 ] package.json .\nRUN npm install\nCOPY . .\nCMD [ [ 2 ] ]`}
                                    rows={4}
                                    className="w-full bg-[#06080a] border border-[#052e16] rounded-lg p-2.5 text-xs text-white font-mono focus:border-[#16a34a] focus:outline-none"
                                  />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div className="space-y-1">
                                    <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-wider">Параметры ответов (отметка:значение) *</label>
                                    <input
                                      type="text"
                                      value={ansStr}
                                      onChange={(e) => {
                                        const parsedAnswers: Record<string, string> = {};
                                        e.target.value.split(",").forEach((item) => {
                                          const part = item.split(":");
                                          if (part.length >= 2) {
                                            const k = part[0].trim();
                                            const v = part.slice(1).join(":").trim();
                                            if (k && v) {
                                              parsedAnswers[k] = v;
                                            }
                                          }
                                        });
                                        updatePendingCardContent(card.id, { answers: parsedAnswers });
                                      }}
                                      placeholder="1:COPY, 2:&quot;node&quot;"
                                      className="w-full bg-[#06080a] border border-[#052e16] rounded-lg p-2.5 text-xs text-white font-mono focus:border-[#16a34a] focus:outline-none"
                                    />
                                    <span className="text-[9px] text-[#9ca3af] block">Задавайте: 1:значение1, 2:значение2</span>
                                  </div>

                                  <div className="space-y-1">
                                    <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-wider">Методическое пояснение к шаблону *</label>
                                    <input
                                      type="text"
                                      value={explanation}
                                      onChange={(e) => updatePendingCardContent(card.id, { explanation: e.target.value })}
                                      className="w-full bg-[#06080a] border border-[#052e16] rounded-lg p-2.5 text-xs text-white focus:border-[#16a34a] focus:outline-none"
                                    />
                                  </div>
                                </div>
                              </div>
                            );
                          })()}

                          {/* 5. SPOT THE FLAW EDITOR */}
                          {card.type === "SPOT_FLAW" && (() => {
                            const { code_lines = [], flawed_line_index = 0, vulnerability_name = "", explanation = "" } = card.content;
                            const textLines = Array.isArray(code_lines) ? code_lines.join("\n") : "";
                            return (
                              <div className="space-y-3">
                                <div className="space-y-1">
                                  <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-wider">Построчный листинг кода *</label>
                                  <textarea
                                    value={textLines}
                                    onChange={(e) => {
                                      const arr = e.target.value.split("\n");
                                      updatePendingCardContent(card.id, { code_lines: arr });
                                    }}
                                    placeholder={`const express = require('express');\nconst app = express();\napp.get('/api/run', (req, res) => {\n  eval(req.query.cmd);\n});`}
                                    rows={5}
                                    className="w-full bg-[#06080a] border border-[#052e16] rounded-lg p-2.5 text-xs text-white font-mono focus:border-[#16a34a] focus:outline-none"
                                  />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                  <div className="space-y-1">
                                    <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-wider">Строка уязвимости (индекс) *</label>
                                    <select
                                      value={flawed_line_index}
                                      onChange={(e) => updatePendingCardContent(card.id, { flawed_line_index: parseInt(e.target.value) || 0 })}
                                      className="w-full bg-[#06080a] border border-[#052e16] rounded-lg p-2.5 text-xs text-white focus:border-[#16a34a] focus:outline-none"
                                    >
                                      {code_lines.map((ln, idx) => (
                                        <option key={idx} value={idx}>
                                          Строка {idx + 1}: {ln.trim().substring(0, 30)}...
                                        </option>
                                      ))}
                                    </select>
                                  </div>

                                  <div className="space-y-1 md:col-span-2">
                                    <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-wider">Название бага или CWE уязвимости *</label>
                                    <input
                                      type="text"
                                      value={vulnerability_name}
                                      onChange={(e) => updatePendingCardContent(card.id, { vulnerability_name: e.target.value })}
                                      placeholder="Remote Code Execution (RCE) via Eval Injection"
                                      className="w-full bg-[#06080a] border border-[#052e16] rounded-lg p-2.5 text-xs text-white focus:border-[#16a34a] focus:outline-none"
                                    />
                                  </div>
                                </div>

                                <div className="space-y-1">
                                  <label className="block text-[10px] font-mono text-gray-400 uppercase tracking-wider">Методологическое описание проблемы *</label>
                                  <textarea
                                    value={explanation}
                                    onChange={(e) => updatePendingCardContent(card.id, { explanation: e.target.value })}
                                    rows={2.5}
                                    className="w-full bg-[#06080a] border border-[#052e16] rounded-lg p-2.5 text-xs text-white focus:border-[#16a34a] focus:outline-none"
                                  />
                                </div>
                              </div>
                            );
                          })()}

                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bottom Actions Row duplicate */}
            <div className="flex justify-end gap-3.5 border-t border-[#052e16]/30 pt-6">
              <button
                type="button"
                onClick={handleCancelPendingDeck}
                className="px-5 py-3 bg-[#0b0f12] hover:bg-[#06080a] border border-[#052e16] rounded-xl text-xs font-semibold text-gray-400 hover:text-white transition-all cursor-pointer select-none active:scale-95"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={handleSavePendingDeck}
                className="px-7 py-3 bg-[#16a34a] hover:bg-[#16a34a]/90 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xl select-none active:scale-95 flex items-center gap-2"
              >
                <Check className="w-4 h-4 text-emerald-300 animate-pulse" />
                Сохранить и Внедрить колоду
              </button>
            </div>
          </div>
        )}

      </main>

      {/* Humble literal footer */}
      <footer className="py-6 border-t border-[#052e16] text-center text-[10px] text-gray-600 font-mono">
        © {new Date().getFullYear()} LearnFlow Engine — Снижение когнитивной нагрузки при обучении ИТ.
      </footer>
    </div>
  );
}
