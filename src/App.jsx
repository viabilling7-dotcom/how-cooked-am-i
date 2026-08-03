import React, { useState, useMemo, useEffect } from "react";
import {
  Flame, Search, Plus, X, Clock, Briefcase, Moon, Coffee,
  ChevronRight, Share2, BookOpen, Users, TrendingUp, ArrowLeft,
  Sparkles, MessageSquare
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell
} from "recharts";

/* ---------------------------------------------------------
   STORAGE SHIM
   window.storage is a Claude-artifact-only API and doesn't exist on a
   normal website. This shim swaps in localStorage so Cooked Ratings still
   work when hosted on Vercel — tradeoff: localStorage is per-browser only,
   not shared across everyone visiting the site. For real shared/community
   ratings, replace this with calls to a backend (Supabase, Firebase, etc.).
--------------------------------------------------------- */
if (typeof window !== "undefined" && !window.storage) {
  window.storage = {
    get: async (key) => {
      const v = localStorage.getItem(key);
      return v !== null ? { key, value: v, shared: false } : null;
    },
    set: async (key, value) => {
      localStorage.setItem(key, value);
      return { key, value, shared: false };
    },
    delete: async (key) => {
      const existed = localStorage.getItem(key) !== null;
      localStorage.removeItem(key);
      return { key, deleted: existed, shared: false };
    },
    list: async (prefix = "") => {
      const keys = Object.keys(localStorage).filter((k) => k.startsWith(prefix));
      return { keys, prefix, shared: false };
    },
  };
}

/* ---------------------------------------------------------
   DESIGN TOKENS — "Made By Ann" palette
   Buttercup #FCF4D2  bg
   Cream     #FFFDF6  surface
   Garnet    #50050C  primary text
   Olive     #87872D  muted text / secondary accent
   Cherry    #A00721  primary accent (buttons, links)
   Warm Pink #EDB2D4  soft accent / badges
   Icy Blue  #CEE6EF  cool accent / badges
--------------------------------------------------------- */

const T = {
  bg: "#FCF4D2",
  surface: "#FFFDF6",
  border: "#EAE0BC",
  text: "#50050C",
  muted: "#8A7F5E",
  accent: "#A00721",
  accentSoft: "rgba(160,7,33,0.08)",
  pink: "#EDB2D4",
  blue: "#CEE6EF",
  olive: "#87872D",
  garnet: "#50050C",
};

