/** React project metadata; all three React journeys, enabled after their migrations. */
export const availableReactGuidedProjects = {
  "counter-app": {
    title: "Counter App",
    difficulty: "Easy",
    tagline: "Build a polished daily progress counter using React and TypeScript.",
    description: "Start with JSX, then learn state, event handlers, goal tracking, undo history, persistence, and responsive design. Every mission adds to the same working application.",
    outcomes: [
      "Create and compose accessible React components and JSX.",
      "Handle user input with useState and event handlers.",
      "Calculate goal progress from state without duplicate data.",
      "Implement history and undo with immutable updates.",
      "Use localStorage and test a responsive app with a theme switcher.",
    ],
    preview: "/project-assets/react-counter/mission-12.png",
    assetFolder: "react-counter",
  },
  "todo-list": {
    title: "Todo List",
    difficulty: "Medium",
    tagline: "Organize your day with a complete task-management dashboard.",
    description: "Build daylist. with reusable components, forms, editing, priorities, due dates, search, filtering, deletion undo, theme support, and saved tasks. Each mission extends the same React application.",
    outcomes: [
      "Define typed task models and reusable React components.",
      "Implement accessible controlled forms for creating and editing tasks.",
      "Update lists immutably for completion, deletion, and undo.",
      "Build fast search, category filters, priorities, and derived progress metrics.",
      "Persist tasks, support light/dark mode, and verify the responsive experience.",
    ],
    preview: "/project-assets/react-todo/mission-14.png",
    assetFolder: "react-todo",
  },
  "expense-tracker": {
    title: "Expense Tracker",
    difficulty: "Hard",
    tagline: "Build an advanced personal finance dashboard with React.",
    description: "Create moneta. with typed transactions, reducer-driven updates, monthly income and spending insights, category budgets, charts, advanced filtering, local persistence, and safe CSV exports.",
    outcomes: [
      "Model typed financial transactions and complex state with useReducer.",
      "Create reusable controlled forms with rigorous input validation.",
      "Derive accurate monthly totals, category insights, and budget indicators.",
      "Build accessible financial charts, filters, and an editing workflow.",
      "Persist validated data and export CSV safely across desktop and mobile.",
    ],
    preview: "/project-assets/react-expense/mission-17.png",
    assetFolder: "react-expense",
  },
} as const;

export type ActiveReactProjectSlug = keyof typeof availableReactGuidedProjects;
export function isActiveReactProject(slug: string): slug is ActiveReactProjectSlug {
  return Object.prototype.hasOwnProperty.call(availableReactGuidedProjects, slug);
}
