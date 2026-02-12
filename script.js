// Question database with hardcoded fallback (for offline mode)
const fallbackQuestions = [
 {text:"Capital of Rwanda?", options:["Kigali","Huye","Rubavu"], answer:"Kigali"},
 {text:"Which is a programming language?", options:["HTML","Python","CSS"], answer:"Python"},
 {text:"Red planet?", options:["Mars","Earth","Venus"], answer:"Mars"},
 {text:"Largest ocean?", options:["Atlantic","Pacific","Indian"], answer:"Pacific"},
 {text:"Father of computers?", options:["Alan Turing","Charles Babbage","Albert Einstein"], answer:"Charles Babbage"},
 {text:"Capital of France?", options:["Lyon","Paris","Marseille"], answer:"Paris"},
 {text:"Which element is a noble gas?", options:["Oxygen","Nitrogen","Helium"], answer:"Helium"},
 {text:"Fastest land animal?", options:["Lion","Cheetah","Gazelle"], answer:"Cheetah"}
];

let questions = [];
let currentQuestionIndex = 0;
let score = 0;
let streak = 0;
let timeRemaining = 10;
let timerInterval;
let gameActive = true;
let soundEnabled = true;
let selectedCategory = "any";
let selectedDifficulty = "medium";
let isLoadingQuestions = false;

// API Configuration
const TRIVIA_API = "https://opentdb.com/api.php";
const CATEGORY_MAP = {
  "any": 0,
  "science": 17,
  "history": 23,
  "geography": 22,
  "sports": 21,
  "entertainment": 11,
  "general": 9
};

// DOM elements
const loadingScreen = document.getElementById("loading");
const introScreen = document.getElementById("intro");
const gameScreen = document.getElementById("game");
const questionElement = document.getElementById("question");
const optionsElement = document.getElementById("options");
const clickSound = document.getElementById("clickSound");

// Load saved high score
let highScore = localStorage.getItem("quizHighScore") || 0;

// Verify DOM elements exist
if (!loadingScreen || !introScreen || !gameScreen || !questionElement || !optionsElement) {
  console.error("Required DOM elements not found!");
}

// Initialize game after loading screen
setTimeout(() => {
  if (loadingScreen) loadingScreen.classList.add("hidden");
  if (introScreen) {
    introScreen.classList.remove("hidden");
    // Display saved high score
    const bestScoreElement = document.getElementById("bestScore");
    if (bestScoreElement) bestScoreElement.innerText = highScore;
  }
}, 1500);

// Decode HTML entities from API
function decodeHTML(html) {
  const txt = document.createElement("textarea");
  txt.innerHTML = html;
  return txt.value;
}

// Fetch questions from Open Trivia Database
async function fetchQuestions() {
  isLoadingQuestions = true;
  try {
    const categoryId = CATEGORY_MAP[selectedCategory] || 0;
    const url = `${TRIVIA_API}?amount=8&type=multiple&difficulty=${selectedDifficulty}${categoryId !== 0 ? `&category=${categoryId}` : ""}`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.response_code === 0 && data.results.length > 0) {
      // Convert API format to our format
      questions = data.results.map(q => ({
        text: decodeHTML(q.question),
        options: [
          decodeHTML(q.correct_answer),
          ...q.incorrect_answers.map(a => decodeHTML(a))
        ],
        answer: decodeHTML(q.correct_answer)
      }));
      return true;
    } else {
      console.warn("API returned no results, using fallback");
      questions = [...fallbackQuestions];
      return false;
    }
  } catch (error) {
    console.error("Failed to fetch questions:", error);
    // Use fallback questions if API fails
    questions = [...fallbackQuestions];
    return false;
  } finally {
    isLoadingQuestions = false;
  }
}

function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function start() {
  playSound();
  if (introScreen) introScreen.classList.add("hidden");
  if (gameScreen) gameScreen.classList.remove("hidden");
  
  // Show loading while fetching questions
  if (questionElement) questionElement.innerText = "Loading questions...";
  if (optionsElement) optionsElement.innerHTML = '<div class="loader"></div>';
  
  // Fetch questions from API
  fetchQuestions().then(() => {
    currentQuestionIndex = 0;
    score = 0;
    streak = 0;
    gameActive = true;
    loadQuestion();
  });
}