// Real section data. Most departments pulled from the UW Seattle public
// Course Offerings pages (washington.edu/students/timeschd/pub/SPR2026),
// Spring Quarter 2026 — SLN, credits, meeting times, main lecture sections
// only. INFO is Autumn Quarter 2026 instead, sourced from the user's own
// logged-in Time Schedule export, which is the only way to get real
// instructor names (the public pages and MyPlan both require a UW NetID
// for that field — there's no public source for it).
//
// Difficulty/stress/hours are NOT from DawgPath or RateMyProfessors (both
// block automated access, and RMP's reviews are proprietary) — they're a
// deterministic estimate from course level + department below, not
// per-course fabricated precision. Swap in real GPA/review data when
// available.
const COURSES_RAW = [
  // INFORMATICS — Autumn Quarter 2026, from the user's own logged-in Time
  // Schedule export (includes real instructor names, unlike the public
  // Course Offerings pages used for the other departments below).
  { code: "INFO 102", title: "Gender & Info Tech", credits: 5, sln: "16462", meeting: "MW 10:30–12:20", dept: "INFO", instructor: "Wes Eli King", quarter: "Autumn 2026" },
  { code: "INFO 103", title: "Social Media Ethics", credits: 5, sln: "16465", meeting: "TTh 1:30–3:20", dept: "INFO", instructor: "Kyle Thayer", quarter: "Autumn 2026" },
  { code: "INFO 110", title: "AI: Foundations & Society", credits: 4, sln: "22549", meeting: "TTh 10:30–12:20", dept: "INFO", instructor: "Ben Lee", quarter: "Autumn 2026" },
  { code: "INFO 180", title: "Intro to Data Science", credits: 4, sln: "16472", meeting: "MW 3:30–5:20", dept: "INFO", instructor: "Carson Miller Rigoli", quarter: "Autumn 2026" },
  { code: "INFO 200", title: "Intellectual Foundations of Informatics", credits: 5, sln: "16479", meeting: "MW 3:30–5:20", dept: "INFO", instructor: "Wes Eli King", quarter: "Autumn 2026" },
  { code: "INFO 201", title: "Data Science Foundations", credits: 5, sln: "16506", meeting: "TTh 8:30–10:20", dept: "INFO", instructor: "Kyle Thayer", quarter: "Autumn 2026" },
  { code: "INFO 270", title: "Data Reasoning in a Digital World", credits: 4, sln: "16533", meeting: "MW 10:00–11:20", dept: "INFO", instructor: "Jevin West", quarter: "Autumn 2026" },
  { code: "INFO 280", title: "Professional Practice in Informatics", credits: 4, sln: "22720", meeting: "MW 3:30–5:20", dept: "INFO", instructor: "Wanda Pratt", quarter: "Autumn 2026" },
  { code: "INFO 300", title: "Research Methods", credits: 5, sln: "16537", meeting: "MW 11:30–12:50", dept: "INFO", instructor: "Jason Young", quarter: "Autumn 2026" },
  { code: "INFO 310", title: "Info Assurance & Cybersecurity", credits: 5, sln: "16546", meeting: "TTh 5:30–7:20P", dept: "INFO", instructor: "Staff", quarter: "Autumn 2026" },
  { code: "INFO 330", title: "Database & Data Modeling", credits: 5, sln: "16550", meeting: "TTh 8:30–10:20", dept: "INFO", instructor: "Joseph Myongho Yi", quarter: "Autumn 2026" },
  { code: "INFO 331", title: "Information Architecture", credits: 5, sln: "16556", meeting: "MW 5:30–7:20P", dept: "INFO", instructor: "Turam Purty", quarter: "Autumn 2026" },
  { code: "INFO 340", title: "Client-Side Development", credits: 5, sln: "16557", meeting: "MW 8:30–10:20", dept: "INFO", instructor: "Joel Ross", quarter: "Autumn 2026" },
  { code: "INFO 351", title: "Information Ethics & Policy", credits: 4, sln: "16566", meeting: "TTh 10:30–12:20", dept: "INFO", instructor: "Clarita Lefthand-Begay", quarter: "Autumn 2026" },
  { code: "INFO 352", title: "Race, Gender & Information", credits: 4, sln: "16569", meeting: "TTh 3:30–5:20", dept: "INFO", instructor: "Nassim Parvin", quarter: "Autumn 2026" },
  { code: "INFO 353", title: "Indigenous Digital World", credits: 4, sln: "16570", meeting: "TTh 1:30–3:20", dept: "INFO", instructor: "Miranda Belarde-Lewis", quarter: "Autumn 2026" },
  { code: "INFO 354", title: "Data Justice", credits: 4, sln: "16571", meeting: "MW 1:30–3:20", dept: "INFO", instructor: "Anna Lauren Hoffmann", quarter: "Autumn 2026" },
  { code: "INFO 355", title: "Information Policy Design", credits: 5, sln: "16573", meeting: "MW 5:30–7:20P", dept: "INFO", instructor: "William Li", quarter: "Autumn 2026" },
  { code: "INFO 357", title: "The Record of Us All", credits: 4, sln: "16576", meeting: "MW 10:30–12:20", dept: "INFO", instructor: "Joseph Janes", quarter: "Autumn 2026" },
  { code: "INFO 358", title: "Information Science & Pop Culture", credits: 4, sln: "16577", meeting: "TTh 1:30–3:20", dept: "INFO", instructor: "Temi Odumosu", quarter: "Autumn 2026" },
  { code: "INFO 360", title: "Design Methods", credits: 4, sln: "16578", meeting: "TTh 3:30–5:20", dept: "INFO", instructor: "Spencer Williams", quarter: "Autumn 2026" },
  { code: "INFO 362", title: "Visual Information Design", credits: 5, sln: "16581", meeting: "MW 10:30–12:20", dept: "INFO", instructor: "Jaime Snyder", quarter: "Autumn 2026" },
  { code: "INFO 370", title: "Data Science Methods", credits: 5, sln: "16582", meeting: "MW 1:30–3:20", dept: "INFO", instructor: "Lucy Lu Wang", quarter: "Autumn 2026" },
  { code: "INFO 371", title: "Advanced Data Science Methods", credits: 5, sln: "16594", meeting: "TTh 1:30–3:20", dept: "INFO", instructor: "Aylin Caliskan", quarter: "Autumn 2026" },
  { code: "INFO 376", title: "Search & Recommender Systems", credits: 4, sln: "16600", meeting: "TTh 8:30–10:20", dept: "INFO", instructor: "Staff", quarter: "Autumn 2026" },
  { code: "INFO 380", title: "Product & Information Systems Mgmt", credits: 5, sln: "16601", meeting: "MW 8:30–10:20", dept: "INFO", instructor: "Sara M. Sanford", quarter: "Autumn 2026" },
  { code: "INFO 410", title: "Cybersecurity Strategy & Policy", credits: 4, sln: "22556", meeting: "MW 10:30–12:20", dept: "INFO", instructor: "Lindah Kotut", quarter: "Autumn 2026" },
  { code: "INFO 430", title: "Database Design & Management", credits: 5, sln: "16611", meeting: "TTh 10:30–12:20", dept: "INFO", instructor: "Bill Howe", quarter: "Autumn 2026" },
  { code: "INFO 441", title: "Server-Side Development", credits: 5, sln: "16612", meeting: "MW 8:30–10:20", dept: "INFO", instructor: "Staff", quarter: "Autumn 2026" },
  { code: "INFO 442", title: "Cooperative Software Development", credits: 5, sln: "16613", meeting: "MW 10:30–12:20", dept: "INFO", instructor: "Mara Kirdani-Ryan", quarter: "Autumn 2026" },
  { code: "INFO 463", title: "Input & Interaction", credits: 5, sln: "16616", meeting: "TTh 3:30–5:20", dept: "INFO", instructor: "Staff", quarter: "Autumn 2026" },
  { code: "INFO 464", title: "Values-Sensitive Design", credits: 5, sln: "16617", meeting: "MW 1:30–3:20", dept: "INFO", instructor: "Lindah Kotut", quarter: "Autumn 2026" },
  { code: "INFO 468", title: "Designing for Personal Health & Wellbeing", credits: 5, sln: "16618", meeting: "TTh 10:30–12:20", dept: "INFO", instructor: "Staff", quarter: "Autumn 2026" },
  { code: "INFO 474", title: "Interactive Info Visualization", credits: 5, sln: "16619", meeting: "MW 3:30–5:20", dept: "INFO", instructor: "Staff", quarter: "Autumn 2026" },
  { code: "INFO 478", title: "Population Health Informatics", credits: 5, sln: "16621", meeting: "MW 5:30–7:20P", dept: "INFO", instructor: "Lucy Lu Wang", quarter: "Autumn 2026" },
  { code: "INFO 494", title: "Research Studio", credits: 3, sln: "16625", meeting: "F 3:30–4:50", dept: "INFO", instructor: "Amy J. Ko", quarter: "Autumn 2026" },
  { code: "INFO 498", title: "Special Topics: Community-Driven HCI", credits: 4, sln: "16628", meeting: "TTh 8:30–10:20", dept: "INFO", instructor: "Elias B. Greendorfer", quarter: "Autumn 2026" },

  // ECONOMICS
  { code: "ECON 200", title: "Introduction to Microeconomics", credits: 5, sln: "13396", meeting: "TTh 8:30–9:50", dept: "ECON" },
  { code: "ECON 201", title: "Introduction to Macroeconomics", credits: 5, sln: "13407", meeting: "TTh 1:00–2:20", dept: "ECON" },
  { code: "ECON 230", title: "Economics of Fisheries & Oceans", credits: 5, sln: "13419", meeting: "MWF 1:00–2:20", dept: "ECON" },
  { code: "ECON 235", title: "Introduction to Environmental Econ", credits: 5, sln: "13420", meeting: "MW 10:30–12:20", dept: "ECON" },
  { code: "ECON 300", title: "Intermediate Microeconomics", credits: 5, sln: "13421", meeting: "MW 10:30–12:20", dept: "ECON" },
  { code: "ECON 301", title: "Intermediate Macroeconomics", credits: 5, sln: "13429", meeting: "MW 2:30–4:20", dept: "ECON" },
  { code: "ECON 345", title: "Global Health Economics", credits: 5, sln: "13434", meeting: "MW 2:30–4:20", dept: "ECON" },
  { code: "ECON 400", title: "Advanced Microeconomics", credits: 5, sln: "13438", meeting: "TTh 9:30–11:20", dept: "ECON" },
  { code: "ECON 401", title: "Advanced Macroeconomics", credits: 5, sln: "13440", meeting: "MW 10:30–12:20", dept: "ECON" },
  { code: "ECON 404", title: "Industrial Org & Price Analysis", credits: 5, sln: "13442", meeting: "MW 8:30–10:20", dept: "ECON" },
  { code: "ECON 408", title: "Law & Economics", credits: 5, sln: "13443", meeting: "TTh 1:30–3:20", dept: "ECON" },
  { code: "ECON 423", title: "Topics in Financial Economics", credits: 5, sln: "13444", meeting: "TTh 3:30–5:20", dept: "ECON" },
  { code: "ECON 424", title: "Computational Finance", credits: 5, sln: "13445", meeting: "TTh 9:30–11:20", dept: "ECON" },
  { code: "ECON 426", title: "Advanced Financial Economics", credits: 5, sln: "13446", meeting: "MW 12:30–2:20", dept: "ECON" },
  { code: "ECON 448", title: "Population & Development", credits: 5, sln: "13448", meeting: "TTh 10:30–12:20", dept: "ECON" },
  { code: "ECON 471", title: "International Trade", credits: 5, sln: "13449", meeting: "MW 1:30–3:20", dept: "ECON" },
  { code: "ECON 472", title: "International Finance", credits: 5, sln: "13450", meeting: "MW 10:30–12:20", dept: "ECON" },
  { code: "ECON 482", title: "Econometric Theory & Practice", credits: 5, sln: "13451", meeting: "MW 9:30–11:20", dept: "ECON" },
  { code: "ECON 483", title: "Econometric Applications", credits: 5, sln: "21294", meeting: "MW 10:30–12:20", dept: "ECON" },
  { code: "ECON 484", title: "Econometrics & Data Science", credits: 5, sln: "13452", meeting: "MW 3:30–5:20", dept: "ECON" },
  { code: "ECON 485", title: "Game Theory", credits: 5, sln: "13453", meeting: "MW 12:30–2:20", dept: "ECON" },
  { code: "ECON 488", title: "Causal Inference", credits: 5, sln: "13454", meeting: "MW 9:30–11:20", dept: "ECON" },
  { code: "ECON 491", title: "Issues in Economic Development", credits: 5, sln: "21293", meeting: "TTh 3:30–5:20", dept: "ECON" },

  // ACCOUNTING
  { code: "ACCTG 215", title: "Accounting & Financial Reporting", credits: 5, sln: "10102", meeting: "MW 10:00–11:20", dept: "ACCTG" },
  { code: "ACCTG 311", title: "Decision Making & Perf. Eval.", credits: 4, sln: "10124", meeting: "MW 10:30–12:20", dept: "ACCTG" },
  { code: "ACCTG 403", title: "Financial Reporting & Analysis III", credits: 4, sln: "10126", meeting: "MW 1:30–3:20", dept: "ACCTG" },
  { code: "ACCTG 411", title: "Audit Standards & Principles", credits: 4, sln: "10128", meeting: "TTh 3:30–5:20", dept: "ACCTG" },
  { code: "ACCTG 440", title: "Intro to Financial Statement Analysis", credits: 4, sln: "10129", meeting: "TTh 10:30–12:20", dept: "ACCTG" },
  { code: "ACCTG 450", title: "Business Taxation", credits: 4, sln: "10130", meeting: "MW 1:30–3:20", dept: "ACCTG" },
  { code: "ACCTG 490", title: "Special Topics: Sustainability Reporting", credits: 4, sln: "10131", meeting: "MW 1:30–3:20", dept: "ACCTG" },

  // COMPUTER SCIENCE & ENGINEERING
  { code: "CSE 121", title: "Computer Programming I", credits: 4, sln: "12473", meeting: "WF 11:30–12:20", dept: "CSE" },
  { code: "CSE 122", title: "Computer Programming II", credits: 4, sln: "12490", meeting: "WF 2:30–3:20", dept: "CSE" },
  { code: "CSE 123", title: "Computer Programming III", credits: 4, sln: "12508", meeting: "WF 12:30–1:20", dept: "CSE" },
  { code: "CSE 160", title: "Data Programming", credits: 4, sln: "12543", meeting: "MWF 1:30–2:20", dept: "CSE" },
  { code: "CSE 163", title: "Intermediate Data Programming", credits: 4, sln: "12552", meeting: "MWF 10:30–11:20", dept: "CSE" },
  { code: "CSE 180", title: "Intro to Data Science", credits: 4, sln: "12563", meeting: "MWF 10:30–11:20", dept: "CSE" },
  { code: "CSE 311", title: "Foundations of Computing I", credits: 4, sln: "12571", meeting: "MWF 10:30–11:20", dept: "CSE" },
  { code: "CSE 312", title: "Foundations of Computing II", credits: 4, sln: "12583", meeting: "MWF 9:30–10:20", dept: "CSE" },
  { code: "CSE 331", title: "Software Design & Implementation", credits: 4, sln: "12591", meeting: "MWF 2:30–3:20", dept: "CSE" },
  { code: "CSE 332", title: "Data Structures & Parallelism", credits: 4, sln: "12598", meeting: "MWF 12:30–1:20", dept: "CSE" },
  { code: "CSE 333", title: "Systems Programming", credits: 4, sln: "12610", meeting: "MWF 11:30–12:20", dept: "CSE" },
  { code: "CSE 340", title: "Interaction Programming", credits: 4, sln: "12617", meeting: "MW 3:30–4:50", dept: "CSE" },
  { code: "CSE 341", title: "Programming Languages", credits: 4, sln: "12620", meeting: "MWF 10:30–11:20", dept: "CSE" },
  { code: "CSE 344", title: "Intro to Data Management", credits: 4, sln: "12624", meeting: "MWF 9:30–10:20", dept: "CSE" },
  { code: "CSE 351", title: "Hardware/Software Interface", credits: 4, sln: "12631", meeting: "MWF 11:30–12:20", dept: "CSE" },
  { code: "CSE 369", title: "Intro to Digital Design", credits: 3, sln: "12653", meeting: "T 1:30–2:50", dept: "CSE" },
  { code: "CSE 371", title: "Digital Design", credits: 5, sln: "12654", meeting: "TTh 10:30–12:20", dept: "CSE" },
  { code: "CSE 373", title: "Data Structures & Algorithms", credits: 4, sln: "12655", meeting: "MWF 11:30–12:20", dept: "CSE" },
  { code: "CSE 374", title: "Programming Concepts & Tools", credits: 3, sln: "12666", meeting: "MWF 9:30–10:20", dept: "CSE" },
  { code: "CSE 401", title: "Intro to Compiler Construction", credits: 4, sln: "12678", meeting: "MWF 12:30–1:20", dept: "CSE" },
  { code: "CSE 413", title: "Languages & Compilers", credits: 3, sln: "12683", meeting: "MWF 1:30–2:20", dept: "CSE" },
  { code: "CSE 415", title: "Introduction to AI", credits: 3, sln: "12684", meeting: "MWF 2:30–3:20", dept: "CSE" },
  { code: "CSE 416", title: "Introduction to Machine Learning", credits: 4, sln: "12685", meeting: "MW 3:30–4:50", dept: "CSE" },
  { code: "CSE 421", title: "Introduction to Algorithms", credits: 3, sln: "12696", meeting: "MWF 1:30–2:20", dept: "CSE" },

  // MATHEMATICS
  { code: "MATH 111", title: "Algebra with Applications", credits: 5, sln: "16546", meeting: "MWF 1:30–2:20", dept: "MATH" },
  { code: "MATH 112", title: "Business & Economic Calculus", credits: 5, sln: "16553", meeting: "MWF 11:30–12:20", dept: "MATH" },
  { code: "MATH 120", title: "Precalculus", credits: 5, sln: "16561", meeting: "MWF 8:30–9:20", dept: "MATH" },
  { code: "MATH 124", title: "Calculus with Analytic Geometry I", credits: 5, sln: "16570", meeting: "MWF 8:30–9:20", dept: "MATH" },
  { code: "MATH 125", title: "Calculus with Analytic Geometry II", credits: 5, sln: "16588", meeting: "MWF 9:30–10:20", dept: "MATH" },
  { code: "MATH 126", title: "Calculus with Analytic Geometry III", credits: 5, sln: "16615", meeting: "MWF 9:30–10:20", dept: "MATH" },
  { code: "MATH 136", title: "Accelerated Honors Calculus", credits: 5, sln: "16650", meeting: "MTWThF 11:30–12:20", dept: "MATH" },
  { code: "MATH 180", title: "Topics in Math for Non-Science Majors", credits: 4, sln: "16651", meeting: "MW 4:00–5:20", dept: "MATH" },
  { code: "MATH 207", title: "Introduction to Differential Equations", credits: 4, sln: "16653", meeting: "MWF 12:30–1:20", dept: "MATH" },
  { code: "MATH 208", title: "Matrix Algebra with Applications", credits: 4, sln: "16656", meeting: "MWF 11:30–12:20", dept: "MATH" },
  { code: "MATH 209", title: "Linear Analysis in Several Variables", credits: 4, sln: "16659", meeting: "MWF 12:30–1:20", dept: "MATH" },
  { code: "MATH 224", title: "Advanced Multivariable Calculus", credits: 4, sln: "16660", meeting: "MWF 10:30–11:20", dept: "MATH" },
  { code: "MATH 300", title: "Introduction to Mathematical Reasoning", credits: 4, sln: "16662", meeting: "MWF 10:30–11:20", dept: "MATH" },
  { code: "MATH 301", title: "Elementary Number Theory", credits: 4, sln: "16665", meeting: "MW 1:30–2:50", dept: "MATH" },
  { code: "MATH 318", title: "Advanced Linear Algebra", credits: 4, sln: "16666", meeting: "MWF 11:30–12:20", dept: "MATH" },
  { code: "MATH 327", title: "Introduction to Real Analysis I", credits: 4, sln: "16670", meeting: "MWF 11:30–12:20", dept: "MATH" },
  { code: "MATH 336", title: "Honors Accelerated Advanced Calculus", credits: 5, sln: "16671", meeting: "MWF 10:30–11:20", dept: "MATH" },
  { code: "MATH 381", title: "Discrete Mathematical Modeling", credits: 4, sln: "16675", meeting: "MWF 10:30–11:20", dept: "MATH" },
  { code: "MATH 394", title: "Probability I", credits: 4, sln: "16676", meeting: "W/F 1:30–2:20/3:20", dept: "MATH" },
  { code: "MATH 395", title: "Probability II", credits: 4, sln: "16677", meeting: "MWF 1:30–2:20", dept: "MATH" },
  { code: "MATH 396", title: "Finite Markov Chains", credits: 4, sln: "16678", meeting: "MWF 10:30–11:20", dept: "MATH" },
  { code: "MATH 403", title: "Introduction to Modern Algebra I", credits: 4, sln: "16684", meeting: "MWF 1:30–2:20", dept: "MATH" },
  { code: "MATH 404", title: "Introduction to Modern Algebra II", credits: 4, sln: "16685", meeting: "MWF 10:30–11:20", dept: "MATH" },
  { code: "MATH 407", title: "Linear Optimization", credits: 4, sln: "16686", meeting: "MWF 9:30–10:20", dept: "MATH" },
  { code: "MATH 408", title: "Nonlinear Optimization", credits: 4, sln: "16687", meeting: "MWF 8:30–9:20", dept: "MATH" },
  { code: "MATH 424", title: "Fundamental Concepts of Analysis I", credits: 4, sln: "16688", meeting: "MWF 1:30–2:20", dept: "MATH" },
  { code: "MATH 426", title: "Fundamental Concepts of Analysis III", credits: 4, sln: "16689", meeting: "MWF 11:30–12:20", dept: "MATH" },
  { code: "MATH 443", title: "Differential Geometry", credits: 4, sln: "16690", meeting: "MW 1:30–2:50", dept: "MATH" },
  { code: "MATH 445", title: "Foundations of Geometry II", credits: 4, sln: "16691", meeting: "MWF 1:30–2:20", dept: "MATH" },
  { code: "MATH 462", title: "Combinatorial Theory II", credits: 4, sln: "16692", meeting: "MWF 12:30–1:20", dept: "MATH" },

  // STATISTICS
  { code: "STAT 220", title: "Statistical Reasoning", credits: 5, sln: "19944", meeting: "MW 8:30–9:50", dept: "STAT" },
  { code: "STAT 221", title: "Statistical Concepts for Social Sciences", credits: 5, sln: "19951", meeting: "MWF 11:30–12:20", dept: "STAT" },
  { code: "STAT 302", title: "Statistical Computing", credits: 3, sln: "19960", meeting: "MW 4:30–5:50P", dept: "STAT" },
  { code: "STAT 311", title: "Elements of Statistical Methods", credits: 5, sln: "19961", meeting: "MW 2:30–3:50", dept: "STAT" },
  { code: "STAT 322", title: "Social Data Science & Statistics II", credits: 5, sln: "19969", meeting: "MW 11:30–12:50", dept: "STAT" },
  { code: "STAT 390", title: "Statistical Methods for Engineering Sciences", credits: 4, sln: "19972", meeting: "MWF 2:30–3:20", dept: "STAT" },
  { code: "STAT 394", title: "Probability I", credits: 4, sln: "19977", meeting: "W/F 1:30–3:20/2:20", dept: "STAT" },
  { code: "STAT 395", title: "Probability II", credits: 4, sln: "19978", meeting: "MWF 1:30–2:20", dept: "STAT" },
  { code: "STAT 396", title: "Finite Markov Chains", credits: 4, sln: "19979", meeting: "MWF 10:30–11:20", dept: "STAT" },
  { code: "STAT 416", title: "Introduction to Machine Learning", credits: 4, sln: "19980", meeting: "MW 3:30–4:50", dept: "STAT" },
  { code: "STAT 424", title: "General Linear Models", credits: 4, sln: "19986", meeting: "TTh 1:30–2:50", dept: "STAT" },
  { code: "STAT 435", title: "Machine Learning", credits: 4, sln: "19987", meeting: "TTh 11:30–12:50", dept: "STAT" },

  // ACCOUNTING — additional Autumn 2026 sections (Foster)
  { code: "ACCTG 199", title: "Accounting Problem Solving", credits: 2, sln: "10089", meeting: "MW 11:30–12:20", dept: "ACCTG", instructor: "Weili Ge", quarter: "Autumn 2026" },
  { code: "ACCTG 219", title: "Accounting Essentials", credits: 4, sln: "10105", meeting: "MW 1:30–2:50", dept: "ACCTG", instructor: "Thomas Phillips", quarter: "Autumn 2026" },
  { code: "ACCTG 225", title: "Managerial Accounting", credits: 5, sln: "10107", meeting: "TTh 1:30–2:50", dept: "ACCTG", instructor: "Wendy Hansen Baesler", quarter: "Autumn 2026" },
  { code: "ACCTG 301", title: "Financial Reporting & Analysis I", credits: 4, sln: "10117", meeting: "MW 10:30–12:20", dept: "ACCTG", instructor: "Kendall V. Lynch", quarter: "Autumn 2026" },
  { code: "ACCTG 320", title: "Accounting Analytics", credits: 4, sln: "10120", meeting: "MW 1:30–3:20", dept: "ACCTG", instructor: "Asher Curtis", quarter: "Autumn 2026" },
  { code: "ACCTG 321", title: "Tax Effects of Business Decisions", credits: 4, sln: "10122", meeting: "MW 10:30–12:20", dept: "ACCTG", instructor: "Crystal Finkelstein", quarter: "Autumn 2026" },
  { code: "ACCTG 402", title: "Financial Reporting & Analysis II", credits: 4, sln: "10123", meeting: "MW 10:30–12:20", dept: "ACCTG", instructor: "Christina Nichols", quarter: "Autumn 2026" },

  // BUSINESS ADMINISTRATION
  { code: "B A 490", title: "Special Topics: Business Bridge", credits: 5, sln: "10716", meeting: "MTWThF 9:00–3:50", dept: "BA", instructor: "Jimmy Merino-Cruz", quarter: "Autumn 2026" },

  // BUSINESS COMMUNICATION
  { code: "B CMU 301", title: "Strategic Business Communication", credits: 4, sln: "10910", meeting: "TTh 10:30–12:20", dept: "BCMU", instructor: "Thor Tolo", quarter: "Autumn 2026" },

  // BUSINESS ECONOMICS
  { code: "B ECON 300", title: "Managerial Economics", credits: 4, sln: "10992", meeting: "TTh 8:30–10:20", dept: "BECON", instructor: "Frances Maloy", quarter: "Autumn 2026" },

  // ENTREPRENEURSHIP & INNOVATION
  { code: "ENTRE 370", title: "Introduction to Entrepreneurship", credits: 4, sln: "14822", meeting: "TTh 10:30–12:20", dept: "ENTRE", instructor: "Ming zhu Wang", quarter: "Autumn 2026" },
  { code: "ENTRE 443", title: "Environmental Innovation Practicum", credits: 2, sln: "14824", meeting: "T 4:00–5:50", dept: "ENTRE", instructor: "Christian Primack Metcalfe", quarter: "Autumn 2026" },
  { code: "ENTRE 445", title: "Health Innovation Practicum", credits: 2, sln: "14825", meeting: "Th 4:00–5:50", dept: "ENTRE", instructor: "Will Canestaro", quarter: "Autumn 2026" },
  { code: "ENTRE 455", title: "Entrepreneurial Marketing", credits: 4, sln: "14826", meeting: "TTh 10:30–12:20", dept: "ENTRE", instructor: "Betsy Sperry", quarter: "Autumn 2026" },
  { code: "ENTRE 457", title: "Entrepreneurial Finance", credits: 4, sln: "14827", meeting: "TTh 10:30–12:20", dept: "ENTRE", instructor: "Minda Vale Brusse", quarter: "Autumn 2026" },
  { code: "ENTRE 459", title: "Venture Investing", credits: 4, sln: "14828", meeting: "TTh 10:30–12:20", dept: "ENTRE", instructor: "My Ji", quarter: "Autumn 2026" },
  { code: "ENTRE 472", title: "Creating a Company I", credits: 4, sln: "14829", meeting: "MW 8:30–10:20", dept: "ENTRE", instructor: "Valerie Trask", quarter: "Autumn 2026" },

  // FINANCE
  { code: "FIN 205", title: "Personal Financial Literacy", credits: 4, sln: "15278", meeting: "MW 8:30–9:50", dept: "FIN", instructor: "Jennifer DeWhitt Graves", quarter: "Autumn 2026" },
  { code: "FIN 350", title: "Business Finance", credits: 4, sln: "15282", meeting: "MW 8:30–10:20", dept: "FIN", instructor: "Jarrad Harford", quarter: "Autumn 2026" },
  { code: "FIN 425", title: "International Real Estate Finance", credits: 4, sln: "15285", meeting: "TTh 10:30–12:20", dept: "FIN", instructor: "Tracey Seslen", quarter: "Autumn 2026" },
  { code: "FIN 428", title: "International Financial Management", credits: 4, sln: "15286", meeting: "TTh 10:30–12:20", dept: "FIN", instructor: "Monica Marin", quarter: "Autumn 2026" },
  { code: "FIN 435", title: "Real Estate Capital Markets", credits: 4, sln: "15288", meeting: "TTh 1:30–3:20", dept: "FIN", instructor: "Tracey Seslen", quarter: "Autumn 2026" },
  { code: "FIN 453", title: "Financial Theory & Analysis", credits: 4, sln: "15289", meeting: "MW 1:30–3:20", dept: "FIN", instructor: "Dhongkyu Yoon", quarter: "Autumn 2026" },
  { code: "FIN 457", title: "Entrepreneurial Finance", credits: 4, sln: "15291", meeting: "TTh 10:30–12:20", dept: "FIN", instructor: "Minda Vale Brusse", quarter: "Autumn 2026" },
  { code: "FIN 460", title: "Investments", credits: 4, sln: "15292", meeting: "MW 10:30–12:20", dept: "FIN", instructor: "Yang Song", quarter: "Autumn 2026" },
  { code: "FIN 465", title: "Asset Management", credits: 4, sln: "15295", meeting: "MW 1:30–3:20", dept: "FIN", instructor: "Michael Thomas", quarter: "Autumn 2026" },
  { code: "FIN 490", title: "Special Topic: Behavioral Finance", credits: 4, sln: "15296", meeting: "MW 8:30–10:20", dept: "FIN", instructor: "Ahmed Guecioueur", quarter: "Autumn 2026" },

  // INTERNATIONAL BUSINESS
  { code: "I BUS 300", title: "Introduction to Global Business", credits: 4, sln: "16280", meeting: "MW 10:30–12:20", dept: "IBUS", instructor: "Leta Beard", quarter: "Autumn 2026" },

  // INFORMATION SYSTEMS
  { code: "I S 300", title: "Introduction to Information Systems", credits: 5, sln: "16298", meeting: "TTh 8:30–10:20", dept: "IS", instructor: "Shaosong Ou", quarter: "Autumn 2026" },
  { code: "I S 305", title: "Information Systems Financial Essentials", credits: 5, sln: "16307", meeting: "MW 9:00–10:20", dept: "IS", instructor: "Shaosong Ou", quarter: "Autumn 2026" },
  { code: "I S 320", title: "Fundamentals of Applications Programming", credits: 4, sln: "16308", meeting: "MW 10:30–12:20", dept: "IS", instructor: "Manoj Parameswaran", quarter: "Autumn 2026" },
  { code: "I S 410", title: "Networks & Cybersecurity", credits: 4, sln: "16310", meeting: "TTh 8:30–10:20", dept: "IS", instructor: "Staff", quarter: "Autumn 2026" },
  { code: "I S 445", title: "Database", credits: 4, sln: "16312", meeting: "TTh 10:30–12:20", dept: "IS", instructor: "Elina Hwang", quarter: "Autumn 2026" },
  { code: "I S 451", title: "Business Data Analytics", credits: 4, sln: "16314", meeting: "TTh 1:30–3:20", dept: "IS", instructor: "Amandeep Singh", quarter: "Autumn 2026" },

  // MANAGEMENT
  { code: "MGMT 200", title: "Introduction to Law", credits: 5, sln: "18180", meeting: "MW 10:30–12:20", dept: "MGMT", instructor: "Bebe Bales", quarter: "Autumn 2026" },
  { code: "MGMT 300", title: "Leadership & Organizational Behavior", credits: 4, sln: "18182", meeting: "MW 8:30–10:20", dept: "MGMT", instructor: "Louise Kapustka", quarter: "Autumn 2026" },
  { code: "MGMT 305", title: "Management & Entrepreneurial Essentials", credits: 5, sln: "18187", meeting: "TTh 10:30–11:50", dept: "MGMT", instructor: "Christian Primack Metcalfe", quarter: "Autumn 2026" },
  { code: "MGMT 311", title: "Intro to Human Resource Management", credits: 4, sln: "18190", meeting: "TTh 1:30–3:20", dept: "MGMT", instructor: "Lian Shao", quarter: "Autumn 2026" },
  { code: "MGMT 320", title: "Business, Government & Society", credits: 4, sln: "18191", meeting: "MW 1:30–3:20", dept: "MGMT", instructor: "Ruth Ann Huwe", quarter: "Autumn 2026" },
  { code: "MGMT 400", title: "Corporate DEI", credits: 4, sln: "18194", meeting: "MW 3:30–5:20", dept: "MGMT", instructor: "Stacia Marie Jones", quarter: "Autumn 2026" },
  { code: "MGMT 401", title: "Leadership Development", credits: 4, sln: "18195", meeting: "TTh 1:30–3:20", dept: "MGMT", instructor: "Ruth Ann Huwe", quarter: "Autumn 2026" },
  { code: "MGMT 407", title: "Global Workforce Management", credits: 4, sln: "18196", meeting: "TTh 10:30–12:20", dept: "MGMT", instructor: "Lian Shao", quarter: "Autumn 2026" },
  { code: "MGMT 430", title: "Strategic Management", credits: 4, sln: "18197", meeting: "MW 8:30–10:20", dept: "MGMT", instructor: "Mazen Fadel", quarter: "Autumn 2026" },

  // MARKETING
  { code: "MKTG 301", title: "Marketing Concepts", credits: 4, sln: "18263", meeting: "TTh 8:30–10:20", dept: "MKTG", instructor: "Stewart Meyer", quarter: "Autumn 2026" },
  { code: "MKTG 305", title: "Marketing & Sales Essentials", credits: 5, sln: "18266", meeting: "MW 1:30–2:50", dept: "MKTG", instructor: "Leta Beard", quarter: "Autumn 2026" },
  { code: "MKTG 315", title: "Business of Personal Brand & Athletics", credits: 4, sln: "18269", meeting: "W 10:30–12:20", dept: "MKTG", instructor: "Betsy Sperry", quarter: "Autumn 2026" },
  { code: "MKTG 335", title: "Principles of Selling", credits: 4, sln: "18270", meeting: "TTh 10:30–12:20", dept: "MKTG", instructor: "Barry Erickson", quarter: "Autumn 2026" },
  { code: "MKTG 370", title: "Retailing", credits: 4, sln: "22501", meeting: "MW 10:30–12:20", dept: "MKTG", instructor: "Martha N. Matthews", quarter: "Autumn 2026" },
  { code: "MKTG 430", title: "Sales Force Management", credits: 4, sln: "18272", meeting: "MW 10:30–12:20", dept: "MKTG", instructor: "Jennifer Kautzky", quarter: "Autumn 2026" },
  { code: "MKTG 450", title: "Consumer Behavior", credits: 4, sln: "18273", meeting: "TTh 8:30–10:20", dept: "MKTG", instructor: "Nidhi Agrawal", quarter: "Autumn 2026" },
  { code: "MKTG 455", title: "Entrepreneurial Marketing", credits: 4, sln: "18275", meeting: "TTh 10:30–12:20", dept: "MKTG", instructor: "Betsy Sperry", quarter: "Autumn 2026" },
  { code: "MKTG 462", title: "Customer Analytics", credits: 4, sln: "18276", meeting: "MW 10:30–12:20", dept: "MKTG", instructor: "Reza Roshangarzadeh", quarter: "Autumn 2026" },
  { code: "MKTG 470", title: "International Marketing", credits: 4, sln: "18279", meeting: "TTh 3:30–5:20", dept: "MKTG", instructor: "Mycah Lynn Harrold", quarter: "Autumn 2026" },

  // OPERATIONS MANAGEMENT
  { code: "OPMGT 301", title: "Principles of Operations Management", credits: 4, sln: "19292", meeting: "MW 10:30–12:20", dept: "OPMGT", instructor: "Staff", quarter: "Autumn 2026" },
  { code: "OPMGT 443", title: "Inventory & Supply Chain Management", credits: 4, sln: "19295", meeting: "MW 1:30–3:20", dept: "OPMGT", instructor: "Apurva Jain", quarter: "Autumn 2026" },
  { code: "OPMGT 450", title: "Introduction to Project Management", credits: 4, sln: "19296", meeting: "MW 8:30–10:20", dept: "OPMGT", instructor: "Jennifer DeWhitt Graves", quarter: "Autumn 2026" },

  // QUANTITATIVE METHODS
  { code: "QMETH 201", title: "Introduction to Statistical Methods", credits: 4, sln: "20478", meeting: "MW 10:00–11:20", dept: "QMETH", instructor: "Staff", quarter: "Autumn 2026" },
  { code: "QMETH 450", title: "Spreadsheet Models", credits: 4, sln: "20486", meeting: "TTh 10:30–12:20", dept: "QMETH", instructor: "Marko Madunic", quarter: "Autumn 2026" },
];

