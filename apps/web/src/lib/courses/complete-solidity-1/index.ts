import { MODULE_1_LESSONS, MODULE_2_LESSONS } from "./modules-1-2";
import { MODULE_3_LESSONS, MODULE_4_LESSONS } from "./modules-3-4";
import {
  MODULE_5_LESSONS,
  MODULE_6_LESSONS,
  MODULE_7_LESSONS,
  MODULE_8_LESSONS
} from "./modules-5-8";
import { COMPLETE_SOLIDITY_1_PROJECTS } from "./projects";
import {
  getPublicTheoryQuestions,
  getTheoryQuestionStats,
  getTheoryQuestionsCount,
  gradeTheoryAnswer
} from "./theory-bank";
import type { AcademyGuidedProject, AcademyTutorLesson } from "./types";

export const COMPLETE_SOLIDITY_1_COURSE_SLUG = "complete-solidity-1" as const;

export const COMPLETE_SOLIDITY_1_CHALLENGE_SLUGS: readonly string[] = [
  // Module 1 (5)
  "cs1-hello-solidity",
  "cs1-store-your-name",
  "cs1-store-your-age",
  "cs1-favorite-number",
  "cs1-return-a-number",
  // Module 2 (7)
  "cs1-addition",
  "cs1-subtraction",
  "cs1-even-or-odd",
  "cs1-compare-two-numbers",
  "cs1-simple-calculator",
  "cs1-student-information",
  "cs1-public-private-variables",
  // Module 3 (7)
  "cs1-owner-constructor",
  "cs1-require-validation",
  "cs1-update-stored-value",
  "cs1-voting-eligibility",
  "cs1-view-function",
  "cs1-pure-function",
  "cs1-emit-an-event",
  // Module 4 (11)
  "cs1-enum-order-status",
  "cs1-student-marks-array",
  "cs1-dynamic-array-insertion",
  "cs1-array-retrieval",
  "cs1-student-id-mapping",
  "cs1-student-struct",
  "cs1-wallet-balance-mapping",
  "cs1-attendance-manager",
  "cs1-product-inventory",
  "cs1-library-management",
  "cs1-employee-records",
  // Module 5 (7)
  "cs1-basic-bank-account",
  "cs1-deposit-ether",
  "cs1-withdrawal",
  "cs1-owner-only-modifier",
  "cs1-inheritance",
  "cs1-interface-implementation",
  "cs1-receive-ether",
  // Module 6 (3)
  "cs1-safe-ether-transfer",
  "cs1-basic-erc20-token",
  "cs1-basic-erc721-nft",
  // Module 7 (4)
  "cs1-crowdfunding",
  "cs1-voting-contract",
  "cs1-donation-manager",
  "cs1-expense-tracker",
  // Module 8 (6)
  "cs1-certificate-verification",
  "cs1-decentralized-student-records",
  "cs1-crowdfunding-platform",
  "cs1-product-ownership-registry",
  "cs1-civic-complaint-registration",
  "cs1-mini-web3-backend"
];

export const COMPLETE_SOLIDITY_1_MODULE_LESSONS: Record<string, readonly AcademyTutorLesson[]> = {
  "cs1-mod-1": MODULE_1_LESSONS,
  "cs1-mod-2": MODULE_2_LESSONS,
  "cs1-mod-3": MODULE_3_LESSONS,
  "cs1-mod-4": MODULE_4_LESSONS,
  "cs1-mod-5": MODULE_5_LESSONS,
  "cs1-mod-6": MODULE_6_LESSONS,
  "cs1-mod-7": MODULE_7_LESSONS,
  "cs1-mod-8": MODULE_8_LESSONS
};

export const COMPLETE_SOLIDITY_1_LESSONS: readonly AcademyTutorLesson[] = [
  ...MODULE_1_LESSONS,
  ...MODULE_2_LESSONS,
  ...MODULE_3_LESSONS,
  ...MODULE_4_LESSONS,
  ...MODULE_5_LESSONS,
  ...MODULE_6_LESSONS,
  ...MODULE_7_LESSONS,
  ...MODULE_8_LESSONS
];

export {
  COMPLETE_SOLIDITY_1_PROJECTS,
  getPublicTheoryQuestions,
  getTheoryQuestionStats,
  getTheoryQuestionsCount,
  gradeTheoryAnswer
};

export type { AcademyGuidedProject, AcademyTutorLesson };
export * from "./types";
