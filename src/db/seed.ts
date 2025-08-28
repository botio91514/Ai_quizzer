import { db } from "./connection";
import { users, categories, quizzes, questions, questionAnswers } from "./schema";
import bcrypt from "bcryptjs";

export async function seedDatabase() {
  try {
    console.log("🌱 Starting database seeding...");

    // Clear existing data
    console.log("🧹 Clearing existing data...");
    await db.delete(questionAnswers);
    await db.delete(questions);
    await db.delete(quizzes);
    await db.delete(categories);
    await db.delete(users);

    // Seed categories
    console.log("📚 Seeding categories...");
    const javascriptCategory = await db.insert(categories).values({
      name: "JavaScript",
      description: "JavaScript programming language fundamentals and advanced concepts",
      slug: "javascript",
      icon: "code",
      color: "#F7DF1E",
      order: 1,
    }).returning();

    const cssCategory = await db.insert(categories).values({
      name: "CSS",
      description: "Cascading Style Sheets for web styling and layout",
      slug: "css",
      icon: "palette",
      color: "#1572B6",
      order: 2,
    }).returning();

    const htmlCategory = await db.insert(categories).values({
      name: "HTML",
      description: "HyperText Markup Language for web structure",
      slug: "html",
      icon: "file-text",
      color: "#E34F26",
      order: 3,
    }).returning();

    const reactCategory = await db.insert(categories).values({
      name: "React",
      description: "React.js library for building user interfaces",
      slug: "react",
      icon: "atom",
      color: "#61DAFB",
      order: 4,
    }).returning();

    // Seed users
    console.log("👥 Seeding users...");
    const hashedPassword = await bcrypt.hash("password123", 12);
    
    const adminUser = await db.insert(users).values({
      email: "admin@aiquizzer.com",
      username: "admin",
      passwordHash: hashedPassword,
      firstName: "Admin",
      lastName: "User",
      role: "admin",
      isVerified: true,
    }).returning();

    const testUser = await db.insert(users).values({
      email: "user@aiquizzer.com",
      username: "testuser",
      passwordHash: hashedPassword,
      firstName: "Test",
      lastName: "User",
      role: "user",
      isVerified: true,
    }).returning();

    // Seed JavaScript quizzes
    console.log("📝 Seeding JavaScript quizzes...");
    const jsBasicsQuiz = await db.insert(quizzes).values({
      title: "JavaScript Fundamentals",
      description: "Master the basics of JavaScript programming",
      categoryId: javascriptCategory[0].id,
      difficulty: "beginner",
      timeLimit: 15,
      passingScore: 70,
      createdBy: adminUser[0].id,
      tags: ["javascript", "basics", "fundamentals"],
    }).returning();

    const jsAdvancedQuiz = await db.insert(quizzes).values({
      title: "JavaScript Advanced Concepts",
      description: "Advanced JavaScript features and patterns",
      categoryId: javascriptCategory[0].id,
      difficulty: "intermediate",
      timeLimit: 20,
      passingScore: 75,
      createdBy: adminUser[0].id,
      tags: ["javascript", "advanced", "es6"],
    }).returning();

    // Seed CSS quizzes
    console.log("📝 Seeding CSS quizzes...");
    const cssBasicsQuiz = await db.insert(quizzes).values({
      title: "CSS Fundamentals",
      description: "Learn CSS basics and styling fundamentals",
      categoryId: cssCategory[0].id,
      difficulty: "beginner",
      timeLimit: 15,
      passingScore: 70,
      createdBy: adminUser[0].id,
      tags: ["css", "basics", "styling"],
    }).returning();

    const cssLayoutQuiz = await db.insert(quizzes).values({
      title: "CSS Layout & Flexbox",
      description: "Master CSS layout techniques and Flexbox",
      categoryId: cssCategory[0].id,
      difficulty: "intermediate",
      timeLimit: 20,
      passingScore: 75,
      createdBy: adminUser[0].id,
      tags: ["css", "layout", "flexbox"],
    }).returning();

    // Seed questions for JavaScript Fundamentals
    console.log("❓ Seeding JavaScript questions...");
    const jsQuestions = [
      {
        quizId: jsBasicsQuiz[0].id,
        questionText: "What is the correct way to declare a variable in JavaScript?",
        questionType: "multiple_choice",
        points: 1,
        explanation: "let and const are the modern ways to declare variables in JavaScript",
        order: 1,
        answers: [
          { text: "var x = 5;", isCorrect: false },
          { text: "let x = 5;", isCorrect: true },
          { text: "const x = 5;", isCorrect: false },
          { text: "x = 5;", isCorrect: false },
        ]
      },
      {
        quizId: jsBasicsQuiz[0].id,
        questionText: "Which method is used to add an element to the end of an array?",
        questionType: "multiple_choice",
        points: 1,
        explanation: "push() method adds elements to the end of an array",
        order: 2,
        answers: [
          { text: "shift()", isCorrect: false },
          { text: "unshift()", isCorrect: false },
          { text: "push()", isCorrect: true },
          { text: "pop()", isCorrect: false },
        ]
      },
      {
        quizId: jsBasicsQuiz[0].id,
        questionText: "What is the result of typeof null?",
        questionType: "multiple_choice",
        points: 1,
        explanation: "typeof null returns 'object' - this is a known JavaScript quirk",
        order: 3,
        answers: [
          { text: "'null'", isCorrect: false },
          { text: "'object'", isCorrect: true },
          { text: "'undefined'", isCorrect: false },
          { text: "'number'", isCorrect: false },
        ]
      },
      {
        quizId: jsBasicsQuiz[0].id,
        questionText: "How do you create a function in JavaScript?",
        questionType: "multiple_choice",
        points: 1,
        explanation: "There are multiple ways to create functions in JavaScript",
        order: 4,
        answers: [
          { text: "function myFunction() {}", isCorrect: true },
          { text: "function = myFunction() {}", isCorrect: false },
          { text: "var myFunction = function() {}", isCorrect: true },
          { text: "let myFunction() = {}", isCorrect: false },
        ]
      },
      {
        quizId: jsBasicsQuiz[0].id,
        questionText: "What does the === operator check for?",
        questionType: "multiple_choice",
        points: 1,
        explanation: "=== checks for both value and type equality (strict equality)",
        order: 5,
        answers: [
          { text: "Only value equality", isCorrect: false },
          { text: "Only type equality", isCorrect: false },
          { text: "Value and type equality", isCorrect: true },
          { text: "Reference equality", isCorrect: false },
        ]
      }
    ];

    // Seed questions for JavaScript Advanced
    const jsAdvancedQuestions = [
      {
        quizId: jsAdvancedQuiz[0].id,
        questionText: "What is a closure in JavaScript?",
        questionType: "multiple_choice",
        points: 1,
        explanation: "A closure is a function that has access to variables in its outer scope",
        order: 1,
        answers: [
          { text: "A function that calls itself", isCorrect: false },
          { text: "A function with access to outer scope variables", isCorrect: true },
          { text: "A function that returns another function", isCorrect: false },
          { text: "A function that modifies global variables", isCorrect: false },
        ]
      },
      {
        quizId: jsAdvancedQuiz[0].id,
        questionText: "What does the 'this' keyword refer to in JavaScript?",
        questionType: "multiple_choice",
        points: 1,
        explanation: "'this' refers to the object that is currently executing the function",
        order: 2,
        answers: [
          { text: "Always the global object", isCorrect: false },
          { text: "The function itself", isCorrect: false },
          { text: "The object executing the function", isCorrect: true },
          { text: "The parent object", isCorrect: false },
        ]
      },
      {
        quizId: jsAdvancedQuiz[0].id,
        questionText: "What is the purpose of Promise in JavaScript?",
        questionType: "multiple_choice",
        points: 1,
        explanation: "Promises handle asynchronous operations and their results",
        order: 3,
        answers: [
          { text: "To create loops", isCorrect: false },
          { text: "To handle asynchronous operations", isCorrect: true },
          { text: "To create objects", isCorrect: false },
          { text: "To validate data", isCorrect: false },
        ]
      },
      {
        quizId: jsAdvancedQuiz[0].id,
        questionText: "What is destructuring in JavaScript?",
        questionType: "multiple_choice",
        points: 1,
        explanation: "Destructuring allows extracting values from objects or arrays into variables",
        order: 4,
        answers: [
          { text: "Breaking down objects into smaller pieces", isCorrect: false },
          { text: "Extracting values from objects/arrays into variables", isCorrect: true },
          { text: "Creating new objects from existing ones", isCorrect: false },
          { text: "Converting objects to strings", isCorrect: false },
        ]
      },
      {
        quizId: jsAdvancedQuiz[0].id,
        questionText: "What is the difference between let and const?",
        questionType: "multiple_choice",
        points: 1,
        explanation: "let allows reassignment, const does not",
        order: 5,
        answers: [
          { text: "let is for numbers, const is for strings", isCorrect: false },
          { text: "let can be reassigned, const cannot", isCorrect: true },
          { text: "const is faster than let", isCorrect: false },
          { text: "let is global, const is local", isCorrect: false },
        ]
      }
    ];

    // Seed questions for CSS Fundamentals
    console.log("❓ Seeding CSS questions...");
    const cssQuestions = [
      {
        quizId: cssBasicsQuiz[0].id,
        questionText: "What does CSS stand for?",
        questionType: "multiple_choice",
        points: 1,
        explanation: "CSS stands for Cascading Style Sheets",
        order: 1,
        answers: [
          { text: "Computer Style Sheets", isCorrect: false },
          { text: "Cascading Style Sheets", isCorrect: true },
          { text: "Creative Style Sheets", isCorrect: false },
          { text: "Colorful Style Sheets", isCorrect: false },
        ]
      },
      {
        quizId: cssBasicsQuiz[0].id,
        questionText: "Which property is used to change the text color?",
        questionType: "multiple_choice",
        points: 1,
        explanation: "The color property is used to set text color",
        order: 2,
        answers: [
          { text: "text-color", isCorrect: false },
          { text: "color", isCorrect: true },
          { text: "font-color", isCorrect: false },
          { text: "text-style", isCorrect: false },
        ]
      },
      {
        quizId: cssBasicsQuiz[0].id,
        questionText: "How do you add a background color to an element?",
        questionType: "multiple_choice",
        points: 1,
        explanation: "background-color property sets the background color",
        order: 3,
        answers: [
          { text: "bg-color: red;", isCorrect: false },
          { text: "background-color: red;", isCorrect: true },
          { text: "color: red;", isCorrect: false },
          { text: "background: red;", isCorrect: true },
        ]
      },
      {
        quizId: cssBasicsQuiz[0].id,
        questionText: "Which CSS property controls the text size?",
        questionType: "multiple_choice",
        points: 1,
        explanation: "font-size property controls the size of text",
        order: 4,
        answers: [
          { text: "text-size", isCorrect: false },
          { text: "font-size", isCorrect: true },
          { text: "size", isCorrect: false },
          { text: "text-style", isCorrect: false },
        ]
      },
      {
        quizId: cssBasicsQuiz[0].id,
        questionText: "How do you make text bold in CSS?",
        questionType: "multiple_choice",
        points: 1,
        explanation: "font-weight: bold makes text bold",
        order: 5,
        answers: [
          { text: "text-weight: bold;", isCorrect: false },
          { text: "font-weight: bold;", isCorrect: true },
          { text: "bold: true;", isCorrect: false },
          { text: "text-style: bold;", isCorrect: false },
        ]
      }
    ];

    // Seed questions for CSS Layout
    const cssLayoutQuestions = [
      {
        quizId: cssLayoutQuiz[0].id,
        questionText: "What is Flexbox used for?",
        questionType: "multiple_choice",
        points: 1,
        explanation: "Flexbox is used for creating flexible layouts",
        order: 1,
        answers: [
          { text: "Creating animations", isCorrect: false },
          { text: "Creating flexible layouts", isCorrect: true },
          { text: "Adding colors", isCorrect: false },
          { text: "Creating fonts", isCorrect: false },
        ]
      },
      {
        quizId: cssLayoutQuiz[0].id,
        questionText: "Which property is used to align flex items horizontally?",
        questionType: "multiple_choice",
        points: 1,
        explanation: "justify-content aligns flex items along the main axis",
        order: 2,
        answers: [
          { text: "align-items", isCorrect: false },
          { text: "justify-content", isCorrect: true },
          { text: "flex-direction", isCorrect: false },
          { text: "flex-wrap", isCorrect: false },
        ]
      },
      {
        quizId: cssLayoutQuiz[0].id,
        questionText: "What does display: flex do?",
        questionType: "multiple_choice",
        points: 1,
        explanation: "display: flex makes an element a flex container",
        order: 3,
        answers: [
          { text: "Makes text flexible", isCorrect: false },
          { text: "Makes an element a flex container", isCorrect: true },
          { text: "Makes colors flexible", isCorrect: false },
          { text: "Makes borders flexible", isCorrect: false },
        ]
      },
      {
        quizId: cssLayoutQuiz[0].id,
        questionText: "Which property controls the direction of flex items?",
        questionType: "multiple_choice",
        points: 1,
        explanation: "flex-direction controls the direction of flex items",
        order: 4,
        answers: [
          { text: "flex-direction", isCorrect: true },
          { text: "flex-order", isCorrect: false },
          { text: "flex-flow", isCorrect: false },
          { text: "flex-align", isCorrect: false },
        ]
      },
      {
        quizId: cssLayoutQuiz[0].id,
        questionText: "What is the default flex-direction value?",
        questionType: "multiple_choice",
        points: 1,
        explanation: "The default flex-direction is row",
        order: 5,
        answers: [
          { text: "column", isCorrect: false },
          { text: "row", isCorrect: true },
          { text: "row-reverse", isCorrect: false },
          { text: "column-reverse", isCorrect: false },
        ]
      }
    ];

    // Insert all questions and answers
    console.log("✅ Seeding questions and answers...");
    
    const allQuestions = [
      ...jsQuestions,
      ...jsAdvancedQuestions,
      ...cssQuestions,
      ...cssLayoutQuestions
    ];

    for (const questionData of allQuestions) {
      const { answers, ...questionFields } = questionData;
      
      const question = await db.insert(questions).values(questionFields).returning();
      
      await db.insert(questionAnswers).values(
        answers.map((answer, index) => ({
          questionId: question[0].id,
          answerText: answer.text,
          isCorrect: answer.isCorrect,
          order: index + 1,
        }))
      );
    }

    console.log("✅ Database seeding completed successfully!");
    console.log(`📊 Created ${javascriptCategory.length + cssCategory.length + htmlCategory.length + reactCategory.length} categories`);
    console.log(`👥 Created ${adminUser.length + testUser.length} users`);
    console.log(`📝 Created ${jsBasicsQuiz.length + jsAdvancedQuiz.length + cssBasicsQuiz.length + cssLayoutQuiz.length} quizzes`);
    console.log(`❓ Created ${allQuestions.length} questions`);

  } catch (error) {
    console.error("❌ Error seeding database:", error);
    throw error;
  }
}

// Run seeding when this script is executed (robust check for ts/tsx/js)
const invokedDirectly = (() => {
  try {
    const script = process.argv[1] || "";
    return /seed\.(ts|tsx|js)$/.test(script);
  } catch {
    return true;
  }
})();

if (invokedDirectly) {
  seedDatabase()
    .then(() => {
      console.log("🎉 Seeding completed!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("💥 Seeding failed:", error);
      process.exit(1);
    });
}