const DEPT_ADJ = {
  INFO: 0, ECON: 2, ACCTG: 10, CSE: 9, MATH: 4, STAT: 5,
  BA: 3, BCMU: 2, BECON: 4, ENTRE: 5, FIN: 6, IBUS: 3, IS: 6, MGMT: 3, MKTG: 3, OPMGT: 5, QMETH: 5,
};
function estimateWorkload(code, credits, dept) {
  const num = parseInt(code.match(/\d+/)[0], 10);
  const level = Math.floor(num / 100) * 100;
  const baseDiff = { 100: 32, 200: 48, 300: 58, 400: 70 }[level] ?? 60;
  const difficulty = Math.min(95, baseDiff + (DEPT_ADJ[dept] || 0));
  const stress = Math.max(15, difficulty - 6);
  const hours = Math.max(3, Math.round(credits * 1.5 + level / 150));
  return { difficulty, stress, hours };
}

const COURSES = COURSES_RAW.map((c) => ({ ...c, ...estimateWorkload(c.code, c.credits, c.dept) }));

// Real, researched student sentiment — paraphrased from aggregated course-review
// sites (Coursicle, RateMyCourses) and search results, not scraped verbatim and
// not from any single site's proprietary review text. Only courses students most
// commonly ask about are researched this deeply; everything else still uses the
// course-level difficulty estimate above. sentiment is a plain-language read of
// consensus, not a fabricated number.
const COURSE_RESEARCH = {
  "ACCTG 215": {
    sentiment: "Moderate-to-hard — one of the tougher Foster prerequisites",
    pros: [
      "Detailed lecture materials and posted resources make self-study easier",
      "A generous curve under some professors can offset genuinely hard exams",
      "Seen as a solid foundation for later Foster coursework",
    ],
    cons: [
      "Midterms and the final are consistently called the hardest part",
      "Exams are time-pressured — finishing everything is a common complaint",
      "Fast pace if you have zero prior accounting background",
    ],
    tips: [
      "Go to lecture and actually use the posted study resources",
      "Practice problems under a timer, not just untimed review",
      "If you can choose a section, ask around about grading style first",
    ],
    professorNote: "Reviewers note the curve varies a lot by professor — some sections are described as much more forgiving than others on the same hard exams.",
  },
  "CSE 121": {
    sentiment: "Easy-to-moderate — built as the gentlest on-ramp of the CSE 12x sequence",
    pros: [
      "Very forgiving grading: flexible deadlines and assignment resubmission",
      "Assumes zero prior programming experience",
      "Strong TA support relative to class size",
    ],
    cons: [
      "Still a real time investment for a beginner with no coding background",
      "Large lectures mean you need to seek out help proactively",
    ],
    tips: [
      "Use the resubmission cycles — they exist for a reason, don't skip them",
      "Get on Ed discussion / office hours early instead of waiting until you're stuck",
    ],
    professorNote: null,
  },
  "CSE 122": {
    sentiment: "Moderate — the jump into data structures and OOP trips some people up",
    pros: [
      "Strong TA-to-student support ratio",
      "Builds directly on 121, so the ramp is gradual with consistent effort",
      "Assignments are generally seen as genuinely useful, not busywork",
    ],
    cons: [
      "Some students found assignment grading criteria unclear",
      "Projects get noticeably more time-consuming later in the quarter",
      "Object-oriented concepts (interfaces, decomposition) are the main sticking point",
    ],
    tips: [
      "Don't skip the short pre-class work — it sets up the harder concepts",
      "Start projects early once interfaces/OOP shows up on the syllabus",
    ],
    professorNote: "Tristan Hunter is frequently mentioned as good at explaining core CS concepts clearly, though some reviewers found his assignment grading criteria hard to gauge.",
  },
  "INFO 200": {
    sentiment: "Easy-to-moderate — one of the more approachable INFO core requirements",
    pros: [
      "Content is broad and often described as genuinely interesting",
      "Not code-heavy, which some students find a relief vs. other INFO courses",
      "Multiple sections/professors offered most quarters",
    ],
    cons: [
      "Grading on written responses can feel subjective depending on the section",
      "More reading/writing-heavy than some expect from an Informatics course",
    ],
    tips: [
      "Keep up with weekly reading responses instead of batching them",
      "Office hours help a lot if the writing expectations feel unclear",
    ],
    professorNote: "Joseph Janes has taught this course for years and shows up repeatedly in reviews as knowledgeable and engaging.",
  },
  "INFO 340": {
    sentiment: "Moderate — workload-heavy rather than conceptually brutal",
    pros: [
      "Professor described as passionate and knowledgeable about the material",
      "Directly practical skills (HTML/CSS/JS)",
      "Extra credit has offset tough test scores for some students",
    ],
    cons: [
      "Tests are time-pressured — finishing in the window is a recurring complaint",
      "Workload ramps up noticeably in the back half of the quarter",
      "Course logistics (grading turnaround, instructions) called inconsistent in some terms",
    ],
    tips: [
      "Start project/group work immediately — don't wait for the workload spike",
      "Practice coding under time pressure before exams, not just at your own pace",
    ],
    professorNote: "Joel Ross is the long-running instructor and gets consistent praise for being knowledgeable and passionate, with the caveat that his lecture videos can ramble.",
  },
  "ECON 200": {
    sentiment: "Highly professor-dependent — reviews range from 'worst class at UW' to genuinely enjoyable for the same course",
    pros: [
      "With an engaging professor, reviewers often call it interesting and well-taught",
      "Practice and past exams are commonly reused, so studying them pays off",
      "Huge amount of past course material exists since it's such a common requirement",
    ],
    cons: [
      "Grading criteria has been called unclear or inconsistent in some sections",
      "A few professors are described as dry or lecture-heavy",
      "Large class sizes in some sections mean less individual attention",
    ],
    tips: [
      "Research your specific professor/section before enrolling — it matters more than usual here",
      "Old exams are a genuinely useful study resource for this course",
    ],
    professorNote: "Sentiment swings hard by instructor — the same course gets wildly different reviews depending who's teaching your section, so check who you actually have.",
  },
  "FIN 350": {
    sentiment: "Moderate-to-hard — quantitative and formula-heavy",
    pros: [
      "Considered a well-organized, foundational finance course",
      "Some professors get strong praise for making dense material clear",
    ],
    cons: [
      "Lectures can feel monotonous depending on the professor",
      "Group project grading has been called unclear at times",
      "Heavier on math/formulas than some students expect going in",
    ],
    tips: [
      "Brush up on time-value-of-money math before the quarter if it's been a while",
      "Reviewers say the professor match matters a lot here — ask upperclassmen",
    ],
    professorNote: "Jarrad Harford is a long-time, frequently-reviewed instructor for this course — reviews describe him as solid but math-focused, with real regret expressed by students who didn't get a more discussion-based section.",
  },
  "MGMT 300": {
    sentiment: "Limited aggregated review data found — appears to be a standard business-core course rather than a weed-out class",
    pros: [
      "Not graded on a curve in most sections, per posted syllabi",
      "Content (leadership, team dynamics, motivation) is broadly seen as practical",
    ],
    cons: [
      "Not much workload-specific student feedback available yet in the sources checked",
    ],
    tips: ["Keep up with case readings before class discussions"],
    professorNote: null,
  },
};

