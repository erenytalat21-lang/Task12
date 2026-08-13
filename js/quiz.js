export default class Quiz {
  constructor(category, difficulty, numberOfQuestions, playerName) {
    this.category = category;
    this.difficulty = difficulty;
    this.numberOfQuestions = numberOfQuestions;
    this.playerName = playerName;

    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;
  }

  buildApiUrl() {
    const params = new URLSearchParams();

    params.append("amount", this.numberOfQuestions);

    if (this.category) {
      params.append("category", this.category);
    }

    if (this.difficulty) {
      params.append("difficulty", this.difficulty);
    }

    return `https://opentdb.com/api.php?${params.toString()}`;
  }

  async getQuestions() {
    const url = this.buildApiUrl();
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();


    
if (data.response_code !== 0) {
  const errors = {
    1: "Not enough questions available for your selection.",
    2: "Invalid API parameters.",
    3: "Session token not found.",
    4: "Session token is empty.",
    5: "Too many requests. Please wait a few seconds and try again."
  };

  throw new Error(errors[data.response_code] || "Failed to fetch questions.");
}

    this.questions = data.results;
    return this.questions;
  }

  incrementScore() {
    this.score += 1;
  }

  getCurrentQuestion() {
    return this.questions[this.currentQuestionIndex] || null;
  }

  nextQuestion() {
    this.currentQuestionIndex += 1;
    return !this.isComplete();
  }

  isComplete() {
    return this.currentQuestionIndex >= this.questions.length;
  }

  getScorePercentage() {
    return Math.round((this.score / this.numberOfQuestions) * 100);
  }

  saveHighScore() {
    const highScores = this.getHighScores();

    const newScore = {
      name: this.playerName,
      score: this.score,
      total: this.numberOfQuestions,
      percentage: this.getScorePercentage(),
      difficulty: this.difficulty,
      date: new Date().toISOString(),
    };

    highScores.push(newScore);
    highScores.sort((a, b) => b.percentage - a.percentage);

    const trimmed = highScores.slice(0, 10);

    try {
      localStorage.setItem("quizHighScores", JSON.stringify(trimmed));
    } catch (e) {
      console.error("Could not save high score:", e);
    }
  }

  getHighScores() {
    try {
      const stored = localStorage.getItem("quizHighScores");
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      console.error("Could not read high scores:", e);
      return [];
    }
  }

  isHighScore() {
    const highScores = this.getHighScores();
    const percentage = this.getScorePercentage();

    if (highScores.length < 10) return true;

    const lowest = highScores[highScores.length - 1];
    return percentage > lowest.percentage;
  }

  endQuiz() {
    const percentage = this.getScorePercentage();
    const isNewHighScore = this.isHighScore();

    if (isNewHighScore) {
      this.saveHighScore();
    }

    const highScores = this.getHighScores();

    const medalClass = (index) => {
      if (index === 0) return "gold";
      if (index === 1) return "silver";
      if (index === 2) return "bronze";
      return "";
    };

    const leaderboardHtml = highScores
      .map(
        (entry, i) => `
        <li class="leaderboard-item ${medalClass(i)}">
          <span class="leaderboard-rank">#${i + 1}</span>
          <span class="leaderboard-name">${entry.name}</span>
          <span class="leaderboard-score">${entry.percentage}%</span>
        </li>
      `,
      )
      .join("");

    return `
      <div class="game-card results-card">
        <h2 class="results-title">Quiz Complete!</h2>
        <p class="results-score-display">${this.score}/${this.numberOfQuestions}</p>
        <p class="results-percentage">${percentage}% Accuracy</p>

        ${
          isNewHighScore
            ? `<div class="new-record-badge">
                 <i class="fa-solid fa-star"></i> New High Score!
               </div>`
            : ""
        }

        <div class="leaderboard">
          <h4 class="leaderboard-title">
            <i class="fa-solid fa-trophy"></i> Leaderboard
          </h4>
          <ul class="leaderboard-list">
            ${leaderboardHtml}
          </ul>
        </div>

        <div class="action-buttons">
          <button class="btn-restart">
            <i class="fa-solid fa-rotate-right"></i> Play Again
          </button>
        </div>
      </div>
    `;
  }
}