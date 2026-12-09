/** Shared browser/server budget policy; keep existing ESM API. */
import './budget_policy_core.js';
export const {parseStartupBudget,parseBudgetEstimate,parseBudgetSelection,readCustomerBudget,budgetSelectionText}=globalThis.DLBudgetPolicy;
export const isValidStartupBudget=value=>parseBudgetSelection(value)!==null;