function getResearch(code) {
  return COURSE_RESEARCH[code] || null;
}

// Real professor rosters, pulled from the actual Autumn 2026 Time Schedule
// sections you uploaded (not every section — just the ones with a named
// instructor). Where research turned up sentiment tied to a SPECIFIC named
// professor, that's noted and they're flagged recommended. Where multiple
// real professors teach a course but I found no differentiated review data
// between them, that's stated honestly rather than guessing who's better.
const COURSE_PROFESSORS = {
  "INFO 200": [
    { name: "Joseph Janes", section: "B", sln: "16488", meeting: "TTh 1:30–3:20", note: "Long-time instructor for this course — shows up repeatedly in reviews as knowledgeable and engaging, the most consistently positive of the three.", recommended: true, rmpId: "1137633" },
    { name: "Wes Eli King", section: "A", sln: "16479", meeting: "MW 3:30–5:20", note: "Reviews are mixed — students call the content genuinely interesting but wish there was more direct lecturing and less time on group reflection.", recommended: false, rmpId: "2787200" },
    { name: "Trent Hill", section: "C", sln: "16497", meeting: "TTh 3:30–5:20", note: "Rated lower than the other two (around 2.8/5) — described as lecture-heavy with noticeably stricter grading.", recommended: false, rmpId: "999453" },
  ],
  "ACCTG 215": [
    { name: "Weili Ge", section: "C", sln: "10100", meeting: "MW 1:30–2:50", note: "The more consistently praised of the two — reviews repeatedly call her one of the best accounting professors, well-organized, flipped-classroom style. A few note her cases don't map cleanly onto exam content.", recommended: true, rmpId: "1909522" },
    { name: "Dawn A. Matsumoto", section: "A/B", sln: "10090", meeting: "TTh 8:30–9:50 / 10:00–11:20", note: "Considered one of the harder graders — tests are described as genuinely tough — but reviews still call her explanations clear and say she's worth it if you stay on top of the material.", recommended: false, rmpId: "332310" },
  ],
  "MGMT 300": [
    { name: "Louise Kapustka", section: "A", sln: "18182", meeting: "MW 8:30–10:20", note: "Highly rated (4.7/5) — reviews repeatedly call her the best option for this course if you can get her section: engaging lectures, organized, responsive.", recommended: true, rmpId: "2449389" },
    { name: "Robert Chico", section: "B", sln: "18183", meeting: "MW 1:30–3:20", note: "No RMP profile found — he's a Foster PhD student/instructor without an established review history yet.", recommended: false },
    { name: "Zeren Li", section: "C", sln: "18184", meeting: "TTh 10:30–12:20", note: "No RMP profile found — she's a Foster PhD student/instructor without an established review history yet.", recommended: false },
    { name: "Shannon Fletcher", section: "D", sln: "18185", meeting: "MW 3:30–5:20", note: "No confirmed UW-specific RMP profile found for this instructor.", recommended: false },
    { name: "Alan Richard May", section: "E", sln: "18186", meeting: "TTh 1:30–3:20", note: "No confirmed UW-specific RMP profile found for this instructor.", recommended: false },
  ],
  "FIN 350": [
    { name: "Jarrad Harford", section: "A/B/C", sln: "15282", meeting: "MW, multiple times", note: "The only instructor teaching this course this term. Reviews describe him as solid but math-focused — some students wished for a more discussion-based approach.", recommended: true, rmpId: "332239" },
  ],
  "INFO 340": [
    { name: "Joel Ross", section: "A/B/C", sln: "16557", meeting: "MW/TTh, multiple times", note: "The only instructor teaching this course this term. Long-running, consistently praised as knowledgeable and passionate; lecture videos are sometimes called rambling.", recommended: true, rmpId: "2229477" },
  ],
};

