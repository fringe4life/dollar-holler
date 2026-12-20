import { css } from "#styled-system/css/css.js";

export const features = [
  {
    description:
      "Add the work, client details, and the notes that matter to you. Shape each invoice as you go.",
    mark: css({ backgroundColor: "featurePrimary" }),
    offset: css({ marginBlockStart: { base: "0", md: "0", lg: "0" } }),
    title: "Make invoices your way",
  },
  {
    description:
      "Find the people you work with and their details alongside the invoices you make for them.",
    mark: css({
      backgroundColor: "warning",
      rotate: "[4deg]",
      width: "[2.25rem]",
    }),
    offset: css({
      marginBlockStart: { base: "0", md: "[1.5rem]", lg: "[1.5rem]" },
    }),
    title: "Keep client info close",
  },
  {
    description:
      "Mark an invoice Draft, Sent, or Paid when you’re ready. You’re always in charge of its status.",
    mark: css({
      backgroundColor: "featurePrimary",
      rotate: "[-1deg]",
      width: "14",
    }),
    offset: css({ marginBlockStart: { base: "0", md: "12", lg: "12" } }),
    title: "Know where things stand",
  },
] as const;