function loadQuestion() {
  clearInterval(timerInterval);
  timeRemaining = 10;
  startTimer();

  const currentQuestion = questions[currentQuestionIndex];
  
  // Update question counter
  if (questionElement) {
    questionElement.innerHTML = `<small style="color: #cbd5e1;">Question ${currentQuestionIndex + 1}/${questions.length}</small><div style="margin-top: 10px;">${currentQuestion.text}</div>`;
  }
  if (optionsElement) optionsElement.innerHTML = "";

  // Shuffle options for variety
  const shuffledOptions = shuffle(currentQuestion.options);

  shuffledOptions.forEach((option, index) => {
    const button = document.createElement("button");
    button.innerText = `${index + 1}. ${option}`;
    button.className = "option-btn";
    button.dataset.keyHint = index + 1;
    button.onclick = () => checkAnswer(option, button);
    if (optionsElement) optionsElement.appendChild(button);
  });
}

function checkAnswer(selectedAnswer, buttonElement) {
  if (!gameActive) return;
  
  gameActive = false;
  playSound();
  
  const currentQuestion = questions[currentQuestionIndex];
  const isCorrect = selectedAnswer === currentQuestion.answer;
  
  // Visual feedback
  if (isCorrect) {
    score++;
    streak++;
    buttonElement.style.background = "#22c55e";
    buttonElement.innerHTML += " ✓";
    
    const scoreElement = document.getElementById("score");
    if (scoreElement) {
      scoreElement.innerText = `Score: ${score}`;
      scoreElement.style.animation = "none";
      setTimeout(() => scoreElement.style.animation = "pulse 0.5s", 10);
    }
  } else {
    streak = 0;
    buttonElement.style.background = "#ef4444";
    buttonElement.innerHTML += " ✗";
    
    // Show correct answer
    const allButtons = document.querySelectorAll(".option-btn");
    allButtons.forEach(btn => {
      if (btn.innerText.includes(currentQuestion.answer)) {
        btn.style.background = "#22c55e";
        btn.innerHTML = btn.innerHTML.replace(" ✗", "") + " ✓";
      }
    });
  }
  
  // Update streak display
  const streakElement = document.getElementById("streak");
  if (streakElement) streakElement.innerText = `Streak: ${streak}`;
  
  setTimeout(() => {
    gameActive = true;
    goToNextQuestion();
  }, 1200);
}

function goToNextQuestion() {
  currentQuestionIndex++;
  if (currentQuestionIndex < questions.length) {
    loadQuestion();
  } else {
    endGame();
  }
}

function startTimer() {
  timerInterval = setInterval(() => {
    timeRemaining--;
    const timerElement = document.getElementById("timer");
    if (timerElement) timerElement.innerText = "Time: " + timeRemaining;
    
    if (timeRemaining === 0) {
      clearInterval(timerInterval);
      gameActive = false;
      goToNextQuestion();
    }
  }, 1000);
}

function endGame() {
  if (gameScreen) {
    const percentage = Math.round((score / questions.length) * 100);
    
    // Save high score
    if (score > highScore) {
      highScore = score;
      localStorage.setItem("quizHighScore", highScore);
    }
    
    gameScreen.innerHTML = `
      <h1>Game Over 🎉</h1>
      <h2>Final Score: ${score}/${questions.length}</h2>
      <p>Accuracy: ${percentage}%</p>
      <p style="font-size: 14px; color: #cbd5e1;">Best Score: ${highScore}</p>
      <button onclick="location.reload()">Play Again</button>
    `;
  }
}

function playSound() {
  if (!soundEnabled) return;
  
  try {
    if (clickSound) {
      clickSound.currentTime = 0;
      clickSound.play().catch(e => console.log("Audio play failed:", e));
    }
  } catch (e) {
    console.error("Sound error:", e);
  }
}

// Keyboard support for quick answer selection
document.addEventListener("keydown", (e) => {
  if (!gameActive || currentQuestionIndex >= questions.length) return;
  
  const key = parseInt(e.key);
  if (key >= 1 && key <= 4) {
    const buttons = document.querySelectorAll(".option-btn");
    if (key <= buttons.length) {
      buttons[key - 1].click();
    }
  }
  
  // M key to toggle mute
  if (e.key.toLowerCase() === 'm') {
    soundEnabled = !soundEnabled;
    console.log(soundEnabled ? "Sound ON" : "Sound OFF");
  }
});

// Update game settings from dropdown selections
function updateGameSettings() {
  const categorySelect = document.getElementById("categorySelect");
  const difficultySelect = document.getElementById("difficultySelect");
  
  if (categorySelect) selectedCategory = categorySelect.value;
  if (difficultySelect) selectedDifficulty = difficultySelect.value;
}