// Unified lookup of confirmed real RMP profile IDs, found via individual
// search — not guessed. Covers professors researched so far across both the
// course-comparison feature and single-instructor courses. Anyone not in
// this table either hasn't been researched yet, or was searched and
// confirmed to have no RMP profile (common for newer/PhD-student instructors
// — RMP profiles are user-created, not automatic for every real instructor).
const PROFESSOR_RMP_IDS = {
  "Joel Ross": "2229477",
  "Joseph Janes": "1137633",
  "Jarrad Harford": "332239",
  "Wes Eli King": "2787200",
  "Trent Hill": "999453",
  "Dawn A. Matsumoto": "332310",
  "Weili Ge": "1909522",
  "Louise Kapustka": "2449389",
  "Ahmed Guecioueur": "3080600",
  "Amandeep Singh": "2896563",
  "Manoj Parameswaran": "1545558",
  "Elina Hwang": "2096337",
  "Barry Erickson": "2413709",
  "Nidhi Agrawal": "2456889",
  "Amy J. Ko": "1587948",
  "Bill Howe": "2982973",
  "Spencer Williams": "2945066",
  "Carson Miller Rigoli": "3041157",
  "Lindah Kotut": "2779200",
  "Anna Lauren Hoffmann": "2378388",
  "Nassim Parvin": "2954204",
  "Sara M. Sanford": "2880224",
  "Clarita Lefthand-Begay": "2008747",
  "Kyle Thayer": "2300012",
  "Wanda Pratt": "1098863",
  "Jaime Snyder": "2093286",
};

function getRmpIdForInstructor(name) {
  return PROFESSOR_RMP_IDS[name] || null;
}

function getProfessors(course) {
  const roster = COURSE_PROFESSORS[course.code];
  if (roster && roster.length) return roster;
  if (course.instructor && course.instructor !== "Staff") {
    const r = getResearch(course.code);
    const rmpId = getRmpIdForInstructor(course.instructor);
    return [{
      name: course.instructor, section: "your section", sln: course.sln, meeting: course.meeting,
      note: r?.professorNote || "No researched review data found for this instructor.",
      recommended: !!r?.professorNote,
      rmpId,
    }];
  }
  return [];
}

// A few real UW dept codes have an internal space (I S, I BUS, B A, B CMU, B ECON).
// Nobody types that space, so search compares with whitespace stripped from both sides.
function norm(s) {
  return (s || "").toLowerCase().replace(/\s+/g, "");
}
function courseMatchesQuery(c, query) {
  if (!query) return true;
  const q = norm(query);
  return norm(c.code).includes(q) || norm(c.title).includes(q) || (c.instructor && norm(c.instructor).includes(q));
}

const LEVELS = [
  { max: 20, label: "Raw", emoji: "🥬", color: T.blue, text: "#3E7A93" },
  { max: 40, label: "Medium Rare", emoji: "🟢", color: T.olive, text: T.olive },
  { max: 60, label: "Medium", emoji: "🟡", color: T.pink, text: "#B15A85" },
  { max: 80, label: "Well Done", emoji: "🟠", color: T.accent, text: T.accent },
  { max: 95, label: "Extra Crispy", emoji: "🔥", color: T.garnet, text: T.garnet },
  { max: 101, label: "Charcoal", emoji: "☠️", color: "#2A0308", text: "#2A0308" },
];

function levelFor(score) {
  return LEVELS.find((l) => score <= l.max) || LEVELS[LEVELS.length - 1];
}

/* ---------------------------------------------------------
   SIGNATURE ELEMENT: the stove-dial Cooked gauge
--------------------------------------------------------- */
function CookedDial({ score, size = 220 }) {
  const level = levelFor(score);
  const r = size / 2 - 18;
  const cx = size / 2;
  const cy = size / 2;
  const startAngle = -220;
  const endAngle = 40;
  const sweep = endAngle - startAngle;

  const polar = (angleDeg, radius) => {
    const rad = (angleDeg * Math.PI) / 180;
    return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
  };

  const arc = (a0, a1, radius, color, key) => {
    const p0 = polar(a0, radius);
    const p1 = polar(a1, radius);
    const large = a1 - a0 > 180 ? 1 : 0;
    return (
      <path
        key={key}
        d={`M ${p0.x} ${p0.y} A ${radius} ${radius} 0 ${large} 1 ${p1.x} ${p1.y}`}
        stroke={color}
        strokeWidth={13}
        fill="none"
        strokeLinecap="round"
      />
    );
  };

  let segs = [];
  let prevMax = 0;
  LEVELS.forEach((l, i) => {
    const a0 = startAngle + (prevMax / 100) * sweep;
    const a1 = startAngle + (Math.min(l.max, 100) / 100) * sweep;
    segs.push(arc(a0, a1, r, l.color, i));
    prevMax = l.max;
  });

  const needleAngle = startAngle + (score / 100) * sweep;
  const needleTip = polar(needleAngle, r - 6);
  const needleBase1 = polar(needleAngle + 90, 5);
  const needleBase2 = polar(needleAngle - 90, 5);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={cx} cy={cy} r={r + 22} fill={T.surface} stroke={T.border} strokeWidth="1" />
      {segs}
      <polygon
        points={`${needleTip.x},${needleTip.y} ${needleBase1.x},${needleBase1.y} ${needleBase2.x},${needleBase2.y}`}
        fill={T.text}
      />
      <circle cx={cx} cy={cy} r={9} fill={T.text} />
      <text x={cx} y={cy + 44} textAnchor="middle" fontSize="34" fontWeight="500" fill={T.text} fontFamily="'Fraunces', serif">
        {score}
      </text>
      <text x={cx} y={cy + 65} textAnchor="middle" fontSize="11.5" letterSpacing="1.5" fill={level.text} fontFamily="'IBM Plex Mono', monospace">
        {level.label.toUpperCase()} {level.emoji}
      </text>
    </svg>
  );
}

/* ---------------------------------------------------------
   SHARED UI
--------------------------------------------------------- */
function Chip({ children, onClick, active }) {
  return (
    <button
      onClick={onClick}
      style={{
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: 12,
        fontWeight: 400,
        letterSpacing: 0.3,
        padding: "6px 12px",
        borderRadius: 999,
        border: `1px solid ${active ? T.accent : T.border}`,
        background: active ? T.accentSoft : "transparent",
        color: active ? T.accent : T.muted,
        cursor: "pointer",
      }}
    >
      {children}
    </button>
  );
}

