import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "25mb" }));
  app.use(express.urlencoded({ extended: true, limit: "25mb" }));

  // Dynamic In-Memory Gaming & Collaborative DB
  interface UserStats {
    cards_rated: number;
    quizzes_solved: number;
    flaws_found: number;
    terminals_solved: number;
    blanks_filled: number;
  }

  interface Achievement {
    id: string;
    title: string;
    description: string;
    icon: string;
    targetCount: number;
    metric: keyof UserStats;
  }

  interface UserProfile {
    email: string;
    username: string;
    avatarColor: string;
    points: number;
    stats: UserStats;
    unlockedAchievements: string[];
  }

  interface GroupMember {
    email: string;
    username: string;
    avatarColor: string;
    points: number;
    cardsStudied: number;
  }

  interface StudyGroup {
    id: string;
    name: string;
    topic: string;
    description: string;
    creatorEmail: string;
    members: GroupMember[];
  }

  const ACHIEVEMENTS: Achievement[] = [
    {
      id: "first_step",
      title: "Первый шаг",
      description: "Изучена первая учебная карточка",
      icon: "Layers",
      targetCount: 1,
      metric: "cards_rated"
    },
    {
      id: "theoretical_virtuoso",
      title: "Теоретик-Виртуоз",
      description: "Изучено 10 учебных карточек",
      icon: "Award",
      targetCount: 10,
      metric: "cards_rated"
    },
    {
      id: "quiz_master",
      title: "Мастер Викторин",
      description: "Пройдено 5 вопросов викторины",
      icon: "CheckCircle",
      targetCount: 5,
      metric: "quizzes_solved"
    },
    {
      id: "bug_hunter",
      title: "Охотник за багами",
      description: "Найдено 3 уязвимости в коде",
      icon: "ShieldCheck",
      targetCount: 3,
      metric: "flaws_found"
    },
    {
      id: "terminal_hacker",
      title: "Хакер Терминала",
      description: "Решено 3 терминальных пазла",
      icon: "Database",
      targetCount: 3,
      metric: "terminals_solved"
    },
    {
      id: "blank_filler",
      title: "Профессиональный компилятор",
      description: "Успешно заполнено 3 пробела в коде",
      icon: "Flame",
      targetCount: 3,
      metric: "blanks_filled"
    }
  ];

  const userProfiles: Record<string, UserProfile> = {
    "gumarschool@gmail.com": {
      email: "gumarschool@gmail.com",
      username: "gumar_engine",
      avatarColor: "#16a34a",
      points: 450,
      stats: {
        cards_rated: 3,
        quizzes_solved: 2,
        flaws_found: 1,
        terminals_solved: 1,
        blanks_filled: 0
      },
      unlockedAchievements: ["first_step"]
    }
  };

  const studyGroups: StudyGroup[] = [
    {
      id: "group-devops",
      name: "DevOps Architects",
      topic: "Docker, K8s, Terraform",
      description: "Группа для глубокого изучения автоматизации инфраструктуры и решения проблем с контейнерами.",
      creatorEmail: "sergey_ops@example.com",
      members: [
        { email: "sergey_ops@example.com", username: "sergey_ops", avatarColor: "#10b981", points: 850, cardsStudied: 12 },
        { email: "alex_kube@example.com", username: "alex_kube", avatarColor: "#3b82f6", points: 600, cardsStudied: 8 },
        { email: "gumarschool@gmail.com", username: "gumar_engine", avatarColor: "#16a34a", points: 450, cardsStudied: 3 }
      ]
    },
    {
      id: "group-cybersec",
      name: "Cyber Sec Elite",
      topic: "Cybersecurity & Pentesting",
      description: "Совместный поиск уязвимостей в ИТ-системах, решение задач Spot the Flaws и анализ кода.",
      creatorEmail: "mikhail_grey@example.com",
      members: [
        { email: "mikhail_grey@example.com", username: "mikhail_grey", avatarColor: "#a855f7", points: 1200, cardsStudied: 15 },
        { email: "anna_devsec@example.com", username: "anna_devsec", avatarColor: "#ec4899", points: 950, cardsStudied: 11 }
      ]
    }
  ];

  // Helper helper to register default user if not exists
  function getOrCreateProfile(email: string): UserProfile {
    const defaultEmail = email || "guest@learnflow.io";
    if (!userProfiles[defaultEmail]) {
      const username = defaultEmail.split("@")[0] || "guest";
      userProfiles[defaultEmail] = {
        email: defaultEmail,
        username,
        avatarColor: "#38bdf8",
        points: 0,
        stats: {
          cards_rated: 0,
          quizzes_solved: 0,
          flaws_found: 0,
          terminals_solved: 0,
          blanks_filled: 0
        },
        unlockedAchievements: []
      };
    }
    return userProfiles[defaultEmail];
  }

  // Sync member scores across all groups they belong to
  function syncGroupMemberProfile(email: string, profile: UserProfile) {
    studyGroups.forEach(g => {
      const memberIndex = g.members.findIndex(m => m.email === email);
      if (memberIndex !== -1) {
        g.members[memberIndex].username = profile.username;
        g.members[memberIndex].avatarColor = profile.avatarColor;
        g.members[memberIndex].points = profile.points;
        g.members[memberIndex].cardsStudied = profile.stats.cards_rated;
      }
    });
  }

  // API 1: Get achievements metadata
  app.get("/api/achievements", (req, res) => {
    res.json(ACHIEVEMENTS);
  });

  // API 2: Get user profile & achievements status
  app.get("/api/user-profile", (req, res) => {
    const email = (req.query.email as string) || "gumarschool@gmail.com";
    const profile = getOrCreateProfile(email);
    res.json({
      profile,
      achievements: ACHIEVEMENTS
    });
  });

  // API 3: Update user username & avatar color
  app.post("/api/user-profile/update", (req, res) => {
    const { email, username, avatarColor } = req.body;
    if (!email) return res.status(400).json({ error: "Email is required" });

    const profile = getOrCreateProfile(email);
    if (username) profile.username = username;
    if (avatarColor) profile.avatarColor = avatarColor;

    syncGroupMemberProfile(email, profile);

    res.json({ success: true, profile });
  });

  // API 4: Log user study interaction action & unlock achievements
  app.post("/api/user-profile/action", (req, res) => {
    const { email, metric, incrementValue } = req.body;
    if (!email || !metric) {
      return res.status(400).json({ error: "Email and metric are required" });
    }

    const value = typeof incrementValue === "number" ? incrementValue : 1;
    const profile = getOrCreateProfile(email);

    if (metric in profile.stats) {
      profile.stats[metric as keyof UserStats] += value;
    } else {
      return res.status(400).json({ error: "Invalid metric specified" });
    }

    // Award point logic
    // +50 points for rating a flashcard, +100 for interactive elements
    const pointsAwarded = metric === "cards_rated" ? 50 * value : 100 * value;
    profile.points += pointsAwarded;

    // Evaluate unlocked achievements
    const newlyUnlocked: Achievement[] = [];
    ACHIEVEMENTS.forEach(ach => {
      if (!profile.unlockedAchievements.includes(ach.id)) {
        const userCount = profile.stats[ach.metric];
        if (userCount >= ach.targetCount) {
          profile.unlockedAchievements.push(ach.id);
          profile.points += 200; // Bonus for achievement unlock!
          newlyUnlocked.push(ach);
        }
      }
    });

    syncGroupMemberProfile(email, profile);

    res.json({
      success: true,
      profile,
      pointsAwarded,
      newlyUnlocked
    });
  });

  // API 5: Get list of all groups
  app.get("/api/groups", (req, res) => {
    res.json(studyGroups);
  });

  // API 6: Create group and automatically join creator
  app.post("/api/groups/create", (req, res) => {
    const { name, topic, description, creatorEmail } = req.body;
    if (!name || !topic || !creatorEmail) {
      return res.status(400).json({ error: "Group name, topic, and creator email are required" });
    }

    const creatorProfile = getOrCreateProfile(creatorEmail);
    const newGroupId = `group-${Date.now()}`;
    const newGroup: StudyGroup = {
      id: newGroupId,
      name,
      topic,
      description: description || "Никакого описания не предоставлено.",
      creatorEmail,
      members: [
        {
          email: creatorEmail,
          username: creatorProfile.username,
          avatarColor: creatorProfile.avatarColor,
          points: creatorProfile.points,
          cardsStudied: creatorProfile.stats.cards_rated
        }
      ]
    };

    studyGroups.push(newGroup);
    res.json({ success: true, group: newGroup });
  });

  // API 7: Join an existing group
  app.post("/api/groups/join", (req, res) => {
    const { email, groupId } = req.body;
    if (!email || !groupId) {
      return res.status(400).json({ error: "Email and groupId are required" });
    }

    const group = studyGroups.find(g => g.id === groupId);
    if (!group) {
      return res.status(404).json({ error: "Study group not found" });
    }

    const profile = getOrCreateProfile(email);
    const isMember = group.members.some(m => m.email === email);

    if (!isMember) {
      group.members.push({
        email: profile.email,
        username: profile.username,
        avatarColor: profile.avatarColor,
        points: profile.points,
        cardsStudied: profile.stats.cards_rated
      });
    }

    res.json({ success: true, group });
  });


  // Lazy initialize Gemini client to avoid crashes on startup if key is missing
  let ai: GoogleGenAI | null = null;
  function getGeminiClient(): GoogleGenAI {
    if (!ai) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("GEMINI_API_KEY is not defined in the environment.");
      }
      ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    }
    return ai;
  }

  // API endpoint for generating a full-featured study deck
  app.post("/api/generate-deck", async (req, res) => {
    try {
      const { textInput, promptInput, selectedGenTemplate, aiLevel } = req.body;
      if (!textInput && !promptInput) {
        return res.status(400).json({ error: "Необходимы входные данные textInput или promptInput" });
      }

      const client = getGeminiClient();

      let templateRequirement = "";
      if (selectedGenTemplate && selectedGenTemplate !== "ALL") {
        templateRequirement = `1. Сгенерируй от 3 до 5 карточек ИСКЛЮЧИТЕЛЬНО типа '${selectedGenTemplate}'. Каждая созданная карточка в свойстве 'type' должна строго иметь значение '${selectedGenTemplate}'. Не генерируй карточки других типов!`;
      } else {
        templateRequirement = `1. Сгенерируй от 5 до 7 карточек разных типов: 'FLASHCARD', 'QUIZ', 'TERMINAL_PUZZLE', 'FILL_BLANKS', 'SPOT_FLAW'. Постарайся задействовать ВСЕ указанные типы хотя бы по одному разу!`;
      }

      const userPrompt = `
        Создай профессиональную, глубокую и методически выверенную колоду карточек для снижения когнитивной нагрузки на основе следующих материалов или темы:
        ${textInput ? `МАТЕРИАЛЫ:\n${textInput}` : ""}
        ${promptInput ? `ТЕМА/ИНСТРУКЦИЯ:\n${promptInput}` : ""}
        ${aiLevel ? `ЦЕЛЕВАЯ СЛОЖНОСТЬ / УРОВЕНЬ: ${aiLevel}` : ""}

        Требования:
        ${templateRequirement}
        2. Каждая карточка должна сопровождаться подробным 'imagePrompt', описывающим футуристичную векторную концептуальную иллюстрацию (в стиле dark zen-tech, emerald glowing, minimalist vector, deep obsidian background). Это будет использовано в UI.
        3. Типы интерактива подробнее:
           - 'FLASHCARD': Вопрос теории и подробный ответ на него.
           - 'QUIZ': Профессиональный вопрос с 4 вариантами ответов и правильным индексом (correct_index от 0 до 3).
           - 'TERMINAL_PUZZLE': Инструкция и команда, разбитая на мелкие кусочки (puzzle_blocks, 3-6 кусочков) под терминалом, и регулярное выражение проверки (correct_regex) для собранной строки.
           - 'FILL_BLANKS': Кусок кода/конфига с пропусками вида [ 1 ] и [ 2 ] в строках, и словарь ответов { "1": "что-то", "2": "что-то" }
           - 'SPOT_FLAW': Кусок кода (code_lines, массив строк), где РОВНО ОДНА строка содержит уязвимость или ошибку (укажи её индекс flawed_line_index). Напиши название уязвимости (vulnerability_name) и подробное объяснение, почему это баг.
        4. Язык вывода: русский (для всех заголовков, объяснений, вопросов и ответов). Код и команды могут оставаться на английском, как принято в ИТ.
      `;

      const deckSchema = {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          level: { type: Type.STRING },
          topic: { type: Type.STRING },
          cards: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING },
                imagePrompt: { type: Type.STRING },
                content: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    answer: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING }
                    },
                    correct_index: { type: Type.INTEGER },
                    instruction: { type: Type.STRING },
                    puzzle_blocks: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING }
                    },
                    correct_regex: { type: Type.STRING },
                    code_template: { type: Type.STRING },
                    answers: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          key: { type: Type.STRING },
                          value: { type: Type.STRING }
                        },
                        required: ["key", "value"]
                      }
                    },
                    code_lines: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING }
                    },
                    flawed_line_index: { type: Type.INTEGER },
                    vulnerability_name: { type: Type.STRING },
                    explanation: { type: Type.STRING }
                  }
                }
              },
              required: ["type", "imagePrompt", "content"]
            }
          }
        },
        required: ["title", "description", "level", "topic", "cards"]
      };

      const modelResponse = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: userPrompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: deckSchema,
          temperature: 0.3,
        }
      });

      const responseText = modelResponse.text;
      if (!responseText) {
        throw new Error("Пустой ответ от Gemini");
      }

      const generatedData = JSON.parse(responseText);

      // Map dynamic array answers keys to standard Record dictionary mapping
      const mappedCards = generatedData.cards.map((card: any, idx: number) => {
        const id = `card-ai-${Date.now()}-${idx}`;
        let answersRecord: Record<string, string> = {};
        if (card.type === "FILL_BLANKS" && Array.isArray(card.content.answers)) {
          card.content.answers.forEach((ans: any) => {
            if (ans.key && ans.value) {
              answersRecord[ans.key] = ans.value;
            }
          });
        }
        
        return {
          id,
          type: card.type,
          imagePrompt: card.imagePrompt || "glowing tech neon vector on dark green shadow lines",
          imageStatus: "PENDING", 
          imageUrl: null,
          repetitions: 0,
          interval: 0,
          easeFactor: 2.5,
          nextReviewDate: new Date().toISOString(),
          content: {
            ...card.content,
            answers: card.type === "FILL_BLANKS" ? answersRecord : undefined
          }
        };
      });

      const finalDeck = {
        id: `deck-ai-${Date.now()}`,
        title: generatedData.title || "AI Generated Sprint",
        description: generatedData.description || "Уникальный обучающий модуль, созданный на основе ИИ.",
        level: generatedData.level || "Middle",
        topic: generatedData.topic || "IT Tech",
        cards: mappedCards
      };

      return res.json({ deck: finalDeck });

    } catch (err: any) {
      console.error("Ошибка при генерации колоды:", err);
      return res.status(500).json({ error: err.message || "Генерация не удалась" });
    }
  });

  // Client-triggered FLUX style image generation using Gemini 2.5 Flash Image Model
  app.post("/api/generate-image", async (req, res) => {
    try {
      const { prompt } = req.body;
      if (!prompt) {
        return res.status(400).json({ error: "Missing prompt" });
      }

      const client = getGeminiClient();

      try {
        const response = await client.models.generateContent({
          model: 'gemini-2.5-flash-image',
          contents: {
            parts: [
              {
                text: `${prompt}. Ultra-minimalist modern tech vector art, crisp green neon strokes on absolute dark background, low lighting, beautiful, no text, clean gradients.`,
              },
            ],
          },
          config: {
            imageConfig: {
              aspectRatio: "16:9"
            }
          }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
          if (part.inlineData) {
            const base64EncodeString: string = part.inlineData.data;
            const imageUrl = `data:image/png;base64,${base64EncodeString}`;
            return res.json({ imageUrl });
          }
        }
        throw new Error("No image part returned from Gemini");
      } catch (innerErr) {
        console.warn("Gemini image generation failed or rate limited, using Unsplash fallbacks.", innerErr);
        // Clean and search visual keywords
        const keywords = ["tech", "circuit", "neon", "coding", "matrix", "linux", "server", "nodes"];
        const randomIndex = Math.floor(Math.random() * keywords.length);
        const term = keywords[randomIndex];
        // To vary fallbacks, use dates or timestamps to avoid duplicates
        const fallbacks = [
          "https://images.unsplash.com/photo-1607799279861-4dd421887fb3?q=80&w=600&auto=format&fit=crop",
          "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?q=80&w=600&auto=format&fit=crop",
          "https://images.unsplash.com/photo-1555066931-4365d14bab8c?q=80&w=600&auto=format&fit=crop",
          "https://images.unsplash.com/photo-1629654297299-c8506221ca97?q=80&w=600&auto=format&fit=crop",
          "https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=600&auto=format&fit=crop"
        ];
        const randomImage = fallbacks[Math.floor(Math.random() * fallbacks.length)];
        return res.json({ imageUrl: randomImage });
      }
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  });

  // Server health route
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date() });
  });

  // Enable Vite middleware in development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[LearnFlow Engine] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