/* ---------------------------------------------------------
   COMMUNITY COOKED RATING — persistent, shared across users
   Storage key: cooked-agg:<code>  ->  { sum, count }
--------------------------------------------------------- */
function CookedRating({ course, compact }) {
  const storageKey = `cooked-agg:${course.code}`;
  const [agg, setAgg] = useState(null); // { sum, count } | null | "unavailable"
  const [rating, setRating] = useState(50);
  const [showSlider, setShowSlider] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await window.storage.get(storageKey, true);
        if (!cancelled) setAgg(res ? JSON.parse(res.value) : { sum: 0, count: 0 });
      } catch {
        if (!cancelled) setAgg({ sum: 0, count: 0 });
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const submit = async () => {
    setSubmitting(true);
    try {
      let current = { sum: 0, count: 0 };
      try {
        const res = await window.storage.get(storageKey, true);
        if (res) current = JSON.parse(res.value);
      } catch {
        // no existing ratings yet
      }
      const next = { sum: current.sum + rating, count: current.count + 1 };
      await window.storage.set(storageKey, JSON.stringify(next), true);
      setAgg(next);
      setJustSubmitted(true);
      setShowSlider(false);
    } catch {
      // storage unavailable — fail quietly, this is a nice-to-have feature
    }
    setSubmitting(false);
  };

  const avg = agg && agg.count > 0 ? Math.round(agg.sum / agg.count) : null;
  const lvl = avg !== null ? levelFor(avg) : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <div style={{ fontSize: compact ? 11 : 12, color: T.muted }}>
          {avg !== null ? (
            <span>
              Community-rated <span style={{ color: lvl.text, fontWeight: 500 }}>{avg}/100</span>
              {" "}({agg.count} rating{agg.count !== 1 ? "s" : ""})
            </span>
          ) : agg === null ? (
            "Loading community ratings…"
          ) : (
            "No community ratings yet — be the first"
          )}
        </div>
        {!showSlider && (
          <button
            onClick={() => { setShowSlider(true); setJustSubmitted(false); }}
            style={{ fontSize: 11, color: T.accent, background: "none", border: "none", cursor: "pointer", fontFamily: "'IBM Plex Mono', monospace", whiteSpace: "nowrap" }}
          >
            {justSubmitted ? "rate again" : "rate this class"}
          </button>
        )}
      </div>

      {showSlider && (
        <div style={{ background: T.bg, borderRadius: 8, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: T.muted }}>
            <span>How cooked did this class make you feel?</span>
            <span style={{ color: T.accent, fontFamily: "'IBM Plex Mono', monospace" }}>{rating}/100</span>
          </div>
          <input
            type="range" min={0} max={100} value={rating}
            onChange={(e) => setRating(parseInt(e.target.value, 10))}
            style={{ width: "100%", accentColor: T.accent }}
          />
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={submit} disabled={submitting}
              style={{ flex: 1, background: T.accent, color: T.bg, border: "none", borderRadius: 6, padding: "6px", fontSize: 11.5, fontWeight: 500, cursor: submitting ? "default" : "pointer", opacity: submitting ? 0.6 : 1 }}
            >
              {submitting ? "Submitting…" : "Submit"}
            </button>
            <button
              onClick={() => setShowSlider(false)}
              style={{ background: "none", border: `1px solid ${T.border}`, color: T.muted, borderRadius: 6, padding: "6px 10px", fontSize: 11.5, cursor: "pointer" }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      {justSubmitted && !showSlider && (
        <div style={{ fontSize: 11, color: T.olive }}>Thanks — your rating's counted above. Visible to everyone using this app.</div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------
   MAIN APP
--------------------------------------------------------- */
export default function App() {
  const [view, setView] = useState("home"); // home | builder | results
  const [selected, setSelected] = useState([]);
  const [query, setQuery] = useState("");
  const [work, setWork] = useState(10);
  const [extracurricular, setExtracurricular] = useState(3);
  const [sleepGoal, setSleepGoal] = useState(7);

  const filtered = COURSES.filter((c) => courseMatchesQuery(c, query));

  const toggleCourse = (course) => {
    setSelected((s) =>
      s.find((c) => c.code === course.code && c.sln === course.sln)
        ? s.filter((c) => !(c.code === course.code && c.sln === course.sln))
        : [...s, course]
    );
  };

  const analysis = useMemo(() => {
    if (selected.length === 0) return null;
    const avgDiff = selected.reduce((a, c) => a + c.difficulty, 0) / selected.length;
    const avgStress = selected.reduce((a, c) => a + c.stress, 0) / selected.length;
    const totalStudyHours = selected.reduce((a, c) => a + c.hours, 0);
    const workLoad = work * 0.9;
    const ecLoad = extracurricular * 0.6;
    const sleepPenalty = Math.max(0, (7.5 - sleepGoal) * 4);
    const raw =
      avgDiff * 0.35 +
      avgStress * 0.3 +
      totalStudyHours * 1.1 +
      workLoad +
      ecLoad +
      sleepPenalty -
      (5 - selected.length) * 2;
    const score = Math.max(2, Math.min(100, Math.round(raw)));
    const weeklyTotal = totalStudyHours + work + extracurricular + 15;
    return {
      score,
      level: levelFor(score),
      avgDiff: Math.round(avgDiff),
      avgStress: Math.round(avgStress),
      totalStudyHours,
      weeklyTotal,
      sleepEst: Math.max(4.5, 8.5 - weeklyTotal / 25),
    };
  }, [selected, work, extracurricular, sleepGoal]);

  const weeklyChartData = [
    { week: "Wk 1", hours: analysis ? Math.round(analysis.weeklyTotal * 0.7) : 0 },
    { week: "Wk 3", hours: analysis ? Math.round(analysis.weeklyTotal * 0.85) : 0 },
    { week: "Wk 5", hours: analysis ? Math.round(analysis.weeklyTotal * 0.95) : 0 },
    { week: "Wk 8", hours: analysis ? Math.round(analysis.weeklyTotal * 1.3) : 0 },
    { week: "Wk 9", hours: analysis ? Math.round(analysis.weeklyTotal * 1.15) : 0 },
    { week: "Finals", hours: analysis ? Math.round(analysis.weeklyTotal * 1.4) : 0 },
  ];

  const allocationData = analysis
    ? [
        { name: "Classes", value: 15, color: T.olive },
        { name: "Study", value: analysis.totalStudyHours, color: T.accent },
        { name: "Work", value: work, color: T.pink },
        { name: "Extracurricular", value: extracurricular, color: T.blue },
        { name: "Sleep", value: sleepGoal * 7, color: T.garnet },
      ]
    : [];

  const advice = analysis
    ? [
        analysis.avgDiff > 65 && "This course mix leans heavy — start major assignments a week early where you can.",
        work > 15 && "20+ hours of work alongside this load is a lot. Protect at least one weekday evening.",
        analysis.score > 75 && "Week 8 is historically brutal for combos like this. Front-load what you can before then.",
        sleepGoal < 6.5 && "Your sleep target is tight for this workload — consider building in more buffer.",
        selected.length <= 2 && "Light course count — you have room to pick up a review-heavy elective if you want.",
      ].filter(Boolean)
    : [];

  return (
    <div style={{ fontFamily: "'Work Sans', sans-serif", background: T.bg, color: T.text, minHeight: "100%" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Work+Sans:wght@400;500&family=IBM+Plex+Mono:wght@400;500&display=swap');
        * { box-sizing: border-box; }
        ::selection { background: ${T.pink}; color: ${T.garnet}; }
        input[type="range"] { height: 4px; }
      `}</style>

      {/* NAV */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 32px", borderBottom: `1px solid ${T.border}` }}>
        <div onClick={() => setView("home")} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
          <Flame size={19} color={T.accent} strokeWidth={2} />
          <span style={{ fontFamily: "'Fraunces', serif", fontWeight: 500, fontSize: 18 }}>How Cooked Am I?</span>
        </div>
        {view !== "home" && (
          <button
            onClick={() => setView(view === "results" ? "builder" : "home")}
            style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", color: T.muted, cursor: "pointer", fontFamily: "'IBM Plex Mono', monospace", fontSize: 13 }}
          >
            <ArrowLeft size={14} /> back
          </button>
        )}
      </div>

      {view === "home" && <Home onNavigate={setView} />}
      {view === "courses" && (
        <CourseDatabase
          onAddToSchedule={(course) => {
            if (!selected.find((c) => c.code === course.code)) toggleCourse(course);
            setView("builder");
          }}
        />
      )}
      {view === "professors" && <ProfessorsView />}
      {view === "builder" && (
        <Builder
          query={query} setQuery={setQuery} filtered={filtered}
          selected={selected} toggleCourse={toggleCourse}
          work={work} setWork={setWork}
          extracurricular={extracurricular} setExtracurricular={setExtracurricular}
          sleepGoal={sleepGoal} setSleepGoal={setSleepGoal}
          onAnalyze={() => setView("results")}
        />
      )}
      {view === "results" && analysis && (
        <Results
          analysis={analysis} selected={selected}
          weeklyChartData={weeklyChartData} allocationData={allocationData}
          advice={advice} work={work} extracurricular={extracurricular} sleepGoal={sleepGoal}
        />
      )}
    </div>
  );
}

/* ---------------------------------------------------------
   HOME
--------------------------------------------------------- */
function Home({ onNavigate }) {
  const cards = [
    { icon: <Flame size={17} color={T.accent} />, title: "AI Schedule Analyzer", copy: "Personalized workload and burnout read on your exact combo.", target: "builder" },
    { icon: <BookOpen size={17} color={T.olive} />, title: "Course Database", copy: "Difficulty, stress, and hours-per-week across 190+ real UW sections.", target: "courses" },
    { icon: <Users size={17} color={"#3E7A93"} />, title: "Professor Reviews", copy: "Who's teaching what, plus a link out to their real RMP profile.", target: "professors" },
    { icon: <TrendingUp size={17} color={T.garnet} />, title: "Workload Estimates", copy: "See which week of the quarter is going to hurt the most.", target: "courses" },
  ];
  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: "72px 24px 100px", textAlign: "center" }}>
      <div style={{ display: "flex", justifyContent: "center", marginBottom: 24 }}>
        <CookedDial score={68} size={200} />
      </div>
      <h1 style={{ fontFamily: "'Fraunces', serif", fontSize: 48, fontWeight: 500, lineHeight: 1.1, margin: "0 0 16px", color: T.garnet }}>
        Know your quarter<br />before it knows you.
      </h1>
      <p style={{ color: T.muted, fontSize: 16.5, maxWidth: 520, margin: "0 auto 36px", lineHeight: 1.65, fontWeight: 400 }}>
        Build your schedule, add your job and your sleep schedule, and get a real read on
        how cooked you'll actually be — before you hit register.
      </p>
      <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
        <button
          onClick={() => onNavigate("builder")}
          style={{ display: "flex", alignItems: "center", gap: 8, background: T.accent, color: T.bg, border: "none", padding: "13px 24px", borderRadius: 9, fontWeight: 500, fontSize: 14.5, cursor: "pointer", fontFamily: "'Work Sans', sans-serif" }}
        >
          Analyze My Schedule <ChevronRight size={15} />
        </button>
        <button
          onClick={() => onNavigate("courses")}
          style={{ display: "flex", alignItems: "center", gap: 8, background: T.surface, color: T.text, border: `1px solid ${T.border}`, padding: "13px 24px", borderRadius: 9, fontWeight: 400, fontSize: 14.5, cursor: "pointer", fontFamily: "'Work Sans', sans-serif" }}
        >
          <BookOpen size={15} /> Browse Courses
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, marginTop: 68, textAlign: "left" }}>
        {cards.map((f, i) => (
          <button
            key={i}
            onClick={() => onNavigate(f.target)}
            style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12, padding: 20, textAlign: "left", cursor: "pointer", fontFamily: "'Work Sans', sans-serif", transition: "border-color 0.15s" }}
            onMouseEnter={(e) => (e.currentTarget.style.borderColor = T.accent)}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = T.border)}
          >
            <div style={{ marginBottom: 10 }}>{f.icon}</div>
            <div style={{ fontWeight: 500, marginBottom: 6, fontSize: 14.5, color: T.text }}>{f.title}</div>
            <div style={{ color: T.muted, fontSize: 13, lineHeight: 1.55, fontWeight: 400 }}>{f.copy}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------
   COURSE DATABASE
--------------------------------------------------------- */
/* ---------------------------------------------------------
   RESEARCH PANEL — pros/cons/tips for researched courses
--------------------------------------------------------- */
function ResearchPanel({ course }) {
  const r = getResearch(course.code);
  if (!r) {
    return (
      <div style={{ fontSize: 11.5, color: T.muted, fontStyle: "italic" }}>
        No researched student reviews for this course yet — showing the level-based estimate only.
      </div>
    );
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ fontSize: 12, color: T.text, lineHeight: 1.5 }}>
        <span style={{ fontWeight: 500 }}>Student consensus: </span>{r.sentiment}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <div>
          <div style={{ fontSize: 10.5, color: T.olive, fontWeight: 500, marginBottom: 4, letterSpacing: 0.3 }}>PROS</div>
          <ul style={{ margin: 0, paddingLeft: 16, display: "flex", flexDirection: "column", gap: 3 }}>
            {r.pros.map((p, i) => <li key={i} style={{ fontSize: 11.5, color: T.text, opacity: 0.85, lineHeight: 1.4 }}>{p}</li>)}
          </ul>
        </div>
        <div>
          <div style={{ fontSize: 10.5, color: T.accent, fontWeight: 500, marginBottom: 4, letterSpacing: 0.3 }}>CONS</div>
          <ul style={{ margin: 0, paddingLeft: 16, display: "flex", flexDirection: "column", gap: 3 }}>
            {r.cons.map((c, i) => <li key={i} style={{ fontSize: 11.5, color: T.text, opacity: 0.85, lineHeight: 1.4 }}>{c}</li>)}
          </ul>
        </div>
      </div>
      {r.professorNote && (
        <div style={{ fontSize: 11.5, color: T.text, opacity: 0.85, lineHeight: 1.5, background: T.bg, borderRadius: 8, padding: "8px 10px" }}>
          <span style={{ fontWeight: 500, color: T.text }}>On the professor: </span>{r.professorNote}
        </div>
      )}
      {r.tips.length > 0 && (
        <div>
          <div style={{ fontSize: 10.5, color: T.muted, fontWeight: 500, marginBottom: 4, letterSpacing: 0.3 }}>TIPS</div>
          <ul style={{ margin: 0, paddingLeft: 16, display: "flex", flexDirection: "column", gap: 3 }}>
            {r.tips.map((t, i) => <li key={i} style={{ fontSize: 11.5, color: T.text, opacity: 0.85, lineHeight: 1.4 }}>{t}</li>)}
          </ul>
        </div>
      )}
      <div style={{ fontSize: 10, color: T.muted, fontStyle: "italic" }}>
        Paraphrased from aggregated student review sites (Coursicle, RateMyCourses), not any single site's exact review text.
      </div>
    </div>
  );
}

function RmpLink({ professorName, rmpId, courseCode }) {
  const url = rmpId
    ? `https://www.ratemyprofessors.com/professor/${rmpId}`
    : "https://www.ratemyprofessors.com/school/1530";
  const label = rmpId
    ? `See ${professorName}'s ${courseCode} ratings on Rate My Professors ↗`
    : `Search "${professorName}" on Rate My Professors ↗`;

  return (
    <a
      href={url} target="_blank" rel="noopener noreferrer"
      style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, color: "#3E7A93", textDecoration: "none", marginTop: 2 }}
    >
      {label}
    </a>
  );
}

function ProfessorOptions({ course }) {
  const professors = getProfessors(course);
  if (professors.length === 0) {
    return <div style={{ fontSize: 11.5, color: T.muted, fontStyle: "italic" }}>No instructor on record for this section.</div>;
  }
  const sorted = [...professors].sort((a, b) => (b.recommended ? 1 : 0) - (a.recommended ? 1 : 0));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {sorted.map((p, i) => (
        <div key={i} style={{ background: T.bg, borderRadius: 8, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 4 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <div style={{ fontWeight: 500, fontSize: 12.5, color: T.text }}>{p.name} <span style={{ color: T.muted, fontWeight: 400 }}>· sec {p.section}</span></div>
            {p.recommended ? (
              <span style={{ fontSize: 10, color: T.olive, fontWeight: 500, fontFamily: "'IBM Plex Mono', monospace", whiteSpace: "nowrap" }}>★ RECOMMENDED</span>
            ) : (
              <span style={{ fontSize: 10, color: T.muted, fontFamily: "'IBM Plex Mono', monospace", whiteSpace: "nowrap" }}>NO DATA YET</span>
            )}
          </div>
          <div style={{ fontSize: 10.5, color: T.muted, fontFamily: "'IBM Plex Mono', monospace" }}>SLN {p.sln} · {p.meeting}</div>
          <div style={{ fontSize: 11.5, color: T.text, opacity: 0.85, lineHeight: 1.45 }}>{p.note}</div>
          <RmpLink professorName={p.name} rmpId={p.rmpId} courseCode={course.code} />
        </div>
      ))}
    </div>
  );
}


function CourseDatabase({ onAddToSchedule }) {
  const [query, setQuery] = useState("");
  const [dept, setDept] = useState("All");
  const depts = ["All", ...Array.from(new Set(COURSES.map((c) => c.dept)))];

  const hoursBounds = { min: Math.min(...COURSES.map((c) => c.hours)), max: Math.max(...COURSES.map((c) => c.hours)) };
  const [maxHours, setMaxHours] = useState(hoursBounds.max);
  const [maxStress, setMaxStress] = useState(100);
  const [maxDifficulty, setMaxDifficulty] = useState(100);
  const [sortBy, setSortBy] = useState("code"); // code | hours | stress | difficulty

  const filtersActive = maxHours < hoursBounds.max || maxStress < 100 || maxDifficulty < 100;
  const resetFilters = () => { setMaxHours(hoursBounds.max); setMaxStress(100); setMaxDifficulty(100); };

  const filtered = COURSES
    .filter((c) =>
      courseMatchesQuery(c, query) &&
      (dept === "All" || c.dept === dept) &&
      c.hours <= maxHours &&
      c.stress <= maxStress &&
      c.difficulty <= maxDifficulty
    )
    .sort((a, b) => {
      if (sortBy === "code") return a.code.localeCompare(b.code);
      return a[sortBy] - b[sortBy];
    });

  return (
    <div style={{ maxWidth: 1000, margin: "0 auto", padding: "40px 24px 120px" }}>
      <h2 style={{ fontFamily: "'Fraunces', serif", fontSize: 28, fontWeight: 500, marginBottom: 4, color: T.garnet }}>Course Database</h2>
      <p style={{ color: T.muted, marginBottom: 24, fontSize: 14, fontWeight: 400 }}>
        {COURSES.length} real UW sections. Difficulty and stress are estimates by course level — not yet pulled from a GPA or review dataset.
      </p>

      <div style={{ display: "flex", alignItems: "center", gap: 10, background: T.surface, border: `1px solid ${T.border}`, borderRadius: 9, padding: "10px 14px", marginBottom: 14 }}>
        <Search size={15} color={T.muted} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by course, title, or instructor"
          style={{ background: "none", border: "none", outline: "none", color: T.text, fontSize: 14, width: "100%", fontFamily: "'Work Sans', sans-serif", fontWeight: 400 }}
        />
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
        {depts.map((d) => (
          <Chip key={d} active={dept === d} onClick={() => setDept(d)}>{d}</Chip>
        ))}
      </div>

      <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12, padding: 18, marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div style={{ fontSize: 12.5, fontWeight: 500, color: T.text, display: "flex", alignItems: "center", gap: 6 }}>
            <Clock size={13} color={T.muted} /> Filters
          </div>
          {filtersActive && (
            <button
              onClick={resetFilters}
              style={{ fontSize: 11, color: T.accent, background: "none", border: "none", cursor: "pointer", fontFamily: "'IBM Plex Mono', monospace" }}
            >
              reset
            </button>
          )}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16, marginBottom: 14 }}>
          <FilterSlider label="Max weekly hours" value={maxHours} onChange={setMaxHours} min={hoursBounds.min} max={hoursBounds.max} unit="h" />
          <FilterSlider label="Max stress level" value={maxStress} onChange={setMaxStress} min={0} max={100} unit="/100" />
          <FilterSlider label="Max difficulty" value={maxDifficulty} onChange={setMaxDifficulty} min={0} max={100} unit="/100" />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span style={{ fontSize: 11, color: T.muted }}>Sort by:</span>
          {[
            { key: "code", label: "Course code" },
            { key: "hours", label: "Lowest hours" },
            { key: "stress", label: "Lowest stress" },
            { key: "difficulty", label: "Lowest difficulty" },
          ].map((s) => (
            <Chip key={s.key} active={sortBy === s.key} onClick={() => setSortBy(s.key)}>{s.label}</Chip>
          ))}
        </div>
      </div>

      <div style={{ fontSize: 12.5, color: T.muted, marginBottom: 12 }}>
        Showing {filtered.length} of {COURSES.length} courses
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 12 }}>
        {filtered.map((c) => (
          <CourseCard key={`${c.code}-${c.sln}`} course={c} onAddToSchedule={onAddToSchedule} />
        ))}
        {filtered.length === 0 && (
          <div style={{ color: T.muted, fontSize: 14, gridColumn: "1 / -1", textAlign: "center", padding: "40px 0" }}>
            No courses match these filters. Try loosening the sliders above.
          </div>
        )}
      </div>
    </div>
  );
}

function FilterSlider({ label, value, onChange, min, max, unit }) {
  const atMax = value >= max;
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontSize: 11.5, color: T.text }}>{label}</span>
        <span style={{ fontSize: 11.5, color: atMax ? T.muted : T.accent, fontFamily: "'IBM Plex Mono', monospace" }}>
          {atMax ? "any" : `≤ ${value}${unit}`}
        </span>
      </div>
      <input
        type="range" min={min} max={max} value={value}
        onChange={(e) => onChange(parseInt(e.target.value, 10))}
        style={{ width: "100%", accentColor: T.accent }}
      />
    </div>
  );
}

function MiniStat({ label, value }) {
  return (
    <div style={{ background: T.bg, borderRadius: 7, padding: "6px 8px" }}>
      <div style={{ fontSize: 10, color: T.muted, marginBottom: 1 }}>{label}</div>
      <div style={{ fontSize: 12.5, color: T.text, fontWeight: 500 }}>{value}</div>
    </div>
  );
}

function CourseCard({ course: c, onAddToSchedule }) {
  const [expanded, setExpanded] = useState(false);
  const lvl = levelFor(c.difficulty);
  const researched = !!getResearch(c.code);

  return (
    <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12, padding: 18, display: "flex", flexDirection: "column", gap: 10 }}>
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
          <div style={{ fontWeight: 500, fontSize: 15, color: T.text }}>{c.code}</div>
          <div style={{ fontSize: 11, color: lvl.text, fontFamily: "'IBM Plex Mono', monospace", whiteSpace: "nowrap" }}>{lvl.emoji} {lvl.label}</div>
        </div>
        <div style={{ color: T.muted, fontSize: 12.5, marginTop: 2, fontWeight: 400, lineHeight: 1.4 }}>{c.title}</div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <MiniStat label="Difficulty" value={`${c.difficulty}/100`} />
        <MiniStat label="Stress" value={`${c.stress}/100`} />
        <MiniStat label="Weekly hrs" value={`${c.hours}h`} />
        <MiniStat label="Credits" value={c.credits} />
      </div>

      <div style={{ fontSize: 11, color: T.muted, fontFamily: "'IBM Plex Mono', monospace" }}>
        SLN {c.sln} · {c.meeting} · {c.quarter || "Spring 2026"}
        {c.instructor && c.instructor !== "Staff" ? ` · ${c.instructor}` : ""}
      </div>

      <CookedRating course={c} compact />

      <button
        onClick={() => setExpanded((e) => !e)}
        style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, background: "none", color: researched ? T.olive : T.muted, border: `1px solid ${T.border}`, padding: "7px", borderRadius: 8, fontSize: 11.5, fontWeight: 500, cursor: "pointer", fontFamily: "'Work Sans', sans-serif" }}
      >
        <MessageSquare size={12} /> {expanded ? "Hide" : "Show"} student reviews {researched ? "✓" : ""}
      </button>

      {expanded && (
        <div style={{ background: T.bg, borderRadius: 8, padding: 12 }}>
          <ResearchPanel course={c} />
        </div>
      )}

      <button
        onClick={() => onAddToSchedule(c)}
        style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, background: T.accentSoft, color: T.accent, border: `1px solid ${T.accent}`, padding: "8px", borderRadius: 8, fontSize: 12.5, fontWeight: 500, cursor: "pointer", fontFamily: "'Work Sans', sans-serif", marginTop: 4 }}
      >
        <Plus size={13} /> Add to Schedule
      </button>
    </div>
  );
}

/* ---------------------------------------------------------
   PROFESSOR REVIEWS
--------------------------------------------------------- */
function ProfessorsView() {
  const byInstructor = {};
  COURSES.forEach((c) => {
    if (!c.instructor || c.instructor === "Staff") return;
    if (!byInstructor[c.instructor]) byInstructor[c.instructor] = { name: c.instructor, dept: c.dept, courses: [] };
    byInstructor[c.instructor].courses.push(c);
  });
  const professors = Object.values(byInstructor).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div style={{ maxWidth: 1000, margin: "0 auto", padding: "40px 24px 120px" }}>
      <h2 style={{ fontFamily: "'Fraunces', serif", fontSize: 28, fontWeight: 500, marginBottom: 4, color: T.garnet }}>Professor Reviews</h2>
      <p style={{ color: T.muted, marginBottom: 24, fontSize: 14, fontWeight: 400, lineHeight: 1.5, maxWidth: 620 }}>
        {professors.length} real instructors from Autumn 2026 course sections (INFO plus the Foster School of
        Business departments). We don't scrape or reproduce Rate My
        Professors reviews — each card links out to that instructor's real RMP search so you can check ratings yourself.
        An original UW student review system (per the PRD) isn't built yet.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
        {professors.map((p) => {
          const avgDiff = Math.round(p.courses.reduce((a, c) => a + c.difficulty, 0) / p.courses.length);
          return (
            <div key={p.name} style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12, padding: 18, display: "flex", flexDirection: "column", gap: 10 }}>
              <div>
                <div style={{ fontWeight: 500, fontSize: 15, color: T.text }}>{p.name}</div>
                <div style={{ color: T.muted, fontSize: 12, marginTop: 2, fontFamily: "'IBM Plex Mono', monospace" }}>{p.dept}</div>
              </div>
              <div style={{ fontSize: 12.5, color: T.text, opacity: 0.85, lineHeight: 1.5 }}>
                Teaches {p.courses.map((c) => c.code).join(", ")}
              </div>
              <MiniStat label="Avg. course difficulty" value={`${avgDiff}/100`} />
              {(() => {
                const noted = p.courses.map((c) => getResearch(c.code)).find((r) => r && r.professorNote);
                return noted ? (
                  <div style={{ fontSize: 11.5, color: T.text, opacity: 0.85, lineHeight: 1.45, background: T.bg, borderRadius: 8, padding: "8px 10px" }}>
                    {noted.professorNote}
                  </div>
                ) : null;
              })()}
              <RmpLink professorName={p.name} rmpId={getRmpIdForInstructor(p.name)} courseCode={p.courses[0].code} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------
   BUILDER
--------------------------------------------------------- */
function Builder({ query, setQuery, filtered, selected, toggleCourse, work, setWork, extracurricular, setExtracurricular, sleepGoal, setSleepGoal, onAnalyze }) {
  return (
    <div style={{ maxWidth: 1000, margin: "0 auto", padding: "40px 24px 120px" }}>
      <h2 style={{ fontFamily: "'Fraunces', serif", fontSize: 28, fontWeight: 500, marginBottom: 4, color: T.garnet }}>Build your schedule</h2>
      <p style={{ color: T.muted, marginBottom: 30, fontSize: 14, fontWeight: 400 }}>Add classes, then tell us what else is on your plate.</p>

      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 28 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, background: T.surface, border: `1px solid ${T.border}`, borderRadius: 9, padding: "10px 14px", marginBottom: 8 }}>
            <Search size={15} color={T.muted} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search courses (e.g. INFO 200)"
              style={{ background: "none", border: "none", outline: "none", color: T.text, fontSize: 14, width: "100%", fontFamily: "'Work Sans', sans-serif", fontWeight: 400 }}
            />
          </div>
          <div style={{ color: T.muted, fontSize: 11.5, marginBottom: 14, lineHeight: 1.5 }}>
            {COURSES.length} real sections across 17 departments (INFO, ECON, ACCTG, CSE, MATH, STAT, plus 11
            Foster School depts: BA, BCMU, BECON, ENTRE, FIN, IBUS, IS, MGMT, MKTG, OPMGT, QMETH). Most Foster
            and all INFO courses show real
            instructor names (from your Autumn 2026 Time Schedule export) — other departments are Spring 2026
            public data without instructors, since that requires NetID login. Difficulty/stress are estimates
            by course level, not yet pulled from a GPA or review dataset.
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 520, overflowY: "auto", paddingRight: 4 }}>
            {filtered.map((c) => {
              const isSelected = selected.find((s) => s.code === c.code && s.sln === c.sln);
              return (
                <button
                  key={`${c.code}-${c.sln}`}
                  onClick={() => toggleCourse(c)}
                  style={{
                    display: "flex", justifyContent: "space-between", alignItems: "center",
                    background: isSelected ? T.accentSoft : T.surface,
                    border: `1px solid ${isSelected ? T.accent : T.border}`,
                    borderRadius: 9, padding: "13px 16px", cursor: "pointer", textAlign: "left"
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 500, fontSize: 13.5, color: T.text }}>{c.code} <span style={{ color: T.muted, fontWeight: 400 }}>· {c.credits} cr</span></div>
                    <div style={{ color: T.muted, fontSize: 12.5, marginTop: 2, fontWeight: 400 }}>{c.title}</div>
                    <div style={{ color: T.muted, fontSize: 11, marginTop: 4, fontWeight: 400, fontFamily: "'IBM Plex Mono', monospace" }}>
                      SLN {c.sln} · {c.meeting} · {c.quarter || "Spring 2026"}
                      {c.instructor && c.instructor !== "Staff" ? ` · ${c.instructor}` : ""}
                    </div>
                  </div>
                  {isSelected ? <X size={15} color={T.accent} /> : <Plus size={15} color={T.muted} />}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12, padding: 20, marginBottom: 14 }}>
            <div style={{ fontWeight: 500, fontSize: 14, marginBottom: 12, color: T.text }}>Selected ({selected.length})</div>
            {selected.length === 0 ? (
              <div style={{ color: T.muted, fontSize: 13, fontWeight: 400 }}>No classes yet — add some from the list.</div>
            ) : (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {selected.map((c) => (
                  <Chip key={`${c.code}-${c.sln}`} active onClick={() => toggleCourse(c)}>{c.code} ✕</Chip>
                ))}
              </div>
            )}
          </div>

          <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12, padding: 20, display: "flex", flexDirection: "column", gap: 20 }}>
            <SliderField icon={<Briefcase size={14} color={T.olive} />} label="Work hours / week" value={work} onChange={setWork} max={40} />
            <SliderField icon={<Coffee size={14} color={"#3E7A93"} />} label="Extracurricular hours / week" value={extracurricular} onChange={setExtracurricular} max={20} />
            <SliderField icon={<Moon size={14} color={T.accent} />} label="Desired sleep / night" value={sleepGoal} onChange={setSleepGoal} max={10} min={4} step={0.5} unit="hrs" />
          </div>

          <button
            onClick={onAnalyze}
            disabled={selected.length === 0}
            style={{
              width: "100%", marginTop: 14, display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              background: selected.length === 0 ? T.border : T.accent,
              color: selected.length === 0 ? T.muted : T.bg,
              border: "none", padding: "13px", borderRadius: 9, fontWeight: 500, fontSize: 14.5,
              cursor: selected.length === 0 ? "not-allowed" : "pointer",
              fontFamily: "'Work Sans', sans-serif"
            }}
          >
            <Flame size={15} /> See How Cooked I Am
          </button>
        </div>
      </div>
    </div>
  );
}

function SliderField({ icon, label, value, onChange, max, min = 0, step = 1, unit = "hrs" }) {
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: T.text, fontWeight: 400 }}>{icon}{label}</div>
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12.5, color: T.accent }}>{value}{unit === "hrs" ? "h" : unit}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{ width: "100%", accentColor: T.accent }}
      />
    </div>
  );
}

/* ---------------------------------------------------------
   RESULTS
--------------------------------------------------------- */
// NOTE ON VERCEL HOSTING: this fetch works with no API key inside Claude's
// artifact preview because Claude's environment authenticates it invisibly.
// On Vercel it's routed through /api/analyze (the included serverless
// function) instead — set ANTHROPIC_API_KEY in your Vercel project's
// Environment Variables to make it work. Until then, the UI catches the
// failure and falls back to the heuristic-only recommendations automatically.
async function callScheduleAnalyzer({ selected, work, extracurricular, sleepGoal, analysis }) {
  const courseList = selected
    .map((c) => `${c.code} — ${c.title} (${c.credits} cr, difficulty ${c.difficulty}/100, ~${c.hours}h/wk study${c.instructor ? `, taught by ${c.instructor}` : ""})`)
    .join("\n");

  const researchNotes = selected
    .map((c) => {
      const r = getResearch(c.code);
      if (!r) return null;
      return `${c.code} researched student sentiment: "${r.sentiment}". Pros: ${r.pros.join("; ")}. Cons: ${r.cons.join("; ")}.${r.professorNote ? ` Professor note: ${r.professorNote}` : ""} Tips: ${r.tips.join("; ")}.`;
    })
    .filter(Boolean)
    .join("\n");

  const prompt = `You are the AI engine behind "How Cooked Am I?", a UW student schedule-difficulty tool. Voice: direct, warm, a little funny, never mean. You are SYNTHESIZING data you're given, not inventing GPA or review data that wasn't provided.

Student's planned schedule:
${courseList}

Other commitments:
- Work: ${work} hrs/week
- Extracurriculars: ${extracurricular} hrs/week
- Sleep goal: ${sleepGoal} hrs/night

Computed Cooked Score: ${analysis.score}/100 (${analysis.level.label}). Total study load: ${analysis.totalStudyHours}h/week.
${researchNotes ? `\nReal researched student review data for some of these courses — weave this in specifically, don't just restate the numbers:\n${researchNotes}\n` : "\nNo researched review data is available for these specific courses — stick to what the numbers above actually support, don't invent professor or review specifics.\n"}
Respond with ONLY raw JSON, no markdown fences, no preamble, matching exactly this shape:
{
  "summary": "2-3 sentence personalized summary of what this quarter will actually feel like, playful but genuinely useful, referencing specific courses by code and, where research notes exist above, a specific real detail from them",
  "toughest_week": "one short phrase naming the likely hardest stretch and why, based on the course mix",
  "recommendations": ["3 to 5 short, specific, actionable pieces of advice, each under 20 words, referencing specific courses where relevant, and using the researched tips above verbatim-in-spirit when available for a course in this schedule"]
}`;

  const response = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 1000,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  const data = await response.json();
  const text = (data.content || [])
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("\n");
  const clean = text.replace(/```json|```/g, "").trim();
  return JSON.parse(clean);
}

function Results({ analysis, selected, weeklyChartData, allocationData, advice, work, extracurricular, sleepGoal }) {
  const { score, level } = analysis;
  const [ai, setAi] = useState(null);
  const [aiLoading, setAiLoading] = useState(true);
  const [aiFailed, setAiFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setAiLoading(true);
    setAiFailed(false);
    callScheduleAnalyzer({ selected, work, extracurricular, sleepGoal, analysis })
      .then((result) => {
        if (!cancelled) { setAi(result); setAiLoading(false); }
      })
      .catch(() => {
        if (!cancelled) { setAiFailed(true); setAiLoading(false); }
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(selected.map((c) => c.code)), work, extracurricular, sleepGoal]);

  const fallbackSummary = `You're balancing ${selected.length} class${selected.length !== 1 ? "es" : ""} totaling about ${analysis.totalStudyHours}h of weekly study${work > 0 ? ` alongside a ${work}-hour job` : ""}. Plan ahead and start major work early.`;

  return (
    <div style={{ maxWidth: 1000, margin: "0 auto", padding: "40px 24px 120px" }}>
      <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: 32, alignItems: "center", marginBottom: 32 }}>
        <CookedDial score={score} />
        <div>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, color: T.muted, letterSpacing: 1, marginBottom: 6 }}>YOUR COOKED SCORE</div>
          <div style={{ fontFamily: "'Fraunces', serif", fontSize: 30, fontWeight: 500, color: level.text, marginBottom: 10 }}>
            {level.label} {level.emoji}
          </div>
          <div style={{ minHeight: 66 }}>
            {aiLoading ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, maxWidth: 520 }}>
                <div style={{ height: 12, width: "95%", background: T.border, borderRadius: 4, opacity: 0.6 }} />
                <div style={{ height: 12, width: "80%", background: T.border, borderRadius: 4, opacity: 0.6 }} />
              </div>
            ) : (
              <p style={{ color: T.text, opacity: 0.85, fontSize: 14.5, lineHeight: 1.65, maxWidth: 520, fontWeight: 400, margin: 0 }}>
                {ai?.summary || fallbackSummary}
              </p>
            )}
          </div>
          <div style={{ minHeight: 22, marginTop: 10 }}>
            {!aiLoading && ai?.toughest_week && (
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, color: T.accent, fontWeight: 500 }}>
                <Flame size={13} /> {ai.toughest_week}
              </div>
            )}
          </div>
          <button style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 8, background: T.surface, border: `1px solid ${T.border}`, color: T.text, padding: "9px 16px", borderRadius: 8, fontSize: 13, cursor: "pointer", fontWeight: 400 }}>
            <Share2 size={13} /> Share Cooked Score
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 28 }}>
        <StatCard label="Difficulty" value={`${analysis.avgDiff}/100`} />
        <StatCard label="Stress" value={`${analysis.avgStress}/100`} />
        <StatCard label="Study Hours" value={`${analysis.totalStudyHours}/wk`} />
        <StatCard label="Est. Sleep" value={`${analysis.sleepEst.toFixed(1)}h/night`} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 18, marginBottom: 28 }}>
        <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12, padding: 20 }}>
          <div style={{ fontWeight: 500, fontSize: 14, marginBottom: 14, color: T.text }}>Weekly workload over the quarter</div>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={weeklyChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke={T.border} vertical={false} />
              <XAxis dataKey="week" stroke={T.muted} fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke={T.muted} fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 8, fontSize: 12 }} labelStyle={{ color: T.text }} />
              <Bar dataKey="hours" radius={[6, 6, 0, 0]}>
                {weeklyChartData.map((d, i) => (
                  <Cell key={i} fill={d.week === "Wk 8" || d.week === "Finals" ? T.accent : T.olive} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12, padding: 20 }}>
          <div style={{ fontWeight: 500, fontSize: 14, marginBottom: 14, color: T.text }}>Time allocation</div>
          <ResponsiveContainer width="100%" height={210}>
            <PieChart>
              <Pie data={allocationData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={3}>
                {allocationData.map((d, i) => <Cell key={i} fill={d.color} />)}
              </Pie>
              <Tooltip contentStyle={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 8, fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 8, justifyContent: "center" }}>
            {allocationData.map((d, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11.5, color: T.muted, fontWeight: 400 }}>
                <div style={{ width: 8, height: 8, borderRadius: 2, background: d.color }} />{d.name}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12, padding: 20, marginBottom: 28 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 500, fontSize: 14, marginBottom: 14, color: T.text }}>
          <Sparkles size={14} color={T.olive} /> AI Schedule Analyzer
          {aiLoading && <span style={{ fontSize: 11, color: T.muted, fontWeight: 400, fontFamily: "'IBM Plex Mono', monospace" }}>thinking…</span>}
          {aiFailed && <span style={{ fontSize: 11, color: T.muted, fontWeight: 400 }}>(offline estimate)</span>}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, minHeight: 90 }}>
          {aiLoading ? (
            [0, 1, 2].map((i) => (
              <div key={i} style={{ height: 12, width: `${85 - i * 12}%`, background: T.border, borderRadius: 4, opacity: 0.5 }} />
            ))
          ) : ai?.recommendations?.length > 0 ? (
            ai.recommendations.map((a, i) => (
              <div key={i} style={{ display: "flex", gap: 10, fontSize: 13.5, color: T.text, opacity: 0.85, lineHeight: 1.55, fontWeight: 400 }}>
                <span style={{ color: T.accent }}>→</span>{a}
              </div>
            ))
          ) : advice.length > 0 ? (
            advice.map((a, i) => (
              <div key={i} style={{ display: "flex", gap: 10, fontSize: 13.5, color: T.text, opacity: 0.85, lineHeight: 1.55, fontWeight: 400 }}>
                <span style={{ color: T.accent }}>→</span>{a}
              </div>
            ))
          ) : (
            <div style={{ fontSize: 13.5, color: T.muted, fontWeight: 400 }}>This load looks manageable. Nice balance.</div>
          )}
        </div>
      </div>

      <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 12, padding: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 500, fontSize: 14, marginBottom: 14, color: T.text }}>
          <MessageSquare size={14} color={"#3E7A93"} /> What students say about your classes
        </div>
        {selected.some((c) => getResearch(c.code)) ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {selected.map((c) => (
              <div key={`${c.code}-${c.sln}`} style={{ borderTop: `1px solid ${T.border}`, paddingTop: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <div style={{ fontWeight: 500, fontSize: 13, color: T.text }}>{c.code} — {c.title}</div>
                </div>
                <ResearchPanel course={c} />
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 10.5, color: T.muted, fontWeight: 500, marginBottom: 6, letterSpacing: 0.3 }}>PROFESSORS FOR THIS COURSE</div>
                  <ProfessorOptions course={c} />
                </div>
                <div style={{ marginTop: 10 }}>
                  <CookedRating course={c} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ fontSize: 13, color: T.muted, lineHeight: 1.5 }}>
            None of your selected courses have researched review data yet — that's currently built out for INFO 200,
            INFO 340, ACCTG 215, ECON 200, FIN 350, MGMT 300, and CSE 121/122. Professor info and ratings are still
            shown below where known.
            <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 12 }}>
              {selected.map((c) => (
                <div key={`${c.code}-${c.sln}`} style={{ borderTop: `1px solid ${T.border}`, paddingTop: 10 }}>
                  <div style={{ fontWeight: 500, fontSize: 13, color: T.text, marginBottom: 8 }}>{c.code}</div>
                  <div style={{ fontSize: 10.5, color: T.muted, fontWeight: 500, marginBottom: 6, letterSpacing: 0.3 }}>PROFESSORS FOR THIS COURSE</div>
                  <ProfessorOptions course={c} />
                  <div style={{ marginTop: 10 }}>
                    <CookedRating course={c} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 10, padding: "14px 16px" }}>
      <div style={{ fontSize: 11.5, color: T.muted, marginBottom: 6, letterSpacing: 0.3, fontWeight: 400 }}>{label}</div>
      <div style={{ fontFamily: "'Fraunces', serif", fontSize: 19, fontWeight: 500, color: T.text }}>{value}</div>
    </div>
  );
}
